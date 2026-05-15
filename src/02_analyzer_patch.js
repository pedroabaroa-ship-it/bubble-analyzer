// ─── PATCH: Añadir al objeto `state` (reemplaza las líneas 1-8 de 02_analyzer.js) ──
// Sustituye el bloque `let state = { ... }` original por este:

let state = {
  data: null, currentTab: 'overview', fileName: '', fileSize: 0,
  pagesPage: 1, pagesSearch: '', pagesSort: 'wf_desc', pagesFilter: 'all',
  reusablesPage: 1, reusablesSearch: '', reusablesSort: 'wf_desc',
  dbPage: 1, dbSearch: '', dbSort: 'fields_desc', dbMinFields: 0, dbShowDeleted: false,
  risksFilter: 'all',
  maintenanceFilter: 'all',   // 'all' | 'trash' | 'clean'
  // ── Overrides manuales de riesgos ──────────────────────────────────────────
  // Clave: índice numérico del riesgo en state.data.risks (string para JSON-safety)
  // Valor: { dismissed: bool }
  riskOverrides: {},
  // ── Flags de mantenimiento para páginas / reutilizables ───────────────────
  // Clave: nombre del contenedor. Valor: { trash: bool }
  maintenanceFlags: {},
}

// ─── Helper: obtener override de un riesgo (con defaults) ────────────────────
function getRiskOverride(idx) {
  return state.riskOverrides[idx] || { dismissed: false }
}

// ─── Helper: riesgos efectivos ────────────────────────────────────────────────
// Devuelve el arreglo de riesgos con:
//   .effectiveLevel  → igual al nivel original (sin levelOverride)
//   .dismissed       → si está marcado como "no aplica"
//   ._idx            → índice original en state.data.risks
function effectiveRisks() {
  return state.data.risks.map((r, i) => {
    const ov = getRiskOverride(i)
    return {
      ...r,
      _idx: i,
      effectiveLevel: r.level,
      dismissed: ov.dismissed,
    }
  })
}

// ─── Recálculo dinámico del Health Score usando overrides ────────────────────
// Llamar cada vez que cambie un override para actualizar state.data.healthScores
function recalcHealthScores() {
  const d = state.data
  const all = [...d.pageList, ...d.reusableList]
  const activeTables = d.tableList.filter(t => !t.isDeleted)
  const projectSize = all.length + activeTables.length
  const allPlugins = d.allPlugins

  // Riesgos activos (no descartados)
  const active = effectiveRisks().filter(r => !r.dismissed)

  const crit = active.filter(r => r.effectiveLevel === 'critical').length
  const high = active.filter(r => r.effectiveLevel === 'high').length
  const med  = active.filter(r => r.effectiveLevel === 'medium').length

  const sizeFactor   = Math.max(1, Math.log2(projectSize + 1))
  const penaltyCrit  = Math.round(15 / sizeFactor * 1.5)
  const penaltyHigh  = Math.round(7  / sizeFactor * 1.2)
  const penaltyMed   = Math.round(3  / sizeFactor)

  const riskDensity    = projectSize > 0 ? active.length / projectSize : 0
  const densityPenalty = Math.round(Math.min(20, riskDensity * 15))

  const hasErrorHandlers = all.filter(i => Object.keys(i.triggers).some(t => t === 'OnError' || t === 'OnPageError')).length
  const errorHandlerRatio = all.length > 0 ? hasErrorHandlers / all.length : 0
  const bonusErrorHandling = Math.round(errorHandlerRatio * 8)

  const rawScore = 100 - crit * penaltyCrit - high * penaltyHigh - med * penaltyMed - densityPenalty + bonusErrorHandling
  const balanced = Math.max(0, Math.min(100, rawScore))

  const security = Math.max(0, Math.min(100,
    100 - active.filter(r => r.category === 'security' || r.category === 'privacy')
                 .reduce((s, r) => s + (r.effectiveLevel === 'critical' ? 25 : r.effectiveLevel === 'high' ? 12 : 5), 0)
  ))

  const scalability = Math.max(0, Math.min(100,
    100 - Math.round(Math.min(40, riskDensity * 20))
        - active.filter(r => r.category === 'scalability')
                .reduce((s, r) => s + (r.effectiveLevel === 'critical' ? 15 : r.effectiveLevel === 'high' ? 8 : 3), 0)
  ))

  const maintainability = Math.max(0, Math.min(100,
    100 - active.filter(r => r.category === 'maintenance' || r.category === 'reliability')
               .reduce((s, r) => s + (r.effectiveLevel === 'critical' ? 12 : r.effectiveLevel === 'high' ? 6 : 3), 0)
        - Math.round(Math.min(20, Object.values(allPlugins).filter(v => !v.name).length * 5))
  ))

  d.healthScore  = balanced
  d.healthScores = { balanced, security, scalability, maintainability }
}
