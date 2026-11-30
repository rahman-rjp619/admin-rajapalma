# Audit & roadmap — RJP HR Console

## Ruang lingkup
Audit ini membandingkan frontend statis (`index.html`, `css/style.css`, `js/*.js`) dengan kontrak aksi yang terlihat pada `Code.gs` yang diberikan (487 baris). Backend Apps Script tidak diubah. Pemeriksaan ini tidak dapat membuktikan perilaku fungsi backend yang implementasinya tidak disertakan.

## Modul yang sudah terwakili di console
- Beranda: ringkasan absensi 14 hari, komposisi hari ini, approval menunggu, status server.
- Karyawan: daftar, pencarian, detail, data pribadi terbatas, tambah/edit/hapus.
- Absensi: filter tanggal, pencarian, status, input manual, edit/hapus.
- Lembur: ringkasan jam per orang dan peringkat.
- Rekapan gaji: preview dan simpan snapshot.
- Persetujuan: daftar berdasarkan status, setujui/tolak dengan catatan.
- Kalender kerja: libur dan off produksi.
- Tarif: global dan khusus divisi/karyawan.
- Penugasan: CRUD tenaga penugasan.
- Akun: daftar, reset password, aktif/nonaktif.
- Hak akses: izin per menu dan cakupan data.
- Statistik: ringkasan dan riwayat sesi.

## Temuan prioritas

### P0 — integritas penggajian dan data
1. Belum terlihat alur "tutup periode" / lock payroll yang mencegah perubahan sumber setelah snapshot disahkan.
2. Preview rekap belum menampilkan indikator kelengkapan data (absensi kosong, fingerprint belum cocok, tarif tidak ditemukan, lembur anomali) sebelum snapshot.
3. Belum terlihat pembatalan/rollback snapshot yang terkontrol atau versi revisi yang saling tertaut.
4. Proses simpan kalender rentang tanggal menjalankan permintaan satu per satu; bila gagal di tengah, rentang bisa tersimpan sebagian. Perlu operasi batch/kompensasi backend.
5. Impor lembur/absensi perlu laporan validasi per baris, deduplikasi, serta ringkasan sukses/gagal yang dapat diunduh.

### P1 — alur operasional HR
1. Tambahkan ekspor CSV/XLSX dan cetak PDF untuk daftar karyawan, absensi, lembur, dan rekap.
2. Tambahkan rekonsiliasi fingerprint: cocok otomatis, kandidat ambigu, tidak cocok, dan override manual dengan alasan.
3. Tambahkan laporan tren keterlambatan, alpa, izin/sakit, lembur per divisi, dan biaya lembur.
4. Tambahkan pusat notifikasi untuk pengajuan baru, approval tertunda, impor gagal, dan periode payroll belum diproses.
5. Tambahkan pencarian lintas modul serta filter tersimpan.
6. Tambahkan arsip/nonaktifkan karyawan sebagai alternatif hapus permanen, dengan kebijakan retensi histori.

### P1 — keamanan dan audit
1. Backend harus memeriksa peran, kepemilikan, cakupan divisi, dan hak menu pada setiap aksi; menyembunyikan menu frontend saja tidak cukup.
2. Tinjau endpoint berperan `semua`, khususnya data payroll, absensi, profil, dan modul karyawan. Pastikan hasil selalu dibatasi ke identitas pemilik kecuali akses admin yang eksplisit.
3. Terapkan audit trail untuk perubahan tarif, payroll, absensi, hak akses, akun, dan data pribadi: aktor, waktu, nilai sebelum/sesudah, alasan, correlation ID.
4. Terapkan validasi server-side untuk tanggal, nominal non-negatif, format nomor absen, batas ukuran lampiran, dan duplikasi.
5. Pastikan semua operasi multi-langkah menggunakan LockService dan idempotency key bila sesuai.
6. Kode akses admin dan password sementara tidak boleh masuk log atau pesan diagnostik. Pertimbangkan rotasi token, pembatasan sesi, dan kebijakan password.
7. `XFrameOptionsMode.ALLOWALL` memperluas kemungkinan embedding; gunakan hanya bila memang diperlukan dan lengkapi mitigasi clickjacking yang sesuai dengan arsitektur GAS.

### P2 — pengalaman admin
1. Tambahkan pagination server-side; beberapa daftar hanya menampilkan 200/300 baris pertama.
2. Tambahkan sorting kolom dan filter divisi/status pada semua tabel utama.
3. Tambahkan konfirmasi untuk aksi destruktif dengan ringkasan dampak.
4. Tambahkan empty state, error state dengan tombol coba lagi, serta status koneksi yang jelas.
5. Statistik saat ini fokus ke sesi portal; perlu metrik operasional HR dan kesehatan pipeline data.

