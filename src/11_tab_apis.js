// ─── APIs & Servicios ─────────────────────────────────────────────────────────

// ─── Estado local ─────────────────────────────────────────────────────────────
const _apisState = { openSections: { collections: true, containers: false, schedule: false, recs: false } }

// ─── Toggle de sección principal ─────────────────────────────────────────────
function toggleAPIsSection(key) {
  const body = document.getElementById(`apis-sec-${key}`)
  const chev = document.getElementById(`apis-chev-${key}`)
  if (!body) return
  const isOpen = body.style.display !== 'none'
  body.style.display = isOpen ? 'none' : 'block'
  if (chev) chev.style.transform = isOpen ? '' : 'rotate(90deg)'
  _apisState.openSections[key] = !isOpen
}

// ─── Helper de sección accordion (igual patrón que _bwfCard) ─────────────────
function _apisSectionWrap({ key, icon, title, badge, defaultOpen = false, content }) {
  const chevStyle = defaultOpen ? 'transform:rotate(90deg)' : ''
  const bodyStyle = defaultOpen ? '' : 'display:none'
  return `
    <div style="border:0.5px solid var(--border);border-radius:10px;overflow:hidden">
      <!-- Cabecera -->
      <div style="display:flex;align-items:center;gap:10px;padding:12px 16px;cursor:pointer;
                  background:var(--surface);user-select:none"
           onclick="toggleAPIsSection('${key}')"
           onmouseenter="this.style.background='var(--surface2)'"
           onmouseleave="this.style.background='var(--surface)'">
        <span style="font-size:15px;flex-shrink:0">${icon}</span>
        <span style="font-size:13px;font-weight:600;color:var(--text-primary);flex:1">${title}</span>
        ${badge ? `<span style="font-size:11px;padding:2px 9px;border-radius:99px;
                               background:var(--surface2);color:var(--text-muted);
                               border:1px solid var(--border);flex-shrink:0">${badge}</span>` : ''}
        <span id="apis-chev-${key}"
              style="font-size:14px;color:var(--text-muted);transition:transform .18s;
                     flex-shrink:0;${chevStyle}">›</span>
      </div>
      <!-- Cuerpo -->
      <div id="apis-sec-${key}" style="border-top:0.5px solid var(--border);${bodyStyle}">
        ${content}
      </div>
    </div>`
}

// ─── Render principal ─────────────────────────────────────────────────────────
function renderAPIs() {
  const d        = state.data
  const allItems = [...d.pageList, ...d.reusableList]
  const apiPages   = allItems.filter(p => (p.apiCalls?.api    || 0) > 0).sort((a, b) => b.apiCalls.api     - a.apiCalls.api)
  const schedPages = allItems.filter(p => (p.apiCalls?.schedule || 0) > 0).sort((a, b) => b.apiCalls.schedule - a.apiCalls.schedule)
  const totalApi   = allItems.reduce((s, p) => s + (p.apiCalls?.api     || 0), 0)
  const totalSched = allItems.reduce((s, p) => s + (p.apiCalls?.schedule || 0), 0)

  // ═══════════════════════════════════════════════════════════════════════════
  // SECCIÓN 1 — API Collections
  // ═══════════════════════════════════════════════════════════════════════════
  const CONNECTOR_COLORS = [
    '#FF9900','#635BFF','#34A853','#06B6D4','#F59E0B',
    '#1A56DB','#16A34A','#EF4444','#8B5CF6','#9DA4AE',
  ]
  const KNOWN_COLORS = {
    aws:'#FF9900', stripe:'#635BFF', sheety:'#34A853', snowflake:'#29B5E8',
    csat:'#06B6D4', fispal:'#F59E0B', bubble:'#1A56DB', supabase:'#3ECF8E',
    sie:'#16A34A', twilio:'#F22F46', sendgrid:'#1A82E2', airtable:'#18BFFF',
    zapier:'#FF4A00', openai:'#10A37F', fivetran:'#0073E6',
  }
  const METHOD_COLORS = {
    GET:'#16A34A', POST:'#2563EB', PUT:'#D97706', PATCH:'#7C3AED', DELETE:'#DC2626',
  }
  const POI_STYLES = {
    private:    { bg:'#FEE2E2', color:'#991B1B', border:'#FECACA', icon:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' },
    public:     { bg:'#DBEAFE', color:'#1E40AF', border:'#BFDBFE', icon:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>' },
    url:        { bg:'#F3F4F6', color:'#374151', border:'#D1D5DB', icon:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>' },
    header:     { bg:'#D1FAE5', color:'#065F46', border:'#6EE7B7', icon:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>' },
    optional:   { bg:'#FEF9C3', color:'#713F12', border:'#FDE68A', icon:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>' },
    returns:    { bg:'#EDE9FE', color:'#5B21B6', border:'#DDD6FE', icon:'↩' },
    getheaders: { bg:'#E0F2FE', color:'#0C4A6E', border:'#BAE6FD', icon:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' },
    wraperror:  { bg:'#FFF7ED', color:'#9A3412', border:'#FED7AA', icon:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/></svg>' },
  }
  const POI_LABELS = {
    private:'Param privado', public:'Param expuesto', url:'Param URL',
    header:'Header privado', optional:'Opcional', returns:'Retorna campos',
    getheaders:'Expone headers respuesta', wraperror:'Include errors in response',
  }

  const rawConnectors = state.data.connectorCalls || []
  let _colorIdx = 0
  rawConnectors.forEach(c => {
    const nameKey = c.name.toLowerCase().replace(/[^a-z]/g, '')
    c.color = Object.entries(KNOWN_COLORS).find(([k]) => nameKey.includes(k))?.[1]
           || CONNECTOR_COLORS[_colorIdx++ % CONNECTOR_COLORS.length]
  })

  const activeCount = rawConnectors.filter(c => c.totalUses > 0).length
  const maxUses     = Math.max(...rawConnectors.map(c => c.totalUses), 1)

  // ── Tabla de calls de un conector (mismo patrón que _bwfVersionTable) ───────
  const _connCallsTable = (connector) => {
    if (!connector.calls.length)
      return `<div style="padding:12px 16px;font-size:11px;color:var(--text-muted)">Sin calls configurados</div>`

    const rows = connector.calls.map(c => {
      const mColor = METHOD_COLORS[c.method] || '#9DA4AE'

      const draftBadge = !c.initialized
        ? `<span title="Sin inicializar — puede fallar en producción"
               style="font-size:9px;padding:1px 5px;border-radius:3px;background:#FEF3C7;
                      color:#92400E;border:1px solid #FDE68A;flex-shrink:0"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> DRAFT</span>` : ''

      const usesBadge = c.uses > 0
        ? `<span style="font-size:10px;font-family:var(--font-mono);font-weight:700;
                        color:var(--accent);flex-shrink:0">${c.uses}×</span>` : ''

      const poiChips = c.poi.map(p => {
        const s = POI_STYLES[p.kind] || POI_STYLES.public
        return `<span title="${p.detail}"
                  style="font-size:9px;padding:1px 6px;border-radius:3px;cursor:default;white-space:nowrap;
                         background:${s.bg};color:${s.color};border:1px solid ${s.border}">
                  ${s.icon} ${p.label}
                </span>`
      }).join('')

      // ── Fila estilo bwf: columnas definidas, padding consistente ───────────
      return `
        <tr style="border-bottom:0.5px solid var(--border)">
          <!-- Método -->
          <td style="padding:7px 12px;white-space:nowrap">
            <span style="font-size:9px;font-weight:700;padding:2px 6px;border-radius:3px;
                         background:${mColor}18;color:${mColor};border:1px solid ${mColor}40;
                         font-family:var(--font-mono);display:inline-block;min-width:46px;text-align:center">
              ${c.method}
            </span>
          </td>
          <!-- Nombre + URL -->
          <td style="padding:7px 12px;font-size:11px;font-weight:600;color:var(--text-primary);max-width:220px">
            <div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escapeHtml(c.url || '')}">
              ${escapeHtml(c.name)}
            </div>
            <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);
                        overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:1px"
                 title="${escapeHtml(c.url || '')}">
              ${escapeHtml(c.url || '')}
            </div>
          </td>
          <!-- Estado -->
          <td style="padding:7px 12px;text-align:center">
            ${draftBadge || '<span style="color:#3ecf8e;font-size:11px"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle"><polyline points="20,6 9,17 4,12"/></svg></span>'}
          </td>
          <!-- POI chips -->
          <td style="padding:7px 12px">
            ${c.poi.length
              ? `<div style="display:flex;flex-wrap:wrap;gap:3px">${poiChips}</div>`
              : '<span style="font-size:11px;color:var(--text-muted)">—</span>'}
          </td>
          <!-- Usos -->
          <td style="padding:7px 12px;text-align:right">
            ${usesBadge || '<span style="font-size:11px;color:var(--text-muted)">0</span>'}
          </td>
        </tr>`
    }).join('')

    return `
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:collapse;min-width:560px">
          <thead>
            <tr style="background:var(--surface2);border-bottom:0.5px solid var(--border)">
              <th style="padding:6px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Método</th>
              <th style="padding:6px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Call / URL</th>
              <th style="padding:6px 12px;text-align:center;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Estado</th>
              <th style="padding:6px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Parámetros / POI</th>
              <th style="padding:6px 12px;text-align:right;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Usos</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`
  }

  // ── Card de conector (accordion, igual patrón que _bwfCard) ─────────────────
  const _connCard = (connector, idx) => {
    const bodyId   = `conn-body-${idx}`
    const chevId   = `conn-chev-${idx}`
    const pct      = Math.round(connector.totalUses / maxUses * 100)
    const draftCnt = connector.calls.filter(c => !c.initialized).length
    const noUse    = connector.totalUses === 0

    const authBadge = connector.authType && connector.authType !== 'none'
      ? `<span style="font-size:9px;padding:1px 5px;border-radius:3px;
                      background:#EDE9FE;color:#5B21B6;border:1px solid #DDD6FE">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg> ${connector.authType}</span>` : ''
    const sharedBadge = connector.connPrivateHeaders
      ? `<span style="font-size:9px;padding:1px 5px;border-radius:3px;
                      background:#D1FAE5;color:#065F46;border:1px solid #6EE7B7">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg> shared headers</span>` : ''
    const draftBadge = draftCnt > 0
      ? `<span style="font-size:9px;padding:1px 5px;border-radius:3px;
                      background:#FEF3C7;color:#92400E;border:1px solid #FDE68A">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> ${draftCnt} draft${draftCnt > 1 ? 's' : ''}</span>` : ''
    const unusedBadge = noUse
      ? `<span style="font-size:9px;padding:1px 5px;border-radius:3px;
                      background:#FCEBEB;color:#A32D2D;border:1px solid #FECACA">
          Sin uso</span>` : ''

    const callsBadge = `<span style="display:inline-flex;align-items:center;padding:2px 7px;border-radius:99px;
                                     font-size:10px;font-weight:500;background:#F1EFE8;color:#5F5E5A">
                          ${connector.calls.length} call${connector.calls.length !== 1 ? 's' : ''}
                        </span>`
    const usesBadge  = `<span class="badge badge-blue" style="flex-shrink:0">
                          ${connector.totalUses} uso${connector.totalUses !== 1 ? 's' : ''}
                        </span>`

    return `
      <div style="border:0.5px solid var(--border);border-radius:10px;overflow:hidden;margin-bottom:8px">
        <!-- Cabecera clicable -->
        <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;cursor:pointer;
                    background:var(--surface);user-select:none"
             onclick="toggleConnCard('${bodyId}','${chevId}')"
             onmouseenter="this.style.background='var(--surface2)'"
             onmouseleave="this.style.background='var(--surface)'">
          <!-- Dot de color del conector -->
          <div style="width:8px;height:8px;border-radius:50%;background:${connector.color};flex-shrink:0"></div>
          <!-- Nombre + barra de uso -->
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-size:13px;font-weight:600;color:var(--text-primary);
                           overflow:hidden;text-overflow:ellipsis;white-space:nowrap"
                    title="${escapeHtml(connector.name)}">${escapeHtml(connector.name)}</span>
              ${authBadge}${sharedBadge}
            </div>
            <div style="margin-top:5px">
              <div class="bar-track" style="height:3px">
                <div class="bar-fill" style="width:${pct}%;background:${connector.color}"></div>
              </div>
            </div>
          </div>
          <!-- Badges -->
          <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;flex-wrap:wrap">
            ${callsBadge}
            ${draftBadge}
            ${unusedBadge}
            ${usesBadge}
          </div>
          <span id="${chevId}" style="font-size:14px;color:var(--text-muted);margin-left:2px;
                                      transition:transform .18s;flex-shrink:0">›</span>
        </div>
        <!-- Cuerpo colapsable -->
        <div id="${bodyId}" style="display:none;border-top:0.5px solid var(--border)">
          ${_connCallsTable(connector)}
        </div>
      </div>`
  }

  // ── Leyenda de POI ────────────────────────────────────────────────────────
  const poiLegend = `
    <div style="padding:8px 16px 10px;font-size:10px;color:var(--text-muted);
                display:flex;flex-wrap:wrap;gap:6px;border-bottom:0.5px solid var(--border);
                background:var(--surface2)">
      ${Object.entries(POI_STYLES).map(([k, s]) => `
        <span style="display:flex;align-items:center;gap:3px">
          <span style="font-size:9px;padding:1px 5px;border-radius:3px;
                       background:${s.bg};color:${s.color};border:1px solid ${s.border}">${s.icon}</span>
          <span>${POI_LABELS[k] || k}</span>
        </span>`).join('')}
    </div>`

  // ── Contenido de la sección colecciones ───────────────────────────────────
  const collectionsBody = rawConnectors.length
    ? `${poiLegend}
       <div style="padding:12px">
         <div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:10px">
           <button onclick="document.querySelectorAll('[id^=conn-body-]').forEach(el=>{el.style.display='block'});document.querySelectorAll('[id^=conn-chev-]').forEach(el=>{el.style.transform='rotate(90deg)'})"
                   style="font-size:10px;padding:2px 8px;border-radius:4px;border:1px solid var(--border);
                          background:var(--surface2);color:var(--text-secondary);cursor:pointer">Expandir todo</button>
           <button onclick="document.querySelectorAll('[id^=conn-body-]').forEach(el=>{el.style.display='none'});document.querySelectorAll('[id^=conn-chev-]').forEach(el=>{el.style.transform=''})"
                   style="font-size:10px;padding:2px 8px;border-radius:4px;border:1px solid var(--border);
                          background:var(--surface2);color:var(--text-secondary);cursor:pointer">Colapsar todo</button>
         </div>
         ${rawConnectors.map((c, i) => _connCard(c, i)).join('')}
       </div>`
    : `<div style="padding:40px;text-align:center;color:var(--text-muted);font-size:13px">
        No se encontraron conectores en settings.client_safe.apiconnector2
       </div>`

  // ═══════════════════════════════════════════════════════════════════════════
  // SECCIÓN 2 — Contenedores con llamadas API
  // ═══════════════════════════════════════════════════════════════════════════
  const containersBody = `
    <div class="table-wrap" style="max-height:420px">
      <table>
        <thead><tr>
          <th>Contenedor</th><th>Tipo</th><th>API calls</th><th>Workflows</th><th>Error handling</th>
        </tr></thead>
        <tbody>
          ${apiPages.length
            ? apiPages.map(p => {
                const hasError = Object.keys(p.triggers || {}).some(t => t === 'OnError' || t === 'OnPageError')
                return `<tr>
                  <td class="td-name">${escapeHtml(p.name)}</td>
                  <td><span class="badge badge-teal">${p.kind === 'page' ? 'Página' : 'Reutilizable'}</span></td>
                  <td>${badge(p.apiCalls?.api || 0, 'blue')}</td>
                  <td class="td-mono">${p.workflows}</td>
                  <td>${hasError
                    ? '<span class="badge badge-green"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle"><polyline points="20,6 9,17 4,12"/></svg> OnError</span>'
                    : '<span class="badge badge-red">Sin manejo</span>'}</td>
                </tr>`
              }).join('')
            : `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:32px">
                 No se detectaron llamadas a APIs externas
               </td></tr>`}
        </tbody>
      </table>
    </div>`

  // ═══════════════════════════════════════════════════════════════════════════
  // SECCIÓN 3 — Schedule API Workflow
  // ═══════════════════════════════════════════════════════════════════════════
  const schedBody = `
    <div class="table-wrap" style="max-height:420px">
      <table>
        <thead><tr>
          <th>Contenedor</th><th>Tipo</th><th>Schedule API WF</th><th>Workflows</th>
        </tr></thead>
        <tbody>
          ${schedPages.length
            ? schedPages.map(p => `<tr>
                <td class="td-name">${escapeHtml(p.name)}</td>
                <td><span class="badge badge-teal">${p.kind === 'page' ? 'Página' : 'Reutilizable'}</span></td>
                <td>${badge(p.apiCalls?.schedule || 0, 'purple')}</td>
                <td class="td-mono">${p.workflows}</td>
              </tr>`).join('')
            : `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:32px">
                 No se detectaron usos de Schedule API Workflow
               </td></tr>`}
        </tbody>
      </table>
    </div>`

  // ═══════════════════════════════════════════════════════════════════════════
  // SECCIÓN 4 — Buenas prácticas
  // ═══════════════════════════════════════════════════════════════════════════
  const recsBody = `
    <div style="padding:14px 18px;display:flex;flex-direction:column;gap:2px;font-size:12px">
      <div class="rec-row"><span class="badge badge-red">CRÍTICO</span><span>Toda llamada a API externa puede fallar con 4xx/5xx — agrega rama de error en cada acción del API Connector.</span></div>
      <div class="rec-row"><span class="badge badge-amber">WARNING</span><span>Usa <strong>headers privados</strong> para API keys y tokens — nunca los pases como parámetros públicos visibles desde el cliente.</span></div>
      <div class="rec-row"><span class="badge badge-amber">WARNING</span><span>Inicializa todas las funciones del API Connector antes de usar en producción — sin inicializar pueden fallar en runtime.</span></div>
      <div class="rec-row"><span class="badge badge-blue">INFO</span><span>Centraliza las llamadas a servicios externos en Backend Workflows para mantener las credenciales en el servidor.</span></div>
      <div class="rec-row"><span class="badge badge-green">OK</span><span>Verifica que los <strong>Schedule API Workflows</strong> tengan condición de parada para evitar loops infinitos de workload.</span></div>
    </div>`

  // ═══════════════════════════════════════════════════════════════════════════
  // Métricas rápidas
  // ═══════════════════════════════════════════════════════════════════════════
  const draftTotal = rawConnectors.reduce((s, c) => s + c.calls.filter(x => !x.initialized).length, 0)

  const metrics = `
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px" class="fade-in">
      ${[
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M18 6 6 18"/><path d="m6 6 12 12"/><line x1="9" y1="3" x2="9" y2="6"/><line x1="15" y1="3" x2="15" y2="6"/><line x1="9" y1="18" x2="9" y2="21"/><line x1="15" y1="18" x2="15" y2="21"/></svg>', 'Conectores',    rawConnectors.length, '#4f8ef7', 'rgba(79,142,247,.08)'],
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/></svg>', 'Activos',       activeCount,           '#16a34a', 'rgba(22,163,74,.08)'],
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',  'Drafts',        draftTotal, draftTotal > 0 ? '#f59e0b' : '#3ecf8e',
                                            draftTotal > 0 ? 'rgba(245,158,11,.08)' : 'rgba(62,207,142,.08)'],
        ['<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>', 'Schedule WF',   totalSched, totalSched > 0 ? '#7c3aed' : '#9DA4AE',
                                            'rgba(124,58,237,.08)'],
      ].map(([icon, label, val, color, bg]) => `
        <div class="metric-card">
          <div class="metric-icon" style="background:${bg}">${icon}</div>
          <div class="metric-value" style="color:${color}">${val}</div>
          <div class="metric-label">${label}</div>
        </div>`).join('')}
    </div>`

  // ═══════════════════════════════════════════════════════════════════════════
  // Composición final — 4 secciones accordion
  // ═══════════════════════════════════════════════════════════════════════════
  return `<div style="display:flex;flex-direction:column;gap:14px">
    ${metrics}
    ${_apisSectionWrap({
      key: 'collections',
      icon: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M18 6 6 18"/><path d="m6 6 12 12"/><line x1="9" y1="3" x2="9" y2="6"/><line x1="15" y1="3" x2="15" y2="6"/><line x1="9" y1="18" x2="9" y2="21"/><line x1="15" y1="18" x2="15" y2="21"/></svg>',
      title: `API Collections`,
      badge: `${rawConnectors.length} conector${rawConnectors.length !== 1 ? 'es' : ''} · ${activeCount} activo${activeCount !== 1 ? 's' : ''}`,
      defaultOpen: true,
      content: collectionsBody,
    })}
    ${_apisSectionWrap({
      key: 'containers',
      icon: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10,9 9,9 8,9"/></svg>',
      title: 'Contenedores con llamadas API',
      badge: `${apiPages.length} contenedor${apiPages.length !== 1 ? 'es' : ''} · ${totalApi} llamadas`,
      defaultOpen: false,
      content: containersBody,
    })}
    ${_apisSectionWrap({
      key: 'schedule',
      icon: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
      title: 'Schedule API Workflow',
      badge: `${schedPages.length} contenedor${schedPages.length !== 1 ? 'es' : ''} · ${totalSched} usos`,
      defaultOpen: false,
      content: schedBody,
    })}
    ${_apisSectionWrap({
      key: 'recs',
      icon: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>',
      title: 'Buenas prácticas — Bubble Docs',
      badge: '5 recomendaciones',
      defaultOpen: false,
      content: recsBody,
    })}
  </div>`
}

