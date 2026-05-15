// ─── Privacy Rules Tab ────────────────────────────────────────────────────────

// ─── Estado local ─────────────────────────────────────────────────────────────
const _prState = { filter: 'all', query: '' }

// ─── Colores y labels de nivel ────────────────────────────────────────────────
const PR_LEVEL_COLOR = {
  ok:       '#3ecf8e',
  critical: '#ef4444',
  high:     '#f59e0b',
  medium:   '#f5a623',
}
const PR_LEVEL_LABEL = { ok: 'OK', critical: 'Crítico', high: 'Alto', medium: 'Medio' }

function privacyRuleMaxLevel(rule) {
  const ambs = rule.ambiguities || []
  if (!ambs.length) return 'ok'
  if (ambs.some(a => a.level === 'critical')) return 'critical'
  if (ambs.some(a => a.level === 'high'))     return 'high'
  return 'medium'
}

// ─── Nivel máximo de una tabla ────────────────────────────────────────────────
function _prTableMaxLevel(rules) {
  return rules.reduce((acc, r) => {
    const l = privacyRuleMaxLevel(r)
    if (l === 'critical' || acc === 'critical') return 'critical'
    if (l === 'high'     || acc === 'high')     return 'high'
    if (l === 'medium'   || acc === 'medium')   return 'medium'
    return 'ok'
  }, 'ok')
}

// ─── Helpers de badges (igual estilo que bwf) ─────────────────────────────────
function _prBadge(label, bg, color) {
  return `<span style="display:inline-flex;align-items:center;padding:2px 7px;border-radius:99px;
                       font-size:10px;font-weight:500;background:${bg};color:${color}">${label}</span>`
}

// ─── Chips de permisos (compactos, para la cabecera del card) ─────────────────
function _prHeaderChips(rules) {
  const anyPublic  = rules.some(r => r.everyone)
  const anyWrite   = rules.some(r => r.autoBinding)
  const anyViewAll = rules.some(r => r.viewAll)
  const chips = []
  if (anyPublic)  chips.push(_prBadge('<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> Público',  '#FEE2E233', '#ef4444'))
  else            chips.push(_prBadge('<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> Auth',      '#D1FAE533', '#3ecf8e'))
  if (anyWrite)   chips.push(_prBadge('<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Write',    '#FEF3C733', '#f59e0b'))
  if (anyViewAll) chips.push(_prBadge('<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> Todos',    '#EDE9FE33', '#9747FF'))
  return chips.join('')
}

// ─── Chips de permisos por regla (para el body de la tabla) ──────────────────
function privacyHealthChips(rule) {
  const chips = []
  if (rule.everyone)
    chips.push('<span class="pr-chip pr-chip-danger"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> Público</span>')
  else
    chips.push('<span class="pr-chip pr-chip-ok"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> Auth</span>')
  if (rule.autoBinding) chips.push('<span class="pr-chip pr-chip-warn"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Write</span>')
  if (rule.viewAll)     chips.push('<span class="pr-chip pr-chip-purple"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> Todos</span>')
  if (rule.canSearch)   chips.push('<span class="pr-chip pr-chip-blue"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg> Search</span>')
  if (rule.viewAttach)  chips.push('<span class="pr-chip pr-chip-blue"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg> Adj.</span>')
  return chips.join('')
}

// ─── Campos afectados ─────────────────────────────────────────────────────────
function privacyFieldsCell(rule) {
  if (rule.viewAll && (!rule.bindingFields || !rule.bindingFields.length))
    return '<span style="font-size:11px;color:var(--text-muted);font-style:italic">Todos los campos</span>'
  const fields = rule.bindingFields || []
  if (!fields.length) return '<span style="font-size:11px;color:var(--text-muted)">—</span>'
  const shown = fields.slice(0, 5).map(f => `<span class="pr-field-tag">${f}</span>`).join('')
  const extra = fields.length > 5
    ? `<span style="font-size:10px;color:var(--text-muted)">+${fields.length - 5}</span>` : ''
  return `<div style="display:flex;flex-wrap:wrap;gap:3px;align-items:center">${shown}${extra}</div>`
}

// ─── Alertas de ambigüedad ────────────────────────────────────────────────────
function privacyAmbCell(rule) {
  const ambs = rule.ambiguities || []
  if (!ambs.length) return '<span style="color:#3ecf8e;font-size:11px"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle"><polyline points="20,6 9,17 4,12"/></svg> Sin alertas</span>'
  const icons = { critical: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>', high: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', medium: '<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none" style="display:inline-block;vertical-align:middle"><polygon points="12,2 22,12 12,22 2,12"/></svg>' }
  return ambs.map(a =>
    `<div style="font-size:11px;color:${PR_LEVEL_COLOR[a.level] || PR_LEVEL_COLOR.medium};line-height:1.5">
      ${icons[a.level] || '<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none" style="display:inline-block;vertical-align:middle"><polygon points="12,2 22,12 12,22 2,12"/></svg>'} ${a.label}
    </div>`
  ).join('')
}

