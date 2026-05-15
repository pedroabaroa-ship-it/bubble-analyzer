// ─── Overview ─────────────────────────────────────────────────────────────────
function renderOverview(){
  const t=state.data.totals,d=state.data
  const metrics=[
    {label:'Páginas',      value:t.pages,        icon:ICONS.pages},
    {label:'Reutilizables',value:t.reusables,     icon:ICONS.reusable},
    {label:'Workflows',    value:t.workflows,     icon:ICONS.plugins},
    {label:'Acciones',     value:t.totalActions,  icon:ICONS.backend},
    {label:'Custom Events',value:t.customEvents,  icon:ICONS.heatmap},
    {label:'Custom States',value:t.customStates,  icon:ICONS.settings},
    {label:'Uso B2JS',     value:t.b2js,          icon:ICONS.apis},
    {label:'Tablas BD',    value:t.tables,        icon:ICONS.database},
    {label:'Campos BD',    value:t.fields,        icon:ICONS.database},
    {label:'Plugins',      value:t.plugins,       icon:ICONS.plugins},
    {label:'Riesgos',      value:t.risks,         icon:ICONS.risks},
    {label:'Tablas c/ PII',value:t.piiTables,     icon:ICONS.privacy},
  ]
  const topPages=[...d.pageList].sort((a,b)=>b.workflows-a.workflows).slice(0,8)
  const topTables=[...d.tableList].sort((a,b)=>b.fields-a.fields).slice(0,8)
  const topB2js=[...d.pageList].filter(p=>p.b2js>0).sort((a,b)=>b.b2js-a.b2js).slice(0,8)
  const maxWf=topPages[0]?.workflows||1,maxF=topTables[0]?.fields||1,maxB=topB2js[0]?.b2js||1
  const trigEntries=Object.entries(d.allTriggers).sort((a,b)=>b[1]-a[1]).slice(0,6)
  const trigTotal=trigEntries.reduce((s,[,v])=>s+v,0)
  const crits=d.risks.filter(r=>r.level==='critical'),highs=d.risks.filter(r=>r.level==='high')
  return`
  <div class="metrics-grid fade-in">
    ${metrics.map(m=>`<div class="metric-card"><div class="metric-icon">${m.icon}</div><div class="metric-value">${m.value.toLocaleString()}</div><div class="metric-label">${m.label}</div></div>`).join('')}
  </div>
  ${(crits.length>0||highs.length>0)?`
  <div class="risk-alert-banner fade-in">
    <span style="font-size:18px">${ICONS.risks}</span>
    <div><div style="font-weight:600;font-size:13px;color:var(--red)">Riesgos detectados según Bubble Docs</div>
    <div style="font-size:12px;color:var(--text-secondary);margin-top:2px">${crits.length} crítico(s) · ${highs.length} alto(s) — descarga la auditoría para ver las recomendaciones.</div></div>
    <button class="btn btn-sm btn-primary" style="margin-left:auto;flex-shrink:0" onclick="generateAuditReport()">${ICONS.audit} Descargar Auditoría</button>
  </div>`:''}
  <div class="charts-row fade-in">
    <div class="chart-card"><div class="chart-title">Top páginas por workflows</div>
      ${topPages.map(p=>`<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;margin-bottom:3px"><span style="font-size:12px;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px" title="${p.name}">${p.name}</span><span style="font-size:12px;font-family:var(--font-mono);color:var(--accent)">${p.workflows}</span></div><div class="bar-track" style="height:5px"><div class="bar-fill" style="width:${Math.round(p.workflows/maxWf*100)}%;background:#4f8ef7"></div></div></div>`).join('')}
    </div>
    <div class="chart-card"><div class="chart-title">Distribución de triggers</div>
      ${trigEntries.map(([k,v],i)=>`<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;margin-bottom:3px"><div style="display:flex;align-items:center;gap:6px"><div style="width:8px;height:8px;border-radius:2px;background:${PLUGIN_COLORS[i]};flex-shrink:0"></div><span style="font-size:12px;color:var(--text-secondary)">${TRIGGER_LABELS[k]||k}</span></div><span style="font-size:12px;font-family:var(--font-mono);color:var(--text-muted)">${v} (${Math.round(v/trigTotal*100)}%)</span></div><div class="bar-track" style="height:4px"><div class="bar-fill" style="width:${Math.round(v/trigTotal*100)}%;background:${PLUGIN_COLORS[i]}"></div></div></div>`).join('')}
    </div>
  </div>
  <div class="charts-row fade-in">
    <div class="chart-card"><div class="chart-title">Top tablas por campos</div>
      ${topTables.map(t=>`<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;margin-bottom:3px"><div style="display:flex;align-items:center;gap:5px"><span style="font-size:12px;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:180px" title="${t.name}">${t.name}</span>${t.piiCount>0?`<span style="font-size:10px;color:var(--purple);font-weight:700">${ICONS.privacy}</span>`:''}</div><span style="font-size:12px;font-family:var(--font-mono);color:var(--green)">${t.fields}</span></div><div class="bar-track" style="height:5px"><div class="bar-fill" style="width:${Math.round(t.fields/maxF*100)}%;background:#3ecf8e"></div></div></div>`).join('')}
    </div>
    <div class="chart-card"><div class="chart-title">Páginas con más uso B2JS</div>
      ${topB2js.length?topB2js.map(p=>`<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;margin-bottom:3px"><span style="font-size:12px;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px" title="${p.name}">${p.name}</span><span style="font-size:12px;font-family:var(--font-mono);color:#fb923c">${p.b2js}</span></div><div class="bar-track" style="height:5px"><div class="bar-fill" style="width:${Math.round(p.b2js/maxB*100)}%;background:#fb923c"></div></div></div>`).join(''):`<div style="color:var(--text-muted);font-size:13px;padding:20px 0;text-align:center">Sin uso de B2JS ${ICONS.overview}</div>`}
    </div>
  </div>`
}