// ─── Toggle de card de conector (accordion interno) ───────────────────────────
function toggleConnCard(bodyId, chevId) {
  const body = document.getElementById(bodyId)
  const chev = document.getElementById(chevId)
  if (!body) return
  const isOpen = body.style.display !== 'none'
  body.style.display = isOpen ? 'none' : 'block'
  if (chev) chev.style.transform = isOpen ? '' : 'rotate(90deg)'
}

// ─── Copy Markdown (sin cambios de lógica) ────────────────────────────────────
function copyConnectorList() {
  const connectors = state.data?.connectorCalls || []
  const lines = ['# APIs & Servicios — API Connector', '']

  lines.push('## Resumen de conectores')
  lines.push('| Conector | Usos | Auth | Headers privados | Calls |')
  lines.push('|----------|------|------|-----------------|-------|')
  for (const c of connectors)
    lines.push(`| ${c.name} | ${c.totalUses} | ${c.authType} | ${c.connPrivateHeaders ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle"><polyline points="20,6 9,17 4,12"/></svg>' : '—'} | ${c.calls.length} |`)

  lines.push('')
  lines.push('## Detalle de calls por conector')
  for (const c of connectors) {
    lines.push(`### ${c.name} (${c.totalUses} usos)`)
    lines.push('| Call | Método | Usos | Inicializado | Campos retornados | URL |')
    lines.push('|------|--------|------|--------------|-------------------|-----|')
    for (const call of c.calls) {
      const retSummary = call.returnFields?.length > 0
        ? call.returnFields.slice(0, 3).map(r => `${r.caption}:${r.type}`).join(', ')
          + (call.returnFields.length > 3 ? `… +${call.returnFields.length - 3}` : '')
        : '—'
      lines.push(`| ${call.name} | ${call.method} | ${call.uses} | ${call.initialized ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle"><polyline points="20,6 9,17 4,12"/></svg>' : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> DRAFT'} | ${retSummary} | ${call.url} |`)
    }
    lines.push('')
  }

  copyToClipboard(lines.join('\n'))
  showToast('API Collections copiado en Markdown')
}
