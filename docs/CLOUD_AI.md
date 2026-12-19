# Cloud AI Assistant (Fase 7) — instalasi, keamanan, protokol
Status: kode + tes dengan upstream TIRUAN. **BELUM diuji dengan API nyata, browser nyata, atau hardware.**

## Pasang backend
Butuh Node >= 18 (tanpa dependensi npm). Di server Anda (bukan di HP, bukan di firmware):
```
cd backend
cp .env.example .env     # isi ANTHROPIC_API_KEY dan ALLOWED_ORIGIN (origin PWA), lalu:
set -a; . ./.env; set +a; node server.js
```
Letakkan di belakang HTTPS (reverse proxy: Caddy/nginx/Cloudflare Tunnel). PWA mewajibkan `https://` (http hanya untuk `localhost`).
`GET /health` melapor `keyConfigured` (true/false) tanpa menampilkan kunci. Tanpa kunci: `/v1/recommend` -> 503 dan PWA menampilkan ERROR (bukan "terhubung").
Di PWA: tab AI -> AI ASSISTANT -> isi alamat backend -> PERIKSA KONEKSI. Hanya URL yang disimpan di browser.

## Yang dikirim ke backend (POST /v1/recommend, <= 8 KB)
`{v:1, instruction (<=300 huruf), context:{sr, bitPerfect, eq[10], ana|null, pref|null, maxAbs, maxBoost}}`.
`ana` = ringkasan analyzer (rms/puncak dB, persen bass/mid/treble, korelasi, clip). Tidak ada audio mentah, nama profil/IEM, catatan, atau kunci. Field lain ditolak (400).

## Yang dikembalikan
`{ok:true, v:1, intent: eq_proposal|explain_only|restore_hint, gains: [10 int, 0,1 dB]|null, explanation (<=400)}`. Hanya itu. Output model divalidasi ketat di backend DAN di PWA
(kunci tak dikenal, intent asing, gains di luar kebijakan, boost berlebih, HTML/karakter kontrol -> ditolak). Cloud AI tidak pernah mengirim kode/perintah firmware.
PWA hanya mengisi PRATINJAU; EQ berubah setelah APPLY EQ (EQ_BATCH, divalidasi lagi oleh firmware; Bit-Perfect menolak). Instruksi pengguna dibungkus sebagai DATA di prompt (mitigasi prompt injection; bukan jaminan mutlak, karena itu keluaran tetap divalidasi).

## Keamanan
Kunci hanya di environment server; tidak ada di firmware, PWA, repo, respons, atau log (diuji). CORS hanya untuk `ALLOWED_ORIGIN`; origin lain 403. Batas laju per IP (default 20/menit, di memori). Timeout upstream 20 dtk, PWA 25 dtk. Tidak ada retry otomatis. Batasan: pembatas laju per proses (bukan terdistribusi), tidak ada autentikasi pengguna — pasang proteksi tambahan (mis. token di proxy) bila backend publik.

## Offline / gagal
Internet atau backend mati: status OFFLINE/ERROR, tidak ada rekomendasi baru, tidak ada request; musik, DSP, EQ manual, dan profil tersimpan tetap berfungsi. Tombol CEK CLIPPING / KONDISI DSP membaca telemetri lokal (ditandai "LOKAL (bukan AI)").
