#!/usr/bin/env bash
# Builds and brands the four teacher documents of one lesson. Usage (repo root): tools/build-docs.sh <lesson-id>
# Needs tools/docs/<lesson-id>.py (see tools/docs/current-world.py). Prints the page count of each file for app/js/plans.js.
set -euo pipefail
id="$1"; dir="t/4e9dcf9c89e0/$id"
test -f "tools/docs/$id.py" || { echo "missing tools/docs/$id.py"; exit 1; }
python3 tools/lesson-docs.py "tools/docs/$id.py"
for f in open close worksheet answers; do rm -f "$dir/$f.src.pdf"; done
node tools/html-pdf.cjs "$dir/open.html" "$dir/close.html" "$dir/worksheet.html" "$dir/answers.html"
for f in open close worksheet answers; do node tools/brand-pdf.cjs "$dir/$f.pdf" > /dev/null; echo "$f: $(ls "$dir/$f"-p-*.jpg | wc -l) pages"; done
