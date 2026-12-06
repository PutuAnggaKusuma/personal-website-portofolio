import Link from "next/link";
import { redirect } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";
import { createClient } from "@/lib/supabase/server";
import type { PortofolioWithMedias } from "@/types/portofolio";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
        <div className="max-w-lg rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-semibold text-neutral-900">
            Supabase Belum Dikonfigurasi
          </h1>
          <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
            Salin <code>.env.example</code> menjadi <code>.env.local</code>{" "}
            lalu isi <code>NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
            <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> dari dashboard
            Supabase Anda.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-lg bg-black px-4 py-2 text-sm text-white"
          >
            Kembali ke Home
          </Link>
        </div>
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("portofolios")
    .select("*, portofolio_medias(*)")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .order("id", { referencedTable: "portofolio_medias", ascending: true });

  const initialProjects = (data ?? []) as PortofolioWithMedias[];

  return (
    <AdminDashboard
      initialProjects={initialProjects}
      userEmail={user.email ?? "Admin"}
      initialError={error ? `Gagal memuat portofolio: ${error.message}` : null}
    />
  );
}
