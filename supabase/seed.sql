-- Sample pieces, prices and delivery fees. Replace them in the owner area before launch.
insert into public.settings (whatsapp, notice, payment_note, returns_note) values
  ('2349126900632', 'Preview store. Pieces, prices and delivery fees are samples until launch.',
   'You agree how to pay with us on WhatsApp after you place your order. We send the order once your payment arrives.',
   'Message us on WhatsApp with your order number before you send anything back, and we will arrange the exchange or return with you.');

insert into public.products (slug,name,type,colour,colour_hex,price,is_preview,is_published,released_at,position,description,details,care,images) values
  ('slow-hour-hoodie','Slow Hour hoodie','Sweats','Indigo','#2b3a67',38000,true,true,'2026-12-28 18:00:00+01',10,
   'A heavy hoodie with a deep hood and a dropped shoulder, cut to sit loose and stay warm on harmattan mornings.',
   'Brushed inside
Dropped shoulder
Front pocket
Ribbed cuffs and hem',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/slow-hour-hoodie-cutout.webp','/samples/slow-hour-hoodie-back-cutout.webp']),
  ('own-pace-tee','Own Pace tee','T-shirts','Chalk','#e4e1d8',16000,true,true,'2026-12-28 18:00:00+01',20,
   'The everyday tee. Boxy, thick enough to hold its shape, plain enough to wear all week.',
   'Heavy cotton jersey
Boxy cut
Thick ribbed neck',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/own-pace-tee-cutout.webp','/samples/own-pace-tee-back-cutout.webp']),
  ('after-rain-jacket','After Rain jacket','Outerwear','Moss','#5c6340',62000,true,true,'2026-12-28 18:00:00+01',30,
   'A short zip jacket for in-between weather, with a stand collar and two chest pockets.',
   'Full front zip
Two chest pockets
Elastic hem',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/after-rain-jacket-cutout.webp','/samples/after-rain-jacket-back-cutout.webp']),
  ('long-way-trousers','Long Way trousers','Trousers','Charcoal','#3a3a3d',34000,true,true,'2026-12-28 18:00:00+01',40,
   'Wide, straight trousers with a high waist and a soft break at the ankle.',
   'High waist
Wide straight leg
Side and back pockets',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/long-way-trousers-cutout.webp','/samples/long-way-trousers-back-cutout.webp']),
  ('quiet-shirt','Quiet shirt','Shirts','Clay','#a8634a',28000,true,true,'2026-12-28 18:00:00+01',50,
   'A short-sleeve shirt with an open collar, made to be worn buttoned or over a tee.',
   'Open collar
Chest pocket
Straight hem',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/quiet-shirt-cutout.webp','/samples/quiet-shirt-back-cutout.webp']),
  ('noon-shorts','Noon shorts','Shorts','Sand','#c3aa82',22000,true,true,'2026-12-28 18:00:00+01',60,
   'Loose shorts that end just above the knee, for the hottest part of the day.',
   'Drawstring waist
Deep side pockets
Ends above the knee',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/noon-shorts-cutout.webp','/samples/noon-shorts-back-cutout.webp']),
  ('sunday-crew','Sunday crew','Sweats','Oat','#cfc4ae',32000,true,true,'2026-12-28 18:00:00+01',70,
   'A round-neck sweatshirt with a relaxed body and a clean front.',
   'Loopback cotton
Relaxed body
Ribbed neck, cuffs and hem',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/sunday-crew-cutout.webp','/samples/sunday-crew-back-cutout.webp']),
  ('standard-cap','Standard cap','Accessories','Black','#232325',12000,true,true,'2026-12-28 18:00:00+01',80,
   'A six-panel cap with a curved peak and an adjustable strap.',
   'Six panels
Curved peak
Adjustable strap',
   'Wipe clean with a damp cloth.
Dry away from direct sun.', array['/samples/standard-cap-cutout.webp','/samples/standard-cap-back-cutout.webp']),
  ('deep-dye-tee','Deep Dye tee','T-shirts','Indigo','#2b3a67',16500,false,true,'2026-12-20 09:30:00+01',90,
   'Our boxy tee in a deep indigo that softens with every wash.',
   'Heavy cotton jersey
Boxy cut
Thick ribbed neck',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/deep-dye-tee-cutout.webp','/samples/deep-dye-tee-back-cutout.webp']),
  ('night-bus-hoodie','Night Bus hoodie','Sweats','Black','#232325',38000,false,true,'2026-12-20 09:30:00+01',100,
   'The deep-hood hoodie in black, for late journeys and early ones.',
   'Brushed inside
Dropped shoulder
Front pocket',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/night-bus-hoodie-cutout.webp','/samples/night-bus-hoodie-back-cutout.webp']),
  ('harmattan-jacket','Harmattan jacket','Outerwear','Sand','#c3aa82',64000,false,true,'2026-12-20 09:30:00+01',110,
   'The short zip jacket in the colour of dust season.',
   'Full front zip
Two chest pockets
Elastic hem',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/harmattan-jacket-cutout.webp','/samples/harmattan-jacket-back-cutout.webp']),
  ('easy-shirt','Easy shirt','Shirts','Chalk','#e4e1d8',28000,false,true,'2026-12-20 09:30:00+01',120,
   'An open-collar shirt in off-white. Works at a wedding, works at a bus stop.',
   'Open collar
Chest pocket
Straight hem',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/easy-shirt-cutout.webp','/samples/easy-shirt-back-cutout.webp']),
  ('steady-trousers','Steady trousers','Trousers','Moss','#5c6340',34000,false,true,'2026-12-20 09:30:00+01',130,
   'Wide, straight trousers in a muted green.',
   'High waist
Wide straight leg
Side and back pockets',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/steady-trousers-cutout.webp','/samples/steady-trousers-back-cutout.webp']),
  ('late-start-shorts','Late Start shorts','Shorts','Charcoal','#3a3a3d',22000,false,true,'2026-12-20 09:30:00+01',140,
   'Loose shorts with a drawstring waist and pockets deep enough for a phone.',
   'Drawstring waist
Deep side pockets
Ends above the knee',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/late-start-shorts-cutout.webp','/samples/late-start-shorts-back-cutout.webp']),
  ('clay-crew','Clay crew','Sweats','Clay','#a8634a',32000,false,true,'2026-12-20 09:30:00+01',150,
   'The relaxed sweatshirt in a warm clay red.',
   'Loopback cotton
Relaxed body
Ribbed neck, cuffs and hem',
   'Wash cold, inside out.
Hang to dry in the shade.
Iron on low.', array['/samples/clay-crew-cutout.webp','/samples/clay-crew-back-cutout.webp']),
  ('field-cap','Field cap','Accessories','Moss','#5c6340',12000,false,true,'2026-12-20 09:30:00+01',160,
   'The six-panel cap in green.',
   'Six panels
Curved peak
Adjustable strap',
   'Wipe clean with a damp cloth.
Dry away from direct sun.', array['/samples/field-cap-cutout.webp','/samples/field-cap-back-cutout.webp']);

insert into public.variants (product_id, size, stock, position)
select p.id, s.size, s.stock, s.position from public.products p
cross join lateral (
  select * from (values ('S',6,1),('M',9,2),('L',8,3),('XL',4,4),('XXL',2,5)) v(size,stock,position) where p.type <> 'Accessories'
  union all select 'One size', 15, 1 where p.type = 'Accessories'
) s;

insert into public.delivery_zones (name, states, fee, eta, position) values
  ('Kano', array['Kano'], 2000, '1 to 2 days', 1),
  ('Northern states and Abuja', array['Adamawa','Bauchi','Benue','Borno','FCT Abuja','Gombe','Jigawa','Kaduna','Katsina','Kebbi','Kogi','Kwara','Nasarawa','Niger','Plateau','Sokoto','Taraba','Yobe','Zamfara'], 4500, '2 to 4 days', 2),
  ('Southern states', array['Abia','Akwa Ibom','Anambra','Bayelsa','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','Imo','Lagos','Ogun','Ondo','Osun','Oyo','Rivers'], 6000, '3 to 6 days', 3);
