#!/usr/bin/env bash
# Menjalankan semua tes host Knight-DAC. Jalankan dari akar proyek:  bash tests/run_tests.sh
set -e
cd "$(dirname "$0")/.."
CXX=${CXX:-g++}
FLAGS="-std=c++17 -O1 -Wall -pthread -Isrc -Itests/stubs -I.build-tests"
mkdir -p .build-tests
# Fase 9: salinan flash_storage.h tanpa include TinyUSB agar bisa dites di host (isi lain identik)
sed '/#include "usb_audio_hid.h"/d' src/flash_storage.h > .build-tests/flash_storage_host.h
rc=0
for t in test_clock test_clocksync test_ai test_analyzer test_ring test_dsp test_flash_migrate; do
  echo "== $t =="
  $CXX $FLAGS -o .build-tests/$t tests/$t.cpp
  ./.build-tests/$t || rc=1
done
echo "== test_ai_center (JS, interop dengan C++) =="
$CXX $FLAGS -o .build-tests/gen_ai_vectors tests/gen_ai_vectors.cpp
./.build-tests/gen_ai_vectors > .build-tests/ai_vectors.txt
echo "== test_iem_profile / test_profile_ui (JS, Fase 6; interop dengan koefisien Q28 firmware) =="
$CXX $FLAGS -o .build-tests/gen_eq_vectors tests/gen_eq_vectors.cpp 2>/dev/null
./.build-tests/gen_eq_vectors > .build-tests/eq_vectors.txt
if command -v node >/dev/null 2>&1; then node tests/test_ai_center.js .build-tests/ai_vectors.txt || rc=1; node tests/test_ai_ui.js || rc=1; node tests/test_iem_profile.js .build-tests/eq_vectors.txt || rc=1; node tests/test_profile_ui.js || rc=1; node tests/test_assistant.js || rc=1; node tests/test_backend.js || rc=1; node tests/test_adaptive_eq.js || rc=1; node tests/test_html_ids.js || rc=1; else echo "node tidak ada: tes JS DILEWATI"; fi
[ $rc -eq 0 ] && echo "SEMUA TES HOST LOLOS" || echo "ADA TES GAGAL"
exit $rc
