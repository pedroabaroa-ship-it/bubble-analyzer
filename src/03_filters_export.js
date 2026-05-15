// ─── Sort / Filter ────────────────────────────────────────────────────────────
function sortItems(arr,key){return[...arr].sort((a,b)=>{switch(key){case 'name_asc':return a.name.localeCompare(b.name);case 'name_desc':return b.name.localeCompare(a.name);case 'wf_asc':return a.workflows-b.workflows;case 'wf_desc':return b.workflows-a.workflows;case 'cs_desc':return b.customStates-a.customStates;case 'b2js_desc':return b.b2js-a.b2js;case 'ce_desc':return b.customEvents-a.customEvents;case 'fields_desc':return b.fields-a.fields;case 'fields_asc':return a.fields-b.fields;case 'actions_desc':return b.totalActions-a.totalActions;default:return 0}})}
function filteredPages(){let l=state.data.pageList;if(state.pagesSearch)l=l.filter(p=>p.name.toLowerCase().includes(state.pagesSearch.toLowerCase()));if(state.pagesFilter==='has_b2js')l=l.filter(p=>p.b2js>0);if(state.pagesFilter==='has_ce')l=l.filter(p=>p.customEvents>0);if(state.pagesFilter==='has_cs')l=l.filter(p=>p.customStates>0);if(state.pagesFilter==='no_wf')l=l.filter(p=>p.workflows===0);if(state.pagesFilter==='heavy')l=l.filter(p=>p.workflows>=30);return sortItems(l,state.pagesSort)}
function filteredReusables(){let l=state.data.reusableList;if(state.reusablesSearch)l=l.filter(r=>r.name.toLowerCase().includes(state.reusablesSearch.toLowerCase()));return sortItems(l,state.reusablesSort)}
function filteredTables(){let l=state.data.tableList;if(state.dbSearch)l=l.filter(t=>t.name.toLowerCase().includes(state.dbSearch.toLowerCase()));if(state.dbMinFields>0)l=l.filter(t=>t.fields>=state.dbMinFields);return sortItems(l,state.dbSort)}

// filteredRisks usa effectiveRisks() y respeta el filtro de descartados
function filteredRisks() {
  const eff = effectiveRisks()
  if (state.risksFilter === 'dismissed') return eff.filter(r => r.dismissed)
  if (state.risksFilter !== 'all') return eff.filter(r => !r.dismissed && r.effectiveLevel === state.risksFilter)
  return eff.filter(r => !r.dismissed)
}

// ─── Export helpers ───────────────────────────────────────────────────────────
function toTSV(rows,headers){return[headers.join('\t'),...rows.map(r=>r.map(c=>String(c??'')).join('\t'))].join('\n')}
function copyToClipboard(text){const el=document.createElement('textarea');el.value=text;document.body.appendChild(el);el.select();document.execCommand('copy');document.body.removeChild(el);showToast('Copiado — pega en Excel con Ctrl+V')}
function copyPages(){copyToClipboard(toTSV(filteredPages().map(p=>[p.name,p.workflows,p.customEvents,p.customStates,p.b2js,p.totalActions,Object.keys(p.triggers).join(', ')]),['Página','Workflows','Custom Events','Custom States','B2JS','Acciones','Triggers']))}
function copyReusables(){copyToClipboard(toTSV(filteredReusables().map(r=>[r.name,r.workflows,r.customEvents,r.customStates,r.b2js,r.totalActions]),['Reutilizable','Workflows','Custom Events','Custom States','B2JS','Acciones']))}
function copyDatabase(){copyToClipboard(toTSV(filteredTables().map(t=>[t.name,t.fields,t.piiCount,t.deletedCount||0,t.deletedFields?t.deletedFields.map(f=>f.name).join('; '):'—']),['Tabla','Campos activos','Campos PII','Eliminados (RR)','Nombres campos eliminados']))}
function copyPlugins(){copyToClipboard(toTSV(Object.entries(state.data.allPlugins).sort((a,b)=>b[1]-a[1]).map(([id,c])=>[KNOWN_PLUGINS[id]||'Desconocido',c,id]),['Plugin','Usos','ID']))}
function copySummary(){const t=state.data.totals;const hs=state.data.healthScores||{};copyToClipboard(toTSV([['Páginas',t.pages],['Reutilizables',t.reusables],['Workflows',t.workflows],['Acciones',t.totalActions],['Custom Events',t.customEvents],['Custom States',t.customStates],['B2JS',t.b2js],['Tablas BD',t.tables],['Campos BD',t.fields],['Plugins',t.plugins],['Riesgos activos',effectiveRisks().filter(r=>!r.dismissed).length],['Riesgos N/A (descartados)',effectiveRisks().filter(r=>r.dismissed).length],['Score Balanceado',hs.balanced+'/100'],['Score Seguridad',hs.security+'/100'],['Score Escalabilidad',hs.scalability+'/100'],['Score Mantenibilidad',hs.maintainability+'/100']],['Métrica','Valor']))}

