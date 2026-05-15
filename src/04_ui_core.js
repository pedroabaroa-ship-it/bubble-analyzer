// ─── Toast ────────────────────────────────────────────────────────────────────
;(function injectStyles(){const s=document.createElement('style');s.textContent=`.local-badge{display:inline-flex;align-items:center;font-size:10px;font-weight:600;color:#3ecf8e;letter-spacing:.04em;cursor:default;padding:2px 7px;border-radius:4px;background:rgba(62,207,142,.1);border:1px solid rgba(62,207,142,.2);transition:background .15s;user-select:none}.local-badge:hover{background:rgba(62,207,142,.2)}#ba-tooltip{position:fixed;z-index:9999;background:#1c1c2e;color:#e2e8f0;font-size:11.5px;font-weight:400;line-height:1.6;padding:10px 14px;border-radius:9px;border:1px solid rgba(255,255,255,.1);width:260px;pointer-events:none;box-shadow:0 12px 32px rgba(0,0,0,.5);opacity:0;transition:opacity .15s;white-space:normal}#ba-tooltip.visible{opacity:1}#ba-tooltip .tip-title{font-weight:700;color:#3ecf8e;font-size:11px;text-transform:uppercase;letter-spacing:.07em;margin-bottom:6px;display:flex;align-items:center;gap:5px}`;document.head.appendChild(s);const tip=document.createElement('div');tip.id='ba-tooltip';document.body.appendChild(tip);document.addEventListener('mouseover',e=>{const b=e.target.closest('.local-badge');if(!b)return;tip.innerHTML=`<div class="tip-title"><svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>Análisis 100% local</div>Tu archivo <code style="background:rgba(255,255,255,.08);padding:1px 4px;border-radius:3px;font-size:10.5px">.bubble</code> nunca sale de tu equipo. El análisis ocurre completamente en el navegador: sin servidores, sin uploads, sin almacenamiento externo. El archivo se lee en memoria y se descarta al cerrar.`;const r=b.getBoundingClientRect();const left=Math.min(r.left,window.innerWidth-278);tip.style.left=left+'px';tip.style.top=(r.top-tip.offsetHeight-10)+'px';tip.classList.add('visible');requestAnimationFrame(()=>{tip.style.top=(r.top-tip.offsetHeight-10)+'px'})});document.addEventListener('mouseout',e=>{if(!e.target.closest('.local-badge'))tip.classList.remove('visible')})})()
let toastTimer=null
function showToast(msg){let el=document.getElementById('toast');if(!el){el=document.createElement('div');el.id='toast';el.className='toast';document.body.appendChild(el)}el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3500)}

