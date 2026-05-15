# 🫧 Bubble Analyzer v2.0

Aplicación de escritorio para analizar exportaciones de apps Bubble.io. Análisis 100% local — ningún dato sale de tu computadora.

## Requisitos

- **Node.js 18 o superior** → https://nodejs.org

## Cómo abrir la app

### macOS / Linux
```bash
# Doble clic en start.sh, o desde terminal:
bash start.sh
```

### Windows
```
Doble clic en start.bat
```

La primera vez descargará Electron (~120 MB). Las siguientes veces abre al instante.

---

## Qué analiza

| Sección | Datos |
|---|---|
| **Resumen** | Métricas globales + gráficas de barras |
| **Páginas** | WF, Custom Events, Custom States, B2JS, trigger principal |
| **Reutilizables** | Mismas métricas + triggers únicos |
| **Base de datos** | Tablas, cantidad de campos, tipos de campo |
| **Plugins** | Todos los plugins detectados con conteo de usos |
| **Mapa de calor** | Vista visual de densidad de workflows |

## Filtros disponibles

**Páginas:**
- Buscar por nombre
- Ordenar por cualquier columna
- Filtrar: Todas / Con B2JS / Con Custom Events / Con Custom States / Pesadas (30+ WF) / Sin workflows

**Base de datos:**
- Buscar por nombre de tabla
- Filtrar por mínimo de campos: 5+ / 10+ / 20+ / 30+

## Exportar a Excel

Cada sección tiene un botón **"Copiar para Excel"** — copia los datos como TSV (Tab-Separated Values). Solo pega en Excel con **Ctrl+V** y quedará en columnas automáticamente.

También puedes exportar **todo** a un archivo `.tsv` desde el link al fondo del panel izquierdo.

---

## Compilar como app nativa (opcional)

Si quieres un `.app` (Mac) o `.exe` (Windows) sin necesitar Node:

```bash
npm install
npm run build:mac    # macOS
npm run build:win    # Windows
npm run build:linux  # Linux
```

Los archivos quedarán en la carpeta `dist/`.
