// ── 08b_db_helpers.js ────────────────────────────────────────────────────────
// filteredTables(), resolveTargetTable(), extractRelations()
// toSqlType(), sqlId(), tableToSQL_v2(), allToSQL_v2(), topoSort()
// tableToMarkdown(), allToMarkdown(), allToMermaid()

// ─── ERD format helpers ───────────────────────────────────────────────────────

const _filteredTablesGlobal = (function(){
  try {
    if (typeof window !== 'undefined' && typeof window.filteredTables === 'function') {
      return window.filteredTables
    }
    if (typeof globalThis !== 'undefined' && typeof globalThis.filteredTables === 'function') {
      return globalThis.filteredTables
    }
  } catch(e){}
  return () => state.data.tableList
})()

function filteredTables(){
  let base = state.data.tableList || []

  if(state.dbShowDeleted === false){
    base = base.filter(t => !t.isDeleted)
  }

  if(state.dbSearch){
    const q = state.dbSearch.toLowerCase()
    base = base.filter(t => (t.name||'').toLowerCase().includes(q))
  }

  if(state.dbMinFields > 0){
    base = base.filter(t => t.fields >= state.dbMinFields)
  }

  if(state.dbSort === 'fields_desc'){
    base.sort((a,b)=>b.fields-a.fields)
  } else if(state.dbSort === 'fields_asc'){
    base.sort((a,b)=>a.fields-b.fields)
  } else if(state.dbSort === 'name_asc'){
    base.sort((a,b)=>(a.name||'').localeCompare(b.name||''))
  }

  return base
}

// Mapeo de tipos Bubble → SQL nativo
function toSqlType(t){
  return{
    text:        'TEXT',
    number:      'NUMERIC',
    date:        'TIMESTAMPTZ',
    boolean:     'BOOLEAN',
    geographic_address: 'TEXT',
    user:        'UUID',
    file:        'TEXT',
    image:       'TEXT',
    option:      'TEXT',
    option_list: 'TEXT[]',
    custom_type: 'UUID',
    list:        'UUID[]',
  }[t]||'TEXT'
}

function sqlId(name){
  return(name||'unnamed').toLowerCase().replace(/\s+/g,'_').replace(/[^a-z0-9_]/g,'_')
}

// ─── Resolución de tabla destino ──────────────────────────────────────────────
//
// ESTRATEGIA (en orden de precisión):
//
//   1. f.targetType  — nombre extraído del parseador. Puede venir como
//      'NombreTipo' o 'custom.NombreTipo'. Se normaliza quitando el prefijo.
//
//   2. f.rawValue    — value crudo de Bubble si el parseador lo guardó.
//      Formatos: 'custom.Order', 'list custom.Driver'. Se extrae el nombre.
//
//   3. Coincidencia exacta por sqlId(nombre).
//
//   4. Prefijo/sufijo heurístico — el campo empieza o termina con el nombre
//      de la tabla (ej: campo "assigned_driver" → tabla "Driver").
//
//   5. Singular/plural — elimina '_list', '_s', 's' final antes de comparar.
//
function resolveTargetTable(field, tables){
  const fieldObj  = (typeof field === 'object' && field !== null) ? field : null
  const fieldName = fieldObj ? (fieldObj.name || '') : (field || '')

  // Helper: busca tabla por nombre normalizado o por typeKey
  function findByNormalized(raw){
    const normalized = raw.replace(/^custom\./i, '')
    const nid = sqlId(normalized)
    return tables.find(t => sqlId(t.name) === nid)
        || tables.find(t => t.typeKey && sqlId(t.typeKey) === nid)
        || null
  }

  // 1. targetType explícito
  if(fieldObj && fieldObj.targetType){
    const found = findByNormalized(fieldObj.targetType)
    if(found) return found
  }

  // 2. rawValue crudo de Bubble (ej: 'custom.Lead', 'list custom.Driver')
  if(fieldObj && fieldObj.rawValue){
    const match = fieldObj.rawValue.match(/custom\.(\S+)/i)
    if(match){
      const found = findByNormalized(match[1])
      if(found) return found
    }
  }

  // 3-5. Heurística por nombre de campo
  const fid = sqlId(fieldName)
  return tables.find(t => {
    const tid = sqlId(t.name)
    if(tid === fid) return true                                   // 3. exacto
    if(fid.startsWith(tid) || tid.startsWith(fid)) return true   // 4. prefijo
    const fStripped = fid.replace(/_list$|_s$|s$/,'')
    const tStripped = tid.replace(/_list$|_s$|s$/,'')
    if(fStripped && tStripped && fStripped === tStripped) return true  // 5. singular
    return false
  }) || null
}

