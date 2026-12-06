"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import WikanMark from "@/components/WikanMark";
import { createClient } from "@/lib/supabase/client";

const LOGIN_BACKDROP_IMAGE =
  "https://images.unsplash.com/photo-1786867652327-6305360167d7?fm=jpg&q=80&w=2000&auto=format&fit=crop";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Masukkan alamat email yang valid.");
      return;
    }

    if (!password) {
      setError("Password wajib diisi.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal login. Periksa konfigurasi."
      );
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[#111111] px-5 py-12">
      <img
        src={LOGIN_BACKDROP_IMAGE}
        alt=""
        fetchPriority="high"
        loading="eager"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(17,17,17,0.52) 0%, rgba(17,17,17,0.74) 100%)",
        }}
      />

      <div className="relative z-10 w-full max-w-md border border-[#111111] bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.45)] sm:p-10">
        <div
          aria-hidden="true"
          className="absolute -top-[3px] left-0 h-[6px] w-[6px] bg-[#8F4A2E]"
        />
        <div
          aria-hidden="true"
          className="absolute -top-[3px] right-0 h-[6px] w-[6px] bg-[#8F4A2E]"
        />

        <div className="mb-8 flex items-start justify-between gap-4 border-b border-[#E5E3DE] pb-6">
          <div>
            <div className="mb-4 flex items-center gap-2.5">
              <WikanMark tone="dark" size={26} />
              <span className="text-[11px] font-medium tracking-[0.14em] text-[#595959] uppercase">
                Wikan Architecture
              </span>
            </div>
            <h1 className="text-2xl font-normal tracking-[-0.02em] text-[#111111]">
              Admin Login
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#595959]">
              Masuk untuk mengelola portofolio dan galeri proyek.
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center text-[11px] font-medium tracking-[0.1em] text-[#111111] uppercase underline underline-offset-4 hover:text-[#8F4A2E]"
          >
            Lihat Web
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 border border-[#8F4A2E] bg-[#FDF6F3] px-4 py-3 text-sm text-[#7A2E14]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-[11px] font-medium tracking-[0.1em] text-[#595959] uppercase"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="min-h-[44px] w-full border border-[#D9D7D2] bg-white px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#666666] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/12"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-[11px] font-medium tracking-[0.1em] text-[#595959] uppercase"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password"
              className="min-h-[44px] w-full border border-[#D9D7D2] bg-white px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#666666] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/12"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] w-full bg-[#111111] px-4 py-3 text-xs font-medium tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#8F4A2E] disabled:opacity-50"
          >
            {loading ? "Memproses..." : "Masuk ke Dashboard"}
          </button>
        </form>
      </div>
    </main>
  );
}
