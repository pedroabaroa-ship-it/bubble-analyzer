#!/bin/bash
# ─── Bubble Analyzer — Setup & Run ─────────────────────────────────────────────
# Instala dependencias y abre la app

set -e
cd "$(dirname "$0")"

echo ""
echo "  🫧  Bubble Analyzer v2.0"
echo "  ─────────────────────────"
echo ""

# Check Node
if ! command -v node &> /dev/null; then
  echo "  ❌  Node.js no está instalado."
  echo "  👉  Descárgalo en: https://nodejs.org"
  exit 1
fi

NODE_VER=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VER" -lt 18 ]; then
  echo "  ❌  Se requiere Node.js 18 o superior (tienes $(node -v))"
  echo "  👉  Actualiza en: https://nodejs.org"
  exit 1
fi

# Install if needed
if [ ! -d "node_modules" ]; then
  echo "  📦  Instalando dependencias (solo la primera vez)..."
  npm install
  echo ""
fi

echo "  🚀  Iniciando Bubble Analyzer..."
echo ""
npx electron .
