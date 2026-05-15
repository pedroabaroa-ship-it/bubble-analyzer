// ─── Risks ────────────────────────────────────────────────────────────────────
function renderRisks() {
  const d = state.data
  const eff = effectiveRisks()

  // Conteos usando niveles efectivos, excluyendo descartados
  const active   = eff.filter(r => !r.dismissed)
  const crits    = active.filter(r => r.effectiveLevel === 'critical').length
  const highs    = active.filter(r => r.effectiveLevel === 'high').length
  const meds     = active.filter(r => r.effectiveLevel === 'medium').length
  const lows     = active.filter(r => r.effectiveLevel === 'low').length
  const dismissed = eff.filter(r => r.dismissed).length

  const hs = d.healthScores || { balanced: d.healthScore, security: d.healthScore, scalability: d.healthScore, maintainability: d.healthScore }
  const scoreColor  = s => s >= 80 ? 'var(--green)' : s >= 60 ? 'var(--amber)' : 'var(--red)'
  const scoreLabel  = s => s >= 80 ? 'Saludable' : s >= 60 ? 'Atención' : 'Crítico'

  const scoreDefs = [
    ['balanced',       '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><line x1="12" y1="3" x2="12" y2="21"/><path d="M3 6l9-3 9 3"/><path d="M6 12a3 3 0 0 1-3 3h0a3 3 0 0 1-3-3l3-6 3 6z"/><path d="M18 12a3 3 0 0 1-3 3h0a3 3 0 0 1-3-3l3-6 3 6z"/></svg> Balanceado',      'Riesgos ponderados por tamaño del proyecto y densidad de incidencias'],
    ['security',       '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg> Seguridad',         'Pondera fuerte riesgos de seguridad y privacidad'],
    ['scalability',    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><polyline points="23,6 13.5,15.5 8.5,10.5 1,18"/><polyline points="17,6 23,6 23,12"/></svg> Escalabilidad',  'Densidad de workflows, tablas anchas y cuellos de botella'],
    ['maintainability','<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg> Mantenibilidad', 'Complejidad, plugins no identificados y fiabilidad'],
  ]

  // Lista filtrada para la tabla (incluye opción de ver descartados)
  let list = eff
  if (state.risksFilter !== 'all' && state.risksFilter !== 'dismissed') {
    list = list.filter(r => !r.dismissed && r.effectiveLevel === state.risksFilter)
  } else if (state.risksFilter === 'dismissed') {
    list = list.filter(r => r.dismissed)
  } else {
    // 'all' → activos únicamente por default; descartados en pestaña aparte
    list = list.filter(r => !r.dismissed)
  }

  // Número de flags de mantenimiento activos
  const maintenanceCount = Object.values(state.maintenanceFlags).filter(f => f.trash).length

  // Filtro de mantenimiento: 'all' | 'trash' | 'clean'
  const maintFilter = state.maintenanceFilter || 'all'
  const allContainers = [...state.data.pageList, ...state.data.reusableList]
    .sort((a, b) => a.workflows - b.workflows)
  const maintList = allContainers.filter(item => {
    const mf = state.maintenanceFlags[item.name] || { trash: false }
    if (maintFilter === 'trash') return mf.trash
    if (maintFilter === 'clean') return !mf.trash
    return true
  })

  return `
<div style="display:flex;flex-direction:column;gap:16px">

  <!-- SCORES -->
  <div class="panel fade-in" style="padding:20px">
    <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:.07em;margin-bottom:14px">
      Scores de Salud — recalculados en tiempo real según tus overrides
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
      ${scoreDefs.map(([key, label, desc]) => `
        <div style="background:var(--surface2);border-radius:10px;padding:14px 16px;border:1px solid var(--border)">
          <div style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-bottom:6px">${label}</div>
          <div style="font-size:26px;font-weight:800;font-family:var(--font-mono);color:${scoreColor(hs[key])}">${hs[key]}<span style="font-size:12px;color:var(--text-muted);font-weight:400">/100</span></div>
          <div style="font-size:11px;color:${scoreColor(hs[key])};font-weight:500;margin-bottom:8px">${scoreLabel(hs[key])}</div>
          <div class="bar-track" style="height:5px"><div class="bar-fill" style="width:${hs[key]}%;background:${scoreColor(hs[key])}"></div></div>
          <div style="font-size:10px;color:var(--text-muted);margin-top:6px;line-height:1.4">${desc}</div>
        </div>`).join('')}
    </div>
  </div>

  <!-- RESUMEN COUNTS -->
  <div style="display:grid;grid-template-columns:1fr repeat(5,auto);gap:12px;align-items:center">
    <div class="panel fade-in" style="padding:16px 20px;display:flex;align-items:center;gap:16px">
      <div>
        <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em">Score Principal (Balanceado)</div>
        <div style="font-size:28px;font-weight:800;font-family:var(--font-mono);color:${scoreColor(hs.balanced)}">${hs.balanced}<span style="font-size:14px;color:var(--text-muted)">/100</span></div>
        <div style="font-size:12px;color:${scoreColor(hs.balanced)};font-weight:500">${scoreLabel(hs.balanced)}</div>
      </div>
      <div style="flex:1"><div class="bar-track" style="height:8px"><div class="bar-fill" style="width:${hs.balanced}%;background:${scoreColor(hs.balanced)}"></div></div></div>
    </div>
    ${[
      ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>','Crítico', crits,'var(--red)'],
      ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>','Alto', highs,'var(--amber)'],
      ['<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none" style="display:inline-block;vertical-align:middle"><polygon points="12,2 22,12 12,22 2,12"/></svg>','Medio', meds,'var(--amber)'],
      ['·','Bajo', lows,'var(--text-muted)'],
      ['<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><polyline points="20 6 9 17 4 12"/></svg>','N/A', dismissed,'var(--green)'],
    ].map(([icon,lbl,n,col]) => `
      <div class="panel fade-in" style="padding:14px 18px;text-align:center;min-width:80px">
        <div style="font-size:18px;margin-bottom:4px;color:${col}">${icon}</div>
        <div style="font-size:22px;font-weight:800;font-family:var(--font-mono);color:${col}">${n}</div>
        <div style="font-size:11px;color:var(--text-muted)">${lbl}</div>
      </div>`).join('')}
  </div>

  <!-- TABLA DE RIESGOS -->
  <div class="panel fade-in">
    <div class="filter-bar">
      <div class="filter-toggle-group">
        <button class="filter-toggle ${state.risksFilter==='all'?'active':''}" data-risk="all">Activos (${active.length})</button>
        <button class="filter-toggle ${state.risksFilter==='critical'?'active':''}" data-risk="critical">Críticos (${crits})</button>
        <button class="filter-toggle ${state.risksFilter==='high'?'active':''}" data-risk="high">Altos (${highs})</button>
        <button class="filter-toggle ${state.risksFilter==='medium'?'active':''}" data-risk="medium">Medios (${meds})</button>
        <button class="filter-toggle ${state.risksFilter==='low'?'active':''}" data-risk="low">Bajos (${lows})</button>
        <button class="filter-toggle ${state.risksFilter==='dismissed'?'active':''}" data-risk="dismissed"
          style="${dismissed>0?'color:var(--green)':''}">
          No aplica (${dismissed})
        </button>
      </div>
      <span class="results-count">${list.length} hallazgo(s)</span>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th style="width:32px"></th>
            <th>Nivel</th>
            <th>Categoría</th>
            <th>Hallazgo</th>
            <th>Recomendación (Bubble Docs)</th>
            <th>Contenedor</th>
          </tr>
        </thead>
        <tbody>
          ${list.length ? list.map(r => {
            const rowOpacity = r.dismissed ? 'opacity:.45' : ''
            return `
            <tr style="${rowOpacity};transition:opacity .2s" data-risk-idx="${r._idx}">
              <!-- Check / dismiss -->
              <td style="text-align:center;padding:8px 4px">
                <button class="risk-dismiss-btn" data-idx="${r._idx}" title="${r.dismissed?'Reactivar riesgo':'Marcar como No aplica'}"
                  style="background:none;border:1.5px solid ${r.dismissed?'var(--green)':'var(--border)'};border-radius:5px;width:22px;height:22px;cursor:pointer;display:flex;align-items:center;justify-content:center;color:${r.dismissed?'var(--green)':'var(--text-muted)'};transition:all .15s">
                  ${r.dismissed
                    ? '<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>'
                    : '<svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M9 6V4h6v2"/></svg>'}
                </button>
              </td>
              <!-- Nivel efectivo -->
              <td>${riskLevelBadge(r.effectiveLevel)}</td>
              <!-- Categoría -->
              <td>${catBadge(r.category)}</td>
              <!-- Hallazgo -->
              <td class="td-name" style="max-width:160px">${r.title}</td>
              <!-- Recomendación -->
              <td style="font-size:11px;color:var(--text-secondary);max-width:320px;line-height:1.6">
                ${r.detail}
                ${r.ref?`<div style="margin-top:4px;font-size:10px;color:var(--accent)">${r.ref}</div>`:''}
              </td>
              <!-- Contenedor -->
              <td style="font-size:12px;color:var(--text-muted);white-space:nowrap">${r.container}</td>
            </tr>`
          }).join('') : `
            <tr>
              <td colspan="6" style="text-align:center;color:var(--text-muted);padding:40px">
                <div style="font-size:24px;margin-bottom:10px">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="display:inline-block;vertical-align:middle"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22,4 12,14.01 9,11.01"/></svg>
                </div>
                ${state.risksFilter === 'dismissed' ? 'Sin riesgos marcados como No aplica.' : 'No se detectaron riesgos con los filtros actuales.'}
              </td>
            </tr>`}
        </tbody>
      </table>
    </div>
  </div>

  <!-- MANTENIMIENTO: Páginas / Reutilizables basura -->
  <div class="panel fade-in" style="padding:0">
    <div class="filter-bar" style="border-radius:10px 10px 0 0;border-bottom:1px solid var(--border)">
      <div style="display:flex;align-items:center;gap:8px">
        <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="color:var(--amber)"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
        <span style="font-size:12px;font-weight:600;color:var(--text-primary)">Mantenimiento — Páginas / Reutilizables basura</span>
        ${maintenanceCount > 0
          ? `<span class="badge badge-amber">${maintenanceCount} marcados</span>`
          : ''}
      </div>
      <div style="display:flex;align-items:center;gap:8px">
        <div class="filter-toggle-group">
          <button class="filter-toggle ${maintFilter==='all'?'active':''}" data-maint="all">Todos (${allContainers.length})</button>
          <button class="filter-toggle ${maintFilter==='trash'?'active':''}" data-maint="trash"
            style="${maintenanceCount>0?'color:var(--red)':''}">En mantenimiento (${maintenanceCount})</button>
          <button class="filter-toggle ${maintFilter==='clean'?'active':''}" data-maint="clean">Sin marcar (${allContainers.length - maintenanceCount})</button>
        </div>
      </div>
    </div>

    <div class="table-wrap" style="max-height:320px">
      <table>
        <thead>
          <tr>
            <th style="width:36px">Basura</th>
            <th>Nombre</th>
            <th>Tipo</th>
            <th>Workflows</th>
            <th>Custom States</th>
          </tr>
        </thead>
        <tbody>
          ${maintList.map(item => {
            const mf = state.maintenanceFlags[item.name] || { trash: false }
            return `
            <tr style="${mf.trash?'opacity:.5;background:rgba(245,101,101,.04)':''};transition:opacity .2s">
              <td style="text-align:center">
                <button class="maint-trash-btn" data-name="${escapeHtml(item.name)}" title="${mf.trash?'Desmarcar':'Marcar como basura'}"
                  style="background:none;border:1.5px solid ${mf.trash?'var(--red)':'var(--border)'};border-radius:5px;width:22px;height:22px;cursor:pointer;display:flex;align-items:center;justify-content:center;color:${mf.trash?'var(--red)':'var(--text-muted)'};margin:0 auto;transition:all .15s">
                  <svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M9 6V4h6v2"/></svg>
                </button>
              </td>
              <td class="td-name">${item.name}</td>
              <td><span class="badge ${item.kind==='page'?'badge-blue':'badge-teal'}" style="font-size:10px">${item.kind==='page'?'Página':'Reutilizable'}</span></td>
              <td style="font-size:12px;font-family:var(--font-mono)">${item.workflows}</td>
              <td style="font-size:12px;font-family:var(--font-mono)">${item.customStates}</td>
            </tr>`
          }).join('')}
        </tbody>
      </table>
    </div>
  </div>

</div>`
}

// ─── Eventos: overrides de riesgos + mantenimiento ───────────────────────────
function bindRisksEvents() {
  // Filtros de nivel de riesgo
  document.querySelectorAll('.filter-toggle[data-risk]').forEach(btn =>
    btn.addEventListener('click', () => {
      state.risksFilter = btn.dataset.risk
      document.getElementById('content').innerHTML = renderRisks()
      bindRisksEvents()
    })
  )

  // Filtros de mantenimiento
  document.querySelectorAll('.filter-toggle[data-maint]').forEach(btn =>
    btn.addEventListener('click', () => {
      state.maintenanceFilter = btn.dataset.maint
      document.getElementById('content').innerHTML = renderRisks()
      bindRisksEvents()
    })
  )

  // Toggle dismiss (No aplica / Reactivar)
  document.querySelectorAll('.risk-dismiss-btn').forEach(btn =>
    btn.addEventListener('click', () => {
      const idx = btn.dataset.idx
      const ov  = getRiskOverride(idx)
      state.riskOverrides[idx] = { ...ov, dismissed: !ov.dismissed }
      recalcHealthScores()
      document.getElementById('content').innerHTML = renderRisks()
      bindRisksEvents()
    })
  )

  // Toggle trash en mantenimiento — auto-dismiss riesgos del contenedor
  document.querySelectorAll('.maint-trash-btn').forEach(btn =>
    btn.addEventListener('click', () => {
      const name = btn.dataset.name
      const mf   = state.maintenanceFlags[name] || { trash: false }
      const nextTrash = !mf.trash
      state.maintenanceFlags[name] = { ...mf, trash: nextTrash }

      // Auto-dismiss / reactivar todos los riesgos cuyo contenedor coincide
      state.data.risks.forEach((r, i) => {
        if (r.container === name) {
          const ov = getRiskOverride(i)
          // Solo aplicar auto-dismiss; si el usuario ya lo había descartado manualmente, respetar
          state.riskOverrides[i] = { ...ov, dismissed: nextTrash }
        }
      })

      recalcHealthScores()
      document.getElementById('content').innerHTML = renderRisks()
      bindRisksEvents()
    })
  )
}
