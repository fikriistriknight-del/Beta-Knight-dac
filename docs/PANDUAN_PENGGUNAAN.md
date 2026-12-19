# Panduan penggunaan — Knight-DAC AI Hybrid v0.6.0
Semua fitur AI ada di tab **AI** pada PWA (Chrome/Edge desktop, atau Chrome Android + OTG). Status: belum diuji di browser/hardware nyata.

## Prinsip
- Musik, DSP, dan EQ manual tidak bergantung pada AI, HP, atau internet. Cabut HP: DAC jalan terus dengan pengaturan terakhir.
- AI hanya mengisi **pratinjau**. EQ berubah setelah **APPLY EQ**, dan firmware menolak nilai tidak valid.
- **Bit-Perfect aktif** = EQ/crossfeed dari AI ditolak ("EQ belum dapat diterapkan"). Bit-Perfect tidak pernah diubah otomatis.

## Alur singkat
1. Sambungkan perangkat (tombol sambung). Tab AI menampilkan status perangkat, link AI, internet, Cloud AI.
2. **Audio Analyzer**: ON (default OFF), pilih interval 100/200/250 ms. Hasil = karakter musik, **bukan** respons IEM.
3. **Profil IEM**: isi nama, IEM, preferensi bass/mid/treble, preamp, target CUSTOM. Koreksi IEM hanya bila Anda memberi data pengukuran yang lolos pemeriksaan dan mencentang konfirmasi. HITUNG -> pratinjau.
4. **EQ AI**: atur pratinjau, Adaptation Strength, **APPLY EQ**; **KEMBALIKAN** / **RESET** tersedia.
5. **Auto EQ**: mode STATIC / ADAPTIVE / HYBRID, update 500–1000 ms, perubahan bertahap. Berhenti sendiri bila EQ diubah manual, 3 kali gagal, atau Manual Override aktif.
6. **AI Assistant**: isi alamat backend -> PERIKSA KONEKSI -> ketik instruksi ("buat bass lebih dalam"). Hasil = rekomendasi di pratinjau. CEK CLIPPING / KONDISI DSP dibaca lokal (bukan AI).
7. Offline/backend mati: status OFFLINE/ERROR, tidak ada rekomendasi baru; yang lain tetap jalan.

## Pasang backend Cloud AI
Lihat `docs/CLOUD_AI.md` (Node >= 18, `backend/.env.example` -> `.env`, isi `ANTHROPIC_API_KEY` dan `ALLOWED_ORIGIN`, jalankan di belakang HTTPS). Jangan taruh kunci di firmware/PWA/repo.

## Build & flash
`pio run -e pico` -> `.pio/build/pico/firmware.uf2`; tahan BOOTSEL, colok USB, salin UF2 ke drive `RPI-RP2`. Preset lama dimigrasi otomatis dari Flash v3/v4/v5 ke v6.

## Protokol USB
Lihat `docs/ARSITEKTUR_DAN_PROTOKOL_AI.md` (frame `AI:<hex>`, CRC16, ACK/NACK, seq; protokol baris lama tetap kompatibel).