// ─── Icons ────────────────────────────────────────────────────────────────────
const ICONS={
  overview:`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
  pages:`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>`,
  reusable:`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M21 12a9 9 0 11-6.219-8.56"/><path d="M21 3v6h-6"/></svg>`,
  database:`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.657 4.03 3 9 3s9-1.343 9-3V5"/><path d="M3 12c0 1.657 4.03 3 9 3s9-1.343 9-3"/></svg>`,
  plugins:`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
  heatmap:`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="3" y="3" width="4" height="4" rx="1"/><rect x="10" y="3" width="4" height="4" rx="1"/><rect x="17" y="3" width="4" height="4" rx="1"/><rect x="3" y="10" width="4" height="4" rx="1"/><rect x="10" y="10" width="4" height="4" rx="1"/><rect x="17" y="10" width="4" height="4" rx="1"/><rect x="3" y="17" width="4" height="4" rx="1"/><rect x="10" y="17" width="4" height="4" rx="1"/><rect x="17" y="17" width="4" height="4" rx="1"/></svg>`,
  risks:`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  apis:`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>`,
  backend:`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/><path d="M7 8h2M11 8h6"/><path d="M7 11h2M11 11h3"/></svg>`,
  audit:`<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  copy:`<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>`,
  download:`<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  upload:`<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
  privacy:`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  settings:`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function badge(val,cls,zero='—'){return val?`<span class="badge badge-${cls}">${val}</span>`:`<span class="badge-zero">${zero}</span>`}
function barCell(val,max,color='#4f8ef7'){const pct=max>0?Math.round(val/max*100):0;return`<div class="bar-cell"><span class="bar-num">${val}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div></div>`}
const RISK_ICONS={
  critical:`<svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;margin-right:3px"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>`,
  high:`<svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;margin-right:3px"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  medium:`<svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" stroke="none" style="display:inline-block;vertical-align:middle;margin-right:3px"><polygon points="12,2 22,12 12,22 2,12"/></svg>`,
  low:`<svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;margin-right:3px"><circle cx="12" cy="12" r="10"/><polyline points="8,12 12,16 16,12"/><line x1="12" y1="8" x2="12" y2="16"/></svg>`,
}
const CAT_ICONS={
  security:`<svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;margin-right:3px"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  privacy:`<svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;margin-right:3px"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  scalability:`<svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;margin-right:3px"><polyline points="23,6 13.5,15.5 8.5,10.5 1,18"/><polyline points="17,6 23,6 23,12"/></svg>`,
  reliability:`<svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;margin-right:3px"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>`,
  maintenance:`<svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;margin-right:3px"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`,
}
function riskLevelBadge(level){const cfg={critical:['badge-red','Crítico'],high:['badge-amber','Alto'],medium:['','Medio'],low:['badge-zero','Bajo']};const[cls,label]=cfg[level]||['badge-zero',level];return`<span class="badge ${cls}" style="${level==='medium'?'background:rgba(245,166,35,.15);color:#f5a623':''}">${RISK_ICONS[level]||''}${label}</span>`}
function catBadge(cat){const cfg={security:['badge-red','Seguridad'],privacy:['badge-purple','Privacidad'],scalability:['badge-blue','Escalabilidad'],reliability:['badge-teal','Confiabilidad'],maintenance:['badge-zero','Mantenimiento']};const[cls,label]=cfg[cat]||['badge-zero',cat];return`<span class="badge ${cls}">${CAT_ICONS[cat]||''}${label}</span>`}
function escapeHtml(str){return String(str||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function formatBytes(b){return b<1024?b+' B':b<1048576?(b/1024).toFixed(1)+' KB':(b/1048576).toFixed(1)+' MB'}

// ─── Welcome ──────────────────────────────────────────────────────────────────
function renderWelcome(){
  document.getElementById('root').innerHTML=`
  <div class="sidebar">
    <div class="sidebar-logo"><div class="logo-mark"><div class="logo-icon">Ba</div><div><div class="logo-text">Bubble Analyzer</div><div class="logo-sub">Ctrl+O para abrir</div></div></div></div>
    <div class="sidebar-file"><button class="no-file-btn" id="open-btn">${ICONS.upload} Abrir archivo .bubble</button></div>
    <div class="sidebar-footer" style="display:flex;align-items:center"><span class="local-badge"><svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;margin-right:4px"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>100% local</span><a href="bubble-guide.html" target="_blank" class="guide-link" style="margin-left:auto;display:inline-flex;align-items:center;gap:4px;color:rgba(255,255,255,.5);text-decoration:none;font-size:11px;transition:color .15s" onmouseover="this.style.color='#19C7E6'" onmouseout="this.style.color='rgba(255,255,255,.5)'"><svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg> Guía</a></div>
  </div>
  <div class="main">
    <div class="topbar"><span class="topbar-title">Bubble App Analyzer</span></div>
    <div class="content-area">
      <div class="welcome fade-in">
        <div class="welcome-icon"><svg width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.2" viewBox="0 0 24 24" style="color:#4f8ef7"><circle cx="12" cy="12" r="10"/><circle cx="9" cy="9" r="1.5" fill="currentColor" opacity=".4"/><circle cx="14" cy="7" r="1" fill="currentColor" opacity=".3"/></svg></div>
        <h2>Analiza tu app de Bubble</h2>
        <p>Workflows, seguridad, privacidad, escalabilidad y reporte de auditoría basado en <strong>Bubble Docs oficial</strong>.</p>
        <div class="drop-zone-outer" id="drop-target">
          <div style="font-size:32px"><svg width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.3" viewBox="0 0 24 24" style="color:#4f8ef7;opacity:.7"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/><line x1="12" y1="11" x2="12" y2="17"/><polyline points="9 14 12 11 15 14"/></svg></div>
          <div style="font-size:14px;font-weight:500;color:var(--text-primary)">Arrastra tu archivo .bubble aquí</div>
          <div class="drop-hint">o presiona Ctrl+O / Cmd+O</div>
        </div>
        <div class="summary-chips">
          <div class="chip"><div class="chip-dot" style="background:#4f8ef7"></div>Workflows &amp; Lógica</div>
          <div class="chip"><div class="chip-dot" style="background:#f05252"></div>Seguridad B2JS / XSS</div>
          <div class="chip"><div class="chip-dot" style="background:#a78bfa"></div>Privacidad / PII</div>
          <div class="chip"><div class="chip-dot" style="background:#3ecf8e"></div>Escalabilidad</div>
          <div class="chip"><div class="chip-dot" style="background:#f5a623"></div>APIs Externas</div>
          <div class="chip"><div class="chip-dot" style="background:#38bdf8"></div>Auditoría PDF</div>
        </div>
      </div>
    </div>
  </div>`
  document.getElementById('open-btn').addEventListener('click',openFile)
  const dt=document.getElementById('drop-target')
  dt.addEventListener('click',openFile)
  dt.addEventListener('dragover',e=>{e.preventDefault();dt.classList.add('drag-over')})
  dt.addEventListener('dragleave',()=>dt.classList.remove('drag-over'))
  dt.addEventListener('drop',e=>{e.preventDefault();dt.classList.remove('drag-over');const f=e.dataTransfer.files[0];if(f)readDroppedFile(f)})
  document.addEventListener('dragover',e=>e.preventDefault())
  document.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f&&(f.name.endsWith('.bubble')||f.name.endsWith('.json')))readDroppedFile(f)})
}

