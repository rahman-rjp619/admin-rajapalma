# RJP HR Console
Static site (tanpa build). Upload seluruh isi folder ke GitHub Pages / Netlify / hosting statis.
- `js/config.js` → URL backend Apps Script (GAS_URL)
- `js/core.js` → API, sesi, router, komponen UI, grafik SVG
- `js/modules.js` → modul: Beranda, Absensi, Karyawan, Lembur, Rekapan, Persetujuan, Akun
- `js/nav.js` → susunan menu: Beranda, Karyawan, Absensi & Gaji, Akun & Akses (submenu berupa tab, hash `#induk/sub`)
- `js/modules2.js` → Tambah/edit karyawan, Kalender libur, Tarif, Penugasan, Hak akses, Statistik
- `css/style.css` → tema terminal (gelap/terang)
Pastikan Web App Apps Script di-deploy dengan akses "Anyone".

Palet warna: matrix, dracula, amber, nord (tombol ◧ di header; tema gelap/terang lewat ◐). Variabel warna ada di `css/style.css` (bagian bawah).

## Revisi UI mobile & terminal
- Layout responsif untuk ponsel: navigasi geser horizontal, KPI dua kolom, modal bottom-sheet, dan tabel geser.
- Overlay request bergaya terminal menampilkan aksi API dan animasi transfer data.
- Font monospace menggunakan fallback sistem; tidak membutuhkan CDN.
- Detail temuan dan roadmap ada di `AUDIT.md`.

Deploy: unggah ulang seluruh isi folder `rjp-hr-console` ke hosting statis. URL GAS di `js/config.js` dan nama aksi API tetap dipertahankan.

## Modul lanjutan
- `js/modules3.js` menambahkan Payroll Control Center (validasi dasar preview, snapshot history/detail, ekspor CSV) dan HR Analytics (absensi, headcount, lembur, approval, estimasi payroll).
- Modul memakai endpoint yang sudah ada pada daftar `RUTE_` Code.gs. Tidak ada perubahan backend pada paket ini.
- Pemeriksaan payroll frontend tidak sama dengan validasi server-side atau payroll lock. Lakukan verifikasi akhir dengan data uji sebelum operasional.
