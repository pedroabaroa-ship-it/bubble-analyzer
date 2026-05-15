// ── 08d_db_erd_visual.js ─────────────────────────────────────────────────────
// Constantes ERD (ERD_CARD_W, etc.), layoutTables(), connectorPoint()
// renderERDModal()  — modal visual interactivo
// exportERD_HTML()  — descarga HTML fiel al modal (tema capturado del DOM)
// exportERD_DrawIO() — descarga .drawio XML para diagrams.net
// _downloadFile(), _xmlEsc()

// ─── Modal ERD Visual ─────────────────────────────────────────────────────────
//
// Renderiza un canvas interactivo con:
//   • Tarjetas de tabla posicionadas en layout de cuadrícula automático
//   • Flechas SVG que conectan tablas relacionadas (FK y listas)
//   • unique_id siempre visible como primera fila de cada tarjeta
//   • Scroll libre dentro del canvas
//   • Tooltip al pasar sobre una flecha mostrando el nombre del campo
//
const ERD_CARD_W   = 230   // ancho de tarjeta en px
const ERD_CARD_GAP = 60    // espacio entre tarjetas
const ERD_ROW_H    = 22    // alto de cada fila de campo
const ERD_HEAD_H   = 32    // alto del encabezado de tarjeta
const ERD_PAD_T    = 8     // padding top interno de campos
const ERD_MARGIN   = 40    // margen exterior del canvas

function erdCardHeight(t){
  const rows = 1 + (t.fieldList||[]).length   // unique_id + campos reales
  return ERD_HEAD_H + ERD_PAD_T + rows * ERD_ROW_H + ERD_PAD_T
}

// Calcula posición de cada tarjeta respetando la altura real de cada fila
function layoutTables(tables){
  const cols = Math.max(1, Math.ceil(Math.sqrt(tables.length * 1.6)))
  const rows = Math.ceil(tables.length / cols)

  // Calcular la altura máxima real por cada fila del grid
  const rowMaxH = Array.from({length: rows}, (_, rowIdx) => {
    let maxH = 0
    for(let c = 0; c < cols; c++){
      const idx = rowIdx * cols + c
      if(idx >= tables.length) break
      maxH = Math.max(maxH, erdCardHeight(tables[idx]))
    }
    return maxH
  })

  // Acumular posición Y exacta por fila
  const rowY = []
  let accY = ERD_MARGIN
  for(let r = 0; r < rows; r++){
    rowY[r] = accY
    accY += rowMaxH[r] + ERD_CARD_GAP
  }

  return tables.map((t, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    return {
      t,
      x: ERD_MARGIN + col * (ERD_CARD_W + ERD_CARD_GAP),
      y: rowY[row],
    }
  })
}

// Punto de conexión en el borde derecho o izquierdo de una tarjeta para una flecha
function connectorPoint(card, fieldIndex, side){
  // fieldIndex: 0 = unique_id, 1.. = campos reales
  const rowY = card.y + ERD_HEAD_H + ERD_PAD_T + (fieldIndex + 0.5) * ERD_ROW_H
  const x = side === 'right' ? card.x + ERD_CARD_W : card.x
  return {x, y: rowY}
}