// ─── Enriquecimiento de campo con targetType desde rawValue ───────────────────
//
// Si el parseador original no puso targetType pero sí guardó rawValue
// (ej: 'custom.Order', 'list custom.Driver'), esta función propaga targetType.
// Retorna una copia del campo sin mutar el original.
//
function enrichField(f, tables){
  if(f.targetType) return f   // ya tiene targetType — no tocar
  if(!f.rawValue)  return f   // sin información adicional

  const match = f.rawValue.match(/custom\.(\S+)/i)
  if(!match) return f

  const candidate = match[1]
  const nid = sqlId(candidate)
  const found = tables.find(t => sqlId(t.name) === nid)
            || tables.find(t => t.typeKey && sqlId(t.typeKey) === nid)

  // Propaga targetType aunque no encontremos la tabla aún
  // (puede ser una tabla eliminada o un tipo del sistema)
  return { ...f, targetType: found ? found.name : candidate }
}

// ─── Extrae todas las relaciones de un conjunto de tablas ─────────────────────
//
// Retorna un array de objetos { fromTable, fromField, toTable, relType }
// donde relType es 'fk' (custom_type / user) o 'list' (junction).
//
// Enriquece cada campo con enrichField antes de resolver para capturar
// relaciones que el parseador dejó sin targetType pero con rawValue.
//
function extractRelations(tables){
  const rels = []
  const seen = new Set()
  for(const t of tables){
    for(const fRaw of (t.fieldList||[])){
      const f = enrichField(fRaw, tables)

      let toTable = null
      let relType = null

      if(f.type === 'custom_type'){
        toTable = resolveTargetTable(f, tables)
        relType = 'fk'
      } else if(f.type === 'user'){
        toTable = tables.find(t2 => sqlId(t2.name) === 'user') || { name: 'User', _stub: true }
        relType = 'fk'
      } else if(f.type === 'list'){
        toTable = resolveTargetTable(f, tables)
        relType = 'list'
      }

      if(!toTable) continue
      const key = `${sqlId(t.name)}→${sqlId(toTable.name)}:${f.name}`
      if(seen.has(key)) continue
      seen.add(key)
      rels.push({ fromTable: t, fromField: f, toTable, relType })
    }
  }
  return rels
}

