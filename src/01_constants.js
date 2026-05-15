// ─── Bubble Analyzer — Motor v3.1 ────────────────────────────────────────────
// Riesgos basados en documentación oficial: manual.bubble.io/help-guides/
// security | maintaining-an-application/performance-and-scaling | workload

const B2JS_ID   = '1488796042609x768734193128308700'
const PAGE_SIZE = 40

const KNOWN_PLUGINS = {
  '1479901297703x967536405834891300': 'Google Maps / Places',
  '1479946498882x370599375215525900': 'Address / Geocoding',
  '1484327506287x474510747987607550': 'Air Date Picker',
  '1488796042609x768734193128308700': 'Bubble to Javascript',
  '1504424270272x619283445634039800': 'Rich Text Editor',
  '1531310660066x700901076712292400': 'Air Date / Time Picker',
  '1539124824422x194279356396994560': 'Chart.js',
  '1553006094610x835866904531566600': 'Toolbox',
  '1558712031372x698693374844338200': 'BDK Native',
  '1580238841425x582072028873097200': 'FullCalendar',
  '1585514817429x400609961155231740': 'Lottie Animations',
  '1593944068480x773811449950634000': 'Loading Spinner Pro',
  '1595502384716x853477727762120700': 'Circle Progress Bar',
  '1608827595218x711669301717762000': 'Draggable Elements',
  '1610453225898x620888395029938200': 'Signature Pad',
  '1615633249136x927403058039619600': 'Countdown Timer',
  '1632356434678x680969042681135100': 'Leaflet Maps',
  '1658432677989x728883422445436900': 'Progress Bar',
  '1660311476391x288865870778204160': 'Intercom',
  '1668029257058x913446968585093100': 'Custom HTML element',
  '1670219803536x354977437896409100': 'Floating Group',
  '1676280573614x891677842206097400': 'PDF Viewer',
}

const TRIGGER_LABELS = {
  ButtonClicked: 'Botón clickeado', PageLoaded: 'Página cargada',
  ConditionTrue: 'Condición verdadera', CustomEvent: 'Custom Event',
  InputChanged: 'Input cambiado', LoggedIn: 'Usuario login',
  LoggedOut: 'Usuario logout', PopupClosed: 'Popup cerrado',
  OnPageError: 'Error en página', OnError: 'Error',
  RepeatingGroupCellClicked: 'Celda RG clickeada', ElementIsVisible: 'Elemento visible',
}

const PLUGIN_COLORS = ['#4f8ef7','#3ecf8e','#f5a623','#a78bfa','#f05252','#38bdf8','#fb923c','#34d399']

const PII_KEYWORDS = ['email','phone','tel','address','ssn','passport','birth','dob','name','gender','salary','card','credit','account','password','token','secret','key','ip','location','geo']

const API_PATTERNS = [
  { id:'stripe',    label:'Stripe',    color:'#635bff' },
  { id:'sendgrid',  label:'SendGrid',  color:'#1a82e2' },
  { id:'twilio',    label:'Twilio',    color:'#f22f46' },
  { id:'openai',    label:'OpenAI',    color:'#10a37f' },
  { id:'zapier',    label:'Zapier',    color:'#ff4a00' },
  { id:'airtable',  label:'Airtable',  color:'#18bfff' },
  { id:'mailchimp', label:'Mailchimp', color:'#ffe01b' },
  { id:'hubspot',   label:'HubSpot',   color:'#ff7a59' },
  { id:'slack',     label:'Slack',     color:'#9747ff' },
  { id:'firebase',  label:'Firebase',  color:'#ffca28' },
  { id:'supabase',  label:'Supabase',  color:'#0e7490' },
  { id:'algolia',   label:'Algolia',   color:'#5468ff' },
]

