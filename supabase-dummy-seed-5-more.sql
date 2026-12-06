-- Jalankan script ini di Supabase Dashboard -> SQL Editor -> New Query
-- Menambahkan 5 data dummy portofolio tambahan (total > 10 proyek untuk menguji pagination)

with inserted_projects as (
  insert into public.portofolios (
    nama_portofolio,
    deskripsi_portofolio,
    tahun_bangunan,
    tipe_bangunan,
    luas_bangunan,
    lokasi_bangunan,
    kategori_bangunan,
    foto_bangunan
  )
  values
    (
      'Pecatu Horizon Residence',
      'Elevated along limestone terraces in Pecatu, this residence pairs horizontal white concrete planes with recessed teak soffits and framed ocean views.

Cross-breeze corridors and shaded stone walkways link the main living pavilion to quiet guest suites.',
      '2026',
      'Private Residence',
      '510 sqm',
      'Pecatu, Bali',
      'architecture',
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?fm=jpg&q=80&w=2000&auto=format&fit=crop'
    ),
    (
      'Pererenan Limestone House',
      'Designed for extended family living near Pererenan beach, this two-story house balances generous indoor-outdoor thresholds with durable off-white plaster finishes.

Deep verandas filter western sun while timber louvers soften daylight across the staircase hall.',
      '2024',
      'House',
      '340 sqm',
      'Pererenan, Bali',
      'architecture',
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?fm=jpg&q=80&w=2000&auto=format&fit=crop'
    ),
    (
      'Ubud Wellness Sanctuary Suite',
      'A calm wellness interior organized around honed stone surfaces, recessed warm cove lighting, and custom-built timber cabinetry.

Every junction prioritizes acoustic softness and natural matte textures suited to humid highland mornings.',
      '2025',
      'Wellness & Spa Interior',
      '210 sqm',
      'Ubud, Bali',
      'interior-design',
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?fm=jpg&q=80&w=2000&auto=format&fit=crop'
    ),
    (
      'Berawa Garden Lounge Court',
      'Outdoor spatial study transforming a narrow side yard into a shaded timber deck surrounded by native palms, ferns, and gravel drainage beds.

Low outdoor lighting highlights textured stonework without disturbing the evening canopy.',
      '2025',
      'Residential Garden',
      '280 sqm',
      'Berawa, Bali',
      'landscape',
      'https://images.unsplash.com/photo-1519643381401-22c77e60520e?fm=jpg&q=80&w=2000&auto=format&fit=crop'
    ),
    (
      'Surya Cast-Stone Dining Table',
      'Bespoke monolithic dining piece pairing a honed basalt-aggregate concrete tabletop with chamfered solid teak trestle legs.

Proportioned for open veranda dining and crafted to weather gracefully in coastal climates.',
      '2026',
      'Table & Desk',
      '2400 x 1050 x 750 mm · Basalt & Teak',
      'Bespoke Edition, Bali',
      'product',
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?fm=jpg&q=80&w=2000&auto=format&fit=crop'
    )
  returning id, nama_portofolio
)
insert into public.portofolio_medias (id_portofolios, media)
select
  p.id,
  g.url
from inserted_projects p
join (
  values
    ('Pecatu Horizon Residence', 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Pecatu Horizon Residence', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Pererenan Limestone House', 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Pererenan Limestone House', 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Ubud Wellness Sanctuary Suite', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Ubud Wellness Sanctuary Suite', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?fm=jpg&q=80&w=1800&auto=format&fit=crop'),
    ('Berawa Garden Lounge Court', 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?fm=jpg&q=80&w=1800&auto=format&fit=crop'),
    ('Berawa Garden Lounge Court', 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?fm=jpg&q=80&w=1800&auto=format&fit=crop'),
    ('Surya Cast-Stone Dining Table', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Surya Cast-Stone Dining Table', 'https://images.unsplash.com/photo-1519643381401-22c77e60520e?fm=jpg&q=80&w=2000&auto=format&fit=crop')
) as g(nama_portofolio, url)
  on g.nama_portofolio = p.nama_portofolio;
