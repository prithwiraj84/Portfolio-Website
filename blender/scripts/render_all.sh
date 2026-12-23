#!/usr/bin/env bash
# usage: render_all.sh "asset|az el zoom [opts]" ...   — two Blender processes at a time
cd "$(dirname "$0")"; R="E:/Updated Portfolio/blender/previews"
printf '%s\n' "$@" | xargs -P 2 -I{} bash -c 'IFS="|" read -r a v n <<< "$1"; /e/blender/blender.exe --background --factory-startup --python preview.py -- "$a" "$2/${n:-$a}.png" $v 2>&1 | grep -E "^Traceback|Error:|KeyError|NameError" ; true' _ {} "$R"
