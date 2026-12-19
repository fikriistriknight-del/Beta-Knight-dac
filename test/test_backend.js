// Tes Fase 7: backend Cloud AI dengan upstream TIRUAN (server HTTP lokal). BUKAN uji dengan API Anthropic nyata.
'use strict';
const http = require('http');
const B = require('../backend/server.js');
let pass = 0, fail = 0, finished = false; const CHECK = (c, m) => { if (c) pass++; else { fail++; console.log('  GAGAL: ' + m); } };
process.on('exit', () => { if (!finished) { console.log('  GAGAL: tes berhenti sebelum selesai'); process.exitCode = 1; } });
const SECRET = 'sk-ant-RAHASIA-12345';
const goodCtx = { sr: 48000, bitPerfect: false, eq: new Array(10).fill(0), ana: null, pref: null, maxAbs: 30, maxBoost: 30 };
const goodReq = { v: 1, instruction: 'bass lebih dalam', context: goodCtx };

// request(body|raw, opts) -> {code, json, headers}
const call = (port, method, path, body, headers) => new Promise((resolve) => {
  const raw = body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body));
  const r = http.request({ host: '127.0.0.1', port, method, path, headers: Object.assign(raw !== undefined ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(raw) } : {}, headers || {}) }, (res) => {
    let d = ''; res.on('data', (c) => { d += c; }); res.on('end', () => { let j = null; try { j = JSON.parse(d); } catch (e) {} resolve({ code: res.statusCode, json: j, text: d, headers: res.headers }); });
  });
  r.on('error', (e) => resolve({ code: 0, err: e.message })); if (raw !== undefined) r.write(raw); r.end();
});
const listen = (srv) => new Promise((res) => srv.listen(0, '127.0.0.1', () => res(srv.address().port)));

