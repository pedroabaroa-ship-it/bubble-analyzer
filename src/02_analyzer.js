// ─── State — definido en 00_init.js ──────────────────────────────────────────
// (state, getRiskOverride, effectiveRisks, recalcHealthScores viven en 00_init.js)

// ─── Privacy Rules — Condition descriptor ────────────────────────────────────
// Translates Bubble's condition tree into a human-readable Spanish description.
// Bubble condition objects vary across versions; we handle the most common shapes.
function describeCondition(cond) {
  if (!cond || typeof cond !== 'object') return 'sin condición'
  const keys = Object.keys(cond)
  if (keys.length === 0) return 'sin condición'

  // Bubble stores conditions as nested constraint objects
  // Shape A: { type: 'logged_in' }
  // Shape B: { type: 'comparison', field: 'Created By', operator: 'equals', value: 'Current User' }
  // Shape C: { type: 'everyone' }
  // Shape D: { constraint_type: 'logged_in' } (older format)
  // Shape E: { field: '...', operator: '...', value: '...' } (flat)
  // Shape F: { and: [...], or: [...] } (compound)

  const t = cond.type || cond.constraint_type || ''

  if (t === 'everyone' || cond.everyone === true) return 'everyone'
  if (t === 'logged_in' || t === 'is_logged_in') return 'Usuario autenticado'
  if (t === 'is_not_logged_in') return 'Usuario NO autenticado'

  // Compound
  if (cond.and && Array.isArray(cond.and))
    return cond.and.map(describeCondition).filter(s=>s&&s!=='sin condición').join(' Y ') || 'sin condición'
  if (cond.or && Array.isArray(cond.or))
    return cond.or.map(describeCondition).filter(s=>s&&s!=='sin condición').join(' O ') || 'sin condición'

  // Comparison / field check
  const field    = cond.field    || cond.left  || ''
  const operator = cond.operator || cond.op    || 'equals'
  const value    = cond.value    || cond.right  || ''

  if (field) {
    const fieldStr  = String(field).replace(/_/g,' ')
    const valueStr  = String(value).replace(/_/g,' ')
    const opMap = {
      equals:'=', not_equal:'≠', is:'=', is_not:'≠',
      contains:'contiene', not_contains:'no contiene',
      greater_than:'>', less_than:'<',
      is_empty:'está vacío', is_not_empty:'no está vacío',
    }
    const opStr = opMap[operator] || operator
    if (valueStr) return `${fieldStr} ${opStr} ${valueStr}`
    return `${fieldStr} ${opStr}`
  }

  // Role / permission type checks
  if (t === 'role' || t === 'has_role') return `Rol: ${cond.role || '?'}`
  if (t.includes('admin')) return 'Admin'

  // Custom state reference heuristic
  const raw = JSON.stringify(cond).toLowerCase()
  if (raw.includes('custom_state') || raw.includes('page_state')) return 'custom_state (client-side)'

  // Fallback: stringify relevant keys
  const meaningful = ['field','operator','value','type','role','group'].map(k=>cond[k]).filter(Boolean)
  return meaningful.join(' ') || 'condición compleja'
}

