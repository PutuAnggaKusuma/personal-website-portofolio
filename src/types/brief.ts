export type BriefProjectType = "komersial" | "residensial";
export type BriefDeliveryMethod = "whatsapp" | "gmail" | "both";
export type BriefEmailStatus = "sent" | "skipped" | "failed";

export interface ProjectBriefInput {
  jenis_proyek: BriefProjectType;
  nama: string;
  alamat: string;
  telepon: string;
  email: string;
  lokasi_proyek: string;
  luas_lahan: string;
  ukuran_lahan: string;
  anggaran: string;
  kapasitas_pengelola: string;
  kapasitas_non_pengelola: string;
  gaya_arsitektur: string;
  kebutuhan_ruang: string;
  fasilitas: string;
  target_market: string;
  branding_bangunan: string;
  kisaran_harga: string;
  nilai_desain: string;
  aspek_khusus: string;
  referensi_proyek: string;
  catatan_khusus: string;
  signature_data_url: string;
  tujuan_kirim: BriefDeliveryMethod;
}

export interface ProjectBriefRecord extends ProjectBriefInput {
  id: number;
  reference_code: string;
  access_token: string;
  email_status: BriefEmailStatus;
  created_at: string;
}

export type BriefFieldErrors = Partial<Record<keyof ProjectBriefInput, string>>;