## Catatan khusus Code.gs yang diberikan
- `karyawanApprovalSaya` tercantum di `RUTE_` (baris 55), meskipun komentar di dekat implementasinya menyatakan fungsi belum dipasang di `RUTE_`. Komentar tersebut sudah usang/kontradiktif.
- `cekKesehatan()` hanya memeriksa keberadaan tab yang tercantum di `APP.TAB` dan beberapa Script Properties; belum memeriksa header, izin Drive, trigger, kuota, ukuran sheet, atau konsistensi relasi.
- `setupAwal()` membuat tab bila belum ada, tetapi `buatTab_()` tidak memigrasikan header tab lama. Perubahan skema perlu migrasi eksplisit dan terversi.
- `doGet()` memilih file berdasarkan parameter `portal`; nilai selain `admin` jatuh ke portal karyawan. Pertimbangkan validasi parameter agar typo tidak diam-diam membuka portal berbeda.
- `doPost()` memeriksa panjang payload, membersihkan parameter, memvalidasi aksi dan peran. Namun keamanan data tetap bergantung pada validasi kepemilikan dan cakupan di setiap handler.
- `ringkasanLogTerpisah_()` membaca seluruh data log; pada sheet besar, gunakan pembacaan terbatas/indeks atau ringkasan berkala.
- `divisiGabung_()` menggabungkan beberapa sumber dan mengabaikan error sumber tertentu; perlu indikator sumber gagal agar divisi tidak hilang diam-diam.
- `APP.ZONA` didefinisikan sebagai `Asia/Jakarta`; pastikan Spreadsheet timezone dan Apps Script project timezone konsisten, terutama saat menghitung periode.
- Rute backend lembur, rekap, tarif, kalender, fingerprint, dan portal karyawan tersedia di cuplikan, tetapi detail validasi/otorisasi internalnya tidak dapat dinilai hanya dari daftar rute.

## Perubahan UI pada revisi ini
- Header dan navigasi mobile dibuat lebih mudah dijangkau; navigasi menjadi strip horizontal yang dapat digeser.
- Kartu KPI dan formulir menyesuaikan lebar layar, input ponsel memakai ukuran font 16px agar tidak memicu auto-zoom.
- Modal berubah menjadi bottom sheet pada layar kecil.
- Tabel tetap dapat digeser horizontal tanpa merusak layout halaman.
- Font terminal diperkuat dengan fallback monospace sistem (tanpa ketergantungan CDN).
- Permintaan API menampilkan overlay transfer terminal dengan nama aksi, animasi unduh, dan jumlah request aktif.
- Placeholder pemuatan modul memakai indikator terminal.
- Kontrak API, nama aksi, dan URL GAS tidak diubah.

## Rencana implementasi lanjutan
Urutan yang disarankan: (1) validasi dan lock payroll, (2) rekonsiliasi fingerprint dan impor, (3) audit trail dan kontrol akses server-side, (4) ekspor dan laporan, (5) notifikasi dan pencarian global, (6) pagination dan optimasi performa.

## Implementasi lanjutan — Payroll Control Center & HR Analytics

### Payroll Control Center
- Preview payroll dengan ringkasan karyawan, gaji pokok, lembur, dan estimasi total.
- Pemeriksaan dasar identitas kosong, duplikasi identitas, nominal tidak valid/negatif, dan ketidaksesuaian total.
- Peringatan ditampilkan sebelum snapshot disimpan; keputusan akhir tetap memerlukan konfirmasi admin.
- Ekspor hasil preview ke CSV.
- Tab riwayat snapshot menggunakan endpoint `portalRekapanRiwayatList` dan detail menggunakan `portalRekapanRiwayatDetail` bila respons menyediakan ID yang dikenali.
- Tidak menambahkan fitur lock/tutup periode atau rollback karena endpoint tersebut belum tersedia dalam daftar `RUTE_` yang diberikan.

### HR Analytics
- Analitik periode: headcount aktif, komposisi status absensi, jam lembur, antrean approval, estimasi payroll, dan distribusi karyawan per divisi.
- Daftar pekerja dengan jam lembur tertinggi.
- Filter divisi dan ekspor CSV.
- Menggunakan endpoint absensi, lembur, karyawan, preview payroll, divisi, dan approval yang sudah terdaftar.

### Batasan validasi
- Pemeriksaan payroll di frontend adalah pemeriksaan dasar terhadap data preview, bukan pengganti validasi payroll server-side.
- Tidak mengklaim kelengkapan fingerprint/absensi, keterlambatan, maupun kehadiran berdasarkan hari kerja karena indikator jadwal dan hasil rekonsiliasi tidak tersedia pada kontrak yang dapat diperiksa.
- Riwayat/detail snapshot menyesuaikan field yang dikembalikan backend. Tidak ada penghapusan snapshot dari UI karena skema identitas dan dampak endpoint hapus belum dapat diverifikasi.
- Backend `Code.gs` tidak diubah. Lock payroll, audit trail perubahan payroll, rollback, dan validasi sumber harus diimplementasikan serta diuji di Apps Script sebelum digunakan sebagai kontrol finansial resmi.
