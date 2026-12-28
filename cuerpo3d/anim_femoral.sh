#!/bin/bash
# seated leg curl (curl femoral sentado) frame F of N with the current man, 23-12-2026:
#   legcurl.py (body, grip) + femoral_geo.py (machine, all the mechanics on the far side) -> femoralfix.py (hamstrings fill out)
#   P = 0.5 - 0.5 cos(2 pi F / N): 0 legs almost straight -> 1 heels under the seat        output: w/<PFX><F>.blend
S=${GT3D:?set GT3D}; F=$1; T=$(printf "%02d" $F); PF=${PFX:-FS}; B=${BASEB:-NB_mc_row3.blend}
GEO=femoral_geo PFX=${PF}_s BASEB=$B $S/anim_legcurl.sh "$@"
cd $S/w && $S/venv/bin/python -I $S/femoralfix.py ${PF}_s$T.blend $PF$T.blend >> r/log_${PF}_s$T.txt 2>&1 && rm -f ${PF}_s$T.blend
