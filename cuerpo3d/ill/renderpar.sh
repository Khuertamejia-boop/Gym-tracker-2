#!/bin/bash
# Final frames of an exercise with 2 renders in parallel (2 threads each); then run render31.sh to make the GIF and the MP4 (it skips existing PNGs)
#   ill/renderpar.sh <PFX> <MAPS> <NAME>     same env as render31.sh (YAW PIT TX TY TZ OSC SMP STYLE NF) + any extra variable exported
export S=${GT3D:?} PF=$1 MP=$2 O=$GT3D/ill/r/final_$3; mkdir -p $O; cd $S/w
one(){ T=$(printf "%02d" $1); [ -f $O/f$T.png ] && return
  env $(cat $S/ill/${STYLE:-style_app}.env) THREADS=2 SHRED=${SHRED:-0} MAPS=$S/ill/$MP NPZ=$S/ill/pv/bla_row2.npz YAW=${YAW:-40} PIT=${PIT:-8} TX=${TX:-0} TY=${TY:-0} TZ=${TZ:-0.86} OSC=${OSC:-3.3} \
   RX=1920 RY=1080 SMP=${SMP:-32} $S/venv/bin/python -I $S/ill/rendsculpt.py $PF$T.blend $O/t$T > $O/log$T.txt 2>&1 && mv $O/t$T.png $O/f$T.png; }
export -f one; seq 0 $((${NF:-31}-1)) | xargs -P 2 -I{} bash -c 'one {}'
