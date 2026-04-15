# Absensi Regu Jaga — Lapas Kelas 2A Banda Aceh

PWA absensi dan pencatatan lembur regu jaga. Stack: React + Vite + Vite PWA Plugin. Backend: Google Sheets (gratis, tanpa server).

---

## Struktur Proyek

```
absensi-lapas/
├── src/
│   ├── lib/sheets.js          ← semua logika Google Sheets API
│   ├── pages/
│   │   ├── Login.jsx
│   │   └── Dashboard.jsx
│   ├── components/
│   │   ├── TabAbsensi.jsx     ← input absensi harian
│   │   ├── TabLembur.jsx      ← hitung & simpan lembur
│   │   ├── TabRekap.jsx       ← rekap bulanan
│   │   ├── TabAnggota.jsx     ← kelola data anggota
│   │   └── TabPengaturan.jsx  ← konfigurasi koneksi
│   ├── App.jsx
│   └── main.jsx
├── apps-script/
│   └── Code.gs                ← paste ke Google Apps Script
├── public/
│   └── favicon.svg
├── index.html
├── vite.config.js
└── package.json
```

---

## Setup: Google Spreadsheet

1. Buat Google Spreadsheet baru di drive.google.com
2. Beri nama sheet (tab) di bawah:
   - `Anggota`
   - `Absensi`
   - `Lembur`
3. Catat **Spreadsheet ID** dari URL:
   `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_DISINI/edit`

---

## Setup: Google Cloud API Key (untuk READ)

1. Buka https://console.cloud.google.com
2. Buat project baru atau gunakan yang ada
3. APIs & Services → Enable APIs → cari **Google Sheets API** → Enable
4. Credentials → Create Credentials → **API Key**
5. (Opsional tapi direkomendasikan) Restrict key: hanya izinkan Google Sheets API
6. Catat API Key

---

## Setup: Google Apps Script (untuk WRITE)

1. Buka spreadsheet → **Extensions** → **Apps Script**
2. Hapus semua kode yang ada
3. Paste seluruh isi file `apps-script/Code.gs`
4. Klik Save (Ctrl+S)
5. Klik **Deploy** → **New deployment**
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Klik Deploy → izinkan akses → copy **Web App URL**

> ⚠️ Setiap kali mengubah kode Apps Script, buat deployment BARU (bukan edit yang lama).

---

## Deploy ke Vercel

### Cara 1 — Via GitHub (direkomendasikan)

```bash
# 1. Push ke GitHub
git init
git add .
git commit -m "init"
git remote add origin https://github.com/USERNAME/absensi-lapas.git
git push -u origin main

# 2. Buka vercel.com → Import Project → pilih repo
# 3. Framework: Vite (auto-detect)
# 4. Deploy
```

### Cara 2 — Via Vercel CLI

```bash
npm install -g vercel
npm install
npm run build
vercel --prod
```

---

## Konfigurasi Aplikasi (setelah deploy)

1. Buka URL aplikasi yang sudah di-deploy
2. Login dengan password default: `admin123`
3. Buka tab **Atur** (ikon ⚙)
4. Isi:
   - **Spreadsheet ID** → dari langkah setup Sheets
   - **API Key** → dari Google Cloud Console
   - **URL Apps Script** → dari langkah deploy Apps Script
   - **Password Admin** → ganti dari default
5. Klik **Simpan Semua Konfigurasi**
6. Klik **Test Koneksi** → pastikan sukses
7. Klik **Init Header Sheet** → buat header di semua tab

---

## Install sebagai PWA

### Android (Chrome)
- Buka URL di Chrome
- Tap menu titik tiga → **Add to Home Screen**

### iOS (Safari)
- Buka URL di Safari
- Tap ikon Share → **Add to Home Screen**

---

## Format Import Excel (Tab Anggota)

Kolom urutan (baris pertama = header, akan di-skip):

| Kolom A | Kolom B      | Kolom C | Kolom D  | Kolom E         |
|---------|-------------|---------|---------|-----------------|
| NIP     | Nama Lengkap | Regu    | Jabatan | Tarif Lembur/Jam |

Contoh:
```
NIP          | Nama          | Regu   | Jabatan | Tarif
19850101001  | Budi Santoso  | Regu A | Sipir   | 15000
19870305002  | Ahmad Yusuf   | Regu A | Sipir   | 15000
```

---

## Catatan Penting

- Data tersimpan di Google Sheets, bisa diakses langsung dari spreadsheet
- API Key hanya untuk membaca data (aman di-expose di frontend)
- Apps Script yang handle penulisan — tidak perlu backend/server
- Semua gratis: Vercel free tier + Google Sheets + Apps Script
- Password admin disimpan di localStorage browser — untuk keamanan lebih, pertimbangkan upgrade ke Supabase auth

---

## Troubleshooting

| Masalah | Solusi |
|---------|--------|
| "Konfigurasi belum diisi" | Isi Sheet ID dan API Key di tab Pengaturan |
| "Gagal membaca sheet" | Pastikan spreadsheet bisa diakses publik (Share → Anyone with link can view) |
| Data tidak tersimpan ke sheet | Cek URL Apps Script sudah benar, coba deploy ulang |
| PWA tidak bisa di-install | Harus diakses via HTTPS (Vercel sudah HTTPS otomatis) |
