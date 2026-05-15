// ─── Plugins (tab) — dynamic names + usage breakdown ─────────────────────────
//
// CAMBIOS RESPECTO AL ORIGINAL:
//
// · Nombres de plugins ahora vienen de allPlugins[id].name (resuelto dinámicamente
//   en el analyzer desde settings.client_safe.plugins).  Si no se resuelve, muestra
//   el ID sin badges ni estilos de error.
//
// · Los plugins se muestran en dos secciones separadas:
//     – Plugins conocidos (nombre resuelto)
//     – Plugins sin identificar (solo ID, sin decoración de error)
//
// · Los warnings (⚠) se reservan para plugins con alto uso:
//     – WARN_EL  : elementos visuales >= 20
//     – WARN_WF  : acciones de workflow >= 10
//   Si cualquiera de los dos supera su umbral se muestra badge amarillo.
//
// · Cada tarjeta de plugin tiene un botón de desglose expandible que muestra:
//     – Acciones de workflow (🔗) vs. Elementos visuales (🧩) por separado
//     – Lista de páginas/reutilizables donde aparece, ordenados por uso
//
// · La vista resumida sigue mostrando total + % igual que antes.
// ─────────────────────────────────────────────────────────────────────────────

const WARN_EL = 20   // umbral de warning para elementos visuales
const WARN_WF = 10   // umbral de warning para acciones de workflow

