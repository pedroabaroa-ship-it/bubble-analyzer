// ─── Backend API Workflows ────────────────────────────────────────────────────

// ─── Estado local de filtros ──────────────────────────────────────────────────
const _bwfState = { filter: 'all', query: '' }

// ─── Helpers de badges ───────────────────────────────────────────────────────
function _bwfBadge(label, bg, color) {
  return `<span style="display:inline-flex;align-items:center;padding:2px 7px;border-radius:99px;
                       font-size:10px;font-weight:500;background:${bg};color:${color}">${label}</span>`
}

function _bwfExposedBadge(exposed) {
  return exposed
    ? _bwfBadge('Expuesto', '#FAEEDA', '#854F0B')
    : _bwfBadge('Privado',  '#EAF3DE', '#3B6D11')
}

function _bwfErrorBadge(wrap) {
  return wrap
    ? '<span style="color:#3B6D11;font-size:11px"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle"><polyline points="20,6 9,17 4,12"/></svg></span>'
    : '<span style="color:#A32D2D;font-size:11px;font-weight:600"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> sin manejo</span>'
}

function _bwfParamTypePill(type) {
  const MAP = {
    text: ['#E6F1FB','#185FA5'], number: ['#FAEEDA','#854F0B'],
    date:  ['#EAF3DE','#3B6D11'], boolean: ['#EEEDFE','#3C3489'],
    user:  ['#FAEEDA','#854F0B'], file: ['#E6F1FB','#185FA5'],
  }
  const [bg, c] = MAP[type] || ['#F1EFE8','#5F5E5A']
  return `<span style="font-size:9px;padding:1px 5px;border-radius:4px;background:${bg};color:${c};font-weight:700">${type}</span>`
}

// ─── Tabla de versiones de un workflow ───────────────────────────────────────
function _bwfVersionTable(conn) {
  const unusedCalls = conn.calls.filter(c => c.wfUses === 0)

  const rows = conn.calls.map(fn => {
    const params = fn.params || []
    const paramsHtml = params.length
      ? `<div style="display:flex;flex-wrap:wrap;gap:3px">
           ${params.map(p =>
             `<span style="font-size:10px;padding:1px 7px;border-radius:5px;
                          background:var(--surface2);border:1px solid var(--border);
                          color:var(--text-secondary);white-space:nowrap"
                   title="key: ${p.key} | type: ${p.type}${p.optional ? ' | opcional' : ''}${p.in_url ? ' | en URL' : ''}">
               ${p.key} ${_bwfParamTypePill(p.type)}${p.optional ? ' <span style="color:var(--text-muted);font-size:9px">opt</span>' : ''}
             </span>`
           ).join('')}
         </div>`
      : '<span style="font-size:11px;color:var(--text-muted)">Sin parámetros</span>'

    const wfBadge = fn.wfUses > 0
      ? _bwfBadge(fn.wfUses, '#E6F1FB', '#185FA5')
      : '<span style="font-size:11px;color:var(--text-muted)">0</span>'

    const unusedStyle = fn.wfUses === 0 ? 'opacity:.45' : ''

    return `
      <tr style="border-bottom:0.5px solid var(--border);${unusedStyle}">
        <td style="padding:7px 12px;font-size:11px;font-family:var(--font-mono);color:var(--text-muted)">${fn.name}</td>
        <td style="padding:7px 12px;text-align:center">${_bwfExposedBadge(!fn.private)}</td>
        <td style="padding:7px 12px;text-align:center">${_bwfErrorBadge(fn.wrap_error)}</td>
        <td style="padding:7px 12px;max-width:260px">${paramsHtml}</td>
        <td style="padding:7px 12px;text-align:center;font-family:var(--font-mono);font-size:12px;color:var(--text-secondary)">${fn.action_count || 0}</td>
        <td style="padding:7px 12px;text-align:right">${wfBadge}</td>
      </tr>`
  }).join('')

  const unusedBanner = unusedCalls.length
    ? `<div style="padding:7px 14px;font-size:11px;color:#854F0B;
                   background:#FAEEDA44;border-top:0.5px solid var(--border);
                   display:flex;gap:6px;align-items:center;flex-wrap:wrap">
         <span>Versiones sin uso:</span>
         ${unusedCalls.map(c => `<span style="font-style:italic;font-family:var(--font-mono)">${c.name}</span>`).join(', ')}
       </div>`
    : ''

  return `
    <div style="border-top:0.5px solid var(--border)">
      ${unusedBanner}
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:collapse;min-width:560px">
          <thead>
            <tr style="background:var(--surface2);border-bottom:0.5px solid var(--border)">
              <th style="padding:6px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">ID versión</th>
              <th style="padding:6px 12px;text-align:center;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Acceso</th>
              <th style="padding:6px 12px;text-align:center;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Errores</th>
              <th style="padding:6px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Parámetros</th>
              <th style="padding:6px 12px;text-align:center;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Acciones</th>
              <th style="padding:6px 12px;text-align:right;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Usos WF</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`
}

