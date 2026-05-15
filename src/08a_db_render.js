// ── 08a_db_render.js ─────────────────────────────────────────────────────────
// Tipos de campo, filas de tabla (dbRows), renderDatabase(), bindDatabaseEvents()
// Depende de: 08b_db_helpers.js, 08c_db_copy_actions.js, 08d_db_erd_visual.js

// ─── Database ─────────────────────────────────────────────────────────────────
const FIELD_TYPE_LABELS={'text':'Texto','number':'Número','date':'Fecha','boolean':'Sí/No','geographic_address':'Dirección','user':'Usuario','list':'Lista','file':'Archivo','image':'Imagen','option':'Option Set','option_list':'Lista OS','custom_type':'Tipo relacionado'}
const FIELD_TYPE_COLORS={'text':'#4f8ef7','number':'#3ecf8e','date':'#f5a623','boolean':'#a78bfa','geographic_address':'#38bdf8','user':'#fb923c','file':'#f05252','image':'#f05252','option':'#19C7E6','option_list':'#19C7E6','custom_type':'#9747FF','default':'#9DA4AE'}
function fieldTypeLabel(t){return FIELD_TYPE_LABELS[t]||t||'Texto'}
function fieldTypeColor(t){return FIELD_TYPE_COLORS[t]||FIELD_TYPE_COLORS.default}

// fieldTypePill — muestra el tipo del campo como badge coloreado.
// Para custom_type, list y user con tabla resuelta, muestra "→ NombreTabla"
// en lugar del label genérico, para que el ERD sea más legible.
function fieldTypePill(t, resolvedName){
  const color = fieldTypeColor(t)
  let label
  if(resolvedName && (t === 'custom_type' || t === 'list' || t === 'user')){
    const prefix = t === 'list' ? '⇉ ' : t === 'user' ? '👤 ' : '→ '
    label = prefix + resolvedName
  } else {
    label = fieldTypeLabel(t)
  }
  return`<span style="font-size:10px;padding:1px 7px;border-radius:99px;background:${color}22;color:${color};font-weight:600;white-space:nowrap">${label}</span>`
}

// ─── Privacy Rules — nivel máximo de ambigüedad ───────────────────────────────
function prMaxLevel(rules){
  if(!rules||!rules.length) return'ok'
  const ambs=rules.flatMap(r=>r.ambiguities||[])
  if(!ambs.length) return'ok'
  if(ambs.some(a=>a.level==='critical')) return'critical'
  if(ambs.some(a=>a.level==='high')) return'high'
  return'medium'
}
const PR_AMB_COLOR={ok:'#3ecf8e',critical:'#ef4444',high:'#f59e0b',medium:'#f5a623'}

// ─── Navegar a Privacy Rules con highlight de tabla ───────────────────────────
function navigateToPrivacy(tableName){
  state.currentTab='privacy'
  state.privacyAnchor=tableName
  renderTab()
}

