## 0.6.0 — Knight-DAC AI Hybrid (Fase 10: dokumentasi & rilis)
- Versi: `FW_VERSION` 0.6.0 (satu-satunya perubahan firmware di fase ini), cache `sw.js` v0.6.0, CI memberi nama artefak `knight-dac-v0.6.0.uf2`. **UF2 tidak dibangun di sesi ini** (diminta); build terakhir yang sukses = Fase 9.
- Dokumen baru `docs/PANDUAN_PENGGUNAAN.md`; README diperbarui. Tidak ada fitur lama dihapus.
- Ringkasan Fase 1–9: AI protocol (`ai_proto.h`), EQ Batch (`eq_batch.h`), Analyzer (`analyzer.h`), AI Center/Profil IEM/Assistant/Auto EQ (PWA), backend Cloud AI (`backend/server.js`), tes migrasi Flash.
- Bug ditemukan & diperbaiki selama pengembangan: sesi seq tak bisa sinkron setelah reconnect (SYNC); saran headroom membaca `state.pre` (0,1 dB) sebagai dB; satu pernyataan tes `|| true` selalu lolos. Perbaikan v0.5.8: lihat bagian di bawah.
- Tes: 900/900 host lolos (dijalankan ulang di fase ini). **BELUM DIUJI DI HARDWARE** (daftar di `docs/FASE9_HASIL_PENGUJIAN.md`). Indikator OLED AI belum dibuat.

## 0.6.0-dev-fase9
- Tes host baru `test_flash_migrate` (migrasi Flash v3/v4/v5 -> v6, CRC rusak, EEPROM kosong, round-trip). Stub `tests/stubs/EEPROM.h`.
- `run_tests.sh` ikut menjalankan tes baru. Firmware tidak berubah (build sukses, UF2 dihasilkan).
- Laporan: `docs/FASE9_HASIL_PENGUJIAN.md`.

# Changelog

## Dev — Fase 8: Auto EQ (Music Adaptive EQ)
- `adaptive_eq.js` + kartu AUTO EQ: STATIC/ADAPTIVE/HYBRID, Adaptation Strength, interval 500–1000 ms, langkah <= 0,5 dB, deadband, MODERATE dari kebijakan, tanpa Auto EQ saat Bit-Perfect, Manual Override, berhenti sendiri bila EQ diubah manual/3 gagal/galat, KEMBALIKAN EQ SEBELUMNYA. `ai_center.js`: `runCmd` diekspos. Firmware tidak berubah.
- Tes baru 50 (+ uji mutasi). Seluruh suite: 417 C++ + 449 JS... lihat README. BELUM diuji hardware/browser/pendengaran. Fase 9–10 belum.

## Dev — Fase 7: Cloud AI Assistant
- `backend/server.js` (perantara; kunci hanya dari env; validasi ketat permintaan & keluaran model; CORS; batas laju; timeout), `assistant.js` (klien PWA: status cloud hanya setelah /health nyata, konteks minimum, validasi ulang respons, rekomendasi hanya mengisi pratinjau), kartu AI ASSISTANT, pembacaan LOKAL (clipping, kondisi DSP). `ai_center.js`: `setCloud()`; status cloud tidak lagi "BELUM TERSEDIA". `iem_profile.js`: `getActivePrefs()`.
- Tes baru: 73 + 53 (upstream tiruan); tes harness diberi pengaman "promise menggantung = gagal". Firmware tidak berubah. BELUM diuji dengan API nyata/browser/hardware. Fase 8–10 belum.

