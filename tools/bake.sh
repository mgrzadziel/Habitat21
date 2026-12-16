#!/bin/sh
set -eu
mkdir -p .work
LIB=${EMBREE_LIB:-/Applications/Blender.app/Contents/Resources/lib}
${CXX:-c++} -std=c++20 -O3 -ffast-math -pthread -L"$LIB" -Wl,-rpath,"$LIB" tools/trace.cpp -lembree4 -o .work/trace
node tools/export.mjs "${1:-256}" "${2:-4}"
.work/trace "${1:-256}" "${2:-4}" "${3:-6}"
node tools/pack.mjs
