# Personal Website Portofolio (Next.js + Supabase)

Website portofolio arsitektur & desain (migrasi dari Laravel Blade ke Next.js App Router + Supabase).

## Setup Cepat

1. **Setup Supabase**
   - Buka Supabase Dashboard → **SQL Editor** → **New Query**.
   - Salin seluruh isi file `supabase-setup.sql` lalu klik **Run**.
   - Buka **Authentication → Users → Add user** untuk membuat akun admin (email & password).

2. **Environment Variables**
   - Salin `.env.example` menjadi `.env.local`:
     ```bash
     copy .env.example .env.local
     ```
   - Isi `NEXT_PUBLIC_SUPABASE_URL` (dari **Project Settings → Data API**) dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (dari **Project Settings → API Keys**).

3. **Jalankan Secara Lokal**
   ```bash
   npm install
   npm run dev
   ```
   - Halaman Publik: `http://localhost:3000`
   - Login & Dashboard Admin: `http://localhost:3000/login` dan `http://localhost:3000/admin`

4. **Push ke GitHub & Deploy ke Vercel**
   ```bash
   git add .
   git commit -m "Initial Next.js + Supabase migration"
   git push -u origin main
   ```
   - Import repository di Vercel, masukkan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` di **Environment Variables**, lalu klik **Deploy**.