// ─── Export TSV completo ──────────────────────────────────────────────────────
async function exportAllCSV() {
  const d = state.data, t = d.totals
  const hs = d.healthScores || {}
  const eff = effectiveRisks()
  const activeRisks    = eff.filter(r => !r.dismissed)
  const dismissedRisks = eff.filter(r => r.dismissed)
  const trashItems     = Object.entries(state.maintenanceFlags).filter(([,v]) => v.trash)

  const content = [
    // ── Resumen
    '# RESUMEN\nMétrica\tValor',
    [
      `Páginas\t${t.pages}`,
      `Reutilizables\t${t.reusables}`,
      `Workflows\t${t.workflows}`,
      `Acciones\t${t.totalActions}`,
      `Custom Events\t${t.customEvents}`,
      `Custom States\t${t.customStates}`,
      `B2JS\t${t.b2js}`,
      `Tablas BD\t${t.tables}`,
      `Campos BD\t${t.fields}`,
      `Score Balanceado\t${hs.balanced}/100`,
      `Score Seguridad\t${hs.security}/100`,
      `Score Escalabilidad\t${hs.scalability}/100`,
      `Score Mantenibilidad\t${hs.maintainability}/100`,
      `Riesgos activos\t${activeRisks.length}`,
      `Riesgos N/A\t${dismissedRisks.length}`,
      `Elementos basura marcados\t${trashItems.length}`,
    ].join('\n'),

    // ── Páginas
    '\n# PÁGINAS\nPágina\tWorkflows\tCustom Events\tCustom States\tB2JS\tAcciones\tBasura',
    d.pageList.map(p => {
      const mf = state.maintenanceFlags[p.name] || {}
      return `${p.name}\t${p.workflows}\t${p.customEvents}\t${p.customStates}\t${p.b2js}\t${p.totalActions}\t${mf.trash ? 'SÍ' : ''}`
    }).join('\n'),

    // ── Reutilizables
    '\n# REUTILIZABLES\nReutilizable\tWorkflows\tCustom Events\tCustom States\tB2JS\tAcciones\tBasura',
    d.reusableList.map(r => {
      const mf = state.maintenanceFlags[r.name] || {}
      return `${r.name}\t${r.workflows}\t${r.customEvents}\t${r.customStates}\t${r.b2js}\t${r.totalActions}\t${mf.trash ? 'SÍ' : ''}`
    }).join('\n'),

    // ── Base de datos
    '\n# BASE DE DATOS\nTabla\tCampos activos\tCampos PII\tEliminados (RR)',
    d.tableList.map(t => `${t.name}\t${t.fields}\t${t.piiCount}\t${t.deletedCount || 0}`).join('\n'),

    // ── Plugins
    '\n# PLUGINS\nPlugin\tUsos\tID',
    Object.entries(d.allPlugins).sort((a, b) => (b[1].total || b[1]) - (a[1].total || a[1]))
      .map(([id, v]) => `${v.name || KNOWN_PLUGINS[id] || 'Desconocido'}\t${v.total || v}\t${id}`).join('\n'),

    // ── Riesgos activos
    '\n# RIESGOS ACTIVOS\nNivel\tCategoría\tTítulo\tRecomendación\tRef Bubble Docs\tContenedor',
    activeRisks.map(r => [
      r.effectiveLevel,
      r.category,
      r.title,
      r.detail.replace(/\t/g, ' '),
      r.ref || '',
      r.container,
    ].join('\t')).join('\n'),

    // ── Riesgos descartados
    dismissedRisks.length > 0
      ? ['\n# RIESGOS DESCARTADOS (No aplica)\nNivel\tCategoría\tTítulo\tContenedor',
         dismissedRisks.map(r => `${r.level}\t${r.category}\t${r.title}\t${r.container}`).join('\n')].join('\n')
      : '',

    // ── Lista de basura
    trashItems.length > 0
      ? ['\n# MANTENIMIENTO — ELEMENTOS BASURA\nNombre',
         trashItems.map(([name]) => name).join('\n')].join('\n')
      : '',

  ].filter(Boolean).join('\n')

  await window.electronAPI.saveFile({
    content,
    defaultName: state.fileName.replace('.bubble', '') + '_analisis.tsv',
    filters: [{ name: 'TSV (Excel)', extensions: ['tsv'] }]
  })
}