// ─── DB Rows ──────────────────────────────────────────────────────────────────
function dbRows(slice,maxF){
  const activeTables = state.data.tableList.filter(t=>!t.isDeleted)
  return slice.map((t,i)=>{
  const isDeleted = t.isDeleted === true
  const color=isDeleted?'#9DA4AE':t.fields>=30?'#FF8511':t.fields>=15?'#FFD045':'#19C7E6'
  const delCount=t.deletedCount||0
  const delNames=(t.deletedFields||[]).map(f=>f.name||'?').join(', ')
  const nameCell = isDeleted
    ? `<span style="color:var(--text-muted);text-decoration:line-through">${t.name}</span>
       <span style="font-size:9px;padding:1px 5px;border-radius:4px;background:#9DA4AE22;color:#9DA4AE;font-weight:600;margin-left:5px;white-space:nowrap" title="Tabla eliminada — no visible en el editor de Bubble. Clave interna: ${t.typeKey||''}">🗑 eliminada</span>`
    : t.name
  const brkCell=delCount>0
    ?`<span class="badge badge-amber" style="cursor:default" title="Campos eliminados: ${delNames}">${delCount} eliminado${delCount>1?'s':''}</span>`
    :'<span class="badge-zero">—</span>'

  // Breakdown de tipos — con nombre de tabla resuelta para relaciones
  const typeBreakdown={}
  const typeResolvedName={}   // tipo → nombre de tabla destino (si aplica)
  ;(t.fieldList||[]).forEach(f=>{
    const fe = enrichField(f, activeTables)
    const tp = fe.type||'text'
    typeBreakdown[tp]=(typeBreakdown[tp]||0)+1
    // Para relaciones, guarda el primer nombre resuelto como representativo
    if(!typeResolvedName[tp] && (tp==='custom_type'||tp==='list'||tp==='user')){
      const resolved = resolveTargetTable(fe, activeTables)
      if(resolved) typeResolvedName[tp]=resolved.name
    }
  })
  // Si hay varios custom_type o list, no mostramos nombre (sería ambiguo)
  const typeCounts = Object.keys(typeBreakdown)
  typeCounts.forEach(tp=>{
    if(typeBreakdown[tp]>1 && (tp==='custom_type'||tp==='list')) delete typeResolvedName[tp]
  })
  const pills=Object.entries(typeBreakdown).sort((a,b)=>b[1]-a[1]).slice(0,4)
    .map(([tp,n])=>`${fieldTypePill(tp, typeResolvedName[tp])}<span style="font-size:10px;color:var(--text-muted);margin-left:2px">${n}</span>`)
    .join('<span style="margin:0 3px;color:var(--border)">·</span>')

  const prRules=t.privacyRules||[]
  const prCount=prRules.length
  const prAmbs=prRules.flatMap(r=>r.ambiguities||[]).length
  const prLevel=prMaxLevel(prRules)
  const prColor=PR_AMB_COLOR[prLevel]
  let prCell
  if(prCount===0){
    prCell='<span class="badge-zero">—</span>'
  } else {
    const alertBadge=prAmbs>0
      ?`<span style="font-size:10px;padding:1px 6px;border-radius:99px;background:${prColor}20;color:${prColor};font-weight:600">${prAmbs} alerta${prAmbs>1?'s':''}</span>`
      :'<span style="font-size:10px;color:#3ecf8e">✓</span>'
    prCell=`<button class="pr-nav-link" onclick="navigateToPrivacy('${escapeHtml(t.name).replace(/'/g,"\\'")}')` + `" title="Ver privacy rules de ${escapeHtml(t.name)}">
      <span style="font-size:12px;font-weight:600">${prCount} regla${prCount>1?'s':''}</span>
      ${alertBadge}
      <svg width="10" height="10" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="opacity:.4;flex-shrink:0"><path d="M9 18l6-6-6-6"/></svg>
    </button>`
  }

  return`<tr style="${isDeleted?'opacity:.55;background:repeating-linear-gradient(90deg,transparent,transparent 6px,rgba(0,0,0,.03) 6px,rgba(0,0,0,.03) 12px)':''}">
    <td class="td-name">${nameCell}</td>
    <td class="td-mono" style="color:${color};font-weight:700" title="${t.fields} campos activos">${t.fields}</td>
    <td style="white-space:nowrap">${isDeleted?'<span class="badge-zero">—</span>':(pills||'—')}</td>
    <td>${!isDeleted&&t.piiCount>0?`<span class="badge badge-purple" title="${t.piiFields.join(', ')}">🛡 ${t.piiCount}</span>`:'<span class="badge-zero">—</span>'}</td>
    <td title="${delCount>0?'Campos eliminados: '+delNames:'Sin campos eliminados'}">${brkCell}</td>
    <td>${isDeleted?'<span class="badge-zero">—</span>':`<button class="btn btn-sm" style="font-size:10px;padding:2px 8px" onclick="copyTableFields('${escapeHtml(t.name)}')" title="Copiar campos para ERD">${ICONS.copy} ERD</button>`}</td>
    <td>${isDeleted?'<span class="badge-zero">—</span>':prCell}</td>
  </tr>`
}).join('')||`<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:32px">Sin resultados</td></tr>`}