function renderERDModal(){
  const tables = filteredTables()
  if(!tables.length){ showToast('No hay tablas para mostrar'); return }

  // Sin límite — muestra todas las tablas activas
  const display = tables.filter(t => !t.isDeleted)
  const rels = extractRelations(display)

  const layout = layoutTables(display)
  const cardMap = new Map(layout.map(c => [sqlId(c.t.name), c]))

  // Dimensiones totales del canvas
  const maxX = Math.max(...layout.map(c => c.x + ERD_CARD_W)) + ERD_MARGIN
  const maxY = Math.max(...layout.map(c => c.y + erdCardHeight(c.t))) + ERD_MARGIN

  // ── Generar SVG de flechas ────────────────────────────────────────────────
  const arrows = rels.map(r => {
    const from = cardMap.get(sqlId(r.fromTable.name))
    const to   = cardMap.get(sqlId(r.toTable.name))
    if(!from || !to || from === to) return ''

    // Índice del campo origen en la tarjeta (+1 por unique_id al inicio)
    const fi = (from.t.fieldList||[]).findIndex(f => f.name === r.fromField.name)
    const fieldIdx = fi >= 0 ? fi + 1 : 0

    // La flecha llega siempre al unique_id de la tabla destino (índice 0)
    const fromRight = from.x < to.x
    const src = connectorPoint(from, fieldIdx, fromRight ? 'right' : 'left')
    const dst = connectorPoint(to, 0, fromRight ? 'left' : 'right')

    const dx = Math.abs(dst.x - src.x) * 0.5
    const color  = r.relType === 'list' ? '#9747FF' : '#19C7E6'
    const dash   = r.relType === 'list' ? '6,3' : 'none'
    const marker = r.relType === 'list' ? 'url(#arr-list)' : 'url(#arr-fk)'
    const relLabel = escapeHtml(`${r.fromTable.name}.${r.fromField.name} → ${r.toTable.name}`)

    return `<path
      d="M${src.x},${src.y} C${src.x + (fromRight?dx:-dx)},${src.y} ${dst.x - (fromRight?dx:-dx)},${dst.y} ${dst.x},${dst.y}"
      fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="${dash}" opacity="0.7"
      marker-end="${marker}"
      data-rel="${relLabel}"
    />
    <circle cx="${src.x}" cy="${src.y}" r="3" fill="${color}" opacity="0.8"/>`
  }).join('\n')

  // ── Generar tarjetas HTML ─────────────────────────────────────────────────
  const cards = layout.map(({t, x, y}) => {
    const fieldRows = (t.fieldList||[]).map(f => {
      const fe     = enrichField(f, display)
      const isRel  = fe.type==='custom_type'||fe.type==='list'||fe.type==='user'
      const icon   = fe.type==='list' ? '⇉' : fe.type==='user' ? '👤' : fe.type==='custom_type' ? '→' : ''
      const target = isRel ? resolveTargetTable(fe, display) : null
      // Muestra el nombre de la tabla destino directamente en la tarjeta
      const targetLabel = target ? target.name : (fe.targetType || '')
      const tooltip = target
        ? ` title="→ ${target.name} (${fe.type==='list'?'lista':'FK'})"  `
        : (fe.targetType ? ` title="→ ${fe.targetType} (no encontrada en el modelo)"` : '')
      const color = fieldTypeColor(fe.type)
      return `<div style="display:flex;align-items:center;gap:5px;height:${ERD_ROW_H}px;padding:0 8px;border-bottom:1px solid var(--border);${isRel?'background:'+color+'0d':''}"${tooltip}>
        <span style="width:6px;height:6px;border-radius:50%;background:${color};flex-shrink:0"></span>
        <span style="font-size:10px;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${isRel?'max-width:90px':'flex:1'}">${fe.name}</span>
        ${icon?`<span style="font-size:9px;color:${color}">${icon}</span>`:''}
        ${targetLabel
          ? `<span style="font-size:9px;color:${color};font-weight:600;margin-left:auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:80px" title="${targetLabel}">${targetLabel}</span>`
          : `<span style="font-size:9px;color:${color};opacity:.6;margin-left:auto">${fieldTypeLabel(fe.type).slice(0,4)}</span>`
        }
      </div>`
    }).join('')

    return `<div style="position:absolute;left:${x}px;top:${y}px;width:${ERD_CARD_W}px;background:var(--surface2);border:1px solid var(--border);border-radius:10px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.15)">
      <div style="background:var(--accent);color:#fff;padding:0 10px;height:${ERD_HEAD_H}px;font-weight:700;font-size:11px;display:flex;justify-content:space-between;align-items:center">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${t.name}</span>
        <span style="opacity:.7;font-weight:400;font-size:9px;flex-shrink:0;margin-left:4px">${t.fields}c</span>
      </div>
      <div style="padding:${ERD_PAD_T}px 0 0">
        <div style="display:flex;align-items:center;gap:5px;height:${ERD_ROW_H}px;padding:0 8px;border-bottom:1px solid var(--border);background:rgba(0,0,0,.08)">
          <span style="width:6px;height:6px;border-radius:50%;background:#f59e0b;flex-shrink:0"></span>
          <span style="font-size:10px;color:var(--text-muted);font-weight:600">unique_id</span>
          <span style="font-size:9px;color:#f59e0b;margin-left:auto">PK</span>
        </div>
        ${fieldRows}
      </div>
    </div>`
  }).join('')

  // ── Dimensiones del canvas ────────────────────────────────────────────────
  const modal = document.createElement('div')
  modal.id = 'erd-modal'
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:1000;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px)'

  const mw = Math.min(window.innerWidth - 24, 1600)
  const mh = Math.min(window.innerHeight - 24, 960)

  const fkCount   = rels.filter(r => r.relType === 'fk').length
  const listCount = rels.filter(r => r.relType === 'list').length

  modal.innerHTML = `
    <div style="background:var(--surface);border-radius:16px;width:${mw}px;height:${mh}px;display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--border);box-shadow:0 24px 80px rgba(0,0,0,.5)">
      <!-- Header -->
      <div style="padding:12px 16px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px;flex-shrink:0;background:var(--surface2)">
        <div style="font-weight:700;font-size:14px">🗺 Diagrama ERD</div>
        <div style="display:flex;align-items:center;gap:8px;font-size:11px;color:var(--text-muted)">
          <span style="padding:2px 8px;border-radius:99px;background:var(--accent)20;color:var(--accent);font-weight:600">${display.length} tablas</span>
          <span style="padding:2px 8px;border-radius:99px;background:#19C7E620;color:#19C7E6;font-weight:600">${fkCount} FK</span>
          <span style="padding:2px 8px;border-radius:99px;background:#9747FF20;color:#9747FF;font-weight:600">${listCount} listas</span>
        </div>
        <div style="display:flex;align-items:center;gap:16px;margin-left:auto;font-size:11px;color:var(--text-muted)">
          <span style="display:flex;align-items:center;gap:5px"><span style="display:inline-block;width:22px;height:2px;background:#19C7E6;vertical-align:middle"></span>FK / custom_type</span>
          <span style="display:flex;align-items:center;gap:5px"><span style="display:inline-block;width:22px;height:2px;background:#9747FF;border-top:2px dashed #9747FF;vertical-align:middle"></span>Lista (junction)</span>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn btn-sm btn-primary" onclick="copyAllERD_SQL()" title="Copiar SQL ejecutable con FK y junction tables">🗄 SQL</button>
          <button class="btn btn-sm" onclick="copyAllERD('mermaid')" title="Copiar Mermaid erDiagram">🧜 Mermaid</button>
          <button class="btn btn-sm" onclick="exportERD_HTML()" title="Descargar diagrama ERD como archivo HTML interactivo" style="display:flex;align-items:center;gap:4px">⬇ HTML</button>
          <button class="btn btn-sm" onclick="exportERD_DrawIO()" title="Descargar diagrama ERD como archivo Draw.io (.drawio)" style="display:flex;align-items:center;gap:4px">⬇ Draw.io</button>
          <button class="btn btn-sm" onclick="document.getElementById('erd-modal').remove()" style="padding:4px 10px">✕ Cerrar</button>
        </div>
      </div>
      <!-- Hint scroll -->
      <div style="padding:5px 16px;font-size:10px;color:var(--text-muted);background:var(--bg);border-bottom:1px solid var(--border);flex-shrink:0;display:flex;align-items:center;gap:6px">
        <span>🖱 Scroll para navegar el canvas completo · ${maxX}×${maxY}px · ${display.length} tablas sin límite de paginación</span>
      </div>
      <!-- Canvas scrollable -->
      <div style="flex:1;overflow:auto;position:relative;background:var(--bg)" id="erd-canvas-wrap">
        <div style="position:relative;width:${maxX}px;height:${maxY}px">
          <!-- Fondo de puntos -->
          <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:.3" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" fill="var(--text-muted)"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dot-grid)"/>
          </svg>
          <!-- Flechas SVG (debajo de las tarjetas) -->
          <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" viewBox="0 0 ${maxX} ${maxY}" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <marker id="arr-fk"   markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#19C7E6"/></marker>
              <marker id="arr-list" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#9747FF"/></marker>
            </defs>
            ${arrows}
          </svg>
          <!-- Tarjetas HTML -->
          ${cards}
        </div>
      </div>
    </div>`

  document.body.appendChild(modal)
  modal.addEventListener('click', e => { if(e.target === modal) modal.remove() })
}