// ─── SQL robusto y ejecutable ────────────────────────────────────────────────
function tableToSQL_v2(t, tables){
  const tbl = sqlId(t.name)
  const lines = []
  const junctionTables = []
  const seen = new Set(['unique_id','_created_date','_modified_date'])

  for(const fRaw of (t.fieldList||[])){
    const f   = enrichField(fRaw, tables)
    const col = sqlId(f.name||'field')
    if(seen.has(col)) continue
    seen.add(col)

    const isPii    = (t.piiFields||[]).includes(f.name)
    const piiNote  = isPii ? ' -- [PII]' : ''
    const bubbleNote = ` -- bubble:${f.type||'text'}`

    if(f.type === 'custom_type'){
      const target = resolveTargetTable(f, tables)
      const targetTbl = target ? sqlId(target.name) : col
      lines.push(`  ${col.padEnd(32)} UUID        REFERENCES ${targetTbl}(unique_id)${piiNote}${bubbleNote}`)

    } else if(f.type === 'list'){
      const target = resolveTargetTable(f, tables)
      const targetTbl = target ? sqlId(target.name) : col.replace(/_list$/,'').replace(/s$/,'')
      const jName = `${tbl}__${col}`
      lines.push(`  -- ${col}: relación LIST → ver tabla de unión "${jName}"`)
      junctionTables.push({jName, tbl, targetTbl, col})

    } else if(f.type === 'user'){
      lines.push(`  ${col.padEnd(32)} UUID        REFERENCES user(unique_id)${piiNote}${bubbleNote}`)

    } else if(f.type === 'option_list'){
      lines.push(`  ${col.padEnd(32)} TEXT[]${piiNote}${bubbleNote}`)

    } else {
      lines.push(`  ${col.padEnd(32)} ${toSqlType(f.type).padEnd(12)}${piiNote}${bubbleNote}`)
    }
  }

  const header = [
    `-- ┌─ ${t.name} (${t.fields} campos)`,
    `CREATE TABLE IF NOT EXISTS ${tbl} (`,
    `  ${'unique_id'.padEnd(32)} UUID          PRIMARY KEY,  -- Bubble unique_id`,
    ...lines,
    `  ${'_created_date'.padEnd(32)} TIMESTAMPTZ,`,
    `  _modified_date                   TIMESTAMPTZ`,
    `);`,
    ''
  ].join('\n')

  const junctions = junctionTables.map(({jName, tbl, targetTbl, col})=>[
    `-- Junction table para ${tbl}.${col} (lista de ${targetTbl})`,
    `CREATE TABLE IF NOT EXISTS ${jName} (`,
    `  ${'unique_id'.padEnd(32)} UUID          PRIMARY KEY DEFAULT gen_random_uuid(),`,
    `  ${'parent_id'.padEnd(32)} UUID          NOT NULL REFERENCES ${tbl}(unique_id) ON DELETE CASCADE,`,
    `  ${'child_id'.padEnd(32)} UUID          NOT NULL REFERENCES ${targetTbl}(unique_id) ON DELETE CASCADE,`,
    `  ${'_sort_order'.padEnd(32)} INTEGER       DEFAULT 0,`,
    `  ${'_created_date'.padEnd(32)} TIMESTAMPTZ DEFAULT NOW(),`,
    `  UNIQUE(parent_id, child_id)`,
    `);`,
    `CREATE INDEX IF NOT EXISTS idx_${jName}_parent ON ${jName}(parent_id);`,
    `CREATE INDEX IF NOT EXISTS idx_${jName}_child  ON ${jName}(child_id);`,
    ''
  ].join('\n')).join('\n')

  return header + (junctions ? '\n' + junctions : '')
}

function allToSQL_v2(){
  const tables = state.data.tableList.filter(t=>!t.isDeleted)
  const appName = state.fileName || 'bubble_app'

  const rels = extractRelations(tables)
  const relComments = rels.map(r=>{
    if(r.relType==='fk')  return`--   ${r.fromTable.name}.${r.fromField.name} → ${r.toTable.name} (FK unique_id)`
    return `--   ${r.fromTable.name}.${r.fromField.name} → ${r.toTable.name} (junction table)`
  })

  const header = [
    `-- ════════════════════════════════════════════════════════════════`,
    `-- ERD SQL — Bubble App: ${appName}`,
    `-- Generado por Bubble Analyzer`,
    `-- Fecha: ${new Date().toISOString().slice(0,10)}`,
    `-- Tablas: ${tables.length}`,
    `-- ════════════════════════════════════════════════════════════════`,
    `--`,
    `-- CONVENCIONES:`,
    `--   • unique_id UUID PRIMARY KEY  — identificador raíz de Bubble`,
    `--   • custom_type / user → REFERENCES por unique_id (FK real)`,
    `--   • list → tabla de unión <tabla>__<campo> (M-N junction)`,
    `--   • option_list → TEXT[] (array de valores del Option Set)`,
    `--`,
    `-- RELACIONES DETECTADAS (${rels.length}):`,
    ...(relComments.length ? relComments : ['--   (ninguna relación detectada automáticamente)']),
    `--`,
    `-- INSTRUCCIONES:`,
    `--   1. Copia todo este bloque`,
    `--   2. Pégalo en psql, DBeaver, Supabase SQL Editor, TablePlus, etc.`,
    `--   3. Ejecuta — no hay conflictos de nombre ni dependencias circulares`,
    `-- ════════════════════════════════════════════════════════════════`,
    ``,
    `-- Extensión requerida (solo si usas gen_random_uuid en junction tables)`,
    `CREATE EXTENSION IF NOT EXISTS "pgcrypto";`,
    ``,
  ].join('\n')

  const sorted = topoSort(tables)
  const body = sorted.map(t => tableToSQL_v2(t, tables)).join('\n')

  return header + body
}