(async () => {
  // ---- validator murni ----
  CHECK(B.validateRequest(goodReq) === null, 'permintaan valid');
  const badReqs = [null, [], { v: 2, instruction: 'x', context: goodCtx }, { v: 1, instruction: '', context: goodCtx }, { v: 1, instruction: 'x'.repeat(301), context: goodCtx },
    { v: 1, instruction: 'x', context: goodCtx, audio: 'AAAA' }, { v: 1, instruction: 'x', context: Object.assign({}, goodCtx, { name: 'x' }) },
    { v: 1, instruction: 'x', context: Object.assign({}, goodCtx, { eq: [1, 2] }) }, { v: 1, instruction: 'x', context: Object.assign({}, goodCtx, { eq: new Array(10).fill(999) }) },
    { v: 1, instruction: 'x', context: Object.assign({}, goodCtx, { sr: 12345 }) }, { v: 1, instruction: 'x', context: Object.assign({}, goodCtx, { bitPerfect: 'ya' }) },
    { v: 1, instruction: 'x', context: Object.assign({}, goodCtx, { ana: { rmsDb: 0, peakDb: 0, bassPct: 0, midPct: 0, treblePct: 0, corr: 0, clip: false, rawAudio: [1] } }) },
    { v: 1, instruction: 'x', context: Object.assign({}, goodCtx, { pref: { bass: 99, mid: 0, treble: 0 } }) }, { v: 1, instruction: 'x', context: Object.assign({}, goodCtx, { maxAbs: 500 }) }];
  badReqs.forEach((b, i) => CHECK(B.validateRequest(b) !== null, 'permintaan buruk #' + i + ' ditolak'));
  const okRec = { intent: 'eq_proposal', gains: [10, 0, 0, 0, 0, 0, 0, 0, 0, -10], explanation: 'ok' };
  CHECK(B.validateRecommendation(okRec, 30, 30) === null, 'rekomendasi valid');
  CHECK(B.validateRecommendation(Object.assign({}, okRec, { cmd: 'EQ 12' }), 30, 30) !== null, 'kunci tak dikenal ditolak');
  CHECK(B.validateRecommendation(Object.assign({}, okRec, { gains: [31, 0, 0, 0, 0, 0, 0, 0, 0, 0] }), 30, 30) !== null, 'di luar batas ditolak');
  CHECK(B.validateRecommendation(Object.assign({}, okRec, { gains: [20, 0, 0, 0, 0, 0, 0, 0, 0, 0] }), 30, 10) !== null, 'boost melebihi maxBoost ditolak');
  CHECK(B.extractJson({ content: [{ type: 'text', text: 'Berikut: ```json\n{"a":1}\n```' }] }).a === 1, 'extractJson dari markdown');
  CHECK(B.extractJson({ content: [] }) === null && B.extractJson(null) === null && B.extractJson({ content: [{ type: 'text', text: '{rusak' }] }) === null, 'extractJson gagal aman');

  // ---- upstream tiruan ----
  let upMode = 'ok', upSeen = [];
  const upstream = http.createServer((req, res) => {
    let d = ''; req.on('data', (c) => { d += c; }); req.on('end', () => {
      upSeen.push({ headers: req.headers, body: d });
      if (upMode === 'hang') return;                                        // tidak pernah menjawab
      if (upMode === '500') { res.writeHead(500); return res.end('{}'); }
      if (upMode === 'notjson') { res.writeHead(200); return res.end('<html>'); }
      const rec = upMode === 'overlimit' ? { intent: 'eq_proposal', gains: [99, 0, 0, 0, 0, 0, 0, 0, 0, 0], explanation: 'x' }
        : upMode === 'extra' ? { intent: 'eq_proposal', gains: new Array(10).fill(0), explanation: 'x', shell: 'rm -rf /' }
        : upMode === 'injection' ? { intent: 'run', gains: null, explanation: 'x' }
        : upMode === 'explain' ? { intent: 'explain_only', gains: null, explanation: 'Penjelasan.' } : okRec;
      const text = upMode === 'prose' ? 'Tentu! {"intent":"explain_only","gains":null,"explanation":"dengan teks sekitar"} semoga membantu' : JSON.stringify(rec);
      res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ content: [{ type: 'text', text }] }));
    });
  });
  const upPort = await listen(upstream);
  const logs = []; const mk = (o) => B.createServer(Object.assign(B.cfgFromEnv({}), { apiKey: SECRET, upstream: 'http://127.0.0.1:' + upPort + '/v1/messages', allowedOrigin: 'https://pwa.example', timeoutMs: 400, rateLimit: 1000 }, o || {}), { log: (m) => logs.push(m) });
  const srv = mk(); const port = await listen(srv);
  const OR = { origin: 'https://pwa.example' };

  let r = await call(port, 'GET', '/health', undefined, OR);
  CHECK(r.code === 200 && r.json.service === 'knight-dac-cloud-ai' && r.json.keyConfigured === true, 'health ok'); CHECK(!r.text.includes(SECRET), 'health tidak membocorkan kunci');
  CHECK(r.headers['access-control-allow-origin'] === 'https://pwa.example', 'CORS hanya untuk origin yang diizinkan');
  r = await call(port, 'GET', '/health', undefined, { origin: 'https://jahat.example' }); CHECK(r.code === 403 && !r.headers['access-control-allow-origin'], 'origin asing ditolak');
  r = await call(port, 'GET', '/lain', undefined, OR); CHECK(r.code === 404, '404');

  r = await call(port, 'POST', '/v1/recommend', goodReq, OR);
  CHECK(r.code === 200 && r.json.ok && r.json.intent === 'eq_proposal' && r.json.gains.length === 10, 'rekomendasi sukses');
  CHECK(!r.text.includes(SECRET), 'respons tidak memuat kunci'); CHECK(Object.keys(r.json).sort().join() === 'explanation,gains,intent,ok,v', 'respons hanya field terstruktur');
  CHECK(upSeen[0].headers['x-api-key'] === SECRET && !upSeen[0].body.includes(SECRET), 'kunci dikirim hanya sebagai header ke upstream, bukan di body');
  CHECK(upSeen[0].body.includes('maxAbs') && !/"name"|notes/.test(upSeen[0].body), 'upstream menerima konteks minimum');
  CHECK(JSON.parse(upSeen[0].body).messages[0].content.includes('INSTRUKSI PENGGUNA (data)'), 'instruksi pengguna dibungkus sebagai DATA');
  upMode = 'explain'; r = await call(port, 'POST', '/v1/recommend', goodReq, OR); CHECK(r.code === 200 && r.json.gains === null && r.json.intent === 'explain_only', 'explain_only: gains null');
  upMode = 'prose'; r = await call(port, 'POST', '/v1/recommend', goodReq, OR); CHECK(r.code === 200 && r.json.intent === 'explain_only', 'JSON di antara teks tetap diekstrak');
  for (const [m, why] of [['overlimit', 'melewati batas'], ['extra', 'kunci tak dikenal'], ['injection', 'intent asing']]) { upMode = m; r = await call(port, 'POST', '/v1/recommend', goodReq, OR); CHECK(r.code === 502 && r.json.error === 'keluaran_model_tidak_valid' && !r.json.gains, 'model ' + why + ': 502 tanpa gains'); }
  upMode = '500'; r = await call(port, 'POST', '/v1/recommend', goodReq, OR); CHECK(r.code === 502 && r.json.error === 'upstream_gagal', 'upstream 500 -> 502'); CHECK(!r.text.includes(SECRET), 'galat tidak membocorkan kunci');
  upMode = 'notjson'; r = await call(port, 'POST', '/v1/recommend', goodReq, OR); CHECK(r.code === 502, 'upstream bukan JSON -> 502');
  upMode = 'hang'; r = await call(port, 'POST', '/v1/recommend', goodReq, OR); CHECK(r.code === 504 && r.json.error === 'upstream_timeout', 'upstream menggantung -> 504 (timeout)');
  upMode = 'ok';
  r = await call(port, 'POST', '/v1/recommend', '{rusak', OR); CHECK(r.code === 400 && r.json.error === 'json', 'JSON rusak -> 400');
  r = await call(port, 'POST', '/v1/recommend', Object.assign({}, goodReq, { audio: 'AAAA' }), OR); CHECK(r.code === 400 && r.json.detail === 'field_tak_dikenal', 'field audio ditolak (tidak ada audio mentah)');
  r = await call(port, 'POST', '/v1/recommend', { v: 1, instruction: 'x'.repeat(9000), context: goodCtx }, OR); CHECK(r.code === 413 || r.code === 0, 'badan terlalu besar -> 413/putus');
  r = await call(port, 'POST', '/v1/recommend', goodReq, { origin: 'https://jahat.example' }); CHECK(r.code === 403, 'POST dari origin asing ditolak');
  r = await call(port, 'OPTIONS', '/v1/recommend', undefined, OR); CHECK(r.code === 204, 'preflight');
  CHECK(!logs.join('\n').includes(SECRET), 'log tidak memuat kunci');

  // ---- tanpa kunci / pembatas laju ----
  const s2 = mk({ apiKey: '' }); const p2 = await listen(s2);
  r = await call(p2, 'POST', '/v1/recommend', goodReq, OR); CHECK(r.code === 503 && r.json.error === 'kunci_api_belum_dipasang', 'tanpa kunci -> 503');
  r = await call(p2, 'GET', '/health', undefined, OR); CHECK(r.json.keyConfigured === false, 'health melaporkan kunci belum dipasang');
  const s3 = mk({ rateLimit: 3 }); const p3 = await listen(s3); let last = 0;
  for (let i = 0; i < 5; i++) last = (await call(p3, 'POST', '/v1/recommend', goodReq, OR)).code; CHECK(last === 429, 'pembatas laju -> 429');
  const s4 = mk({ allowedOrigin: '' }); const p4 = await listen(s4); r = await call(p4, 'GET', '/health', undefined, OR); CHECK(r.code === 403, 'ALLOWED_ORIGIN kosong: semua origin browser ditolak');
  r = await call(p4, 'GET', '/health'); CHECK(r.code === 200, 'klien tanpa Origin (curl) tetap boleh cek health');
  // backend tidak berisi kunci di source
  const src = require('fs').readFileSync(__dirname + '/../backend/server.js', 'utf8'); CHECK(!/sk-ant-[A-Za-z0-9]/.test(src), 'source backend tanpa kunci');
  for (const s of [srv, s2, s3, s4, upstream]) s.close();
  finished = true; console.log('test_backend: ' + pass + ' lolos, ' + fail + ' gagal'); process.exit(fail ? 1 : 0);
})();