// ─── Exportar ERD como HTML descargable ──────────────────────────────────────
//
// Genera un HTML autocontenido que es un espejo 1:1 del modal visual:
//   • Mismas tarjetas, colores, flechas y layout que renderERDModal()
//   • Captura las CSS custom properties reales del DOM en tiempo de exportación
//   • Sin dependencias externas — se abre en cualquier navegador
//
function exportERD_HTML(){
  const tables = filteredTables().filter(t => !t.isDeleted)
  if(!tables.length){ showToast('No hay tablas para exportar'); return }

  const rels    = extractRelations(tables)
  const layout  = layoutTables(tables)
  const cardMap = new Map(layout.map(c => [sqlId(c.t.name), c]))

  const maxX = Math.max(...layout.map(c => c.x + ERD_CARD_W)) + ERD_MARGIN
  const maxY = Math.max(...layout.map(c => c.y + erdCardHeight(c.t))) + ERD_MARGIN

  // ── Captura el tema real del DOM ───────────────────────────────────────────
  // Idéntico a lo que usa el modal: var(--accent), var(--surface2), etc.
  const _cs = getComputedStyle(document.documentElement)
  const _v  = (name, fallback) => (_cs.getPropertyValue(name)||'').trim() || fallback
  const T = {
    bg:       _v('--bg',            '#F9FAFB'),
    surface:  _v('--surface',       '#FFFFFF'),
    surface2: _v('--surface2',      '#F3F4F6'),
    border:   _v('--border',        '#D2D6DB'),
    textPri:  _v('--text-primary',  '#081D5D'),
    textSec:  _v('--text-secondary','#4D5761'),
    textMut:  _v('--text-muted',    '#9DA4AE'),
    accent:   _v('--accent',        '#013DCE'),
    cyan:     _v('--brand-cyan',    '#19C7E6'),
    purple:   _v('--brand-purple',  '#9747FF'),
  }

  // ── Flechas SVG — igual que renderERDModal ─────────────────────────────────
  const arrows = rels.map(r => {
    const from = cardMap.get(sqlId(r.fromTable.name))
    const to   = cardMap.get(sqlId(r.toTable.name))
    if(!from || !to || from === to) return ''
    const fi = (from.t.fieldList||[]).findIndex(f => f.name === r.fromField.name)
    const fieldIdx = fi >= 0 ? fi + 1 : 0
    const fromRight = from.x < to.x
    const src = connectorPoint(from, fieldIdx, fromRight ? 'right' : 'left')
    const dst = connectorPoint(to, 0, fromRight ? 'left' : 'right')
    const dx  = Math.abs(dst.x - src.x) * 0.5
    const color = r.relType === 'list' ? '#9747FF' : '#19C7E6'
    const dash  = r.relType === 'list' ? '6,3' : 'none'
    const marker = r.relType === 'list' ? 'url(#arr-list)' : 'url(#arr-fk)'
    return `<path d="M${src.x},${src.y} C${src.x+(fromRight?dx:-dx)},${src.y} ${dst.x-(fromRight?dx:-dx)},${dst.y} ${dst.x},${dst.y}"
      fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="${dash}" opacity="0.7" marker-end="${marker}"/>
    <circle cx="${src.x}" cy="${src.y}" r="3" fill="${color}" opacity="0.8"/>`
  }).join('\n')

  // ── Tarjetas HTML — espejo exacto de renderERDModal ────────────────────────
  const cards = layout.map(({t, x, y}) => {
    const fieldRows = (t.fieldList||[]).map(f => {
      const fe     = enrichField(f, tables)
      const isRel  = fe.type==='custom_type'||fe.type==='list'||fe.type==='user'
      const icon   = fe.type==='list'?'⇉':fe.type==='user'?'👤':fe.type==='custom_type'?'→':''
      const target = isRel ? resolveTargetTable(fe, tables) : null
      const targetLabel = target ? target.name : (fe.targetType || '')
      const tip    = target ? ` title="→ ${target.name} (${fe.type==='list'?'lista':'FK'})"` : (fe.targetType?` title="→ ${fe.targetType} (no encontrada)"` : '')
      const color  = fieldTypeColor(fe.type)
      return `<div style="display:flex;align-items:center;gap:5px;height:${ERD_ROW_H}px;padding:0 8px;border-bottom:1px solid ${T.border};${isRel?'background:'+color+'0d':''}"${tip}>
        <span style="width:6px;height:6px;border-radius:50%;background:${color};flex-shrink:0"></span>
        <span style="font-size:10px;color:${T.textSec};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${isRel?'max-width:90px':'flex:1'}">${fe.name||'field'}</span>
        ${icon?`<span style="font-size:9px;color:${color}">${icon}</span>`:''}
        ${targetLabel
          ? `<span style="font-size:9px;color:${color};font-weight:600;margin-left:auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:80px">${targetLabel}</span>`
          : `<span style="font-size:9px;color:${color};opacity:.6;margin-left:auto">${fieldTypeLabel(fe.type).slice(0,4)}</span>`
        }
      </div>`
    }).join('')

    return `<div style="position:absolute;left:${x}px;top:${y}px;width:${ERD_CARD_W}px;background:${T.surface2};border:1px solid ${T.border};border-radius:10px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.15)">
      <div style="background:${T.accent};color:#fff;padding:0 10px;height:${ERD_HEAD_H}px;font-weight:700;font-size:11px;display:flex;justify-content:space-between;align-items:center">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${t.name}</span>
        <span style="opacity:.7;font-weight:400;font-size:9px;flex-shrink:0;margin-left:4px">${t.fields}c</span>
      </div>
      <div style="padding:${ERD_PAD_T}px 0 0">
        <div style="display:flex;align-items:center;gap:5px;height:${ERD_ROW_H}px;padding:0 8px;border-bottom:1px solid ${T.border};background:rgba(0,0,0,.08)">
          <span style="width:6px;height:6px;border-radius:50%;background:#f59e0b;flex-shrink:0"></span>
          <span style="font-size:10px;color:${T.textMut};font-weight:600">unique_id</span>
          <span style="font-size:9px;color:#f59e0b;margin-left:auto">PK</span>
        </div>
        ${fieldRows}
      </div>
    </div>`
  }).join('')

  const fkCount   = rels.filter(r=>r.relType==='fk').length
  const listCount = rels.filter(r=>r.relType==='list').length
  const appName   = (state.fileName||'bubble_app').replace(/\.json$/,'')

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ERD — ${appName}</title>
<style>
  :root {
    --bg: ${T.bg}; --surface: ${T.surface}; --surface2: ${T.surface2};
    --border: ${T.border}; --text-primary: ${T.textPri};
    --text-secondary: ${T.textSec}; --text-muted: ${T.textMut};
    --accent: ${T.accent}; --brand-cyan: ${T.cyan}; --brand-purple: ${T.purple};
  }
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--text-primary); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; overflow: hidden; }
  #erd-header {
    position: fixed; top: 0; left: 0; right: 0; height: 48px;
    background: var(--surface2); border-bottom: 1px solid var(--border);
    display: flex; align-items: center; gap: 10px; padding: 0 16px;
    z-index: 10; box-shadow: 0 1px 4px rgba(0,0,0,.12);
  }
  #erd-header h1 { font-size: 14px; font-weight: 700; color: var(--text-primary); }
  .badge { font-size: 10px; padding: 2px 8px; border-radius: 99px; font-weight: 600; }
  .legend { display: flex; align-items: center; gap: 16px; margin-left: auto; font-size: 11px; color: var(--text-muted); }
  .legend span { display: flex; align-items: center; gap: 5px; }
  .legend-line { display: inline-block; width: 22px; height: 2px; vertical-align: middle; }
  #erd-hint {
    position: fixed; top: 48px; left: 0; right: 0; height: 28px;
    background: var(--bg); border-bottom: 1px solid var(--border);
    display: flex; align-items: center; padding: 0 16px;
    font-size: 10px; color: var(--text-muted); z-index: 9;
  }
  #erd-canvas-wrap {
    position: fixed; top: 76px; left: 0; right: 0; bottom: 0;
    overflow: auto; background: var(--bg);
  }