// ─── Recomendaciones oficiales (manual.bubble.io) ─────────────────────────────
// Cada riesgo tiene una recomendación concreta referenciada en la doc oficial
const BUBBLE_RECS = {
  heavy_page: {
    rec: 'Divide la página en reutilizables más pequeños. Según Bubble Docs, páginas simples cargan más rápido y consumen menos workload. Prioriza que cada página haga una sola cosa.',
    ref: 'manual.bubble.io → Performance & Scaling',
  },
  no_error_handler: {
    rec: 'Agrega un trigger OnError/OnPageError. Las acciones de servidor fallidas (DB writes, APIs) no notifican al usuario si no existe un handler. Usa "Display an error" o un Custom Event de error centralizado.',
    ref: 'manual.bubble.io → Workflows and Actions',
  },
  b2js_high: {
    rec: 'Audita cada bloque de Javascript. El plugin B2JS ejecuta código sin sandbox: datos del usuario sin sanitizar pueden causar XSS. Evita exponer tokens o hacer calls de API desde el cliente con este plugin.',
    ref: 'manual.bubble.io → Security → Page security',
  },
  custom_states_sensitive: {
    rec: 'Custom States viven en el dispositivo del usuario y son visibles en el DOM. No almacenes API keys, tokens ni PII aquí. Usa el servidor (Backend Workflows) para manejar datos sensibles.',
    ref: 'manual.bubble.io → Security → Client-side and server-side',
  },
  pii_table: {
    rec: 'Configura Privacy Rules en TODOS los tipos de dato que contengan PII. Sin reglas, cualquier usuario autenticado puede acceder a esos datos vía la Data API. Verifica también que "This User is logged in" no sea tu única restricción.',
    ref: 'manual.bubble.io → Data → Protecting data with privacy rules',
  },
  big_table: {
    rec: 'Normaliza la tabla en sub-tipos relacionados. Bubble no soporta índices compuestos — búsquedas con múltiples filtros en tablas anchas se degradan con el volumen. Usa Option Sets para datos estáticos en lugar de campos de texto repetitivos.',
    ref: 'manual.bubble.io → Performance → Notes on queries',
  },
  custom_events_chain: {
    rec: 'Cadenas largas de Custom Events corren en serie, no en paralelo. Esto multiplica el tiempo de respuesta y puede causar timeouts (límite: 300s). Considera usar un Backend Workflow para procesos complejos.',
    ref: 'manual.bubble.io → Hard limits (300s workflow timeout)',
  },
  api_no_error: {
    rec: 'Toda llamada al API Connector puede fallar con 4xx/5xx. Sin un handler de error, el usuario no sabrá qué pasó y el flujo quedará en estado inconsistente. Agrega la rama "Step failed" en cada acción de API.',
    ref: 'manual.bubble.io → Security → API security',
  },
  unknown_plugins: {
    rec: 'Los plugins de terceros incluyen su código en CADA carga de página (aunque no estén en uso). Desinstala los que no uses — reducen el tiempo de carga. Audita los no identificados antes de ir a producción.',
    ref: 'manual.bubble.io → Performance → Page load',
  },
  dead_pages: {
    rec: 'Las páginas vacías siguen siendo compiladas y enviadas al cliente. Elimina o archiva páginas sin workflows para reducir el tamaño del bundle.',
    ref: 'manual.bubble.io → Performance & Scaling',
  },
  make_changes_list: {
    rec: 'Usa "Schedule API Workflow on a list" en lugar de "Make changes to a list" para listas grandes. La primera distribuye el trabajo en jobs separados, reduciendo el riesgo de timeout de 300s.',
    ref: 'manual.bubble.io → Performance → Workflows and actions',
  },
  scheduled_wf: {
    rec: 'Verifica que los Backend Workflows recurrentes tengan lógica de parada (condición de corte). Un loop infinito consume workload indefinidamente y puede generar costos inesperados.',
    ref: 'manual.bubble.io → Workload',
  },
  page_load_db: {
    rec: 'Evita búsquedas pesadas en PageLoaded. Un trigger Page is Loaded también se ejecuta con Go to Page, por lo que puede dispararse múltiples veces en una sesión. Usa Option Sets o estados para datos que no cambian.',
    ref: 'manual.bubble.io → Performance → Page load',
  },
}