// ─── Audit Report HTML ────────────────────────────────────────────────────────
async function generateAuditReport() {
  const d    = state.data, t = d.totals
  const hs   = d.healthScores || {}
  const eff  = effectiveRisks()
  const activeRisks    = eff.filter(r => !r.dismissed)
  const dismissedRisks = eff.filter(r => r.dismissed)
  const trashItems     = Object.entries(state.maintenanceFlags).filter(([, v]) => v.trash)

  const dateStr = new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })
  const appName = state.fileName.replace('.bubble', '')
  const LC = { critical: '#ef4444', high: '#f97316', medium: '#f59e0b', low: '#6b7280' }
  const LB = { critical: '#fef2f2', high: '#fff7ed', medium: '#fffbeb', low: '#f9fafb' }
  const LL = { critical: 'CRÍTICO', high: 'ALTO', medium: 'MEDIO', low: 'BAJO' }
  const CI = { security: '🔐', privacy: '🛡', scalability: '📈', reliability: '⚙️', maintenance: '🔧' }
  const CL = { security: 'Seguridad', privacy: 'Privacidad', scalability: 'Escalabilidad', reliability: 'Confiabilidad', maintenance: 'Mantenimiento' }

  const scoreColor = s => s >= 80 ? '#16a34a' : s >= 60 ? '#d97706' : '#dc2626'
  const scoreLabel = s => s >= 80 ? 'SALUDABLE' : s >= 60 ? 'ATENCIÓN REQUERIDA' : 'CRÍTICO'

  const crits = activeRisks.filter(r => r.effectiveLevel === 'critical')
  const highs = activeRisks.filter(r => r.effectiveLevel === 'high')
  const meds  = activeRisks.filter(r => r.effectiveLevel === 'medium')
  const lows  = activeRisks.filter(r => r.effectiveLevel === 'low')

  const byCategory = {}
  for (const r of activeRisks) {
    if (!byCategory[r.category]) byCategory[r.category] = []
    byCategory[r.category].push(r)
  }

  // ── Fila de riesgo en el reporte: sin nota ni override de nivel
  const riskRow = r => `<tr>
    <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;vertical-align:top;width:90px">
      <span style="display:inline-block;padding:2px 9px;border-radius:99px;font-size:11px;font-weight:700;background:${LB[r.effectiveLevel]};color:${LC[r.effectiveLevel]}">${LL[r.effectiveLevel]}</span>
    </td>
    <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-weight:600;font-size:12px;color:#1e293b;vertical-align:top;max-width:200px">${r.title}</td>
    <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-size:11px;color:#475569;line-height:1.7;vertical-align:top">${r.detail}</td>
    <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-size:10px;color:#94a3b8;vertical-align:top;white-space:nowrap">${r.container}</td>
    <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-size:10px;color:#38bdf8;vertical-align:top;white-space:nowrap">${r.ref || ''}</td>
  </tr>`

  const sectionBlock = cat => {
    const items = byCategory[cat] || []
    if (!items.length) return ''
    return `<div style="margin-bottom:28px">
      <h3 style="font-size:14px;font-weight:700;color:#1e293b;margin:0 0 10px;display:flex;align-items:center;gap:8px">
        ${CI[cat]} ${CL[cat] || cat}
        <span style="font-size:12px;font-weight:400;color:#64748b;margin-left:auto">${items.length} hallazgo(s)</span>
      </h3>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">
        <thead><tr style="background:#f8fafc">
          ${['Nivel', 'Hallazgo', 'Recomendación', 'Contenedor', 'Referencia'].map(h =>
            `<th style="padding:8px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#64748b;border-bottom:1px solid #e2e8f0">${h}</th>`
          ).join('')}
        </tr></thead>
        <tbody>${items.map(riskRow).join('')}</tbody>
      </table>
    </div>`
  }

  const topPages     = [...d.pageList].sort((a, b) => b.workflows - a.workflows).slice(0, 10)
  const topTables    = [...d.tableList].sort((a, b) => b.fields - a.fields).slice(0, 8)
  const pluginEntries = Object.entries(d.allPlugins).sort((a, b) => (b[1].total || b[1]) - (a[1].total || a[1]))

  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"/>