function setDropZoneLoading(fileName){
  const dz=document.getElementById('drop-target')
  const btn=document.getElementById('open-btn')
  if(dz){
    dz.style.pointerEvents='none'
    dz.style.transition='border-color .3s, background .3s'
    dz.style.borderColor='#4f8ef7'
    dz.style.background='rgba(79,142,247,.06)'
    dz.innerHTML=`
      <svg width="28" height="28" viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0">
        <circle cx="14" cy="14" r="11" fill="none" stroke="#4f8ef7" stroke-width="2" stroke-linecap="round" stroke-dasharray="22 48" opacity=".9">
          <animateTransform attributeName="transform" type="rotate" from="0 14 14" to="360 14 14" dur=".9s" repeatCount="indefinite"/>
        </circle>
        <circle cx="14" cy="14" r="6" fill="none" stroke="#3ecf8e" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="10 28" opacity=".8">
          <animateTransform attributeName="transform" type="rotate" from="0 14 14" to="-360 14 14" dur=".7s" repeatCount="indefinite"/>
        </circle>
      </svg>
      <div style="font-size:13px;font-weight:500;color:var(--text-primary)">Leyendo ${fileName||'archivo'}</div>
      <div style="font-size:11px;color:var(--text-muted)">Analizando estructura<span id="dz-dots"></span></div>`
    let d=0;const iv=setInterval(()=>{const el=document.getElementById('dz-dots');if(el)el.textContent=['.','..','...'][d++%3];else clearInterval(iv)},400)
  }
  if(btn){btn.disabled=true;btn.style.opacity='.4';btn.style.pointerEvents='none'}
}
function readDroppedFile(file){
  setDropZoneLoading(file.name)
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const reader=new FileReader()
    reader.onload=ev=>{setTimeout(()=>{try{const _raw=JSON.parse(ev.target.result);state.raw=_raw;state.data=analyze(_raw);state.fileName=file.name;state.fileSize=file.size;state.currentTab='overview';renderApp()}catch(err){alert('Error al leer: '+err.message);renderWelcome()}},32)}
    reader.readAsText(file)
  }))
}
async function openFile(){
  const result=await window.electronAPI.openFileDialog()
  if(!result)return
  setDropZoneLoading(result.name)
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    setTimeout(()=>{try{const _raw=JSON.parse(result.content);state.raw=_raw;state.data=analyze(_raw);state.fileName=result.name;state.fileSize=result.size;state.currentTab='overview';renderApp()}catch(err){alert('Error al procesar: '+err.message);renderWelcome()}},32)
  }))
}