</style>
</head>
<body>
<div id="erd-header">
  <span style="font-size:16px">🗺</span>
  <h1>ERD — ${appName}</h1>
  <span class="badge" style="background:${T.accent}20;color:${T.accent}">${tables.length} tablas</span>
  <span class="badge" style="background:${T.cyan}20;color:${T.cyan}">${fkCount} FK</span>
  <span class="badge" style="background:${T.purple}20;color:${T.purple}">${listCount} listas</span>
  <div class="legend">
    <span><span class="legend-line" style="background:${T.cyan}"></span>FK / custom_type</span>
    <span><span class="legend-line" style="background:${T.purple};border-top:2px dashed ${T.purple}"></span>Lista (junction)</span>
  </div>
</div>
<div id="erd-hint">🖱 Scroll para navegar · ${maxX}×${maxY}px · ${tables.length} tablas</div>
<div id="erd-canvas-wrap">
  <div style="position:relative;width:${maxX}px;height:${maxY}px">
    <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:.3" xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="dot-grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="${T.textMut}"/></pattern></defs>
      <rect width="100%" height="100%" fill="url(#dot-grid)"/>
    </svg>
    <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" viewBox="0 0 ${maxX} ${maxY}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <marker id="arr-fk"   markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="${T.cyan}"/></marker>
        <marker id="arr-list" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="${T.purple}"/></marker>
      </defs>
      ${arrows}
    </svg>
    ${cards}
  </div>
