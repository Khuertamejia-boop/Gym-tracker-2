#!/bin/bash
# quick preview: pv1.sh <blend> <maps> <out png without ext>   env YAW PIT TX TY TZ OSC RX RY SMP + any style override in EXTRA
S=$GT3D; cd $S/w
env $(cat $S/ill/${STYLE:-style_app}.env) THREADS=${TH:-2} SHRED=${SHRED:-0} MAPS=$S/ill/$2 NPZ=$S/ill/pv/bla_row2.npz YAW=${YAW:-90} PIT=${PIT:-8} TX=${TX:-0} TY=${TY:-0} TZ=${TZ:-0.8} OSC=${OSC:-2.2} RX=${RX:-960} RY=${RY:-540} SMP=${SMP:-8} $EXTRA $S/venv/bin/python -I $S/ill/rendsculpt.py $1 $3 2>&1 | grep -i "traceback\|error" -A5