<title>Auditoría Bubble — ${appName}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Helvetica Neue',Arial,sans-serif;color:#1e293b;background:#fff;font-size:13px;line-height:1.5}
@media print{.no-print{display:none!important}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.pb{page-break-before:always}}
h1,h2,h3{font-weight:700}code{font-family:monospace;background:#f1f5f9;padding:1px 5px;border-radius:3px;font-size:11px}
</style></head><body>

<!-- COVER -->
<div style="background:linear-gradient(135deg,#081D5D,#013DCE);color:#fff;padding:56px 64px 48px">
  <div style="display:flex;align-items:center;gap:14px;margin-bottom:36px">
    <div style="width:40px;height:40px;background:linear-gradient(135deg,#013DCE,#1D72F1);border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:17px">Ba</div>
    <div><div style="font-size:15px;font-weight:600">Bubble Analyzer</div><div style="font-size:11px;color:#8a94a8">Reporte de Auditoría — basado en Bubble Docs oficial</div></div>
    <div style="margin-left:auto;text-align:right"><div style="font-size:11px;color:#8a94a8">Generado el</div><div style="font-size:13px;font-weight:500">${dateStr}</div></div>
  </div>
  <h1 style="font-size:28px;letter-spacing:-.5px;margin-bottom:8px">${appName}</h1>
  <div style="display:flex;gap:40px;margin-top:32px">
    ${[['Balanceado', hs.balanced], ['Seguridad', hs.security], ['Escalabilidad', hs.scalability], ['Mantenibilidad', hs.maintainability]].map(([lbl, score]) => `
    <div>
      <div style="font-size:11px;color:#8a94a8;margin-bottom:4px">${lbl}</div>
      <div style="font-size:36px;font-weight:800;color:${scoreColor(score)}">${score}<span style="font-size:16px;opacity:.6">/100</span></div>
      <div style="font-size:12px;color:${scoreColor(score)};font-weight:600">${scoreLabel(score)}</div>
    </div>`).join('')}
  </div>
  <div style="display:flex;gap:20px;margin-top:24px;flex-wrap:wrap">
    ${[['Críticos', crits.length, '#ef4444'], ['Altos', highs.length, '#f97316'], ['Medios', meds.length, '#f59e0b'], ['Bajos', lows.length, '#94a3b8'], ['N/A', dismissedRisks.length, '#22c55e']].map(([lbl, n, c]) => `
    <div style="background:rgba(255,255,255,.08);border-radius:8px;padding:10px 18px;text-align:center">
      <div style="font-size:22px;font-weight:800;color:${c}">${n}</div>
      <div style="font-size:11px;color:#8a94a8">${lbl}</div>
    </div>`).join('')}
  </div>
</div>

<!-- RIESGOS POR CATEGORÍA -->
<div style="padding:40px 64px;border-bottom:2px solid #f1f5f9">
  <h2 style="font-size:17px;margin-bottom:18px;padding-bottom:10px;border-bottom:1px solid #e2e8f0">🔍 Hallazgos por Categoría</h2>
  ${['security', 'privacy', 'scalability', 'reliability', 'maintenance'].map(sectionBlock).join('')}
  ${activeRisks.length === 0 ? '<p style="color:#16a34a;font-size:13px">✅ Sin riesgos activos detectados.</p>' : ''}
</div>

${dismissedRisks.length > 0 ? `
<!-- RIESGOS DESCARTADOS -->
<div style="padding:40px 64px;border-bottom:2px solid #f1f5f9">
  <h2 style="font-size:17px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #e2e8f0">✅ Hallazgos marcados como "No aplica"</h2>
  <p style="font-size:11px;color:#64748b;margin-bottom:14px">Estos riesgos fueron revisados y descartados durante la auditoría.</p>
  <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">
    <thead><tr style="background:#f0fdf4">
      ${['Nivel orig.', 'Categoría', 'Hallazgo', 'Contenedor'].map(h =>
        `<th style="padding:8px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b;border-bottom:1px solid #e2e8f0">${h}</th>`
      ).join('')}
    </tr></thead>
    <tbody>
      ${dismissedRisks.map(r => `<tr style="opacity:.65">
        <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;font-size:11px;color:${LC[r.level]}">${LL[r.level]}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;font-size:11px">${CL[r.category] || r.category}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;font-size:11px;font-weight:500">${r.title}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;font-size:11px;color:#94a3b8">${r.container}</td>
      </tr>`).join('')}
    </tbody>
  </table>
</div>` : ''}

${trashItems.length > 0 ? `
<!-- MANTENIMIENTO: BASURA -->
<div style="padding:40px 64px;border-bottom:2px solid #f1f5f9">
  <h2 style="font-size:17px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #e2e8f0">🗑 Elementos a eliminar / archivar</h2>
  <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">
    <thead><tr style="background:#fff7ed">
      <th style="padding:8px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b;border-bottom:1px solid #e2e8f0">Nombre</th>
    </tr></thead>
    <tbody>
      ${trashItems.map(([name]) => `<tr>
        <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-weight:500;font-size:12px">${name}</td>
      </tr>`).join('')}
    </tbody>
  </table>
</div>` : ''}

<!-- PÁGINAS TOP -->
<div style="padding:40px 64px;border-bottom:2px solid #f1f5f9">
  <h2 style="font-size:17px;margin-bottom:18px;padding-bottom:10px;border-bottom:1px solid #e2e8f0">📄 Top Páginas por Complejidad</h2>
  <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">
    <thead><tr style="background:#f8fafc">
      ${['Página', 'Workflows', 'Custom Events', 'Custom States', 'B2JS', 'Basura'].map(h =>
        `<th style="padding:8px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#64748b;border-bottom:1px solid #e2e8f0">${h}</th>`
      ).join('')}
    </tr></thead>
    <tbody>
      ${topPages.map(p => {
        const mf  = state.maintenanceFlags[p.name] || {}
        const wfc = p.workflows >= 60 ? '#ef4444' : p.workflows >= 30 ? '#f97316' : '#16a34a'
        return `<tr style="${mf.trash ? 'background:#fff7ed' : ''}">
          <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-weight:500">${p.name}${mf.trash ? ' <span style="color:#f97316;font-size:10px">[basura]</span>' : ''}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-family:monospace;font-weight:700;color:${wfc}">${p.workflows}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-family:monospace">${p.customEvents}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-family:monospace">${p.customStates}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-family:monospace;color:${p.b2js > 0 ? '#9333ea' : '#94a3b8'}">${p.b2js || '—'}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-size:11px">${mf.trash ? '🗑 Sí' : ''}</td>
        </tr>`
      }).join('')}
    </tbody>
  </table>
</div>

<!-- BASE DE DATOS TOP -->
<div style="padding:40px 64px;border-bottom:2px solid #f1f5f9">
  <h2 style="font-size:17px;margin-bottom:18px;padding-bottom:10px;border-bottom:1px solid #e2e8f0">🗃 Base de Datos</h2>
  <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">
    <thead><tr style="background:#f8fafc">
      ${['Tabla', 'Campos activos', 'PII', 'Eliminados', 'Tipos de campo'].map(h =>
        `<th style="padding:8px 12px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#64748b;border-bottom:1px solid #e2e8f0">${h}</th>`
      ).join('')}
    </tr></thead>
    <tbody>
      ${topTables.map(tbl => {
        const typeMap = {}
        for (const f of tbl.fieldList) typeMap[f.type] = (typeMap[f.type] || 0) + 1
        const types    = Object.entries(typeMap).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([tp, c]) => `${tp}x${c}`).join(', ')
        const fc       = tbl.fields >= 30 ? '#ef4444' : tbl.fields >= 15 ? '#f97316' : '#16a34a'
        const delCount = tbl.deletedCount || 0
        return `<tr>
          <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-weight:500">${tbl.name}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;font-family:monospace;font-weight:700;color:${fc}">${tbl.fields} <span style="font-size:10px;font-weight:400;color:#94a3b8">activos</span></td>
          <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;color:${tbl.piiCount > 0 ? '#dc2626' : '#94a3b8'};font-weight:${tbl.piiCount > 0 ? 700 : 400}">${tbl.piiCount > 0 ? '⚠ ' + tbl.piiCount + ' (' + tbl.piiFields.slice(0, 3).join(', ') + ')' : '—'}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;color:${delCount > 0 ? '#f59e0b' : '#94a3b8'};font-size:11px">${delCount > 0 ? delCount + ' eliminado' + (delCount > 1 ? 's' : '') : '—'}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:11px">${types || '—'}</td>
        </tr>`
      }).join('')}
    </tbody>
  </table>
