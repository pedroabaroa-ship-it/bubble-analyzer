// ─── 00_init.js — Debe cargarse ANTES que 01_constants.js ────────────────────
// Define el estado global extendido y los helpers de overrides/mantenimiento.
// Al ser el primer archivo en orden numérico, garantiza que effectiveRisks(),
// getRiskOverride() y recalcHealthScores() existen cuando los demás los llaman.

// ─── State global ─────────────────────────────────────────────────────────────
// (reemplaza el `let state = {...}` que estaba en 02_analyzer.js)
let state = {
  data: null, currentTab: 'overview', fileName: '', fileSize: 0,
  pagesPage: 1, pagesSearch: '', pagesSort: 'wf_desc', pagesFilter: 'all',
  reusablesPage: 1, reusablesSearch: '', reusablesSort: 'wf_desc',
  dbPage: 1, dbSearch: '', dbSort: 'fields_desc', dbMinFields: 0, dbShowDeleted: false,
  risksFilter: 'all',

  // ── Overrides manuales de riesgos ─────────────────────────────────────────
  // Clave: índice del riesgo en state.data.risks (convertido a string)
  // Valor: { dismissed: bool, levelOverride: null|'critical'|'high'|'medium'|'low', note: '' }
  riskOverrides: {},

  // ── Flags de mantenimiento (páginas / reutilizables) ──────────────────────
  // Clave: nombre del contenedor  Valor: { trash: bool, note: '' }
  maintenanceFlags: {},
}

// ─── getRiskOverride ──────────────────────────────────────────────────────────
// Devuelve el override de un riesgo por su índice, con valores por defecto.
function getRiskOverride(idx) {
  return state.riskOverrides[String(idx)] || { dismissed: false, levelOverride: null, note: '' }
}

// ─── effectiveRisks ───────────────────────────────────────────────────────────
// Mapea state.data.risks aplicando overrides.
// Cada objeto retornado incluye:
//   ._idx           → índice original
//   .effectiveLevel → nivel real (override o el del análisis)
//   .dismissed      → marcado como "no aplica"
//   .note           → nota del auditor
function effectiveRisks() {
  if (!state.data || !state.data.risks) return []
  return state.data.risks.map((r, i) => {
    const ov = getRiskOverride(i)
    return {
      ...r,
      _idx: i,
      effectiveLevel: ov.levelOverride || r.level,
      dismissed: !!ov.dismissed,
      note: ov.note || '',
    }
  })
}

// ─── recalcHealthScores ───────────────────────────────────────────────────────
// Recalcula los 4 scores en tiempo real usando solo los riesgos activos
// (no descartados) con sus niveles efectivos. Muta state.data.healthScore
// y state.data.healthScores para que renderRisks() y la sidebar los lean.
function recalcHealthScores() {
  if (!state.data) return
  const d    = state.data
  const all  = [...(d.pageList || []), ...(d.reusableList || [])]
  const activeTables = (d.tableList || []).filter(t => !t.isDeleted)
  const projectSize  = all.length + activeTables.length
  const allPlugins   = d.allPlugins || {}

  // Solo riesgos activos (no descartados), con nivel efectivo
  const active = effectiveRisks().filter(r => !r.dismissed)

  const crit = active.filter(r => r.effectiveLevel === 'critical').length
  const high = active.filter(r => r.effectiveLevel === 'high').length
  const med  = active.filter(r => r.effectiveLevel === 'medium').length

  // Mismo algoritmo que el analyzer original, escalado por tamaño del proyecto
  const sizeFactor     = Math.max(1, Math.log2(projectSize + 1))
  const penaltyCrit    = Math.round(15 / sizeFactor * 1.5)
  const penaltyHigh    = Math.round(7  / sizeFactor * 1.2)
  const penaltyMed     = Math.round(3  / sizeFactor)
  const riskDensity    = projectSize > 0 ? active.length / projectSize : 0
  const densityPenalty = Math.round(Math.min(20, riskDensity * 15))

  const hasErrorHandlers   = all.filter(i => Object.keys(i.triggers || {}).some(t => t === 'OnError' || t === 'OnPageError')).length
  const errorHandlerRatio  = all.length > 0 ? hasErrorHandlers / all.length : 0
  const bonusErrorHandling = Math.round(errorHandlerRatio * 8)

  const balanced = Math.max(0, Math.min(100,
    100 - crit * penaltyCrit - high * penaltyHigh - med * penaltyMed - densityPenalty + bonusErrorHandling
  ))

  const security = Math.max(0, Math.min(100,
    100 - active
      .filter(r => r.category === 'security' || r.category === 'privacy')
      .reduce((s, r) => s + (r.effectiveLevel === 'critical' ? 25 : r.effectiveLevel === 'high' ? 12 : 5), 0)
  ))

  const scalability = Math.max(0, Math.min(100,
    100 - Math.round(Math.min(40, riskDensity * 20))
        - active
            .filter(r => r.category === 'scalability')
            .reduce((s, r) => s + (r.effectiveLevel === 'critical' ? 15 : r.effectiveLevel === 'high' ? 8 : 3), 0)
  ))

  const maintainability = Math.max(0, Math.min(100,
    100
    - active
        .filter(r => r.category === 'maintenance' || r.category === 'reliability')
        .reduce((s, r) => s + (r.effectiveLevel === 'critical' ? 12 : r.effectiveLevel === 'high' ? 6 : 3), 0)
    - Math.round(Math.min(20, Object.values(allPlugins).filter(v => !v.name).length * 5))
  ))

  // Mutar state.data para que el resto de la UI los lea directamente
  d.healthScore  = balanced
  d.healthScores = { balanced, security, scalability, maintainability }

  // Actualizar el score visible en la sidebar si ya está montada
  const scoreEl  = document.querySelector('.health-score')
  const barEl    = document.querySelector('.health-bar-fill')
  const scoreColor = balanced >= 80 ? 'var(--green)' : balanced >= 60 ? 'var(--amber)' : 'var(--red)'
  if (scoreEl) { scoreEl.textContent = balanced + '/100'; scoreEl.style.color = scoreColor }
  if (barEl)   { barEl.style.width = balanced + '%'; barEl.style.background = scoreColor }
}
