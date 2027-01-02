# . ./env.sh in Git Bash, in the work folder. Set first: N (node), PY (python with numpy and Pillow), BL (Blender 4.5.9), PLAYWRIGHT_MODULE, RAY_SITE (the repository)
export PLAYWRIGHT_MODULE RAY_SITE PYTHONUTF8=1; R=$(cygpath -m "$PWD"); B=$R/brake
ray() { local f=$1; shift; "$PY" $R/gpu.py "$BL" -b --factory-startup -noaudio -P $R/$f -- "$@" 2>&1 | grep -E "RENDERED|Error|error|Traceback|File|note|waited|card|SAY|^  "; }
value() { "$PY" -c "import json;print(json.dumps(json.load(open('steering/steering.json'))['$1']))"; }
steering() { ray render.py steering "$@" --finish "$(value finish)" --light "$(value light)"; }