// ─── Privacy Rule Count helper ────────────────────────────────────────────────
function privacyRuleCount(){
  if(!state.data||!state.data.tableList) return 0
  return state.data.tableList.reduce((s,t)=>s+(t.privacyRules||[]).length,0)
}

// ─── App Shell ────────────────────────────────────────────────────────────────
function renderApp(){
  const t=state.data.totals
  const riskCrit=state.data.risks.filter(r=>r.level==='critical').length
  const scoreColor=state.data.healthScore>=80?'var(--green)':state.data.healthScore>=60?'var(--amber)':'var(--red)'
  const tabs=[
    {id:'overview',label:'Resumen',         icon:ICONS.overview,badge:null},
    {id:'pages',   label:'Páginas',          icon:ICONS.pages,   badge:t.pages},
    {id:'reusable',label:'Reutilizables',    icon:ICONS.reusable,badge:t.reusables},
    {id:'database',label:'Base de datos',    icon:ICONS.database,badge:t.tables},
    {id:'privacy', label:'Privacy Rules',    icon:ICONS.privacy, badge:privacyRuleCount()||null, indent:true},
    {id:'plugins', label:'Plugins',          icon:ICONS.plugins, badge:t.plugins},
    {id:'apis',    label:'APIs & Servicios', icon:ICONS.apis,    badge:null},
    {id:'backend', label:'Backend WFs',       icon:ICONS.backend, badge:(t.apiConnectors||0)||null},
    {id:'risks',   label:'Riesgos',          icon:ICONS.risks,   badge:t.risks,alert:riskCrit>0},
    {id:'heatmap',          label:'Mapa de calor',    icon:ICONS.heatmap,  badge:null},
    {id:'project_settings', label:'Configuración',     icon:ICONS.settings, badge:null},
  ]
  document.getElementById('root').innerHTML=`
  <div class="sidebar">
    <div class="sidebar-logo"><div class="logo-mark"><div class="logo-icon">Ba</div><div><div class="logo-text">Bubble Analyzer</div><div class="logo-sub">Ctrl+O · Ctrl+D</div></div></div></div>
    <div class="sidebar-file"><div class="file-info" id="open-btn" title="Abrir otro archivo (Ctrl+O)">
      <div class="file-name">${state.fileName}</div>
      <div class="file-meta">${formatBytes(state.fileSize)} · clic para cambiar</div>
    </div></div>
    <div class="sidebar-health">
      <div class="health-label">Score de salud</div>
      <div class="health-score" style="color:${scoreColor}">${state.data.healthScore}<span class="health-max">/100</span></div>
      <div class="health-bar-track"><div class="health-bar-fill" style="width:${state.data.healthScore}%;background:${scoreColor}"></div></div>
    </div>
    <nav class="sidebar-nav">
      <div class="nav-section-label">Análisis</div>
      ${tabs.map(tab=>`<div class="nav-item ${state.currentTab===tab.id?'active':''}${tab.indent?' nav-item-indent':''}" data-tab="${tab.id}">
        ${tab.icon} ${tab.label}
        ${tab.badge!==null?`<span class="nav-badge ${tab.alert?'nav-badge-alert':''}">${tab.badge}</span>`:''}
      </div>`).join('')}
    </nav>
    <div class="sidebar-footer">
      <span class="local-badge"><svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;margin-right:4px"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>100% local</span>
      <span style="cursor:pointer;opacity:.7" id="export-all-btn">${ICONS.download} TSV</span>
      <a href="bubble-guide.html" target="_blank" class="guide-link" style="display:inline-flex;align-items:center;gap:4px;color:rgba(255,255,255,.5);text-decoration:none;font-size:11px;transition:color .15s" onmouseover="this.style.color='#19C7E6'" onmouseout="this.style.color='rgba(255,255,255,.5)'"><svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg> Guía</a>
      <span style="cursor:pointer;color:var(--accent);font-weight:600;margin-left:auto;display:flex;align-items:center;gap:5px" id="audit-btn">${ICONS.audit} Auditoría</span>
    </div>
  </div>
  <div class="main">
    <div class="topbar"><span class="topbar-title" id="topbar-title"></span><div class="topbar-actions" id="topbar-actions"></div></div>
    <div id="content" class="content-area"></div>
  </div>`
  document.querySelectorAll('.nav-item[data-tab]').forEach(el=>el.addEventListener('click',()=>{state.currentTab=el.dataset.tab;renderTab()}))
  document.getElementById('open-btn').addEventListener('click',openFile)
  document.getElementById('export-all-btn').addEventListener('click',exportAllCSV)
  document.getElementById('audit-btn').addEventListener('click',generateAuditReport)
  renderTab()
}