// ─── Main render ──────────────────────────────────────────────────────────────
function renderDatabase(){
  const all=state.data.tableList
  const totalDeleted=all.filter(t=>t.isDeleted).length
  const list=filteredTables()
  const maxF=Math.max(...list.map(t=>t.fields),1)
  const slice=list.slice((state.dbPage-1)*PAGE_SIZE,state.dbPage*PAGE_SIZE)
  const total=Math.ceil(list.length/PAGE_SIZE)
  const activeCount=list.filter(t=>!t.isDeleted).length
  const deletedCount=list.filter(t=>t.isDeleted).length
  const showDeleted=state.dbShowDeleted!==false
  return`<div style="display:flex;flex-direction:column;gap:14px">
    <div class="panel fade-in">
      <div class="filter-bar">
        <input class="search-input" id="db-search" placeholder="Buscar tabla…" value="${escapeHtml(state.dbSearch)}">
        <select class="filter-select" id="db-sort">
          <option value="fields_desc" ${state.dbSort==='fields_desc'?'selected':''}>Campos ↓</option>
          <option value="fields_asc" ${state.dbSort==='fields_asc'?'selected':''}>Campos ↑</option>
          <option value="name_asc" ${state.dbSort==='name_asc'?'selected':''}>Nombre A-Z</option>
        </select>
        <div class="filter-toggle-group">
          <button class="filter-toggle ${state.dbMinFields===0?'active':''}" data-min="0">Todas</button>
          <button class="filter-toggle ${state.dbMinFields===5?'active':''}" data-min="5">5+</button>
          <button class="filter-toggle ${state.dbMinFields===10?'active':''}" data-min="10">10+</button>
          <button class="filter-toggle ${state.dbMinFields===20?'active':''}" data-min="20">20+</button>
          <button class="filter-toggle ${state.dbMinFields===30?'active':''}" data-min="30">30+</button>
        </div>
        <span class="results-count">${activeCount} tabla${activeCount!==1?'s':''}${deletedCount>0?` <span style="color:#9DA4AE;font-weight:400">+ ${deletedCount} eliminada${deletedCount!==1?'s':''}</span>`:''}</span>
        <button class="btn btn-sm btn-primary" onclick="copyAllERD_SQL()" title="Copiar SQL ejecutable completo con FK y relaciones reales">🗄 Copiar SQL ERD</button>
        <button class="btn btn-sm" onclick="renderERDModal()" title="Ver diagrama ERD visual de todas las tablas" style="display:flex;align-items:center;gap:5px;font-weight:600;border:1px solid var(--accent);color:var(--accent)">🗺 Ver ERD</button>
        <div class="db-actions-dropdown" style="position:relative;display:inline-flex">
          <button class="btn btn-sm" id="db-more-btn" title="Más opciones" style="display:flex;align-items:center;gap:4px">
            ⋯ Más
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="opacity:.6"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          <div id="db-more-menu" style="display:none;position:absolute;top:calc(100% + 4px);right:0;background:var(--surface2);border:1px solid var(--border);border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.18);z-index:100;min-width:190px;padding:4px;white-space:nowrap">
            <div id="db-erd-formats-wrap">
              <button id="db-erd-formats-btn" class="btn btn-sm" style="width:100%;text-align:left;padding:6px 10px;border-radius:6px;background:transparent;justify-content:flex-start;display:flex;align-items:center;gap:6px" title="Copiar ERD en otro formato">
                ${ICONS.copy}
                <span style="flex:1">Otros formatos ERD</span>
                <svg id="db-erd-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="opacity:.5;flex-shrink:0;transition:transform .18s ease"><path d="M6 9l6 6 6-6"/></svg>
              </button>
              <div id="db-erd-formats-submenu" style="display:none;margin:2px 4px 4px;border-radius:6px;overflow:hidden;border:1px solid var(--border);background:var(--surface)">
                <div class="fmt-opt" onclick="copyAllERD('sql');document.getElementById('db-more-menu').style.display='none'" style="padding:7px 12px;cursor:pointer;font-size:11.5px;display:flex;align-items:center;gap:7px;color:var(--text-primary)" onmouseenter="this.style.background='var(--surface2)'" onmouseleave="this.style.background=''">🗄 SQL DDL completo</div>
                <div class="fmt-opt" onclick="copyAllERD('mermaid');document.getElementById('db-more-menu').style.display='none'" style="padding:7px 12px;cursor:pointer;font-size:11.5px;display:flex;align-items:center;gap:7px;color:var(--text-primary);border-top:1px solid var(--border)" onmouseenter="this.style.background='var(--surface2)'" onmouseleave="this.style.background=''">🧜 Mermaid erDiagram</div>
                <div class="fmt-opt" onclick="copyAllERD('markdown');document.getElementById('db-more-menu').style.display='none'" style="padding:7px 12px;cursor:pointer;font-size:11.5px;display:flex;align-items:center;gap:7px;color:var(--text-primary);border-top:1px solid var(--border)" onmouseenter="this.style.background='var(--surface2)'" onmouseleave="this.style.background=''">📝 Markdown (Notion)</div>
              </div>
            </div>
            ${totalDeleted>0?`<div style="height:1px;background:var(--border);margin:4px 0"></div>
            <button class="btn btn-sm" id="db-toggle-deleted" style="width:100%;text-align:left;padding:6px 10px;border-radius:6px;background:transparent;justify-content:flex-start;color:${showDeleted?'#9DA4AE':'var(--text-muted)'};" title="${showDeleted?'Ocultar':'Mostrar'} tablas eliminadas">🗑 ${showDeleted?'Ocultar':'Mostrar'} eliminadas (${totalDeleted})</button>`:''}
          </div>
        </div>
      </div>
      <div class="table-wrap" style="max-height:calc(100vh - 220px)">
        <table>
          <thead>
            <tr>
              <th>Tabla</th>
              <th>Campos</th>
              <th>Tipos de campo</th>
              <th>PII</th>
              <th title="Campos eliminados residuales">RR — Eliminados</th>
              <th>ERD</th>
              <th>Privacy Rules</th>
            </tr>
          </thead>
          <tbody id="db-tbody">${dbRows(slice,maxF)}</tbody>
        </table>
      </div>
      ${total>1?renderPagination(state.dbPage,total):''}
    </div>
  </div>`
}