// ─── Analyzer ────────────────────────────────────────────────────────────────
function analyze(raw) {
  const pages = raw.pages || {}, defs = raw.element_definitions || {}, types = raw.user_types || {}
  const pageList = [], reusableList = []
  for (const [id,item] of Object.entries(pages)) { if (!item||typeof item!=='object') continue; const r=analyzeContainer(id,item); if(r){r.kind='page';pageList.push(r)} }
  for (const [id,item] of Object.entries(defs))  { if (!item||typeof item!=='object') continue; const r=analyzeContainer(id,item); if(r){r.kind='reusable';reusableList.push(r)} }

  const tableList = []
  const allValidFieldIds = new Set()
  for (const [id,t] of Object.entries(types)) {
    if (!t||typeof t!=='object') continue
    // ── Tipo eliminado a nivel de tabla ───────────────────────────────────────
    // Bubble marca los tipos eliminados con deleted:true en el objeto del tipo.
    // Estos tipos NO aparecen en el editor del Data Model pero siguen en el JSON.
    // Los incluimos en tableList con isDeleted:true para mostrarlos con distintivo.
    const isDeletedType = t.deleted === true
    const allRawFields = Object.values(t.fields||{})
    // Separar campos activos de eliminados/residuales
    // Un campo está eliminado si: (1) tiene deleted:true, o (2) su display incluye "- deleted"
    const isDeletedField = f => !!(f.deleted===true || (typeof f.display==='string' && /[-–]\s*deleted/i.test(f.display)))
    const activeFields = allRawFields.filter(f => !isDeletedField(f))
    const deletedFields = allRawFields.filter(f => isDeletedField(f))
    // Solo los campos activos suman al índice global de IDs válidos
    const fieldIds = new Set(activeFields.map(f=>f._id).filter(Boolean))
    // Solo los campos activos de tipos NO eliminados suman al índice global de IDs válidos
    if (!isDeletedType) activeFields.forEach(f=>{ if(f._id) allValidFieldIds.add(f._id) })
    const piiFields = activeFields.filter(f=>PII_KEYWORDS.some(k=>(f.display||'').toLowerCase().includes(k)))
    // ── Privacy Rules extraction ──────────────────────────────────────────────
    // Bubble stores privacy rules in user_types[id].privacy_role (object map)
    // Each rule: { display, condition:{type,next,...}, permissions:{view_all, search_for,
    //              auto_binding, binding_fields:{0:fieldId,...}, view_attachments } }
    const rawRules = Object.entries(t.privacy_role || {})

    // Build fieldId → display name map from active fields
    // Field IDs in binding_fields are snake_case internal names (e.g. "costo_number")
    // Active fields have .display (human) and ._id (internal key used in binding_fields)
    const fieldIdToName = {}
    activeFields.forEach(f => {
      if (f._id)      fieldIdToName[f._id]      = f.display || f._id
      // Also index by display lowercased/snake for binding_fields cross-reference
      if (f.display)  fieldIdToName[f.display]   = f.display
    })
    // Helper: resolve a binding_fields value to a human name
    // binding_fields values are internal snake_case IDs like "costo_logistica_number"
    // We try to match against field display names (lowercased, spaces→underscores)
    const fieldDisplayMap = {}
    activeFields.forEach(f => {
      if (f.display) {
        const key = f.display.toLowerCase().replace(/\s+/g,'_').replace(/[^a-z0-9_]/g,'_')
        fieldDisplayMap[key] = f.display
      }
    })
    function resolveFieldId(rawId) {
      if (!rawId) return null
      // Direct hit
      if (fieldIdToName[rawId]) return fieldIdToName[rawId]
      // Try stripping trailing type suffix (_number, _text, _date, _boolean, etc.)
      const stripped = rawId.replace(/_(number|text|date|boolean|list|file|image|address|user|option)$/i,'').replace(/_+$/,'')
      // Match against display names
      const match = activeFields.find(f => {
        const norm = (f.display||'').toLowerCase().replace(/\s+/g,'_').replace(/[^a-z0-9_]/g,'_')
        return norm === stripped.toLowerCase() || norm === rawId.toLowerCase()
      })
      return match ? match.display : rawId
    }

    const privacyRules = rawRules.map(([ruleKey, rule], idx) => {
      const everyone = ruleKey === 'everyone' || (rule.display || '').toLowerCase() === 'everyone'
      const perms    = rule.permissions || {}

      // ── Condition description ──────────────────────────────────────────────
      const condDesc = everyone ? 'everyone' : describeCondition(rule.condition || {})

      // ── Field resolution from binding_fields ──────────────────────────────
      // binding_fields is an object { "0": "field_id", "1": "field_id", ... }
      // when auto_binding=true → those fields have extra write permissions
      // when auto_binding=false → no extra field restrictions (view_all governs)
      const bindingFieldIds = Object.values(perms.binding_fields || {})
      const bindingFields   = bindingFieldIds.map(resolveFieldId).filter(Boolean)

      const viewAll    = perms.view_all    !== false  // true = all fields readable
      const canSearch  = perms.search_for  !== false
      const autoBinding= perms.auto_binding === true  // true = binding_fields are writable
      const viewAttach = perms.view_attachments !== false

      // ── Ambiguity indicators ──────────────────────────────────────────────
      const ambiguities = []

      if (everyone && viewAll && canSearch)
        ambiguities.push({ code:'public_all', level:'critical',
          label:'Exposición pública total',
          detail:'La regla "everyone" tiene view_all=true y search_for=true — cualquier visitante (sin autenticar) puede ver y buscar todos los registros y campos.' })
      else if (everyone && viewAll)
        ambiguities.push({ code:'public_view', level:'high',
          label:'Vista pública sin restricción de campos',
          detail:'La regla "everyone" permite ver todos los campos sin autenticación. Considera restringir qué campos son visibles para usuarios no autenticados.' })
      else if (everyone)
        ambiguities.push({ code:'public_search', level:'medium',
          label:'Búsqueda pública habilitada',
          detail:'Usuarios sin autenticar pueden buscar registros de este tipo.' })

      if (!everyone && condDesc.toLowerCase().includes('custom_state'))
        ambiguities.push({ code:'client_condition', level:'high',
          label:'Condición client-side',
          detail:'La condición parece referenciar un estado del cliente, que puede ser manipulado desde el navegador.' })

      if (!everyone && viewAll && bindingFields.length === 0)
        ambiguities.push({ code:'all_fields_implicit', level:'medium',
          label:'Todos los campos visibles',
          detail:'view_all=true sin binding_fields — la regla da acceso de lectura a todos los campos del tipo para usuarios que cumplan la condición.' })

      if (!everyone && condDesc === 'sin condición')
        ambiguities.push({ code:'no_condition', level:'medium',
          label:'Sin condición definida',
          detail:'La regla no tiene condición de acceso clara — puede ser un catch-all o estar mal configurada.' })

      return {
        idx: idx + 1,
        label: rule.display || ruleKey,
        condDesc,
        everyone,
        canSearch,
        viewAll,
        autoBinding,
        viewAttach,
        bindingFields,   // fields with extra write/binding permissions
        ambiguities,
      }
    })

    tableList.push({
      name:t.display||id,
      typeKey:id,          // clave interna de Bubble (ej: "sku3") — útil para debug y ERD
      isDeleted:isDeletedType,  // true = tipo eliminado, no visible en el editor
      // "fields" = solo activos (es lo que se mostrará en la columna Campos)
      fields:activeFields.length,
      fieldList:activeFields.map(f=>({name:f.display||'',type:f.value||'text',id:f._id||''})),
      // "deletedFields" = campos eliminados/residuales (columna RR)
      deletedFields:deletedFields.map(f=>({name:(f.display||'').replace(/[-–]\s*deleted/i,'').trim(),type:f.value||'text',id:f._id||''})),
      deletedCount:deletedFields.length,
      piiCount:piiFields.length,
      piiFields:piiFields.map(f=>f.display||''),
      privacyRules,
      fieldIds,
      brokenRefs:[], brokenRefIds:new Set()
    })
  }

  // ── Plugin registry dinámico (desde settings.client_safe.plugins) ──────────
  // Bubble almacena los plugins instalados en settings.client_safe.plugins.
  // Cada entrada: { display: "Nombre legible", ... }
  // La clave del diccionario es el plugin ID (mismo prefijo numérico que aparece
  // en element.type y en action.type dentro de los workflows).
  const rawPlugins = raw?.settings?.client_safe?.plugins || {}
  const pluginRegistry = {} // { shortPluginId: displayName }
  for (const [pid, pval] of Object.entries(rawPlugins)) {
    if (!pval || typeof pval !== 'object') continue
    // Normalizar al prefijo numérico (la parte antes del primer guión)
    const shortId = pid.includes('-') ? pid.split('-')[0] : pid
    pluginRegistry[shortId] = pval.display || pval.name || pid
  }

  // ── Agrupación enriquecida de allPlugins ────────────────────────────────────
  // Estructura nueva:
  //   { pluginId: { name, total, wf, el, byContainer: [{id,name,kind,wf,el,total}] } }
  // · name         → nombre resuelto dinámicamente (registry > KNOWN_PLUGINS > null)
  // · wf           → usos totales como acción de workflow
  // · el           → usos totales como elemento visual
  // · byContainer  → desglose por página o reusable, ordenado por uso desc
  const allPlugins = {}

  const ensurePlugin = (pid) => {
    if (!allPlugins[pid]) {
      const resolvedName = pluginRegistry[pid] || KNOWN_PLUGINS?.[pid] || null
      allPlugins[pid] = { name: resolvedName, total: 0, wf: 0, el: 0, byContainer: [] }
    }
    return allPlugins[pid]
  }

  for (const item of [...pageList, ...reusableList]) {
    // Usos en acciones de workflow
    for (const [pid, count] of Object.entries(item.pluginWfMap || {})) {
      const entry = ensurePlugin(pid)
      entry.total += count
      entry.wf    += count
      let cont = entry.byContainer.find(c => c.id === item.id)
      if (!cont) { cont = { id: item.id, name: item.name, kind: item.kind, wf: 0, el: 0, total: 0 }; entry.byContainer.push(cont) }
      cont.wf    += count
      cont.total += count
    }
    // Usos en elementos visuales
    for (const [pid, count] of Object.entries(item.pluginElMap || {})) {
      const entry = ensurePlugin(pid)
      entry.total += count
      entry.el    += count
      let cont = entry.byContainer.find(c => c.id === item.id)
      if (!cont) { cont = { id: item.id, name: item.name, kind: item.kind, wf: 0, el: 0, total: 0 }; entry.byContainer.push(cont) }
      cont.el    += count
      cont.total += count
    }
  }

  // Ordenar byContainer por total desc
  for (const entry of Object.values(allPlugins)) {
    entry.byContainer.sort((a, b) => b.total - a.total)
  }

  const allTriggers={}, detectedServices={}, allApiCallNames={}
  for (const item of [...pageList,...reusableList]) {
    for (const [k,v] of Object.entries(item.triggers||{})) allTriggers[k]=(allTriggers[k]||0)+v
    for (const at of Object.keys(item.actionTypes||{})) {
      const atL=at.toLowerCase()
      for (const svc of API_PATTERNS) if(atL.includes(svc.id)) detectedServices[svc.id]=(detectedServices[svc.id]||0)+item.actionTypes[at]
    }
    for (const [k,v] of Object.entries(item.apiCallNames||{})) allApiCallNames[k]=(allApiCallNames[k]||0)+v
  }

  // ── API Events — lectura desde raw.api (clave real del .bubble) ──────────────
  // raw.api es un objeto flat: { id: { type:"APIEvent", properties:{...}, actions:{...} } }
  // Cada entrada es un Backend Workflow expuesto como API endpoint
  const apiConnectors = []
  const apiCollections = []

  const rawApi = raw.api || {}

  // JSON completo de la app para contar usos de cada endpoint en workflows
  const allWfJson = JSON.stringify([
    ...Object.values(raw.pages || {}),
    ...Object.values(raw.element_definitions || {})
  ])

  // Agrupar por wf_name — cada wf_name es un "conector" lógico (backend workflow)
  // Las entradas individuales son los endpoints/versiones de ese workflow
  const wfGroups = {}
  for (const [id, entry] of Object.entries(rawApi)) {
    if (!entry || entry.type !== 'APIEvent') continue
    const props = entry.properties || {}
    const wfName = props.wf_name || id
    if (!wfGroups[wfName]) wfGroups[wfName] = { entries: [], expose: false }
    wfGroups[wfName].entries.push({ id, entry, props })
    if (props.expose) wfGroups[wfName].expose = true
  }

  for (const [wfName, group] of Object.entries(wfGroups)) {
    const calls = []
    for (const { id, entry, props } of group.entries) {
      // Parámetros del endpoint
      const params = Object.values(props.parameters || {}).map(p => ({
        key: p.key || '',
        type: p.value || 'text',
        is_list: p.is_list === true || (p.is_list && p.is_list.type !== 'Empty'),
        optional: p.optional === true || (p.optional && p.optional.type !== 'Empty'),
        in_url: p.in_url && p.in_url.type !== 'Empty',
      }))

      // Acciones del workflow (para detectar si tiene manejo de errores)
      const actions = Object.values(entry.actions || {})
      const hasErrorHandler = actions.some(a => {
        const t = (a.properties?.type || a.type || '').toLowerCase()
        return t.includes('error') || t.includes('onerror')
      })

      // Contar cuántas veces se llama este id en los workflows de la app
      const regex = new RegExp(id.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), 'g')
      const wfUses = (allWfJson.match(regex) || []).length

      calls.push({
        id,
        name: id,
        method: 'POST',           // Backend Workflows siempre son POST en Bubble
        publish_as: 'action',
        private: !props.expose,   // expose:false → no es público
        url: wfName,
        initialized: true,        // APIEvents están siempre inicializados
        wrap_error: hasErrorHandler,
        total_params: params.length,
        params,
        action_count: actions.length,
        wfUses,
      })
    }

    const totalWfUses = calls.reduce((s, c) => s + c.wfUses, 0)
    const no_error_calls = calls.filter(c => !c.wrap_error)
    const exposed_calls  = calls.filter(c => !c.private)

    apiConnectors.push({
      id: wfName,
      name: wfName.replace(/_/g, ' '),
      auth: 'bubble_auth',          // Backend Workflows usan auth de Bubble
      has_private_headers: false,
      shared_header_count: 0,
      call_count: calls.length,
      calls,
      totalWfUses,
      exposed: group.expose,
      uninit_count: 0,
      no_error_count: no_error_calls.length,
      exposed_key_count: 0,
    })
  }

  // ── Broken field references: field IDs cited in WFs but no longer in any table ──
  // Collect every string that looks like a Bubble field ID from all action/workflow JSON
  const allWfJsonBroken = JSON.stringify([...Object.values(raw.pages||{}), ...Object.values(raw.element_definitions||{})])
  // Bubble field IDs are 13-digit numbers embedded in action params
  const fieldIdPattern = /"([0-9]{13,}x[0-9]+)"/g
  const referencedIds = new Set()
  let m; while((m=fieldIdPattern.exec(allWfJsonBroken))!==null) referencedIds.add(m[1])
  // For each referenced ID not in allValidFieldIds, find which table it *might* have belonged to
  // We can't know the table with certainty, so we count orphaned refs globally and per-page
  const orphanedFieldIds = [...referencedIds].filter(id=>!allValidFieldIds.has(id))
  // Attach count to each table as an estimate (flat number of orphaned IDs in app scope)
  // Also count per-table by checking if referenced IDs appear near the table's type name in JSON
  for (const t of tableList) {
    // Re-scan each table's own WF JSON for orphaned IDs
    const tableTypeId = Object.keys(raw.user_types||{}).find(k=>(raw.user_types[k]?.display||k)===t.name)||''
    const tableJson = JSON.stringify(raw.user_types?.[tableTypeId]||{})
    const tableRefs = new Set(); let m2
    const p2 = /"([0-9]{13,}x[0-9]+)"/g
    while((m2=p2.exec(tableJson))!==null) tableRefs.add(m2[1])
    t.brokenRefs = [...tableRefs].filter(id=>!t.fieldIds.has(id)&&id.length>10)
    t.brokenRefCount = t.brokenRefs.length
  }
  const totalOrphanedRefs = orphanedFieldIds.length

  // ── Risk Engine (basado en Bubble Docs oficiales) ──────────────────────────
  const risks=[], all=[...pageList,...reusableList]

  for (const p of all) {
    const hasError = Object.keys(p.triggers).some(t=>t==='OnPageError'||t==='OnError')
    const hasPageLoaded = Object.keys(p.triggers).some(t=>t==='PageLoaded')

    // R1: Páginas densas → performance degradada (Bubble Docs: Performance & Scaling)
    if (p.workflows>=30)
      risks.push({level:p.workflows>=60?'critical':'high', category:'scalability',
        title:`${p.kind==='page'?'Página':'Reutilizable'} muy densa: ${p.name}`,
        detail:`${p.workflows} workflows / ${p.totalActions} acciones. ${BUBBLE_RECS.heavy_page.rec}`,
        ref:BUBBLE_RECS.heavy_page.ref, container:p.name})

    // R2: Sin OnError handler (Bubble Docs: Workflows & Actions)
    if (p.totalActions>=10 && !hasError)
      risks.push({level:'medium', category:'reliability',
        title:`Sin manejo de errores: ${p.name}`,
        detail:`${p.totalActions} acciones sin OnError/OnPageError. ${BUBBLE_RECS.no_error_handler.rec}`,
        ref:BUBBLE_RECS.no_error_handler.ref, container:p.name})

    // R3: Alta densidad B2JS → riesgo XSS (Bubble Docs: Security → Page security)
    if (p.b2js>=5)
      risks.push({level:p.b2js>=10?'critical':'high', category:'security',
        title:`Alta densidad B2JS: ${p.name}`,
        detail:`${p.b2js} usos de Bubble-to-Javascript. ${BUBBLE_RECS.b2js_high.rec}`,
        ref:BUBBLE_RECS.b2js_high.ref, container:p.name})

    // R4: Exceso de Custom States con datos sensibles (Bubble Docs: Client-side vs Server-side)
    if (p.customStates>=15)
      risks.push({level:'medium', category:'security',
        title:`Exceso de Custom States: ${p.name}`,
        detail:`${p.customStates} custom states en el cliente. ${BUBBLE_RECS.custom_states_sensitive.rec}`,
        ref:BUBBLE_RECS.custom_states_sensitive.ref, container:p.name})

    // R5: Cadenas largas de Custom Events → riesgo de timeout 300s (Bubble Docs: Hard limits)
    if (p.customEvents>=8)
      risks.push({level:'medium', category:'scalability',
        title:`Cadena larga de Custom Events: ${p.name}`,
        detail:`${p.customEvents} custom events. ${BUBBLE_RECS.custom_events_chain.rec}`,
        ref:BUBBLE_RECS.custom_events_chain.ref, container:p.name})

    // R6: API calls sin error handler (Bubble Docs: API security)
    if ((p.apiCalls?.api||0)>=5 && !hasError)
      risks.push({level:'high', category:'reliability',
        title:`API calls sin error handling: ${p.name}`,
        detail:`Múltiples llamadas API sin rama de error. ${BUBBLE_RECS.api_no_error.rec}`,
        ref:BUBBLE_RECS.api_no_error.ref, container:p.name})

    // R7: Búsquedas en PageLoaded → consumo de workload en cada visita (Bubble Docs: Page load)
    if (hasPageLoaded && p.totalActions>=15)
      risks.push({level:'medium', category:'scalability',
        title:`PageLoaded con muchas acciones: ${p.name}`,
        detail:`${p.totalActions} acciones en PageLoaded. ${BUBBLE_RECS.page_load_db.rec}`,
        ref:BUBBLE_RECS.page_load_db.ref, container:p.name})
  }

  // R8: PII sin Privacy Rules (Bubble Docs: Protecting data with privacy rules)
  for (const t of tableList) {
    if (t.isDeleted) continue   // tablas eliminadas no generan riesgos activos
    if (t.piiCount>0)
      risks.push({level:t.piiCount>=5?'critical':'high', category:'privacy',
        title:`Datos PII en tabla: ${t.name}`,
        detail:`${t.piiCount} campo(s) sensibles: ${t.piiFields.slice(0,5).join(', ')}${t.piiCount>5?'…':''}. ${BUBBLE_RECS.pii_table.rec}`,
        ref:BUBBLE_RECS.pii_table.ref, container:t.name})

    // R9: Tablas anchas → no hay índices compuestos (Bubble Docs: Notes on queries)
    if (t.fields>=30)
      risks.push({level:t.fields>=50?'critical':'high', category:'scalability',
        title:`Tabla con exceso de campos: ${t.name}`,
        detail:`${t.fields} campos. ${BUBBLE_RECS.big_table.rec}`,
        ref:BUBBLE_RECS.big_table.ref, container:t.name})
  }

  // R10: Páginas vacías → bundle innecesario (Bubble Docs: Performance → Page load)
  const deadPages=pageList.filter(p=>p.workflows===0)
  if (deadPages.length>0)
    risks.push({level:'low', category:'maintenance',
      title:`${deadPages.length} página(s) sin workflows`,
      detail:`${deadPages.slice(0,5).map(p=>p.name).join(', ')}${deadPages.length>5?'…':''}. ${BUBBLE_RECS.dead_pages.rec}`,
      ref:BUBBLE_RECS.dead_pages.ref, container:'Global'})

  // R11: Plugins sin nombre resuelto → código de origen desconocido en cada carga
  const unknownPlugins = Object.entries(allPlugins).filter(([,v]) => !v.name).map(([id]) => id)
  if (unknownPlugins.length>0)
    risks.push({level:'medium', category:'security',
      title:`${unknownPlugins.length} plugin(s) sin nombre resuelto`,
      detail:`${unknownPlugins.slice(0,3).join(', ')}… ${BUBBLE_RECS.unknown_plugins.rec}`,
      ref:BUBBLE_RECS.unknown_plugins.ref, container:'Global'})

  const SEV={critical:0,high:1,medium:2,low:3}
  risks.sort((a,b)=>SEV[a.level]-SEV[b.level])

  const crit=risks.filter(r=>r.level==='critical').length
  const high=risks.filter(r=>r.level==='high').length
  const med =risks.filter(r=>r.level==='medium').length

  // ── Dynamic Health Score Engine ───────────────────────────────────────────
  // Tamaño del proyecto determina el denominador de tolerancia
  const allItems=[...pageList,...reusableList]
  const activeTables = tableList.filter(t => !t.isDeleted)
  const projectSize = allItems.length + activeTables.length // contenedores + tablas activas
  const totalWfAll  = allItems.reduce((s,i)=>s+i.workflows,0)
  const totalActAll = allItems.reduce((s,i)=>s+i.totalActions,0)

  // Peso de riesgos ajustado a escala: proyectos grandes toleran más incidencias
  const sizeFactor = Math.max(1, Math.log2(projectSize + 1)) // 1..~5
  const penaltyCrit = Math.round(15 / sizeFactor * 1.5)  // 10–22 pts según tamaño
  const penaltyHigh = Math.round(7  / sizeFactor * 1.2)
  const penaltyMed  = Math.round(3  / sizeFactor)

  // Penalización adicional por densidad de incidencias (incidencias/contenedor)
  const riskDensity = projectSize > 0 ? risks.length / projectSize : 0
  const densityPenalty = Math.round(Math.min(20, riskDensity * 15))

  // Bonificaciones por buenas prácticas
  const hasErrorHandlers = allItems.filter(i=>Object.keys(i.triggers).some(t=>t==='OnError'||t==='OnPageError')).length
  const errorHandlerRatio = allItems.length > 0 ? hasErrorHandlers / allItems.length : 0
  const bonusErrorHandling = Math.round(errorHandlerRatio * 8) // hasta +8 pts

  const rawScore = 100 - crit*penaltyCrit - high*penaltyHigh - med*penaltyMed - densityPenalty + bonusErrorHandling
  const healthScore = Math.max(0, Math.min(100, rawScore))

  // Scores alternativos para el panel
  const healthScores = {
    balanced: healthScore,
    // Seguridad pura: pondera fuerte los riesgos de security/privacy
    security: Math.max(0, Math.min(100,
      100 - risks.filter(r=>r.category==='security'||r.category==='privacy').reduce((s,r)=>s+(r.level==='critical'?25:r.level==='high'?12:5),0)
    )),
    // Escalabilidad: penaliza densidad de WF y tablas anchas
    scalability: Math.max(0, Math.min(100,
      100 - Math.round(Math.min(40, riskDensity*20)) - risks.filter(r=>r.category==='scalability').reduce((s,r)=>s+(r.level==='critical'?15:r.level==='high'?8:3),0)
    )),
    // Mantenibilidad: flujos vacíos, plugins, complejidad
    maintainability: Math.max(0, Math.min(100,
      100 - risks.filter(r=>r.category==='maintenance'||r.category==='reliability').reduce((s,r)=>s+(r.level==='critical'?12:r.level==='high'?6:3),0)
      - Math.round(Math.min(20, Object.values(allPlugins).filter(v=>!v.name).length * 5))
    )),
  }

  const totals={
    pages:pageList.length, reusables:reusableList.length,
    tables:activeTables.length,           // solo tablas visibles en el editor
    deletedTables:tableList.filter(t=>t.isDeleted).length,  // tablas eliminadas (distintivo)
    fields:activeTables.reduce((s,t)=>s+t.fields,0),
    workflows:allItems.reduce((s,i)=>s+i.workflows,0),
    customEvents:allItems.reduce((s,i)=>s+i.customEvents,0),
    customStates:allItems.reduce((s,i)=>s+i.customStates,0),
    b2js:allItems.reduce((s,i)=>s+i.b2js,0),
    totalActions:allItems.reduce((s,i)=>s+i.totalActions,0),
    plugins:Object.keys(allPlugins).length,
    risks:risks.length, piiTables:activeTables.filter(t=>t.piiCount>0).length,
    apiConnectors:apiConnectors.length, apiCollections:apiCollections.length,
  }

  // ── API Connector 2 — settings.client_safe.apiconnector2 ─────────────────
  // Este es el API Connector de Bubble (servicios externos: Stripe, Supabase, etc.)
  // Es distinto de raw.api que contiene los Backend Workflows expuestos como API.
  const connectorCalls = (() => {
    try {
      const clientApi = raw?.settings?.client_safe?.apiconnector2 || {}
      const secureApi = raw?.settings?.secure?.apiconnector2      || {}

      // Contar usos reales buscando 'apiconnector2-{connId}.{callId}' en todos los workflows
      const callUsage = {}, connUsage = {}
      const allWfStr = JSON.stringify([
        ...Object.values(raw.pages || {}),
        ...Object.values(raw.element_definitions || {})
      ])
      const ac2re = /apiconnector2-([^."]+)\.([^"]+)/g
      let m
      while ((m = ac2re.exec(allWfStr)) !== null) {
        connUsage[m[1]] = (connUsage[m[1]] || 0) + 1
        callUsage[m[2]] = (callUsage[m[2]] || 0) + 1
      }

      // Helper: convierte param object {id:{key,value,private,optional}} → array
      const parseParamObj = (obj, inLoc, forcedPrivate = false) => {
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return []
        return Object.values(obj).map(p => ({
          name:     p.key     || '',
          value:    p.value   || '',
          private:  forcedPrivate || !!(p.private),
          optional: !!(p.optional),
          in:       inLoc
        })).filter(p => p.name)
      }

      const mergeParams = (clientArr, secureArr) => {
        const secMap = {}
        secureArr.forEach(p => { if (p.name) secMap[p.name] = p })
        const seen = new Set()
        const merged = clientArr.map(p => {
          seen.add(p.name)
          return secMap[p.name] ? { ...p, private: true } : p
        })
        secureArr.forEach(p => { if (p.name && !seen.has(p.name)) merged.push(p) })
        return merged
      }

      const connectors = Object.entries(clientApi).map(([cid, cval]) => {
        const secConn  = secureApi[cid] || {}
        const totalUses = connUsage[cid] || 0
        const connPrivateHeaders = !!(secConn.shared_headers && Object.keys(secConn.shared_headers).length)

        const calls = Object.entries(cval.calls || {}).map(([callId, call]) => {
          const secCall = secConn.calls?.[callId] || {}

          // Return fields
          let returnFields = []
          try {
            if (call.types) {
              const typesObj = JSON.parse(call.types)
              Object.values(typesObj).forEach(tv => {
                Object.entries(tv.fields || {}).forEach(([fk, fv]) => {
                  returnFields.push({ caption: fv.caption || fk.replace('_api_c2_',''), type: fv.ret_btype || 'text' })
                })
              })
            }
          } catch (_) {}

          // Params (body + url, merged with secure)
          const bodyParams = mergeParams(
            parseParamObj(call.params,     'body'),
            parseParamObj(secCall.params,  'body', true)
          )
          const urlParams = mergeParams(
            parseParamObj(call.url_params,     'url'),
            parseParamObj(secCall.url_params,  'url', true)
          )
          const allParams = [...bodyParams, ...urlParams]

          // Headers
          const allHeaders = mergeParams(
            parseParamObj(call.headers,     'header'),
            parseParamObj(secCall.headers,  'header', true)
          )
          const privateHeaderCount = allHeaders.filter(h => h.private).length

          // Points of interest
          const poi = []
          const privateParams  = allParams.filter(p => p.private)
          const publicParams   = allParams.filter(p => !p.private)
          const optionalParams = allParams.filter(p => p.optional)
          if (privateParams.length)
            poi.push({ kind:'private',  label:`${privateParams.length} param${privateParams.length!==1?'s':''} privado${privateParams.length!==1?'s':''}`,  detail: privateParams.map(p=>p.name).join(', ') })
          if (publicParams.length)
            poi.push({ kind:'public',   label:`${publicParams.length} param${publicParams.length!==1?'s':''} expuesto${publicParams.length!==1?'s':''}`,   detail: publicParams.map(p=>p.name).join(', ') })
          if (urlParams.length)
            poi.push({ kind:'url',      label:`${urlParams.length} param${urlParams.length!==1?'s':''} en URL`,      detail: urlParams.map(p=>p.name).join(', ') })
          if (privateHeaderCount)
            poi.push({ kind:'header',   label:`${privateHeaderCount} header${privateHeaderCount!==1?'s':''} privado${privateHeaderCount!==1?'s':''}`,   detail: allHeaders.filter(h=>h.private).map(h=>h.name).join(', ') })
          if (optionalParams.length)
            poi.push({ kind:'optional', label:`${optionalParams.length} param${optionalParams.length!==1?'s':''} opcional${optionalParams.length!==1?'es':''}`, detail: optionalParams.map(p=>p.name).join(', ') })
          if (returnFields.length)
            poi.push({ kind:'returns',  label:`↩ ${returnFields.length} campo${returnFields.length!==1?'s':''} retornados`,  detail: returnFields.map(r=>r.caption+':'+r.type).join(', ') })
          if (call.get_headers)
            poi.push({ kind:'getheaders', label:'Expone headers de respuesta', detail:'get_headers: true' })
          if (call.wrap_error === true)
            poi.push({ kind:'wraperror', label:'Include errors in response', detail:'El workflow continúa aunque la llamada falle — el error llega como dato al siguiente paso.' })

          return {
            id: callId,
            name:        call.name || callId,
            method:      (call.method || 'get').replace('_method','').toUpperCase(),
            url:         call.url || '',
            initialized: !!(call.initialized),
            wrap_error:  !!(call.wrap_error),
            publish_as:  call.publish_as || 'action',
            uses:        callUsage[callId] || 0,
            poi, returnFields, allParams, allHeaders,
            rank:        call.rank ?? 99
          }
        }).sort((a, b) => a.rank - b.rank)

        const auth     = cval.auth
        const authType = (typeof auth === 'object' && auth) ? (auth.type || 'none') : 'none'

        return {
          id:         cid,
          name:       cval.human || cid,
          authType,
          connPrivateHeaders,
          totalUses,
          calls
        }
      }).sort((a, b) => b.totalUses - a.totalUses)

      return connectors
    } catch(e) {
      console.warn('apiconnector2 parse error:', e)
      return []
    }
  })()

  return {pageList,reusableList,tableList,allPlugins,allTriggers,detectedServices,risks,healthScore,healthScores,totals,apiConnectors,apiCollections,allApiCallNames,connectorCalls}
}