</div>

<!-- PLUGINS -->
<div style="padding:40px 64px;border-bottom:2px solid #f1f5f9">
  <h2 style="font-size:17px;margin-bottom:18px;padding-bottom:10px;border-bottom:1px solid #e2e8f0">🔌 Plugins</h2>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
    ${pluginEntries.map(([id, v], i) => {
      const count     = v.total || v
      const name      = v.name || KNOWN_PLUGINS[id] || '⚠ Plugin no identificado'
      const color     = PLUGIN_COLORS[i % PLUGIN_COLORS.length]
      const isUnknown = !(v.name || KNOWN_PLUGINS[id])
      return `<div style="border:1px solid ${isUnknown ? '#fecaca' : '#e2e8f0'};border-radius:8px;padding:10px 14px;display:flex;align-items:center;gap:10px;background:${isUnknown ? '#fef2f2' : '#fff'}">
        <div style="width:8px;height:8px;border-radius:50%;background:${color};flex-shrink:0"></div>
        <div style="flex:1;min-width:0">
          <div style="font-size:12px;font-weight:600">${name}${id === B2JS_ID ? ' <span style="color:#9333ea;font-size:10px">[B2JS ⚠]</span>' : ''}</div>
          <div style="font-size:10px;color:#94a3b8;font-family:monospace;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${id}</div>
        </div>
        <div style="font-family:monospace;font-size:13px;font-weight:700;color:${color}">${count}</div>
      </div>`
    }).join('')}
  </div>
