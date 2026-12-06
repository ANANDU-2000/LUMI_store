-- Structural seed only: categories, homepage sections, affiliate source shells.
-- No products, prices, reviews or tracking IDs are invented.
insert into categories (name, slug, description, position, featured, icon) values
 ('Useful Home & Everyday Finds','useful-home-everyday','Practical products that quietly make daily life easier.',0,true,'home')
on conflict (slug) do nothing;

with parent as (select id from categories where slug='useful-home-everyday')
insert into categories (parent_id, name, slug, description, position, featured, icon)
select parent.id, v.name, v.slug, v.description, v.pos, true, v.icon from parent,
(values
 ('Smart Home & Kitchen Upgrades','smart-home-kitchen-upgrades','Motion-sensor lights, dispensers, sink organizers and smart daily upgrades.',1,'sparkles'),
 ('Desk & Creator Gadgets','desk-creator-gadgets','Lavalier mics, monitor light bars, charging stations and ergonomic desk gear.',2,'plug'),
 ('Travel & Everyday Essentials','travel-everyday-essentials','Insulated tumblers, packing cubes, luggage scales and everyday carry.',3,'plane'),
 ('Kitchen Problem-Solvers','kitchen-problem-solvers','Tools that fix the small annoyances of cooking.',4,'utensils'),
 ('Home Organization','home-organization','Storage and order for every room.',5,'boxes'),
 ('Cleaning & Household','cleaning-household','Cleaning helpers that save time.',6,'sparkles'),
 ('Smart Home Accessories','smart-home-accessories','Small upgrades for a smarter home.',7,'plug'),
 ('Fitness & Travel','fitness-travel','Gear for moving and travelling.',8,'plane'),
 ('Useful Everyday Gadgets','useful-everyday-gadgets','Clever gadgets that earn their place.',9,'wrench'),
 ('Gift Ideas','gift-ideas','Thoughtful gifts worth giving.',10,'gift')
) as v(name,slug,description,pos,icon)
on conflict (slug) do nothing;

insert into homepage_sections (key,title,subtitle,kind,position,variant) values
 ('hero','Find products actually worth buying.','Hand-picked finds for home and everyday life.','hero',0,'default'),
 ('categories','Shop by category',null,'categories',1,'default'),
 ('trending','Trending now',null,'products',2,'default'),
 ('editors_picks','Editor''s picks',null,'products',3,'tinted'),
 ('popular','Popular recommendations',null,'products',4,'default'),
 ('best_value','Best value finds',null,'products',5,'default'),
 ('comparison','Product comparison',null,'comparison',6,'tinted'),
 ('seasonal','Seasonal recommendations',null,'products',7,'default'),
 ('videos','Latest product videos',null,'videos',8,'dark'),
 ('editorial','From the journal',null,'editorial',9,'default'),
 ('newsletter','Get the best finds in your inbox',null,'newsletter',10,'tinted')
on conflict (key) do nothing;

insert into affiliate_sources (name,network,market,tracking_id,status,api_status,registration_notes) values
 ('Amazon Associates India','amazon','IN','lumifinds084-21','applied','not_available','Store ID: lumifinds084-21. Final review completes after 3 qualifying sales within 180 days and original public content.'),
 ('Amazon Associates US','amazon','US',null,'pending','not_available','Apply after the public site is live. Add your Associates tracking ID once issued.'),
 ('Flipkart Affiliate','flipkart','IN',null,'pending','not_available','Verify the program is currently accepting publishers before relying on it. Manual links and CSV reporting until then.')
on conflict do nothing;