</div>
</body>
</html>`

  _downloadFile(html, `ERD_${appName}.html`, 'text/html')
  showToast(`✓ ERD descargado como HTML — ${tables.length} tablas`)
}

// ─── Exportar ERD como Draw.io (.drawio) ─────────────────────────────────────
//
// Genera XML compatible con Draw.io / diagrams.net:
//   • Una celda mxCell por tabla (shape=table, swimlane)
//   • Una celda mxCell por campo dentro de cada tabla
//   • Edges para cada relación FK (sólida) y lista (punteada)
//   • Posicionado con el mismo layout automático que el modal visual
//
function exportERD_DrawIO(){
  const tables = filteredTables().filter(t => !t.isDeleted)
  if(!tables.length){ showToast('No hay tablas para exportar'); return }

  const rels   = extractRelations(tables)
  const layout = layoutTables(tables)
  const appName = (state.fileName||'bubble_app').replace(/\.json$/,'')

  let idCounter = 10  // Draw.io reserva 0-9
  const nextId = () => String(idCounter++)

  // ── Celdas de tabla + campos ───────────────────────────────────────────────
  const tableCells = layout.map(({t, x, y}) => {
    const tableId = `tbl_${sqlId(t.name)}`
    const cardH   = erdCardHeight(t)
    const fields  = t.fieldList || []

    const headerCell = `<mxCell id="${tableId}" value="${_xmlEsc(t.name)}" style="shape=table;startSize=${ERD_HEAD_H};fontStyle=1;fontSize=11;fillColor=#19C7E6;fontColor=#ffffff;strokeColor=#19C7E6;align=left;spacingLeft=8;" vertex="1" parent="1">
      <mxGeometry x="${x}" y="${y}" width="${ERD_CARD_W}" height="${cardH}" as="geometry"/>
    </mxCell>`

    // Fila unique_id
    const pkId = nextId()
    const pkCell = `<mxCell id="${pkId}" value="🔑 unique_id — UUID PK" style="shape=tableRow;fontSize=9;fontStyle=1;fillColor=#f59e0b22;fontColor=#f59e0b;strokeColor=#2a2f3a;align=left;spacingLeft=8;" vertex="1" parent="${tableId}">
      <mxGeometry y="${ERD_HEAD_H + ERD_PAD_T}" width="${ERD_CARD_W}" height="${ERD_ROW_H}" as="geometry"/>
    </mxCell>`

    const fieldCells = fields.map((f, i) => {
      const fid   = `fld_${sqlId(t.name)}_${sqlId(f.name||'f'+i)}_${nextId()}`
      const color = fieldTypeColor(f.type)
      const label = `${f.name||'field'}  [${fieldTypeLabel(f.type)}]`
      const isRel = f.type==='custom_type'||f.type==='list'||f.type==='user'
      const fill  = isRel ? color+'18' : 'none'
      return `<mxCell id="${fid}" value="${_xmlEsc(label)}" style="shape=tableRow;fontSize=9;fillColor=${fill};fontColor=${color};strokeColor=#2a2f3a;align=left;spacingLeft=8;" vertex="1" parent="${tableId}">
        <mxGeometry y="${ERD_HEAD_H + ERD_PAD_T + ERD_ROW_H + i * ERD_ROW_H}" width="${ERD_CARD_W}" height="${ERD_ROW_H}" as="geometry"/>
      </mxCell>`
    }).join('\n')

    return headerCell + '\n' + pkCell + '\n' + fieldCells
  }).join('\n\n')

  // ── Edges de relación ──────────────────────────────────────────────────────
  const edgeCells = rels.map(r => {
    const srcId  = `tbl_${sqlId(r.fromTable.name)}`
    const dstId  = `tbl_${sqlId(r.toTable.name)}`
    if(srcId === dstId) return ''
    const eid    = nextId()
    const isList = r.relType === 'list'
    const color  = isList ? '#9747FF' : '#19C7E6'
    const dash   = isList ? 'dashed=1;' : ''
    const label  = _xmlEsc(r.fromField.name + (isList ? ' (list)' : ''))
    return `<mxCell id="${eid}" value="${label}" style="edgeStyle=orthogonalEdgeStyle;${dash}strokeColor=${color};fontColor=${color};fontSize=9;endArrow=block;endFill=1;" edge="1" source="${srcId}" target="${dstId}" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>`
  }).filter(Boolean).join('\n')

  const xml = `<mxfile host="BubbleAnalyzer" modified="${new Date().toISOString()}" agent="Bubble Analyzer ERD Export" version="21.0.0">
  <diagram id="erd_main" name="${_xmlEsc(appName)}">
    <mxGraphModel dx="1422" dy="762" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" pageWidth="1654" pageHeight="1169" math="0" shadow="0">
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        ${tableCells}
        ${edgeCells}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`

  _downloadFile(xml, `ERD_${appName}.drawio`, 'application/xml')
  showToast(`✓ ERD descargado como Draw.io — ${tables.length} tablas, ${rels.length} relaciones`)
}

// ─── Helpers internos de exportación ─────────────────────────────────────────
function _downloadFile(content, filename, mimeType){
  const blob = new Blob([content], {type: mimeType + ';charset=utf-8'})
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click()
  setTimeout(()=>{ URL.revokeObjectURL(url); a.remove() }, 500)
}

function _xmlEsc(str){
  return String(str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')
}