## Dev (setelah Fase 5) — Fase 6: Profil IEM & Target Custom (PWA)
- `iem_profile.js` + kartu "PROFIL IEM & TARGET CUSTOM" di tab AI: profil (nama, IEM, bass/mid/treble, preamp, target custom, pengukuran IEM + konfirmasi), CRUD, ekspor/impor JSON, penyimpanan localStorage berversi + CRC32. Koreksi IEM hanya dengan data yang lolos pemeriksaan & dikonfirmasi; target hanya CUSTOM; kebijakan MODERATE dengan penskalaan seragam; preamp hanya saran + tombol terpisah. Detail: docs/ARSITEKTUR_DAN_PROTOKOL_AI.md.
- `ai_center.js`: `setProposal()`, `applyPreamp()`, `getPolicy()`. **Bug Fase 5 diperbaiki**: saran headroom membaca `state.pre` (0,1 dB) sebagai dB. **Bug tes diperbaiki**: satu pernyataan tes (`|| true`) di `test_ai_ui.js` selalu lolos; dihapus.
- Firmware TIDAK berubah di Fase 6. Firmware Fase 5 (SYNC di `serial_ctrl.h`) kini berhasil dibangun (PlatformIO; sandbox; pustaka Adafruit dari GitHub, shim scons dari PyPI).
- Tes: 417 host C++ + 273 JS (69 + 34 + 114 + 45 + 11) lolos. BELUM diuji di browser/hardware nyata. Fase 7–10 belum.

## Dev (setelah 0.5.8) — Fase 5: AI Center (PWA)
- `ai_center.js` + tab "AI" di `index.html`: klien protokol AI (SYNC/timeout/retry/ACK-NACK), status jujur, Audio Analyzer, EQ AI manual (pratinjau/Apply/Restore/Reset/Strength/Manual Override), panel Assistant (status saja). `sw.js` men-cache `ai_center.js`.
- Firmware: perintah AI baru `SYNC` (0x02) + `aipSyncSession` (perbaikan: sesi seq tidak bisa disinkronkan setelah reconnect PWA). Perubahan `serial_ctrl.h` BELUM dikompilasi di sesi ini.
- Tes: 417 host C++ (413 + 4 SYNC) + 104 JS (69 + 35) lolos. Belum diuji di browser/hardware nyata. Fase 6-10 belum.

## Dev (Fase 2/3/4) — AI Hybrid
- `ai_proto.h`: protokol AI berframe (CRC16, ACK/NACK, seq, duplikat) di atas protokol baris. `eq_batch.h` + perintah `EQBATCH`: EQ 10 band all-or-nothing, satu publish. Lihat docs/ARSITEKTUR_DAN_PROTOKOL_AI.md. - Fase 4: `analyzer.h` (analyzer integer ringan Core 1 + seqlock + governor Core 0), perintah AI `ANA_CFG`/`ANA_GET`.
- 413 tes host lolos, build sukses, belum diuji hardware. Fase 5–10 belum.

## 0.5.8 (perbaikan temuan audit v0.5.7; sebelum pengembangan AI)
**Status verifikasi:** logika diuji di host (317 pengujian: 258 lama + 59 baru, semua lolos); firmware berhasil DIBANGUN dengan PlatformIO
(sandbox, pustaka Adafruit dari GitHub). **BELUM DIUJI DI HARDWARE.**
- **Auto Clock sinkronisasi** (`clock_sync.h`, `clock_ctl.h`): Core 1 tidak lagi membaca `g_sysCfg.clk*` (4 field biasa -> bisa robek).
  Konfigurasi dipack dalam satu word atomik `g_shared.clkCfgPacked`, dipublikasi Core 0 tiap `loop()`. Tanpa mutex. `clkActualMhz`
  dihapus (diturunkan dari `clkActualKhz`, satu sumber). `g_core0SetupDone` kini atomik release/acquire.
- **Auto Clock retry**: `applied` hanya diperbarui setelah clock terbukti berubah (dibaca ulang). Gagal -> retry TERBATAS
  (3 percobaan, backoff 250/1000 ms) lalu menyerah dan melapor; `CLK RETRY` atau perubahan konfigurasi membuka percobaan baru.
  Target (`clkTargetKhz`) dan aktual (`clkActualKhz`) dipublikasi terpisah; pesan JSON baru `{"t":"clk",...}`.
- **Overclock bukan lagi default**: boot normal 240 MHz. 307,2 MHz hanya bila pengguna `OC ON` (Flash, bit1 byte `safeMode`; layout v6 tidak
  berubah), bukan Mode Aman, dan tidak ada reset watchdog baru-baru ini (v0.5.7: baru >=2). Boot OC yang berakhir WDT/HardFault mencabut
  persetujuan otomatis (scratch[2] + Flash), memutus siklus "OC -> hang -> 240 stabil -> OC lagi".
