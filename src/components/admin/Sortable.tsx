"use client";
import { useState, useTransition } from "react";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

export interface SortItem { id: string; node: React.ReactNode }

function Row({ item }: { item: SortItem }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 ${isDragging ? "shadow-lg" : ""}`}>
      <button type="button" aria-label="Drag to reorder" className="cursor-grab touch-none text-muted" {...attributes} {...listeners}><GripVertical className="h-4 w-4" /></button>
      <div className="min-w-0 flex-1">{item.node}</div>
    </li>
  );
}

/** Drag-and-drop list. Persists through `onReorder` (a server action) after each drop. */
export function Sortable({ items, onReorder }: { items: SortItem[]; onReorder: (ids: string[]) => Promise<unknown> }) {
  const [list, setList] = useState(items);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const prev = list;
    const next = arrayMove(list, list.findIndex((i) => i.id === e.active.id), list.findIndex((i) => i.id === e.over!.id));
    setList(next); setError(null);
    start(async () => { try { await onReorder(next.map((i) => i.id)); } catch (err) { setList(prev); setError((err as Error).message); } });
  }
  return (
    <div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={list.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-2">{list.map((i) => <Row key={i.id} item={i} />)}</ul>
        </SortableContext>
      </DndContext>
      <p className="mt-2 h-4 text-[11px] text-muted" aria-live="polite">{error ? <span className="text-ember">Could not save order: {error}</span> : pending ? "Saving order…" : ""}</p>
    </div>
  );
}
