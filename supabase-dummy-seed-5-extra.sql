-- Jalankan script ini di Supabase Dashboard -> SQL Editor -> New Query
-- Menambahkan 5 data dummy portofolio (lintas semua kategori) beserta foto galerinya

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
      'Sanur Courtyard Pavilion',
      'Positioned on a narrow coastal plot in Sanur, this pavilion-style retreat separates private sleeping volumes from a breezy communal living hall using a planted central court.

Curved cast-in-place concrete overhangs temper tropical midday glare while deep timber eaves frame natural cross-ventilation throughout the day.',
      '2025',
      'Villa & Retreat',
      '380 sqm',
      'Sanur, Bali',
      'architecture',
      'https://images.unsplash.com/photo-1780499979047-a5223db9985d?fm=jpg&q=80&w=2000&auto=format&fit=crop'
    ),
    (
      'Seminyak Timber Roastery',
      'An intimate hospitality interior shaped around acoustic calm, tactile Burmese teak joinery, and low-glare architectural lighting.

A monolithic travertine brew bar anchors the main dining floor while slatted timber partitions create quiet corners for morning visitors.',
      '2025',
      'Cafe & Restaurant Interior',
      '145 sqm',
      'Seminyak, Bali',
      'interior-design',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?fm=jpg&q=80&w=1800&auto=format&fit=crop'
    ),
    (
      'Tabanan Terraced Garden',
      'Working along gentle rice-terrace contours in Tabanan, this landscape study weaves volcanic stepping stones, shallow reflecting basins, and native tropical ferns into a tranquil arrival sequence.

Permeable gravel beds and layered canopy shade cool the microclimate before visitors step inside the main residence.',
      '2026',
      'Courtyard & Poolscape',
      '650 sqm',
      'Tabanan, Bali',
      'landscape',
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?fm=jpg&q=80&w=1800&auto=format&fit=crop'
    ),
    (
      'Kencana Teak Lounge Chair',
      'Designed as a low-slung reading chair for humid coastal homes, Kencana pairs mortise-and-tenon reclaimed teak framing with breathable handwoven linen slings.

Gentle seat recline angles and rounded solid-wood armrests emphasize long-stay comfort and honest craftsmanship.',
      '2025',
      'Seating & Chair',
      '720 x 680 x 740 mm · Teak',
      'Bespoke Edition, Bali',
      'product',
      'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?fm=jpg&q=80&w=1800&auto=format&fit=crop'
    ),
    (
      'Jimbaran Limestone Massing Study',
      'Early spatial exploration examining how stepped limestone plinths and cantilevered concrete galleries respond to cliffside wind exposure and late afternoon light.

Hand-drawn tonal studies map shadow depth across circulation cores prior to schematic CAD modeling.',
      '2024',
      'Site & Massing Study',
      'Graphite & Ink on Trace · 1:100',
      'Jimbaran Cliffside Study',
      'sketch',
      'https://images.unsplash.com/photo-1774021801053-43f96ceadc96?fm=jpg&q=80&w=2000&auto=format&fit=crop'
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
    ('Sanur Courtyard Pavilion', 'https://images.unsplash.com/photo-1786867652327-6305360167d7?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Sanur Courtyard Pavilion', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Seminyak Timber Roastery', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Seminyak Timber Roastery', 'https://images.unsplash.com/photo-1600607687644-c7171b42498f?fm=jpg&q=80&w=1800&auto=format&fit=crop'),
    ('Tabanan Terraced Garden', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Tabanan Terraced Garden', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?fm=jpg&q=80&w=1800&auto=format&fit=crop'),
    ('Kencana Teak Lounge Chair', 'https://images.unsplash.com/photo-1600607687644-c7171b42498f?fm=jpg&q=80&w=1800&auto=format&fit=crop'),
    ('Kencana Teak Lounge Chair', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Jimbaran Limestone Massing Study', 'https://images.unsplash.com/photo-1786867652327-6305360167d7?fm=jpg&q=80&w=2000&auto=format&fit=crop'),
    ('Jimbaran Limestone Massing Study', 'https://images.unsplash.com/photo-1780499979047-a5223db9985d?fm=jpg&q=80&w=2000&auto=format&fit=crop')
) as g(nama_portofolio, url)
  on g.nama_portofolio = p.nama_portofolio;