- Auto Clock tidak naik di atas clock boot saat Mode Aman / riwayat WDT / uptime < 10 s; Mode Aman menarik clock kembali ke clock boot.
- Tegangan inti: `clkEnsureVreg()` membaca register (`vreg_get_voltage`) dan hanya menaikkan. Temuan: arduino-pico hanya menyetel 1,15 V
  untuk F_CPU > 133 MHz, jadi 240 MHz sebelumnya berjalan di 1,15 V; kini minimal 1,20 V (raise-only).
- **Presisi EQ**: `BiquadFilter::process` memakai pembulatan ke terdekat (sebelumnya floor -> bias -0,5 LSB yang dikuatkan 1/w0^2 oleh kutub
  rendah = offset DC -61 dBFS pada 31 Hz @96 kHz). Galat gain terburuk 0,125 -> 0,025 dB; koefisien Q28 sendiri akurat 0,00002 dB.
- `FW_VERSION` 0.5.8. Perintah baru: `OC ON/OFF`, `CLK RETRY`. `SAFE` kini hanya mengubah bit0.

## 0.5.7
**Bug diperbaiki (logika diuji di host; firmware belum di-build dengan pio dan belum diuji di hardware)**
- **Clock boot 307,2 MHz** tidak lagi dibulatkan ke 307 MHz (tidak valid untuk PLL). Clock kini dihitung dalam kHz; nilai konfigurasi
  `0` = "ikut clock boot". Auto Clock OFF kembali ke clock boot, default clkMhz tidak lagi ditolak, `CLK <rate> BOOT` / `CLK BOOT` / `CLK 441 307.2` diterima.
- **Slider clock web** hanya memuat 147 nilai MHz bulat yang valid PLL (274, 278, 286, 290, 298, 302, 310 dihapus) + posisi BOOT; toast bila firmware membalas `ERR`.
- **Watchdog** diaktifkan sebelum overclock (hang saat boot di 307,2 MHz kini berujung reset + fallback 240 MHz). Penghitung reset "beruntun" kembali ke 0 setelah 3 menit stabil.
- **AudioRingBuffer**: flush (`clear()`) kini diproses juga saat Core 1 belum primed (`applyFlush()`); produsen tidak lagi bisa terkunci.
- **Drift clock dua arah**: prime ke ~50 % ring (2048 frame), gabung frame bila ring > 62,5 %, sisip frame interpolasi bila < 37,5 %, dengan histeresis (`drift_ctl.h`). Trade-off: latensi awal ~43 ms @48 kHz (sebelumnya 4 ms).
- **UAC2**: `bAssocTerminal` Output Terminal 0x01 -> 0x00 (DAC playback-only, tanpa Input Terminal pasangan).
- **Simpan Flash saat streaming**: `SAVE`/`DEL`/`RESET`/`SAFE` ditunda sampai stream berhenti (balasan firmware menyebut "DITUNDA"); web menampilkan status yang jujur.
- `platformio.ini`: flag `CFG_TUD_VENDOR_RX/TX_BUFSIZE` dihapus (ditimpa `tusb_config_rp2040.h`, FIFO tetap 64 B); web memecah perintah EQ > 56 byte menjadi `EQB`.
- Peringatan build `USB_MANUFACTURER redefined` dirapikan dengan `#undef`.

**Fitur baru**
- **Mode Aman** (`SAFE ON/OFF`, tombol web): boot berikutnya tanpa overclock. Format Flash naik ke **v6** (`safeMode`), migrasi otomatis dari v5/v4/v3.
- Web: tombol "Kembali ke clock boot", "Salin diagnosa", pratinjau teks limiter (SOFT vs HARD), target sentuh 44 px, backup memuat versi firmware, restore memvalidasi CLK dan merangkum perintah yang ditolak.
- `tests/`: tes host untuk clock/PLL, ring buffer, drift, mul32, akurasi EQ, limiter, crossfeed DC, bit-perfect; dijalankan di CI.
- README ditulis ulang; `build.yml` menjalankan tes host dan mengunggah artefak berversi.

**Ditunda / diketahui (lihat laporan)**
- Optimasi beban DSP (item 7), indikator beban web (A/B), UI EQ (D), pratinjau kurva limiter (E), ikon OLED (J) belum dikerjakan.
- Temuan baru: EQ band 31 Hz @96 kHz selisih gain sampai ~0,13 dB (presisi koefisien Q28), di atas target 0,05 dB.