// ─── Ordenamiento topológico ──────────────────────────────────────────────────
function topoSort(tables){
  const idOf = t => sqlId(t.name)
  const nameMap = new Map(tables.map(t => [idOf(t), t]))
  const result = []
  const resultSet = new Set()
  const inStack = new Set()

  function visit(t){
    const id = idOf(t)
    if(resultSet.has(id)) return
    if(inStack.has(id)){
      if(!resultSet.has(id)){ result.push(t); resultSet.add(id) }
      return
    }
    inStack.add(id)
    for(const fRaw of (t.fieldList||[])){
      const f = enrichField(fRaw, tables)
      if(f.type === 'custom_type' || f.type === 'user'){
        const target = f.type === 'user'
          ? nameMap.get('user')
          : resolveTargetTable(f, tables)
        if(target && idOf(target) !== id) visit(target)
      }
    }
    inStack.delete(id)
    if(!resultSet.has(id)){ result.push(t); resultSet.add(id) }
  }

  for(const t of tables) visit(t)
  return result
}

// ─── Markdown ────────────────────────────────────────────────────────────────
function tableToMarkdown(t){
  const activeTables = state.data.tableList.filter(t=>!t.isDeleted)
  const rows = (t.fieldList||[]).map(f=>{
    const fe = enrichField(f, activeTables)
    const target = (fe.type==='custom_type'||fe.type==='list')
      ? resolveTargetTable(fe, activeTables)
      : null
    const rel = target ? ` → \`${target.name}\`` : ''
    return `| ${fe.name||'—'} | ${fieldTypeLabel(fe.type)} | ${toSqlType(fe.type)}${rel} | ${(t.piiFields||[]).includes(fe.name)?'🛡':'—'} |`
  })
  return[
    `## ${t.name} (${t.fields} campos)`,
    '',
    '| Campo | Tipo Bubble | Tipo SQL / Relación | PII |',
    '|-------|------------|---------------------|-----|',
    `| unique_id | UUID | UUID PK | — |`,
    ...rows,
    ''
  ].join('\n')
}

function allToMarkdown(){
  return['# ERD — Bubble App: '+state.fileName,'',...state.data.tableList.filter(t=>!t.isDeleted).map(tableToMarkdown)].join('\n')
}

// ─── Mermaid erDiagram ───────────────────────────────────────────────────────
function allToMermaid(){
  const tables = state.data.tableList.filter(t=>!t.isDeleted)
  const entities = tables.map(t=>{
    const lines = [
      `        UUID unique_id PK`,
      ...(t.fieldList||[]).map(f=>{
        const fe  = enrichField(f, tables)
        const col = sqlId(fe.name||'field')
        const sqlT = toSqlType(fe.type)
        const note = (t.piiFields||[]).includes(fe.name) ? ' "PII"' : ''
        if(fe.type==='custom_type'||fe.type==='user') return `        UUID ${col} FK${note}`
        if(fe.type==='list') return `        UUID[] ${col}${note}`
        return `        ${sqlT} ${col}${note}`
      }),
      `        TIMESTAMPTZ _created_date`,
      `        TIMESTAMPTZ _modified_date`,
    ]
    return `    ${sqlId(t.name)} {\n${lines.join('\n')}\n    }`
  })

  const rels = extractRelations(tables)
  const mermaidRels = rels.map(r=>{
    const from = sqlId(r.fromTable.name)
    const to   = sqlId(r.toTable.name)
    const label = r.fromField.name
    if(r.relType === 'list'){
      return `    ${from} }o--o{ ${to} : "${label} (list)"`
    }
    return `    ${from} }o--|| ${to} : "${label}"`
  })

  return ['erDiagram','',entities.join('\n\n'),'',mermaidRels.join('\n')].join('\n')
}
