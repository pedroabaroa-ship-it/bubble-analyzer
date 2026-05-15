// ─── Project Settings ─────────────────────────────────────────────────────────

function getProjectSettings() {
  const s = state?.raw?.settings;
  if (!s) return null;
  const cs = s.client_safe || {};
  const secure = s.secure || {};
  const root = state?.raw;

  return {
    // Identity
    appId:           root._id || '—',
    appVersion:      root.app_version || '—',
    bubbleVersion:   cs.bubble_version ?? '—',
    creationDate:    root.creation_date   ? new Date(root.creation_date).toLocaleDateString('es-MX', { year:'numeric', month:'short', day:'numeric' }) : '—',
    lastChangeDate:  root.last_change_date ? new Date(root.last_change_date).toLocaleDateString('es-MX', { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' }) : '—',
    // Metadata
    title:           cs.default_page_title || '—',
    description:     cs.facebook_meta_tag_description || '—',
    thumbnail:       cs.facebook_meta_tag_image   ? 'https:' + cs.facebook_meta_tag_image : null,
    favicon:         root.favicon                 ? 'https:' + root.favicon : null,
    iosIcon:         cs.ios_meta_tag_icon         ? 'https:' + cs.ios_meta_tag_icon : null,
    siteName:        cs.facebook_meta_tag_site_name || '—',
    // Security / exposure
    hideSwagger:     !!cs.hide_swagger_api,
    exposesWfApi:    !!cs.exposes_wf_api,
    appRights:       cs.app_rights || '—',
    allowIframe:     cs.allow_iframe || '—',
    redirectDomain:  !!cs.redirect_all_to_domain,
    appTopdomain:    cs.app_topdomain || '—',
    // API settings
    useCaptionsGet:  !!cs.use_captions_for_get,
    apiWfFolders:    cs.api_wf_folder_list || {},
    exposeTextTags:  !!cs.expose_text_tags,
    // Admin
    adminToken:      secure.cRb || '—',
    // Advanced
    advanced:        cs.advanced_features || {},
    featureFlags:    cs.feature_flags || {},
    // App config
    appLanguage:     cs.app_language || '—',
    sendgridVerified: !!cs.sendgrid_verified,
  };
}

function psToggle(value, trueLabel = 'Sí', falseLabel = 'No') {
  return value
    ? `<span class="ps-toggle ps-toggle-on">${trueLabel}</span>`
    : `<span class="ps-toggle ps-toggle-off">${falseLabel}</span>`;
}

function psStatusBadge(value, trueLabel, trueColor, falseLabel, falseColor) {
  const color = value ? trueColor : falseColor;
  const label = value ? trueLabel : falseLabel;
  return `<span class="badge badge-${color}">${label}</span>`;
}

function psSectionHeader(icon, title, subtitle = '') {
  return `<div class="ps-section-header">
    <div class="ps-section-icon">${icon}</div>
    <div>
      <div class="ps-section-title">${title}</div>
      ${subtitle ? `<div class="ps-section-subtitle">${subtitle}</div>` : ''}
    </div>
  </div>`;
}

function psRow(label, value, hint = '') {
  return `<div class="ps-row">
    <div class="ps-row-label">${label}${hint ? `<span class="ps-hint" title="${hint}">?</span>` : ''}</div>
    <div class="ps-row-value">${value}</div>
  </div>`;
}

function psTokenRow(label, value) {
  const masked = value !== '—' ? value.slice(0, 8) + '••••••••••••••••••••' + value.slice(-4) : '—';
  return `<div class="ps-row ps-row-token">
    <div class="ps-row-label">${label}</div>
    <div class="ps-row-value ps-token-wrap">
      <span class="ps-token-value" id="admin-token-display" data-real="${escapeHtml(value)}" data-masked="${escapeHtml(masked)}">${masked}</span>
      <button class="ps-token-btn" id="ps-toggle-token" title="Mostrar/ocultar token">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
      </button>
      <button class="ps-token-btn" id="ps-copy-token" title="Copiar token" data-token="${escapeHtml(value)}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
      </button>
    </div>
  </div>`;
}

function psImagePreview(label, url, fallback = '—') {
  if (!url) return psRow(label, fallback);
  return `<div class="ps-row ps-row-media">
    <div class="ps-row-label">${label}</div>
    <div class="ps-row-value ps-media-wrap">
      <img src="${url}" class="ps-img-preview" alt="${label}" onerror="this.parentElement.innerHTML='<span class=\\'ps-img-error\\'>No disponible</span>'">
      <a href="${url}" target="_blank" class="ps-media-link" title="Abrir en nueva pestaña">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
      </a>
    </div>
  </div>`;
}

function renderProjectSettings() {
  const ps = getProjectSettings();
  if (!ps) return `<div class="panel fade-in"><div class="ps-empty">Sin datos de configuración disponibles.</div></div>`;

  const wfFoldersList = Object.entries(ps.apiWfFolders).length
    ? Object.entries(ps.apiWfFolders).map(([k,v]) => `<span class="type-pill">${v} <code style="opacity:.6;font-size:9px">${k}</code></span>`).join(' ')
    : '<span class="ps-toggle ps-toggle-off">Sin carpetas</span>';

  const advancedRows = [
    ['Exponer ID de Thing',      ps.advanced.expose_id_option],
    ['Timezone controls',         ps.advanced.timezone_controls],
    ['TC en páginas',             ps.advanced.timezone_controls_page],
    ['TC en inputs fecha/hora',   ps.advanced.timezone_controls_date_time_inputs],
    ['TC en backend WFs',         ps.advanced.timezone_controls_backend_workflows],
  ].map(([lbl, val]) => `
    <div class="ps-adv-row">
      <span class="ps-adv-label">${lbl}</span>
      ${psToggle(val)}
    </div>`).join('');

  return `
  <div class="panel fade-in ps-panel">

    <!-- ── Header strip ─────────────────────────────────────────── -->
    <div class="ps-app-header">
      <div class="ps-app-identity">
        ${ps.favicon ? `<img src="${ps.favicon}" class="ps-app-favicon" alt="favicon" onerror="this.style.display='none'">` : `<div class="ps-app-favicon ps-favicon-placeholder">A</div>`}
        <div>
          <div class="ps-app-name">${escapeHtml(ps.title)}</div>
          <div class="ps-app-id">${escapeHtml(ps.appId)} · v${escapeHtml(String(ps.bubbleVersion))}</div>
        </div>
      </div>
      <div class="ps-app-meta-chips">
        <span class="ps-meta-chip">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>
          Modificado ${ps.lastChangeDate}
        </span>
        <span class="ps-meta-chip">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          Creado ${ps.creationDate}
        </span>
        <span class="ps-meta-chip">
          ${ps.appVersion === 'test'
            ? `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#b45309" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg><span style="color:var(--amber)">Test</span>`
            : `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#0891b2" stroke-width="2.5"><polyline points="20,6 9,17 4,12"/></svg><span style="color:var(--green)">Live</span>`}
        </span>
        <span class="ps-meta-chip">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
          ${escapeHtml(ps.appTopdomain)}
        </span>
      </div>
    </div>

    <!-- ── Grid 2 columns ───────────────────────────────────────── -->
    <div class="ps-grid">

      <!-- ── METADATA ── -->
      <div class="ps-card">
        ${psSectionHeader(
          `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10,9 9,9 8,9"/></svg>`,
          'Metadata SEO / OG',
          'Información visible en redes y buscadores'
        )}
        <div class="ps-rows">
          ${psRow('Título de la app', `<span class="ps-value-text">${escapeHtml(ps.title)}</span>`)}
          ${psRow('Site name (OG)', `<span class="ps-value-text">${escapeHtml(ps.siteName)}</span>`)}
          ${psRow('Descripción', `<span class="ps-description-text">${escapeHtml(ps.description)}</span>`)}
          ${psRow('Idioma', `<code class="ps-code">${escapeHtml(ps.appLanguage)}</code>`)}
          ${psImagePreview('Favicon', ps.favicon)}
          ${psImagePreview('Thumbnail (OG)', ps.thumbnail)}
          ${ps.iosIcon && ps.iosIcon !== ps.favicon ? psImagePreview('Icono iOS', ps.iosIcon) : ''}
        </div>
      </div>

      <!-- ── SWAGGER + API ── -->
      <div class="ps-card">
        ${psSectionHeader(
          `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
          'Seguridad & APIs',
          'Exposición de Data API, Workflow API y Swagger'
        )}
        <div class="ps-rows">
          ${psRow(
            'Swagger oculto',
            psStatusBadge(ps.hideSwagger, 'Oculto <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle"><polyline points="20,6 9,17 4,12"/></svg>', 'green', 'Visible — riesgo', 'red'),
            'Ocultar Swagger reduce la superficie de ataque pública'
          )}
          ${psRow(
            'Workflow API expuesta',
            psStatusBadge(ps.exposesWfApi, 'Activa', 'blue', 'Inactiva', 'amber'),
            'La app puede recibir llamadas externas a backend workflows'
          )}
          ${psRow(
            'Captions en GET (Data API)',
            psToggle(ps.useCaptionsGet, 'Habilitado', 'Deshabilitado'),
            'Retorna field labels en vez de IDs en respuestas GET'
          )}
          ${psRow(
            'Carpetas de API Workflows',
            wfFoldersList
          )}
          ${psRow(
            'Exponer text tags',
            psToggle(ps.exposeTextTags, 'Sí', 'No')
          )}
          ${psRow(
            'Acceso a la app',
            ps.appRights === 'private'
              ? `<span class="badge badge-amber"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> Privada</span>`
              : `<span class="badge badge-green"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block;vertical-align:middle"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> Pública</span>`
          )}
          ${psRow(
            'iFrame embed',
            ps.allowIframe === 'DENY'
              ? `<span class="badge badge-red">DENY</span>`
              : `<span class="badge badge-green">${escapeHtml(ps.allowIframe)}</span>`,
            'Controla si la app puede ser embebida en iframes externos'
          )}
          ${psRow(
            'Redirect al dominio principal',
            psToggle(ps.redirectDomain, 'Activo', 'Inactivo'),
            'Redirige todo el tráfico al dominio top-level configurado'
          )}
        </div>
      </div>

      <!-- ── CARACTERÍSTICAS AVANZADAS ── -->
      <div class="ps-card">
        ${psSectionHeader(
          `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/></svg>`,
          'Características Avanzadas',
          'Feature flags y opciones de configuración avanzada'
        )}
        <div class="ps-adv-grid">
          ${advancedRows}
          ${Object.entries(ps.featureFlags).map(([k,v]) => `
            <div class="ps-adv-row">
              <span class="ps-adv-label">Flag: <code>${k}</code></span>
              ${psToggle(v)}
            </div>`).join('')}
        </div>
      </div>

      <!-- ── PLAN & INTEGRATIONS ── -->
      <div class="ps-card">
        ${psSectionHeader(
          `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/></svg>`,
          'Plan & Integraciones',
          'Estado de la cuenta y servicios conectados'
        )}
        <div class="ps-rows">
          ${psRow(
            'Plan de suscripción',
            `<span class="ps-plan-badge">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg>
              No incluido en .bubble
            </span>`,
            'El archivo .bubble no almacena datos de suscripción — consúltalos en el dashboard de Bubble'
          )}
          ${psRow(
            'Workload Units',
            `<span class="ps-plan-badge ps-plan-badge-muted">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
              Ver en Bubble Dashboard
            </span>`,
            'Bubble solo expone WU consumption en tiempo real desde su panel — no en el archivo exportado'
          )}
          ${psRow(
            'SendGrid verificado',
            psStatusBadge(ps.sendgridVerified, 'Verificado', 'green', 'Sin verificar', 'amber'),
            'Estado de verificación del dominio de email con SendGrid'
          )}
          ${psRow('Versión Bubble engine', `<code class="ps-code">v${ps.bubbleVersion}</code>`)}
        </div>
      </div>

    </div>
  </div>`;
}

function bindProjectSettingsEvents() {
  // Toggle token visibility
  document.getElementById('ps-toggle-token')?.addEventListener('click', () => {
    const el = document.getElementById('admin-token-display');
    if (!el) return;
    const isMasked = el.dataset.showing !== 'true';
    el.textContent = isMasked ? el.dataset.real : el.dataset.masked;
    el.dataset.showing = isMasked ? 'true' : 'false';
  });

  // Copy token
  document.getElementById('ps-copy-token')?.addEventListener('click', async (e) => {
    const token = e.currentTarget.dataset.token;
    if (!token || token === '—') return;
    try {
      await navigator.clipboard.writeText(token);
      const btn = e.currentTarget;
      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20,6 9,17 4,12"/></svg>`;
      setTimeout(() => {
        btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
      }, 1800);
    } catch {}
  });
}