## 0.5.6
- Bypass otomatis hanya bila beban DSP >= 90 %: frame terlambat / buffer penuh / buffer kosong di bawah beban itu hanya memicu WARNING.

## 0.5.5
- Auto-kembali dari bypass: tidak lagi bolak-balik bila frame terlambat padahal rata-rata beban di bawah slider (ambang diperketat bertahap, dicoba lagi tiap 30 dtk); frame probe yang terlambat menahan kembali.

## 0.5.4
- Kecepatan nyata (MHz) Core 0 dan Core 1 diukur dari penghitung siklus tiap core, tampil real-time di web.

## 0.5.3
- Tampilan CPU CLOCK kini menunjukkan clock yang diukur chip saat boot (sebelumnya selalu 240).

## 0.5.2
- Overclock saat boot ke 307,2 MHz (tegangan inti 1,25 V, flash di clock/4), mengikuti DSPi.
- Fallback otomatis ke 240 MHz setelah 2x reset watchdog beruntun.
- Matikan overclock: set -DKNIGHT_OVERCLOCK_KHZ=0 di platformio.ini.

## 0.5.1
- Volume melayang di OLED dihapus (volume/mute host tetap bekerja).
- Tampilan bit mengikuti isi audio (16/24); jalur audio tetap 24-bit.
- Laju PCM (kbps) dan transfer USB (KB/s) di OLED dan web.
- Perkalian DSP di pre-amp, limiter, balance, fade, crossfeed di-inline (hemat CPU).

## 0.5.0
- Hang: kiriman WebUSB tidak lagi bisa memblokir Core 0; OLED I2C 400 kHz, dikirim per halaman, auto init ulang.
- OLED hidup (mode NORMAL) setelah flash firmware baru.
- Bypass: beban di bawah angka slider -> DSP aktif lagi (~0,5-1 dtk); juga lepas saat musik berhenti.
- Panel beban Core 0/1, diagnosa sistem (perintah DIAG), HardFault -> reset otomatis. Watchdog tetap 5 dtk.

## 0.4.6-dev
- Bangun dari tidur/OFF: bus I2C dipulihkan dulu (`i2cUnstick`); tahap baru 61–64 di dalam siklus layar.
- Watchdog 5 s: bila Core 0/1 macet, Pico reset sendiri. `STATUS` menampilkan "Reset terakhir" beserta tahap yang sedang berjalan
  (1 USB, 2 serial/web, 3 proteksi, 4 daya layar, 5 flash, 6 gambar layar, 99 Core 1 macet, 101–105 perintah OLED).

## 0.4.5
- **Auto-kembali dari bypass**: menu ON/OFF dan slider 10–90 % beban DSP (web + perintah `PROTAUTO`, `PROTREC`).
  OFF = perilaku manual seperti sebelumnya (tombol COBA SEKARANG / `PROT RECOVER`).
  Ambang efektif dibatasi 85 % (5 % di bawah ambang trip 90 %) agar tidak langsung trip lagi.
- **Auto Clock CPU (eksperimental, default OFF)**: clock mengikuti sample rate 44,1 / 48 / 96 kHz, masing-masing bisa diatur
  100–266 MHz (slider web atau `CLK 441|48|96 <MHz>`, `CLK ON/OFF`). OFF = clock normal dari build (240 MHz).
  Clock hanya diganti saat sample rate berganti / musik berhenti. Tegangan inti hanya dinaikkan, tidak pernah diturunkan.
- **OLED**: mode OFF tidak lagi mematikan charge pump (penyebab dugaan hang saat bangun); tanpa tunggu 100 ms di Core 0;
  kecerahan naik bertahap (soft-start ~300 ms); refresh layar lebih jarang (120 / 150 ms).
- Format Flash naik ke v5 dengan migrasi otomatis dari v4 dan v3 (preset tidak hilang).
- Versi firmware tampil di `STATUS` dan di web.

## 0.4.x
- Versi sebelumnya (EQ 10 band, Automatic Performance Protection, WebUSB PWA).
