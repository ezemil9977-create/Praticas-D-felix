#!/usr/bin/env bash
# Comprobaciones de disco (solo lectura) de la revisión de plataforma.
cd "C:/Users/Magnaurys J/praticas-d-felix" || exit 1
OUT=evidencia-revision-plataforma/datos/comprobacion-disco.txt
{
echo "== fecha =="; date -Iseconds
echo "== md5 seccion1 / seccion2 =="
md5sum src/app/pages/seccion1/seccion1.ts src/app/pages/seccion2/seccion2.ts src/app/pages/seccion1/seccion1.scss src/app/pages/seccion1/seccion1.html src/app/pages/seccion2/seccion2.scss src/app/pages/seccion2/seccion2.html 2>&1
echo "== md5 engine =="
md5sum src/app/pages/seccion3/atlas/engine/*.ts 2>&1
echo "== git diff --stat seccion1/seccion2 =="
git diff --stat HEAD -- src/app/pages/seccion1 src/app/pages/seccion2
echo "== git status engine =="
git status --short src/app/pages/seccion3/atlas/engine | head -40
echo "== catalogo: destinos (id:) y videos (recursoId:) =="
grep -cE "^\s*\{ id: [0-9]+," src/app/pages/seccion3/atlas/data/destinos.data.ts
grep -c "recursoId:" src/app/pages/seccion3/atlas/data/videos-reales.data.ts
echo "-- destinoId duplicados en videos-reales --"
grep -oE "destinoId: [0-9]+" src/app/pages/seccion3/atlas/data/videos-reales.data.ts | sort | uniq -d
echo "-- recursoId unicos --"
grep -oE 'recursoId: "[^"]+"' src/app/pages/seccion3/atlas/data/videos-reales.data.ts | sort -u | wc -l
echo "== temporales =="
ls -d _redesign_tmp _fix_tmp _tmp_resize.ps1 2>&1
find . -maxdepth 3 \( -name '_redesign_tmp' -o -name '_fix_tmp' -o -name '_tmp_resize.ps1' \) -not -path './node_modules/*' 2>/dev/null
echo "== git HEAD =="
git rev-parse HEAD
} > "$OUT" 2>&1
cat "$OUT"
