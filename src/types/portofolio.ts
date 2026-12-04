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
  { value: "product", label: "Product" },
  { value: "sketch", label: "Sketch" },
  { value: "interior-design", label: "Interior Design" },
] as const;

export function formatKategoriLabel(value: string): string {
  const found = KATEGORI_OPTIONS.find(
    (item) => item.value.toLowerCase() === value.toLowerCase()
  );
  return found ? found.label : value;
}