// ─── Card de un workflow ──────────────────────────────────────────────────────
function _bwfCard(conn, globalIdx) {
  const id          = `bwf-body-${globalIdx}`
  const chevId      = `bwf-chev-${globalIdx}`
  const dotColor    = conn.exposed ? '#BA7517' : '#3B6D11'
  const noUse       = conn.totalWfUses === 0

  const badges = [
    _bwfExposedBadge(conn.exposed),
    conn.no_error_count > 0
      ? _bwfBadge(`${conn.no_error_count} sin error`, '#FCEBEB', '#A32D2D') : '',
    _bwfBadge(`${conn.call_count} ver${conn.call_count !== 1 ? 's' : ''}`, '#F1EFE8', '#5F5E5A'),
    _bwfBadge(`${conn.totalWfUses} uso${conn.totalWfUses !== 1 ? 's' : ''}`, '#E6F1FB', '#185FA5'),
    noUse ? _bwfBadge('Sin uso', '#FCEBEB', '#A32D2D') : '',
  ].filter(Boolean).join('')

  return `
    <div style="border:0.5px solid var(--border);border-radius:10px;overflow:hidden;margin-bottom:8px">
      <!-- Cabecera clicable -->
      <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;cursor:pointer;
                  background:var(--surface);user-select:none"
           onclick="toggleBWF('${id}','${chevId}')"
           onmouseenter="this.style.background='var(--surface2)'"
           onmouseleave="this.style.background='var(--surface)'">
        <div style="width:8px;height:8px;border-radius:50%;background:${dotColor};flex-shrink:0"></div>
        <div style="font-size:13px;font-weight:600;color:var(--text-primary);flex:1;min-width:0;
                    white-space:nowrap;overflow:hidden;text-overflow:ellipsis"
             title="${escapeHtml(conn.name)}">${escapeHtml(conn.name)}</div>
        <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;flex-wrap:wrap">
          ${badges}
        </div>
        <span id="${chevId}" style="font-size:14px;color:var(--text-muted);margin-left:4px;
                                    transition:transform .18s;flex-shrink:0">›</span>
      </div>
      <!-- Cuerpo colapsable -->
      <div id="${id}" style="display:none">
        ${_bwfVersionTable(conn)}
      </div>
    </div>`
}

// ─── Render principal ─────────────────────────────────────────────────────────
function renderBackendWF() {
  const connectors      = state.data.apiConnectors || []
  const totalVersiones  = connectors.reduce((s, c) => s + c.call_count, 0)
  const totalExpuestos  = connectors.filter(c => c.exposed).length
  const totalSinError   = connectors.reduce((s, c) => s + c.no_error_count, 0)

  const emptyState = connectors.length === 0
    ? `<div style="padding:48px;text-align:center;color:var(--text-muted);font-size:13px">
         <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg> No se encontraron Backend Workflows API en el archivo .bubble analizado.
       </div>`
    : ''

  return `<div style="display:flex;flex-direction:column;gap:14px">

    <!-- Métricas rápidas -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px" class="fade-in">
      ${[
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/></svg>', 'Workflows',       connectors.length,  '#4f8ef7', 'rgba(79,142,247,.08)'],
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>', 'Versiones',       totalVersiones,      '#7c3aed', 'rgba(124,58,237,.08)'],
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>', 'Expuestos',       totalExpuestos,      '#f5a623', 'rgba(245,166,35,.08)'],
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',  'Sin error hdlg', totalSinError, totalSinError > 0 ? '#ef4444' : '#3ecf8e',
                                                totalSinError > 0 ? 'rgba(239,68,68,.08)' : 'rgba(62,207,142,.08)'],
      ].map(([icon, label, val, color, bg]) => `
        <div class="metric-card">
          <div class="metric-icon" style="background:${bg}">${icon}</div>
          <div class="metric-value" style="color:${color}">${val}</div>
          <div class="metric-label">${label}</div>
        </div>`).join('')}
    </div>

    <!-- Buscador y filtros -->
    <div class="panel fade-in" style="padding:12px 14px">
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <input id="bwf-search-input"
               type="search"
               placeholder="Buscar workflow…"
               oninput="filterBWF()"
               style="flex:1;min-width:180px;padding:6px 10px;border-radius:7px;
                      border:1px solid var(--border);background:var(--surface2);
                      color:var(--text-primary);font-size:12px;outline:none">
        <div style="display:flex;gap:4px;flex-wrap:wrap">
          ${[
            ['all',     'Todos'],
            ['exposed', 'Expuestos'],
            ['private', 'Privados'],
            ['error',   'Sin error'],
            ['unused',  'Sin uso'],
          ].map(([f, lbl]) =>
            `<button id="bwf-f-${f}" class="btn btn-sm"
                     style="font-size:11px;padding:4px 10px;border-radius:99px;
                            ${f === 'all' ? 'background:var(--text-primary);color:var(--bg);border-color:transparent' : ''}"
                     onclick="setBWFFilter('${f}')">${lbl}</button>`
          ).join('')}
        </div>
        <span id="bwf-count" style="font-size:11px;color:var(--text-muted);margin-left:auto"></span>
      </div>
    </div>

    <!-- Lista de workflows -->
    <div class="panel fade-in" style="padding:0;overflow:hidden">
      <div class="panel-header" style="padding:12px 16px;border-bottom:2px solid var(--border)">
        <div class="panel-title">${ICONS.apis} Backend API Workflows</div>
        <button class="btn btn-sm" onclick="copyBackendWFList()" style="margin-left:auto">
          ${ICONS.copy} Copiar Markdown
        </button>
      </div>
      <div id="bwf-list" style="padding:12px">
        ${emptyState || _bwfRenderFiltered(connectors, 'all', '')}
      </div>
    </div>

    <!-- Buenas prácticas -->
    <div class="panel fade-in">
      <div class="panel-header"><div class="panel-title"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg> Buenas prácticas — Bubble Docs</div></div>
      <div style="padding:14px 18px;display:flex;flex-direction:column;gap:8px;font-size:12px">
        <div class="rec-row"><span class="badge badge-red">CRÍTICO</span><span>Workflows <strong>expuestos</strong> son accesibles desde fuera — deben requerir autenticación.</span></div>
        <div class="rec-row"><span class="badge badge-amber">WARNING</span><span>Agrega manejo de errores en cada versión para que fallos sean capturables.</span></div>
        <div class="rec-row"><span class="badge badge-amber">WARNING</span><span>Versiones con <strong>0 usos</strong> podrían ser obsoletas — revisar antes de mantener.</span></div>
        <div class="rec-row"><span class="badge badge-green">OK</span><span>Usa workflows <strong>privados</strong> para operaciones sensibles — el navegador no puede invocarlos.</span></div>
      </div>
    </div>

  </div>`
}