// ─── Tabla de reglas de una tabla (cuerpo del card) ──────────────────────────
function _prRulesTable(rules) {
  const rows = rules.map(rule => {
    const level = privacyRuleMaxLevel(rule)
    const color = PR_LEVEL_COLOR[level]
    const dot   = `<span style="display:inline-block;width:7px;height:7px;border-radius:50%;
                               background:${color};flex-shrink:0"></span>`
    return `<tr style="border-bottom:0.5px solid var(--border)">
      <td style="padding:7px 12px;font-size:12px;font-weight:600;color:var(--text-primary)">${rule.label || 'Sin nombre'}</td>
      <td style="padding:7px 12px;font-size:11px;color:var(--text-secondary);max-width:200px;line-height:1.4">${rule.condDesc || '—'}</td>
      <td style="padding:7px 12px">${privacyHealthChips(rule)}</td>
      <td style="padding:7px 12px">${privacyFieldsCell(rule)}</td>
      <td style="padding:7px 12px">
        <div style="display:flex;align-items:center;gap:5px">
          ${dot}
          <span style="font-size:11px;color:${color};font-weight:600">${PR_LEVEL_LABEL[level]}</span>
        </div>
      </td>
      <td style="padding:7px 12px">${privacyAmbCell(rule)}</td>
    </tr>`
  }).join('')

  return `
    <div style="border-top:0.5px solid var(--border)">
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:collapse;min-width:560px">
          <thead>
            <tr style="background:var(--surface2);border-bottom:0.5px solid var(--border)">
              <th style="padding:6px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Regla</th>
              <th style="padding:6px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Condición de acceso</th>
              <th style="padding:6px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Permisos</th>
              <th style="padding:6px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Campos afectados</th>
              <th style="padding:6px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Estado</th>
              <th style="padding:6px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Alertas</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`
}

// ─── Card de una tabla (accordion, igual patrón que _bwfCard) ────────────────
function _prTableCard(tableName, rules, globalIdx) {
  const bodyId   = `pr-body-${globalIdx}`
  const chevId   = `pr-chev-${globalIdx}`
  const level    = _prTableMaxLevel(rules)
  const dotColor = PR_LEVEL_COLOR[level]

  const totalAmbs = rules.reduce((s, r) => s + (r.ambiguities || []).length, 0)
  const critCount = rules.filter(r => privacyRuleMaxLevel(r) === 'critical').length
  const pubCount  = rules.filter(r => r.everyone).length

  const badges = [
    _prHeaderChips(rules),
    _prBadge(`${rules.length} regla${rules.length !== 1 ? 's' : ''}`, '#F1EFE8', '#5F5E5A'),
    totalAmbs > 0
      ? _prBadge(`${totalAmbs} alerta${totalAmbs !== 1 ? 's' : ''}`, `${dotColor}22`, dotColor)
      : _prBadge('<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle"><polyline points="20,6 9,17 4,12"/></svg> Sin alertas', '#EAF3DE', '#3B6D11'),
  ].filter(Boolean).join('')

  return `
    <div style="border:0.5px solid var(--border);border-radius:10px;overflow:hidden;margin-bottom:8px" id="pr-table-${CSS.escape ? CSS.escape(tableName) : tableName.replace(/\s+/g,'-')}">
      <!-- Cabecera clicable -->
      <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;cursor:pointer;
                  background:var(--surface);user-select:none"
           onclick="togglePRCard('${bodyId}','${chevId}')"
           onmouseenter="this.style.background='var(--surface2)'"
           onmouseleave="this.style.background='var(--surface)'">
        <!-- Dot de nivel -->
        <div style="width:8px;height:8px;border-radius:50%;background:${dotColor};flex-shrink:0"></div>
        <!-- Nombre de tabla -->
        <div style="font-size:13px;font-weight:600;color:var(--text-primary);flex:1;min-width:0;
                    white-space:nowrap;overflow:hidden;text-overflow:ellipsis"
             title="${escapeHtml(tableName)}">${escapeHtml(tableName)}</div>
        <!-- Badges -->
        <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;flex-wrap:wrap">
          ${badges}
        </div>
        <!-- Botón ver en DB -->
        <button class="btn btn-sm"
                style="font-size:10px;padding:2px 8px;opacity:.55;flex-shrink:0"
                onclick="event.stopPropagation();navigateToDatabase('${escapeHtml(tableName).replace(/'/g,"\\'")}')"
                title="Ver tabla en Base de datos">
          ${ICONS.database}
        </button>
        <!-- Chevron -->
        <span id="${chevId}"
              style="font-size:14px;color:var(--text-muted);margin-left:2px;
                     transition:transform .18s;flex-shrink:0">›</span>
      </div>
      <!-- Cuerpo colapsable -->
      <div id="${bodyId}" style="display:none">
        ${_prRulesTable(rules)}
      </div>
    </div>`
}