</div>

<!-- PLAN DE ACCIÓN -->
<div style="padding:40px 64px">
  <h2 style="font-size:17px;margin-bottom:18px;padding-bottom:10px;border-bottom:1px solid #e2e8f0">✅ Plan de Acción Recomendado</h2>
  <div style="display:flex;flex-direction:column;gap:12px">
    ${crits.length > 0 ? `<div style="border-left:4px solid #ef4444;background:#fef2f2;border-radius:0 8px 8px 0;padding:14px 18px">
      <div style="font-weight:700;color:#ef4444;margin-bottom:8px;font-size:13px">⛔ Acción Inmediata — ${crits.length} hallazgo(s) crítico(s)</div>
      <ul style="list-style:disc;padding-left:20px;color:#7f1d1d;font-size:12px;line-height:2">
        ${crits.map(r => `<li><strong>${r.title}</strong> <span style="color:#64748b;font-size:11px">Ref: ${r.ref || 'Bubble Docs'}</span></li>`).join('')}
      </ul>
    </div>` : ''}
    ${highs.length > 0 ? `<div style="border-left:4px solid #f97316;background:#fff7ed;border-radius:0 8px 8px 0;padding:14px 18px">
      <div style="font-weight:700;color:#f97316;margin-bottom:8px;font-size:13px">⚠ Prioridad Alta — ${highs.length} hallazgo(s)</div>
      <ul style="list-style:disc;padding-left:20px;color:#7c2d12;font-size:12px;line-height:2">
        ${highs.slice(0, 6).map(r => `<li>${r.title}</li>`).join('')}${highs.length > 6 ? `<li>… y ${highs.length - 6} más</li>` : ''}
      </ul>
    </div>` : ''}
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:14px 18px">
      <div style="font-weight:700;color:#16a34a;margin-bottom:10px;font-size:13px">💡 Checklist de Buenas Prácticas (Bubble Docs)</div>
      <ul style="list-style:none;padding:0;font-size:12px;color:#14532d;line-height:2.2">
        <li>☐ Configurar <code>Privacy Rules</code> en TODOS los tipos de dato con información de usuario.</li>
        <li>☐ Agregar trigger <code>OnError</code> en páginas con acciones de servidor o llamadas API.</li>
        <li>☐ Mover cálculos pesados a <code>Backend Workflows</code> programados — evitar en <code>PageLoaded</code>.</li>
        <li>☐ Reemplazar <code>Make changes to a list</code> con <code>Schedule API Workflow on a list</code> para listas grandes.</li>
        <li>☐ Auditar bloques B2JS: no exponer API keys ni datos sensibles en código JS del cliente.</li>
        <li>☐ Usar <code>Option Sets</code> para datos estáticos — evita búsquedas en DB innecesarias.</li>
        <li>☐ Desinstalar plugins que no estén en uso — se incluyen en cada carga de página.</li>
        <li>☐ Normalizar tablas con 30+ campos en sub-tipos relacionados para mejorar queries.</li>
        <li>☐ Consolidar búsquedas idénticas — Bubble las ejecuta una sola vez si son iguales.</li>
        <li>☐ Usar <code>:sort</code> y <code>:filter</code> directamente en la búsqueda DB, no en manipulación posterior.</li>
        <li>☐ Verificar que la lista de cosas almacenada en un campo no supere 10,000 registros (Hard limit de Bubble).</li>
      </ul>
    </div>
  </div>
</div>

<!-- FOOTER -->
<div style="background:#0f1117;color:#8a94a8;padding:16px 64px;font-size:11px;display:flex;justify-content:space-between;align-items:center">
  <span>Bubble Analyzer — Auditoría basada en <strong style="color:#4f8ef7">manual.bubble.io</strong> · Análisis 100% local</span>
  <span>${dateStr}</span>
</div>

<script>window.onload = () => window.print()</script>
</body></html>`

  await window.electronAPI.saveFile({
    content: html,
    defaultName: state.fileName.replace('.bubble', '') + '_auditoria.html',
    filters: [{ name: 'Reporte HTML (imprimible como PDF)', extensions: ['html'] }]
  })
  showToast('Reporte guardado — ábrelo en tu navegador e imprime como PDF')
}