// ─── analyzeContainer ────────────────────────────────────────────────────────
// Rastrea usos de plugins separados por origen:
//   · pluginWfMap — acciones de workflow (action.type empieza con ID numérico)
//   · pluginElMap — elementos visuales  (element.type empieza con ID numérico)
// Esto permite el desglose wf vs. elemento en la tab de Plugins.
function analyzeContainer(id, item) {
  const workflows=item.workflows||{}, customStates=item.custom_states||{}, elements=item.elements||{}
  const wfArr=Object.values(workflows).filter(w=>w&&typeof w==='object')
  const totalWf=Object.keys(workflows).length
  const customEvents=wfArr.filter(w=>w.type==='CustomEvent').length
  const totalCs=Object.keys(customStates).length
  let b2js=0,totalActions=0
  const triggers={},actionTypes={},apiCalls={api:0,schedule:0}
  const apiCallNames={} // { "MyAPI - endpoint": count }

  // Separamos usos de plugin por origen
  const pluginWfMap={} // { pluginId: count } — acciones de workflow
  const pluginElMap={} // { pluginId: count } — elementos visuales

  for (const wf of wfArr) {
    const t=wf.type||'Unknown'; triggers[t]=(triggers[t]||0)+1
    const actions=Object.values(wf.actions||{}); totalActions+=actions.length
    for (const a of actions) {
      if (!a||typeof a!=='object') continue
      const at=a.type||''; actionTypes[at]=(actionTypes[at]||0)+1
      if (at.includes(B2JS_ID)) b2js++
      const atL=at.toLowerCase()
      if (atL.includes('apicall')||atL.includes('apiconnector')) {
        apiCalls.api++
        const idRefs=at.match(/([0-9]{13,}x[0-9]+)/g)||[]
        for (const ref of idRefs) apiCallNames[ref]=(apiCallNames[ref]||0)+1
        if (a.params?.call){const r=String(a.params.call);apiCallNames[r]=(apiCallNames[r]||0)+1}
      }
      if (atL.includes('scheduleapi')||atL.includes('schedule_api')||at==='APIWorkflowSchedule'||atL.includes('scheduledworkflow')) apiCalls.schedule++
      // Plugin usado como acción de workflow
      if (at&&at[0]>='0'&&at[0]<='9'&&at.includes('-')) {
        const pid=at.split('-')[0]
        pluginWfMap[pid]=(pluginWfMap[pid]||0)+1
      }
    }
  }

  function walkElements(els) {
    if (!els||typeof els!=='object') return
    for (const el of Object.values(els)) {
      if (!el||typeof el!=='object') continue
      const et=el.type||''
      if (et.includes(B2JS_ID)) b2js++
      // Plugin usado como elemento visual
      if (et&&et[0]>='0'&&et[0]<='9'&&et.includes('-')) {
        const pid=et.split('-')[0]
        pluginElMap[pid]=(pluginElMap[pid]||0)+1
      }
      walkElements(el.elements)
    }
  }
  walkElements(elements)

  // pluginMap combinado (retrocompatibilidad)
  const pluginMap={}
  for (const [pid,c] of Object.entries(pluginWfMap)) pluginMap[pid]=(pluginMap[pid]||0)+c
  for (const [pid,c] of Object.entries(pluginElMap))  pluginMap[pid]=(pluginMap[pid]||0)+c

  return {id,name:item.name||id,workflows:totalWf,customEvents,customStates:totalCs,b2js,totalActions,triggers,pluginMap,pluginWfMap,pluginElMap,actionTypes,apiCalls,apiCallNames}
}