function renderPlugins() {
  // allPlugins es ahora { pluginId: { name, total, wf, el, byContainer: [...] } }
  // Soportamos también el formato viejo { pluginId: number } por retrocompatibilidad.
  const isEnriched = (v) => v && typeof v === 'object' && 'total' in v

  const allEntries = Object.entries(state.data.allPlugins)
    .map(([id, v]) => [id, isEnriched(v) ? v : { name: null, total: v, wf: 0, el: 0, byContainer: [] }])
    .sort((a, b) => b[1].total - a[1].total)

  const knownEntries   = allEntries.filter(([, v]) =>  v.name)
  const unknownEntries = allEntries.filter(([, v]) => !v.name)

  const maxUse    = allEntries[0]?.[1].total || 1
  const totalUses = allEntries.reduce((s, [, v]) => s + v.total, 0)

  if (!state._ui) state._ui = {}

  // ── Renderiza una tarjeta individual ──────────────────────────────────────
  const renderCard = ([id, data], colorIndex) => {
    const isB2js     = id === B2JS_ID
    const isHighEl   = data.el >= WARN_EL
    const isHighWf   = data.wf >= WARN_WF
    const isHighUsage = isHighEl || isHighWf
    const color      = PLUGIN_COLORS[colorIndex % PLUGIN_COLORS.length]
    const panelId    = `plugin-breakdown-${id}`
    const hasBreakdown = data.byContainer && data.byContainer.length > 0
    const displayName  = data.name || id

    return `
<div class="plugin-card" style="${isHighUsage ? 'border-color:rgba(240,82,82,.35);background:rgba(240,82,82,.06)' : ''}">
  <div class="plugin-dot" style="background:${color}"></div>
  <div style="flex:1;min-width:0">
    <div class="plugin-name">
      ${displayName}
      ${isB2js      ? `<span class="badge badge-purple" style="font-size:10px">B2JS</span>` : ''}
      ${isHighUsage ? `<span class="badge badge-yellow" style="font-size:10px" title="${isHighEl ? `🧩 ${data.el} elem (umbral: ${WARN_EL})` : ''}${isHighEl && isHighWf ? ' · ' : ''}${isHighWf ? `🔗 ${data.wf} wf (umbral: ${WARN_WF})` : ''}">⚠ alto uso</span>` : ''}
    </div>
    <div class="plugin-id" style="font-family:monospace;font-size:11px;color:var(--text-muted)">${id}</div>

    <!-- Barra de uso total -->
    <div style="margin-top:8px">
      <div class="bar-track" style="height:4px">
        <div class="bar-fill" style="width:${Math.round(data.total / maxUse * 100)}%;background:${color}"></div>
      </div>
    </div>

    <!-- Mini breakdown wf vs el (si hay datos enriquecidos) -->
    ${(data.wf > 0 || data.el > 0) ? `
    <div style="display:flex;gap:12px;margin-top:6px;font-size:11px;color:var(--text-muted)">
      ${data.wf > 0 ? `<span title="Acciones de workflow" style="${isHighWf ? 'color:var(--warning,#f59e0b);font-weight:600' : ''}">🔗 ${data.wf} wf</span>` : ''}
      ${data.el > 0 ? `<span title="Elementos visuales"   style="${isHighEl ? 'color:var(--warning,#f59e0b);font-weight:600' : ''}">🧩 ${data.el} elem</span>` : ''}
    </div>` : ''}

    <!-- Botón desglose por contenedor -->
    ${hasBreakdown ? `
    <button
      onclick="(function(){
        var el=document.getElementById('${panelId}');
        if(el){el.style.display=el.style.display==='none'?'block':'none';}
      })()"
      style="margin-top:8px;font-size:11px;background:none;border:none;color:var(--text-muted);cursor:pointer;padding:0;text-decoration:underline dotted"
    >Ver desglose por página / reutilizable ▾</button>

    <!-- Panel de desglose (colapsado por defecto) -->
    <div id="${panelId}" style="display:none;margin-top:8px;border-top:1px solid var(--border);padding-top:8px">
      <div class="plugin-breakdown-scroll">
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <thead>
          <tr style="color:var(--text-muted)">
            <th style="text-align:left;padding:2px 6px 4px 0;font-weight:500">Contenedor</th>
            <th style="text-align:center;padding:2px 4px;font-weight:500" title="Tipo">Tipo</th>
            <th style="text-align:right;padding:2px 4px;font-weight:500" title="Usos en acciones de workflow">🔗 WF</th>
            <th style="text-align:right;padding:2px 4px;font-weight:500" title="Usos en elementos visuales">🧩 Elem</th>
            <th style="text-align:right;padding:2px 0 2px 4px;font-weight:500">Total</th>
          </tr>
        </thead>
        <tbody>
          ${data.byContainer.map(c => `
          <tr style="border-top:1px solid var(--border-subtle,rgba(0,0,0,.04))">
            <td style="padding:3px 6px 3px 0;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${c.name}">${c.name}</td>
            <td style="text-align:center;padding:3px 4px;color:var(--text-muted);font-size:10px">${c.kind === 'page' ? 'Página' : 'Reusable'}</td>
            <td style="text-align:right;padding:3px 4px;color:var(--text-muted)">${c.wf || '–'}</td>
            <td style="text-align:right;padding:3px 4px;color:var(--text-muted)">${c.el || '–'}</td>
            <td style="text-align:right;padding:3px 0 3px 4px;font-weight:600">${c.total}</td>
          </tr>`).join('')}
        </tbody>
      </table>
      </div>
    </div>` : ''}
  </div>

  <!-- Conteo total + % -->
  <div style="text-align:right;flex-shrink:0">
    <div class="plugin-count">${data.total}</div>
    <div style="font-size:11px;color:var(--text-muted)">${Math.round(data.total / totalUses * 100)}%</div>
  </div>
</div>`
  }

  // ── Sección "sin identificar" (colapsable si hay al menos uno) ─────────────
  const unknownSection = unknownEntries.length === 0 ? '' : `
<details style="margin-top:12px">
  <summary style="cursor:pointer;font-size:12px;color:var(--text-muted);user-select:none;list-style:none;display:flex;align-items:center;gap:6px">
    <span style="font-size:10px">▶</span>
    ${unknownEntries.length} plugin${unknownEntries.length !== 1 ? 's' : ''} sin identificar
  </summary>
  <div class="plugin-grid" style="margin-top:8px">
    ${unknownEntries.map((entry, i) => renderCard(entry, knownEntries.length + i)).join('')}
  </div>
</details>`

  return `
<div class="panel fade-in">
  <div class="panel-header">
    <div class="panel-title">${ICONS.plugins} ${allEntries.length} plugin${allEntries.length !== 1 ? 's' : ''} · ${totalUses} usos totales</div>
  </div>
  <div class="plugin-panel-scroll">
    <div class="plugin-grid">
      ${knownEntries.map((entry, i) => renderCard(entry, i)).join('')}
    </div>
    ${unknownSection}
  </div>
</div>`
}
