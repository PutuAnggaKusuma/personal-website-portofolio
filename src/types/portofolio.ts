export interface Portofolio {
  id: number;
  nama_portofolio: string;
  deskripsi_portofolio: string;
  tahun_bangunan: string;
  tipe_bangunan: string;
  luas_bangunan: string;
  lokasi_bangunan: string;
  kategori_bangunan: string;
  foto_bangunan: string;
  created_at: string;
  updated_at: string;
}

export interface PortofolioMedia {
  id: number;
  id_portofolios: number;
  media: string;
  created_at: string;
}

export interface PortofolioWithMedias extends Portofolio {
  portofolio_medias: PortofolioMedia[];
}

export const KATEGORI_OPTIONS = [
  { value: "architecture", label: "Architecture" },
  { value: "interior-design", label: "Interior Design" },
  { value: "landscape", label: "Landscape" },
  { value: "product", label: "Product" },
  { value: "sketch", label: "Sketch" },
] as const;

export type KategoriValue = (typeof KATEGORI_OPTIONS)[number]["value"];

export const TYPOLOGY_OPTIONS_BY_CATEGORY: Record<KategoriValue, string[]> = {
  architecture: [
    "Private Residence",
    "House",
    "Villa & Retreat",
    "Apartment & Housing",
    "Office & Workspace",
    "Commercial & Retail",
    "Hospitality & Resort",
    "Cafe & Restaurant",
    "Wellness & Pavilion",
    "Cultural & Public Space",
    "Educational",
    "Mixed-Use",
  ],
  "interior-design": [
    "Residential Interior",
    "Villa Interior",
    "Apartment Interior",
    "Hospitality Interior",
    "Cafe & Restaurant Interior",
    "Office & Coworking Interior",
    "Retail & Showroom Interior",
    "Wellness & Spa Interior",
  ],
  landscape: [
    "Residential Garden",
    "Courtyard & Poolscape",
    "Resort Landscape",
    "Park & Public Plaza",
    "Masterplan & Site Planning",
  ],
  product: [
    "Seating & Chair",
    "Table & Desk",
    "Lighting & Fixture",
    "Cabinetry & Joinery",
    "Architectural Hardware",
    "Outdoor & Garden Object",
    "Modular Element",
    "Bespoke Object & Sculpture",
  ],
  sketch: [
    "Concept Sketch",
    "Site & Massing Study",
    "Perspective Illustration",
    "Section & Axonometric Diagram",
    "Facade & Detail Study",
    "Interior Mood Sketch",
    "Competition Study",
  ],
};

export interface CategoryFieldMapping {
  admin: {
    tipeLabel: string;
    tipePlaceholder: string;
    namaLabel: string;
    namaPlaceholder: string;
    tahunLabel: string;
    tahunPlaceholder: string;
    luasLabel: string;
    luasPlaceholder: string;
    lokasiLabel: string;
    lokasiPlaceholder: string;
    deskripsiLabel: string;
    deskripsiPlaceholder: string;
  };
  publicLabels: {
    year: string;
    size: string;
    type: string;
    location: string;
    category: string;
  };
}

const DEFAULT_FIELD_CONFIG: CategoryFieldMapping = {
  admin: {
    tipeLabel: "Tipologi / Jenis Karya",
    tipePlaceholder: "Pilih kategori terlebih dahulu...",
    namaLabel: "Nama Proyek / Karya",
    namaPlaceholder: "Masukkan nama proyek atau karya...",
    tahunLabel: "Tahun",
    tahunPlaceholder: "2026",
    luasLabel: "Ukuran / Dimensi / Skala",
    luasPlaceholder: "Contoh: 420 sqm",
    lokasiLabel: "Lokasi / Konteks",
    lokasiPlaceholder: "Contoh: Bali, Indonesia",
    deskripsiLabel: "Deskripsi Karya",
    deskripsiPlaceholder:
      "Ceritakan konsep, material, pendekatan ruang, dan detail karya...",
  },
  publicLabels: {
    year: "Year",
    size: "Area / Size",
    type: "Typology",
    location: "Location",
    category: "Discipline",
  },
};

export const CATEGORY_FIELD_CONFIG: Record<
  KategoriValue,
  CategoryFieldMapping
