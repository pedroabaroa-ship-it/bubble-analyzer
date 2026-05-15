#!/bin/bash
# ── Bubble Analyzer — build.sh ───────────────────────────────────────────────
# Concatena los módulos JS en un único app.js para deployment.
# Uso: bash build.sh
# Output: app.js (mismo directorio)

OUTPUT="app.js"
MODULES=(
  "01_constants.js"
  "02_analyzer.js"
  "03_filters_export.js"
  "04_ui_core.js"
  "05_tab_overview.js"
  "06_tab_pages_reusables_db.js"
  "07_tab_apis.js"
  "08_tab_risks_heatmap.js"
)

echo "" > "$OUTPUT"

for f in "${MODULES[@]}"; do
  if [ ! -f "$f" ]; then
    echo "❌  No encontrado: $f"
    exit 1
  fi
  echo "// ── $f ──────────────────────────────────────────────────────────────" >> "$OUTPUT"
  cat "$f" >> "$OUTPUT"
  echo "" >> "$OUTPUT"
done

LINES=$(wc -l < "$OUTPUT")
echo "✓  $OUTPUT generado — $LINES líneas"
