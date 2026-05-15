// ── 08c_db_copy_actions.js ───────────────────────────────────────────────────
// copyAllERD_SQL(), copyTableFields(), showFormatPicker()
// copyAllERD(), showGlobalFormatPicker()
// Depende de: 08b_db_helpers.js


// ─── Markdown ────────────────────────────────────────────────────────────────
function tableToMarkdown(t){
  const rows = (t.fieldList||[]).map(f=>{
    const target = (f.type==='custom_type'||f.type==='list')
      ? resolveTargetTable(f, state.data.tableList.filter(t=>!t.isDeleted))
      : null
    const rel = target ? ` → \`${target.name}\`` : ''
    return `| ${f.name||'—'} | ${fieldTypeLabel(f.type)} | ${toSqlType(f.type)}${rel} | ${(t.piiFields||[]).includes(f.name)?'🛡':'—'} |`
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
function allToMarkdown(){return['# ERD — Bubble App: '+state.fileName,'',...state.data.tableList.filter(t=>!t.isDeleted).map(tableToMarkdown)].join('\n')}

// ─── Mermaid erDiagram ───────────────────────────────────────────────────────
// Genera un diagrama erDiagram válido con relaciones reales detectadas
// mediante extractRelations (usa targetType cuando está disponible).
function allToMermaid(){
  const tables = state.data.tableList.filter(t=>!t.isDeleted)
  const entities = tables.map(t=>{
    const lines = [
      `        UUID unique_id PK`,
      ...(t.fieldList||[]).map(f=>{
        const col = sqlId(f.name||'field')
        const sqlT = toSqlType(f.type)
        const note = (t.piiFields||[]).includes(f.name) ? ' "PII"' : ''
        if(f.type==='custom_type'||f.type==='user') return `        UUID ${col} FK${note}`
        if(f.type==='list') return `        UUID[] ${col}${note}`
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

// ─── Copiar ERD SQL — botón principal (sin picker, acción directa) ────────────
function copyAllERD_SQL(){
  const sql = allToSQL_v2()
  copyToClipboard(sql)
  showToast(`✓ SQL ERD copiado — ${state.data.tableList.filter(t=>!t.isDeleted).length} tablas listas para ejecutar`)
}

// ─── Copiar tabla individual ─────────────────────────────────────────────────
function copyTableFields(tableName, fmt){
  const t = state.data.tableList.find(t=>t.name===tableName && !t.isDeleted)
  if(!t) return
  if(!fmt){ showFormatPicker(tableName); return }
  const activeTables = state.data.tableList.filter(t=>!t.isDeleted)
  let text
  if(fmt==='sql')      text = tableToSQL_v2(t, activeTables)
  else if(fmt==='mermaid'){
    const rels = extractRelations([t])   // relaciones que salen de esta tabla
    const relLines = rels.map(r=>{
      const to = sqlId(r.toTable.name)
      return r.relType==='list'
        ? `    ${sqlId(t.name)} }o--o{ ${to} : "${r.fromField.name} (list)"`
        : `    ${sqlId(t.name)} }o--|| ${to} : "${r.fromField.name}"`
    })
    const body = [
      `        UUID unique_id PK`,
      ...(t.fieldList||[]).map(f=>{
        const col=sqlId(f.name||'field')
        const pii=(t.piiFields||[]).includes(f.name)?' "PII"':''
        if(f.type==='custom_type'||f.type==='user') return `        UUID ${col} FK${pii}`
        if(f.type==='list') return `        UUID[] ${col}${pii}`
        return `        ${toSqlType(f.type)} ${col}${pii}`
      }),
    ].join('\n')
    text = `erDiagram\n    ${sqlId(t.name)} {\n${body}\n    }\n\n${relLines.join('\n')}`
  }
  else text = tableToMarkdown(t)
  copyToClipboard(text)
  showToast(`"${t.name}" copiado como ${fmt.toUpperCase()}`)
}

function showFormatPicker(tableName){
  document.getElementById('fmt-picker')?.remove()
  const btn=event.currentTarget||event.target
  const rect=btn.getBoundingClientRect()
  const picker=document.createElement('div')
  picker.id='fmt-picker'
  picker.style.cssText=`position:fixed;top:${rect.bottom+4}px;left:${rect.left}px;background:var(--surface);border:1px solid var(--border);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.25);z-index:2000;overflow:hidden;min-width:175px`
  picker.innerHTML=[
    ['SQL DDL (con FK)','sql','🗄'],
    ['Mermaid erDiagram','mermaid','🧜'],
    ['Markdown','markdown','📝'],
  ].map(([label,fmt,icon])=>`<div class="fmt-opt" onclick="copyTableFields('${tableName.replace(/'/g,"\\'")}','${fmt}');document.getElementById('fmt-picker')?.remove()" style="padding:9px 14px;cursor:pointer;font-size:12px;display:flex;align-items:center;gap:8px;color:var(--text-primary)" onmouseenter="this.style.background='var(--surface2)'" onmouseleave="this.style.background=''">${icon} ${label}</div>`).join('')
  document.body.appendChild(picker)
  setTimeout(()=>document.addEventListener('click',function h(e){if(!picker.contains(e.target)){picker.remove();document.removeEventListener('click',h)}}),0)
}

// ─── Copiar "otros formatos" (Markdown / Mermaid) ────────────────────────────
function copyAllERD(fmt){
  if(!fmt){showGlobalFormatPicker();return}
  const text=fmt==='mermaid'?allToMermaid():fmt==='sql'?allToSQL_v2():allToMarkdown()
  copyToClipboard(text);showToast(`ERD completo copiado como ${fmt.toUpperCase()}`)
}
function showGlobalFormatPicker(){
  document.getElementById('fmt-picker')?.remove()
  const btn=event.currentTarget||event.target
  const rect=btn.getBoundingClientRect()
  const picker=document.createElement('div')
  picker.id='fmt-picker'
  picker.style.cssText=`position:fixed;top:${rect.bottom+4}px;left:${rect.left}px;background:var(--surface);border:1px solid var(--border);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.25);z-index:2000;overflow:hidden;min-width:185px`
  picker.innerHTML=[
    ['SQL DDL completo (con FK)', 'sql',     '🗄'],
    ['Mermaid erDiagram',         'mermaid',  '🧜'],
    ['Markdown (Notion)',          'markdown', '📝'],
  ].map(([label,fmt,icon])=>`<div onclick="copyAllERD('${fmt}');document.getElementById('fmt-picker')?.remove()" style="padding:9px 14px;cursor:pointer;font-size:12px;display:flex;align-items:center;gap:8px;color:var(--text-primary)" onmouseenter="this.style.background='var(--surface2)'" onmouseleave="this.style.background=''">${icon} ${label}</div>`).join('')
  document.body.appendChild(picker)
  setTimeout(()=>document.addEventListener('click',function h(e){if(!picker.contains(e.target)){picker.remove();document.removeEventListener('click',h)}}),0)
}