// ─── Render filtrado de cards ─────────────────────────────────────────────────
function _prRenderFiltered(byTable, tableIds, filter, query) {
  const q = (query || '').toLowerCase()

  const filtered = tableIds.filter(name => {
    if (q && !name.toLowerCase().includes(q)) return false
    const rules = byTable[name]
    if (filter === 'critical') return rules.some(r => privacyRuleMaxLevel(r) === 'critical')
    if (filter === 'public')   return rules.some(r => r.everyone)
    if (filter === 'write')    return rules.some(r => r.autoBinding)
    if (filter === 'ok')       return rules.every(r => privacyRuleMaxLevel(r) === 'ok')
    return true
  })

  const countEl = document.getElementById('pr-count')
  if (countEl) countEl.textContent = `${filtered.length} de ${tableIds.length} tablas`

  if (!filtered.length)
    return `<div style="text-align:center;padding:32px;color:var(--text-muted);font-size:13px">
              Sin resultados para este filtro
            </div>`

  return filtered.map((name, i) => _prTableCard(name, byTable[name], i)).join('')
}

// ─── Render principal ─────────────────────────────────────────────────────────
function renderPrivacy() {
  // Recolecta todas las privacy rules de todas las tablas
  const allRules = []
  ;(state.data.tableList || []).forEach(t => {
    ;(t.privacyRules || []).forEach(rule => {
      allRules.push({ tableName: t.name, rule })
    })
  })

  if (!allRules.length) {
    return `<div class="panel fade-in" style="text-align:center;padding:48px;color:var(--text-muted)">
      <div style="font-size:32px;margin-bottom:12px"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div>
      <div style="font-size:14px">No se encontraron Privacy Rules en esta app</div>
    </div>`
  }

  // Totales para métricas
  const totalRules    = allRules.length
  const totalAlerts   = allRules.reduce((s, { rule }) => s + (rule.ambiguities || []).length, 0)
  const criticalCount = allRules.filter(({ rule }) => privacyRuleMaxLevel(rule) === 'critical').length
  const publicCount   = allRules.filter(({ rule }) => rule.everyone).length
  const writeCount    = allRules.filter(({ rule }) => rule.autoBinding).length

  // Agrupa por tabla
  const byTable  = {}
  allRules.forEach(({ tableName, rule }) => {
    if (!byTable[tableName]) byTable[tableName] = []
    byTable[tableName].push(rule)
  })
  const tableIds = Object.keys(byTable)

  // Guarda en estado para filtrado dinámico
  _prState._byTable  = byTable
  _prState._tableIds = tableIds

  return `<div style="display:flex;flex-direction:column;gap:14px">

    <!-- Métricas rápidas -->
    <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:12px" class="fade-in">
      ${[
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>', 'Tablas',        tableIds.length, '#4f8ef7',  'rgba(79,142,247,.08)'],
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>', 'Reglas',        totalRules,       '#7c3aed',  'rgba(124,58,237,.08)'],
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',  'Alertas',       totalAlerts,      totalAlerts > 0 ? '#f59e0b' : '#3ecf8e',
                                                  totalAlerts > 0 ? 'rgba(245,158,11,.08)' : 'rgba(62,207,142,.08)'],
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>', 'Críticas',      criticalCount,    criticalCount > 0 ? '#ef4444' : '#3ecf8e',
                                                  criticalCount > 0 ? 'rgba(239,68,68,.08)' : 'rgba(62,207,142,.08)'],
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>', 'Públicas',      publicCount,      publicCount > 0 ? '#ef4444' : '#3ecf8e',
                                                  publicCount > 0 ? 'rgba(239,68,68,.08)' : 'rgba(62,207,142,.08)'],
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
        <input id="pr-search-input"
               type="search"
               placeholder="Buscar tabla…"
               oninput="filterPR()"
               style="flex:1;min-width:180px;padding:6px 10px;border-radius:7px;
                      border:1px solid var(--border);background:var(--surface2);
                      color:var(--text-primary);font-size:12px;outline:none">
        <div style="display:flex;gap:4px;flex-wrap:wrap">
          ${[
            ['all',      'Todos'],
            ['critical', '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg> Críticas'],
            ['public',   '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> Públicas'],
            ['write',    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Con escritura'],
            ['ok',       '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle"><polyline points="20,6 9,17 4,12"/></svg> OK'],
          ].map(([f, lbl]) =>
            `<button id="pr-f-${f}" class="btn btn-sm"
                     style="font-size:11px;padding:4px 10px;border-radius:99px;
                            ${f === 'all' ? 'background:var(--text-primary);color:var(--bg);border-color:transparent' : ''}"
                     onclick="setPRFilter('${f}')">${lbl}</button>`
          ).join('')}
        </div>
        <span id="pr-count" style="font-size:11px;color:var(--text-muted);margin-left:auto"></span>
      </div>
    </div>

    <!-- Lista de cards por tabla -->
    <div class="panel fade-in" style="padding:0;overflow:hidden">
      <div class="panel-header" style="padding:12px 16px;border-bottom:2px solid var(--border)">
        <div class="panel-title">${ICONS.database} Privacy Rules — ${tableIds.length} tabla${tableIds.length !== 1 ? 's' : ''}</div>
        <div style="display:flex;gap:6px;margin-left:auto">
          <button onclick="document.querySelectorAll('[id^=pr-body-]').forEach(el=>{el.style.display='block'});document.querySelectorAll('[id^=pr-chev-]').forEach(el=>{el.style.transform='rotate(90deg)'})"
                  style="font-size:10px;padding:2px 8px;border-radius:4px;border:1px solid var(--border);
                         background:var(--surface2);color:var(--text-secondary);cursor:pointer">
            Expandir todo
          </button>
          <button onclick="document.querySelectorAll('[id^=pr-body-]').forEach(el=>{el.style.display='none'});document.querySelectorAll('[id^=pr-chev-]').forEach(el=>{el.style.transform=''})"
                  style="font-size:10px;padding:2px 8px;border-radius:4px;border:1px solid var(--border);
                         background:var(--surface2);color:var(--text-secondary);cursor:pointer">
            Colapsar todo
          </button>
        </div>
      </div>
      <div id="pr-list" style="padding:12px">
        ${_prRenderFiltered(byTable, tableIds, 'all', '')}
      </div>
    </div>

  </div>`
}