// ─── Render filtrado de la lista ──────────────────────────────────────────────
function _bwfRenderFiltered(connectors, filter, query) {
  const q = (query || '').toLowerCase()
  const filtered = connectors.filter(c => {
    if (q && !c.name.toLowerCase().includes(q)) return false
    if (filter === 'exposed') return c.exposed
    if (filter === 'private') return !c.exposed
    if (filter === 'error')   return c.no_error_count > 0
    if (filter === 'unused')  return c.totalWfUses === 0
    return true
  })

  const countEl = document.getElementById('bwf-count')
  if (countEl) countEl.textContent = `${filtered.length} de ${connectors.length}`

  if (!filtered.length)
    return `<div style="text-align:center;padding:32px;color:var(--text-muted);font-size:13px">
              Sin resultados para este filtro
            </div>`

  return filtered.map((conn, i) => _bwfCard(conn, i)).join('')
}

// ─── Toggle de accordion ──────────────────────────────────────────────────────
function toggleBWF(bodyId, chevId) {
  const body = document.getElementById(bodyId)
  const chev = document.getElementById(chevId)
  if (!body) return
  const isOpen = body.style.display !== 'none'
  body.style.display = isOpen ? 'none' : 'block'
  if (chev) chev.style.transform = isOpen ? '' : 'rotate(90deg)'
}

// ─── Filtrar ──────────────────────────────────────────────────────────────────
function filterBWF() {
  _bwfState.query = (document.getElementById('bwf-search-input') || {}).value || ''
  const list = document.getElementById('bwf-list')
  if (list) list.innerHTML = _bwfRenderFiltered(state.data.apiConnectors || [], _bwfState.filter, _bwfState.query)
}

function setBWFFilter(f) {
  _bwfState.filter = f
  // Actualiza estilos de botones
  ;['all','exposed','private','error','unused'].forEach(key => {
    const btn = document.getElementById(`bwf-f-${key}`)
    if (!btn) return
    if (key === f) {
      btn.style.background    = 'var(--text-primary)'
      btn.style.color         = 'var(--bg)'
      btn.style.borderColor   = 'transparent'
    } else {
      btn.style.background    = ''
      btn.style.color         = ''
      btn.style.borderColor   = ''
    }
  })
  filterBWF()
}

// ─── Copy Markdown ────────────────────────────────────────────────────────────
function copyBackendWFList() {
  const lines = ['# Backend API Workflows — catálogo completo', '']
  for (const c of state.data.apiConnectors || []) {
    lines.push(`## ${c.name}`)
    lines.push(`- Expuesto: ${c.exposed ? 'Sí <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>' : 'No <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>'}`)
    lines.push(`- Versiones: ${c.call_count} | Usos en WFs: ${c.totalWfUses || 0}`)
    lines.push('')
    lines.push('| ID | Acceso | Errores | Parámetros | Acciones | Usos |')
    lines.push('|----|--------|---------|------------|----------|------|')
    for (const fn of c.calls || []) {
      const params = (fn.params || []).map(p => `${p.key}:${p.type}`).join(', ') || '—'
      lines.push(`| ${fn.name} | ${fn.private ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>'} | ${fn.wrap_error ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle"><polyline points="20,6 9,17 4,12"/></svg>' : '—'} | ${params} | ${fn.action_count || 0} | ${fn.wfUses || 0} |`)
    }
    lines.push('')
  }
  copyToClipboard(lines.join('\n'))
  showToast('Backend WF Catalog copiado en Markdown')
}