function renderTab(){
  document.querySelectorAll('.nav-item[data-tab]').forEach(el=>el.classList.toggle('active',el.dataset.tab===state.currentTab))
  const titles={overview:'Resumen general',pages:'Páginas',reusable:'Elementos reutilizables',database:'Base de datos',privacy:'Privacy Rules',plugins:'Plugins instalados',apis:'APIs & Servicios externos',backend:'Backend WFs',risks:'Análisis de riesgos',heatmap:'Mapa de calor',project_settings:'Configuración del proyecto'}
  document.getElementById('topbar-title').textContent=titles[state.currentTab]||''
  const actions=document.getElementById('topbar-actions'),content=document.getElementById('content')
  switch(state.currentTab){
    case 'overview':  actions.innerHTML=`<button class="btn btn-sm" onclick="copySummary()">${ICONS.copy} Copiar</button><button class="btn btn-sm btn-primary" onclick="generateAuditReport()">${ICONS.audit} Descargar Auditoría</button>`;content.innerHTML=renderOverview();break
    case 'pages':     actions.innerHTML=`<button class="btn btn-sm" onclick="copyPages()">${ICONS.copy} Copiar Excel</button>`;content.innerHTML=renderPages();bindPagesEvents();break
    case 'reusable':  actions.innerHTML=`<button class="btn btn-sm" onclick="copyReusables()">${ICONS.copy} Copiar Excel</button>`;content.innerHTML=renderReusables();bindReusablesEvents();break
    case 'database':  actions.innerHTML=`<button class="btn btn-sm" onclick="copyDatabase()">${ICONS.copy} Copiar Excel</button>`;content.innerHTML=renderDatabase();bindDatabaseEvents();break
    case 'privacy':   actions.innerHTML='';content.innerHTML=renderPrivacy();bindPrivacyEvents();break
    case 'plugins':   actions.innerHTML=`<button class="btn btn-sm" onclick="copyPlugins()">${ICONS.copy} Copiar Excel</button>`;content.innerHTML=renderPlugins();break
    case 'apis':      actions.innerHTML='';content.innerHTML=renderAPIs();break
    case 'backend':   actions.innerHTML=`<button class="btn btn-sm" onclick="copyBackendWFList()">${ICONS.copy} Copiar Markdown</button>`;content.innerHTML=renderBackendWF();break
    case 'risks':     actions.innerHTML=`<button class="btn btn-sm btn-primary" onclick="generateAuditReport()">${ICONS.audit} Descargar Auditoría</button>`;content.innerHTML=renderRisks();bindRisksEvents();break
    case 'heatmap':          actions.innerHTML='';content.innerHTML=renderHeatmap();break
    case 'project_settings': actions.innerHTML='';content.innerHTML=renderProjectSettings();bindProjectSettingsEvents();break
  }
  content.scrollTop=0
}