// ─── Toggle del accordion ─────────────────────────────────────────────────────
function togglePRCard(bodyId, chevId) {
  const body = document.getElementById(bodyId)
  const chev = document.getElementById(chevId)
  if (!body) return
  const isOpen = body.style.display !== 'none'
  body.style.display = isOpen ? 'none' : 'block'
  if (chev) chev.style.transform = isOpen ? '' : 'rotate(90deg)'
}

// ─── Filtrar ──────────────────────────────────────────────────────────────────
function filterPR() {
  _prState.query = (document.getElementById('pr-search-input') || {}).value || ''
  const list = document.getElementById('pr-list')
  if (list) list.innerHTML = _prRenderFiltered(
    _prState._byTable  || {},
    _prState._tableIds || [],
    _prState.filter,
    _prState.query
  )
}

function setPRFilter(f) {
  _prState.filter = f
  ;['all', 'critical', 'public', 'write', 'ok'].forEach(key => {
    const btn = document.getElementById(`pr-f-${key}`)
    if (!btn) return
    if (key === f) {
      btn.style.background  = 'var(--text-primary)'
      btn.style.color       = 'var(--bg)'
      btn.style.borderColor = 'transparent'
    } else {
      btn.style.background  = ''
      btn.style.color       = ''
      btn.style.borderColor = ''
    }
  })
  filterPR()
}

// ─── Jump a tabla por anchor (compatibilidad con navegación desde DB) ─────────
function jumpToPrivacyTable(tableName) {
  if (!tableName) return
  state.privacyAnchor = tableName
  const safeId = tableName.replace(/\s+/g, '-')
  const id     = `pr-table-${safeId}`
  const el     = document.getElementById(id)
  if (el) {
    document.querySelectorAll('.pr-table-highlighted').forEach(e => e.classList.remove('pr-table-highlighted'))
    el.classList.add('pr-table-highlighted')
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })

    // También expandir el card si está cerrado
    const cards = el.querySelectorAll('[id^=pr-body-]')
    cards.forEach(b => { if (b.style.display === 'none') b.style.display = 'block' })

    setTimeout(() => el.classList.remove('pr-table-highlighted'), 2500)
  }
}

// ─── Navegar de vuelta a Database ─────────────────────────────────────────────
function navigateToDatabase(tableName) {
  state.currentTab    = 'database'
  state.privacyAnchor = null
  renderTab()
}

// ─── Scroll y highlight al cargar con anchor ──────────────────────────────────
function bindPrivacyEvents() {
  const anchor = state.privacyAnchor
  if (!anchor) return
  setTimeout(() => {
    jumpToPrivacyTable(anchor)
    setTimeout(() => { state.privacyAnchor = null }, 2500)
  }, 80)
}