> = {
  architecture: {
    admin: {
      tipeLabel: "Tipologi Bangunan",
      tipePlaceholder: "Pilih tipologi bangunan...",
      namaLabel: "Nama Proyek Arsitektur",
      namaPlaceholder: "Uluwatu Cliff House",
      tahunLabel: "Tahun Selesai / Rancangan",
      tahunPlaceholder: "2026",
      luasLabel: "Luas Bangunan / Tapak",
      luasPlaceholder: "420 sqm",
      lokasiLabel: "Lokasi Proyek",
      lokasiPlaceholder: "Uluwatu, Bali",
      deskripsiLabel: "Deskripsi Konsep Arsitektur",
      deskripsiPlaceholder:
        "Ceritakan konteks tapak, massa bangunan, sirkulasi udara/cahaya, dan material utama...",
    },
    publicLabels: {
      year: "Year",
      size: "Area / Size",
      type: "Typology",
      location: "Location",
      category: "Discipline",
    },
  },
  "interior-design": {
    admin: {
      tipeLabel: "Tipologi Ruang Interior",
      tipePlaceholder: "Pilih tipologi ruang...",
      namaLabel: "Nama Proyek Interior",
      namaPlaceholder: "Canggu Courtyard Interior",
      tahunLabel: "Tahun Pengerjaan",
      tahunPlaceholder: "2025",
      luasLabel: "Luas Ruang Interior",
      luasPlaceholder: "185 sqm",
      lokasiLabel: "Lokasi Proyek",
      lokasiPlaceholder: "Canggu, Bali",
      deskripsiLabel: "Deskripsi Konsep Interior",
      deskripsiPlaceholder:
        "Ceritakan tata ruang, pencahayaan, custom joinery, tekstur, dan palet material...",
    },
    publicLabels: {
      year: "Year",
      size: "Interior Area",
      type: "Space Type",
      location: "Location",
      category: "Discipline",
    },
  },
  landscape: {
    admin: {
      tipeLabel: "Tipologi Lanskap",
      tipePlaceholder: "Pilih tipologi lanskap...",
      namaLabel: "Nama Proyek Lanskap",
      namaPlaceholder: "Tabanan Courtyard Garden",
      tahunLabel: "Tahun Pengerjaan",
      tahunPlaceholder: "2026",
      luasLabel: "Luas Area Lanskap",
      luasPlaceholder: "650 sqm",
      lokasiLabel: "Lokasi Tapak",
      lokasiPlaceholder: "Tabanan, Bali",
      deskripsiLabel: "Deskripsi Konsep Lanskap",
      deskripsiPlaceholder:
        "Ceritakan vegetasi, kontur tapak, elemen air, dan transisi ruang luar-dalam...",
    },
    publicLabels: {
      year: "Year",
      size: "Site Area",
      type: "Landscape Type",
      location: "Location",
      category: "Discipline",
    },
  },
  product: {
    admin: {
      tipeLabel: "Kategori Produk / Objek",
      tipePlaceholder: "Pilih kategori produk...",
      namaLabel: "Nama Produk / Furnitur",
      namaPlaceholder: "Kencana Teak Lounge Chair",
      tahunLabel: "Tahun Rilis / Desain",
      tahunPlaceholder: "2025",
      luasLabel: "Dimensi & Material Utama",
      luasPlaceholder: "720 x 680 x 740 mm · Teak",
      lokasiLabel: "Klien / Edisi / Asal",
      lokasiPlaceholder: "Bespoke Edition, Bali",
      deskripsiLabel: "Deskripsi Desain Produk",
      deskripsiPlaceholder:
        "Ceritakan ergonomi, sambungan material, proses fabrikasi, dan finishing produk...",
    },
    publicLabels: {
      year: "Year",
      size: "Dimensions / Material",
      type: "Object Type",
      location: "Context / Origin",
      category: "Discipline",
    },
  },
  sketch: {
    admin: {
      tipeLabel: "Jenis Studi / Gambar",
      tipePlaceholder: "Pilih jenis sketsa / studi...",
      namaLabel: "Judul Karya / Studi",
      namaPlaceholder: "Canopy Light Study 01",
      tahunLabel: "Tahun Dibuat",
      tahunPlaceholder: "2025",
      luasLabel: "Media & Skala Gambar",
      luasPlaceholder: "Fineliner on Trace · 1:100",
      lokasiLabel: "Konteks / Tema Studi",
      lokasiPlaceholder: "Tropical Hillside Study",
      deskripsiLabel: "Catatan Studi & Eksplorasi",
      deskripsiPlaceholder:
        "Ceritakan gagasan spasial, studi proporsi, atau eksplorasi bentuk yang digali...",
    },
    publicLabels: {
      year: "Year",
      size: "Medium / Scale",
      type: "Study Type",
      location: "Site / Context",
      category: "Discipline",
    },
  },
};

export function getCategoryFieldConfig(category: string): CategoryFieldMapping {
  const normalized = category.trim().toLowerCase() as KategoriValue;
  return CATEGORY_FIELD_CONFIG[normalized] ?? DEFAULT_FIELD_CONFIG;
}

export function getTypologyOptions(category: string): string[] {
  const normalized = category.trim().toLowerCase() as KategoriValue;
  return TYPOLOGY_OPTIONS_BY_CATEGORY[normalized] ?? [];
}

export function formatKategoriLabel(value: string): string {
  const found = KATEGORI_OPTIONS.find(
    (item) => item.value.toLowerCase() === value.toLowerCase()
  );
  return found ? found.label : value;
}