function bindDatabaseEvents(){
  document.getElementById('db-more-btn')?.addEventListener('click',e=>{
    e.stopPropagation()
    const menu=document.getElementById('db-more-menu')
    if(menu) menu.style.display=menu.style.display==='none'?'block':'none'
  })
  document.getElementById('db-erd-formats-btn')?.addEventListener('click',e=>{
    e.stopPropagation()
    const sub=document.getElementById('db-erd-formats-submenu')
    const chev=document.getElementById('db-erd-chevron')
    if(!sub) return
    const open=sub.style.display==='none'
    sub.style.display=open?'block':'none'
    if(chev) chev.style.transform=open?'rotate(180deg)':'rotate(0deg)'
  })
  const _closeDbMenu=()=>{
    const m=document.getElementById('db-more-menu');if(m)m.style.display='none'
    const sub=document.getElementById('db-erd-formats-submenu');if(sub)sub.style.display='none'
    const chev=document.getElementById('db-erd-chevron');if(chev)chev.style.transform='rotate(0deg)'
  }
  document.addEventListener('click',_closeDbMenu)
  document.getElementById('db-search')?.addEventListener('input',e=>{
    state.dbSearch=e.target.value;state.dbPage=1
    const l=filteredTables(),mF=Math.max(...l.map(t=>t.fields),1),s=l.slice(0,PAGE_SIZE)
    const tb=document.getElementById('db-tbody'),ce=document.querySelector('#content .results-count')
    if(tb)tb.innerHTML=dbRows(s,mF)
    if(ce)ce.textContent=`${l.length} tablas`
  })
  document.getElementById('db-sort')?.addEventListener('change',e=>{
    state.dbSort=e.target.value;state.dbPage=1
    const l=filteredTables(),mF=Math.max(...l.map(t=>t.fields),1),s=l.slice(0,PAGE_SIZE)
    const tb=document.getElementById('db-tbody')
    if(tb)tb.innerHTML=dbRows(s,mF)
  })
  document.getElementById('db-toggle-deleted')?.addEventListener('click',()=>{
    state.dbShowDeleted=!(state.dbShowDeleted!==false);state.dbPage=1
    document.getElementById('content').innerHTML=renderDatabase()
    bindDatabaseEvents()
  })
  document.querySelectorAll('.filter-toggle[data-min]').forEach(btn=>btn.addEventListener('click',()=>{
    state.dbMinFields=Number(btn.dataset.min);state.dbPage=1
    document.getElementById('content').innerHTML=renderDatabase()
    bindDatabaseEvents()
  }))
  document.querySelectorAll('.page-btn[data-page]').forEach(btn=>btn.addEventListener('click',()=>{
    state.dbPage=Number(btn.dataset.page)
    document.getElementById('content').innerHTML=renderDatabase()
    bindDatabaseEvents()
  }))
}
