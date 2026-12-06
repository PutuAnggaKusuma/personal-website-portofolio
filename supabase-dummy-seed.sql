grant usage on schema public to anon, authenticated;
grant select on table public.portofolios, public.portofolio_medias to anon, authenticated;
grant insert, update, delete on table public.portofolios, public.portofolio_medias to authenticated;
grant usage, select on all sequences in schema public to authenticated;

with inserted_project as (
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
  values (
    'Uluwatu Cliff House',
    'Set along a limestone ridge overlooking the Indian Ocean, Uluwatu Cliff House pairs cantilevered board-formed concrete slabs with warm teak louvers to filter harsh coastal glare and draw steady sea breezes across the living pavilion.

The spatial sequence moves from a shaded arrival courtyard into an open double-height living gallery, connecting interior dining spaces with a reflecting court and cantilevered deck. Local limestone plinths anchor the structure naturally into the contoured terrain.',
    '2026',
    'Private Residence',
    '420 sqm',
    'Uluwatu, Bali',
    'architecture',
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?fm=jpg&q=80&w=2000&auto=format&fit=crop'
  )
  returning id
)
insert into public.portofolio_medias (id_portofolios, media)
select
  inserted_project.id,
  gallery.url
from inserted_project
cross join (
  values
    ('https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?fm=jpg&q=80&w=1800&auto=format&fit=crop'),
    ('https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?fm=jpg&q=80&w=1800&auto=format&fit=crop'),
    ('https://images.unsplash.com/photo-1600585154526-990dced4db0d?fm=jpg&q=80&w=1800&auto=format&fit=crop'),
    ('https://images.unsplash.com/photo-1600607687644-c7171b42498f?fm=jpg&q=80&w=1800&auto=format&fit=crop')
) as gallery(url);
