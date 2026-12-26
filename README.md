# Setia Digital — AI Workflow Automation Sample

Sample jual portofolio lokal nol modal untuk menunjukkan alur otomasi order yang aman.

## Fitur

- Intake order contoh dan validasi layanan, kanal, nilai, pesan, dan consent.
- Penolakan duplikat order ID.
- Antrean pemrosesan.
- Draft balasan otomatis.
- Human approval wajib sebelum kirim. Kirim sebelum approval ditolak kode.
- Kirim simulasi saja, retry terbatas, status gagal final sesudah batas retry.
- Audit log berurutan dengan hash SHA-256 tiap entri.
- Metrik antrean, approval, kirim simulasi, gagal, dan estimasi waktu hemat contoh.

## Jalankan

```bash
npm test
npm run demo
```

Buka `public/index.html` di browser untuk halaman demo statis. Folder `public/` bisa di-host ke GitHub Pages, Netlify, atau Cloudflare Pages tanpa build step.

## Disclosure dan batas

- Demo portofolio, bukan sistem produksi.
- Semua nama, order, nilai, dan metrik fiktif.
- Tidak memakai API key, data asli, WhatsApp, email, marketplace, atau payment flow.
- Tidak ada pesan nyata yang dikirim. `realMessagesSent` selalu 0.
- Estimasi waktu hemat memakai asumsi contoh manual 12 menit menjadi 3 menit per order, bukan klaim hasil pelanggan.
- Produksi nyata membutuhkan integrasi kanal resmi, database, autentikasi, access control, observability, backup, dan persetujuan pelanggan tertulis.
- Dibangun dengan bantuan AI, ditinjau sebagai sample Setia Digital.
---
Built AI-assisted, then reviewed and tested by Indra Setiawan, Setia Digital, Banyuwangi, Indonesia. Portfolio sample with fictional data only, not client work. 8 of 8 tests passed.
