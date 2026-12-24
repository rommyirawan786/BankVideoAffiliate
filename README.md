# Konten Manajemen (Android)

Aplikasi manajemen video Shopee affiliate.

## Download

- **Android (utama) — versi terbaru:** [Download kontenmanajemen.apk](https://github.com/rommyirawan786/BankVideoAffiliate/releases/latest/download/kontenmanajemen.apk) (selalu mengarah ke release terbaru; tiap push ke `main` otomatis membuat release APK baru)
- **Android — versi tetap v1.2.2:** [Download kontenmanajemen.apk v1.2.2]([https://github.com/rommyirawan786/BankVideoAffiliate/releases/download/v1.2.1/kontenmanajemen.apk](https://github.com/rommyirawan786/BankVideoAffiliate/releases/download/v1.2.2/kontenmanajemen.apk)
- **Windows — v1.2.1:** [Download BankVideoAffiliate.exe](https://github.com/rommyirawan786/BankVideoAffiliate/releases/download/v1.2.1/BankVideoAffiliate.exe) — klik dua kali EXE, browser terbuka ke http://localhost:3000, jendela hitam dibiarkan terbuka selama aplikasi dipakai.
- Semua versi: [halaman release terbaru](https://github.com/rommyirawan786/BankVideoAffiliate/releases/latest)

## Fitur
- Galeri video 2 kolom, filter kategori dan status, pencarian
- Caption dan hashtag per video, tombol Salin (caption, hashtag, link, atau semuanya)
- Tanggal dan jam upload, hitung mundur, penanda Terlambat
- Notifikasi X jam sebelum tayang + saat waktu tayang, hanya untuk status Siap tayang
- Status: Siap tayang / Sudah diupload (pengingat otomatis mati saat Sudah diupload)
- Data tersimpan di HP, bisa ekspor/impor cadangan

## Cara build APK (tanpa Android Studio)
1. Buat repo baru di GitHub, upload seluruh isi folder ini.
2. Buka tab Actions, jalankan workflow "Build APK" (otomatis jalan saat push ke main).
3. Selesai, unduh artifact `kontenmanajemen` (`kontenmanajemen.zip`), ekstrak, install `kontenmanajemen.apk`.

Setiap update: naikkan `version` di `package.json` (mis. 1.0.1), versi APK ikut berubah.

## Catatan
- Izinkan notifikasi saat pertama dibuka. Di Pengaturan ada tombol "Alarm tepat waktu" (Android 12 ke atas) dan "Tes notifikasi".
- Matikan penghemat baterai untuk aplikasi ini jika notifikasi telat di HP tertentu (Xiaomi, Oppo, Vivo).
