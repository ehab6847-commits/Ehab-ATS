/* ============ Ehab ATS - Secure SPA Core (app.js) ============ */
const S = {
  user: null,
  role: 'specialist',
  name: '',
  view: 'dashboard',
  viewParam: null,
  dark: false
};
document.documentElement.classList.remove('dark');
try { localStorage.removeItem('ehab_dark'); } catch (_e) {}

function getTemplatesCount() {
  return typeof TEMPLATE_DEFS !== 'undefined' ? Object.keys(TEMPLATE_DEFS).length : 28;
}
function safeResolveTpl(tplId) {
  if (typeof resolveTemplateId === 'function') return resolveTemplateId(tplId);
  return (typeof TEMPLATE_DEFS !== 'undefined' && TEMPLATE_DEFS[tplId]) ? tplId : 'ats1';
}

const api = axios.create({
  baseURL: '/api',
  withCredentials: true
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response && err.response.status === 401) {
      S.user = null;
      S.role = 'specialist';
      S.name = '';
      if (!new URLSearchParams(window.location.search).get('cv')) {
        renderLogin();
      }
    }
    return Promise.reject(err);
  }
);

/* ---------- helpers & local storage ---------- */
const CLIENT_STORAGE_KEYS = {
  specialists: 'ehab_ats_specialists',
  activity: 'ehab_ats_activity',
  resumes: 'ehab_ats_resumes',
  aiHistory: 'ehab_ats_ai_history',
  clients: 'ehab_ats_clients'
};

function getLocal(key, fallback = []) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

function setLocal(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

function ensureSpecialistsList() {
  const defaults = [
    {
      id: 1,
      name: 'إيهاب شحيطير (Super Admin)',
      role: 'المدير العام والمالك الرئيسي',
      access_key: 'EHAB-ATS-2025',
      username: 'admin',
      email: 'ehab@ehabats.com',
      phone: '0501234567',
      status: 'active',
      created_at: '2026-01-01T00:00:00.000Z'
    },
    {
      id: 2,
      name: 'يزن سمير',
      role: 'مختص سير ذاتية معتمد',
      access_key: 'yazan-ats-2026',
      username: 'yazan_samir',
      email: 'yazan@ehabats.com',
      phone: '0551000001',
      status: 'active',
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      name: 'الشيخ غانم',
      role: 'مختص سير ذاتية معتمد',
      access_key: 'ghanem-ats-2026',
      username: 'sheikh_ghanem',
      email: 'ghanem@ehabats.com',
      phone: '0551000002',
      status: 'active',
      created_at: new Date().toISOString()
    },
    {
      id: 4,
      name: 'المهندس نصر',
      role: 'مختص سير ذاتية معتمد',
      access_key: 'nasr-ats-2026',
      username: 'eng_nasr',
      email: 'nasr@ehabats.com',
      phone: '0551000003',
      status: 'active',
      created_at: new Date().toISOString()
    },
    {
      id: 5,
      name: 'رعد شحيطير',
      role: 'مختص سير ذاتية معتمد',
      access_key: 'raad-ats-2026',
      username: 'raad_shehaiter',
      email: 'raad@ehabats.com',
      phone: '0551000004',
      status: 'active',
      created_at: new Date().toISOString()
    },
    {
      id: 6,
      name: 'شهاب احمد عبدالله',
      role: 'مختص سير ذاتية معتمد',
      access_key: 'shehab-ats-2026',
      username: 'shehab_ahmed',
      email: 'shehab@ehabats.com',
      phone: '0551000005',
      status: 'active',
      created_at: new Date().toISOString()
    }
  ];

  let list = getLocal(CLIENT_STORAGE_KEYS.specialists, null);
  if (!Array.isArray(list) || list.length < 6 || !list.some(u => u.name.includes('شهاب احمد عبدالله'))) {
    list = defaults;
    setLocal(CLIENT_STORAGE_KEYS.specialists, list);
  }
  return list;
}

function isSuperAdmin() {
  return S.role === 'super_admin' || (S.user && S.user.role === 'super_admin');
}
function el(id) { return document.getElementById(id); }
function h(html) { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
function esc(s) { return (s == null ? '' : String(s)).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function toast(msg, type) {
  let wrap = el('toasts');
  if (!wrap) { wrap = h('<div id="toasts"></div>'); document.body.appendChild(wrap); }
  const icons = { ok: 'fa-circle-check text-[#A5C89E]', err: 'fa-circle-xmark text-rose-400', info: 'fa-circle-info text-[#D4C3AA]', warning: 'fa-triangle-exclamation text-amber-300' };
  const t = h(`<div class="toast"><i class="fas ${icons[type || 'ok'] || icons.ok}"></i><span>${esc(msg)}</span></div>`);
  wrap.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 400); }, 3200);
}
function renderAccessDenied() {
  el('main').innerHTML = `
    <div class="glass rounded-3xl p-10 text-center max-w-md mx-auto my-12 border border-[#E6E1D6] shadow-lg">
      <div class="w-16 h-16 rounded-2xl bg-[#FDF2F2] text-[#C53030] flex items-center justify-center mx-auto mb-4 text-2xl border border-[#F5C6C6]">
        <i class="fas fa-lock"></i>
      </div>
      <h3 class="text-xl font-bold text-[#242722] mb-2">غير مصرح لك بالوصول</h3>
      <p class="text-[#6B6860] text-xs mb-6">هذا القسم خاص بالمدير العام فقط (Super Admin). تم حجب إدارة المستخدمين والبيانات الحساسة.</p>
      <button class="btn-primary" onclick="nav('dashboard')"><i class="fas fa-gauge-high ml-2"></i>العودة للوحة التحكم</button>
    </div>`;
}
function openModal(html, wide) {
  closeModal();
  const bd = h(`<div class="modal-backdrop" id="modal-bd"><div class="modal-box ${wide ? 'modal-wide' : ''}" onclick="event.stopPropagation()">${html}</div></div>`);
  bd.addEventListener('click', e => { if (e.target === bd) closeModal(); });
  document.body.appendChild(bd);
}
function closeModal() { const m = el('modal-bd'); if (m) m.remove(); }
function confirmDialog(msg, onYes) {
  openModal(`<div class="text-center py-2">
    <i class="fas fa-triangle-exclamation text-amber-400 text-3xl mb-3"></i>
    <p class="mb-5 font-semibold">${esc(msg)}</p>
    <div class="flex gap-3 justify-center">
      <button class="btn-danger" id="cf-yes">تأكيد</button>
      <button class="btn-ghost" onclick="closeModal()">إلغاء</button>
    </div></div>`);
  el('cf-yes').onclick = () => { closeModal(); onYes(); };
}
function fmtDate(s) {
  if (!s) return '';
  try { return new Date(s.includes('T') || s.includes('Z') ? s : s + 'Z').toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return s; }
}
function langBadge(l) {
  const m = {
    ar: ['عربي', 'bg-[#7D9B76]/15 text-[#526B4C] border border-[#7D9B76]/25'],
    en: ['English', 'bg-[#9B886F]/15 text-[#7A6850] border border-[#9B886F]/25'],
    bilingual: ['ثنائي اللغة', 'bg-[#242722]/10 text-[#242722] border border-[#E6E1D6]']
  };
  const x = m[l] || m.ar;
  return `<span class="tag ${x[1]}">${x[0]}</span>`;
}
function statusBadge(st) {
  const m = {
    draft: ['مسودة', 'bg-amber-50 text-amber-800 border border-amber-200'],
    final: ['نهائي', 'bg-[#7D9B76]/15 text-[#526B4C] border border-[#7D9B76]/25'],
    archived: ['مؤرشف', 'bg-[#F4F1EA] text-[#6B6860] border border-[#E6E1D6]']
  };
  const x = m[st] || m.draft;
  return `<span class="tag ${x[1]}">${x[0]}</span>`;
}
function scoreColor(sc) { return sc >= 75 ? '#7D9B76' : sc >= 50 ? '#C08A3E' : '#C53030'; }
const _loadedScripts = {};
function loadScript(src) {
  if (_loadedScripts[src]) return _loadedScripts[src];
  _loadedScripts[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  return _loadedScripts[src];
}
function downloadText(name, content, mime) {
  const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function toggleDark() {
  S.dark = false;
  document.documentElement.classList.remove('dark');
  renderApp();
}

/* ---------- login ---------- */
function renderLogin() {
  el('root').innerHTML = `
  <div class="min-h-screen flex items-center justify-center p-4 bg-[#F7F5F0]">
    <div class="glass-strong rounded-3xl p-8 w-full max-w-md text-center border border-[#E6E1D6]" dir="rtl">
      <div class="w-24 h-24 mx-auto rounded-2xl p-1.5 bg-[#FAF8F4] border border-[#E6E1D6] mb-4 shadow-md overflow-hidden">
        <img src="/static/logo.png?v=202612300440" class="w-full h-full object-cover rounded-xl" alt="CV-ATS Logo">
      </div>
      <h1 class="text-3xl font-black text-[#242722] tracking-tight mb-1">CV-ATS <span class="text-[#7D9B76]">PRO</span></h1>
      <p class="text-[#6B6860] text-xs mb-6">ATS-Friendly Resume Builder — منصة السيرة الذاتية الذكية</p>
      <input id="login-key" type="password" class="input-field mb-4 text-center" placeholder="مفتاح الدخول لـ إيهاب شحيطير أو المختصين" onkeydown="if(event.key==='Enter')doLogin()">
      <button id="login-btn" class="btn-primary w-full justify-center !py-3 font-bold" onclick="doLogin()"><i class="fas fa-lock-open ml-2"></i>دخول بالنظام الكامل</button>
      <p id="login-err" class="text-[#C53030] text-sm mt-3 hidden">المفتاح غير صحيح، يرجى المحاولة مجدداً</p>

      <div class="mt-5 pt-4 border-t border-[#E6E1D6]">
        <button class="btn-ghost w-full justify-center !py-2.5 text-xs text-[#6B6860] hover:text-[#242722] font-bold" onclick="triggerPWAInstall()"><i class="fas fa-mobile-screen-button ml-2 text-[#9B886F]"></i>تثبيت كـ تطبيق على الجوال 📲</button>
      </div>
    </div>
  </div>`;
  setTimeout(() => el('login-key') && el('login-key').focus(), 100);
}
async function doLogin() {
  const key = (el('login-key') ? el('login-key').value : '').trim();
  if (!key) return;

  const btn = el('login-btn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin ml-2"></i>جاري التحقق...'; }
  const errEl = el('login-err');
  if (errEl) errEl.classList.add('hidden');

  try {
    const { data } = await api.post('/auth/login', { key });
    if (data && (data.success || data.ok || data.user) && data.user) {
      S.user = data.user;
      S.role = data.user.role;
      S.name = data.user.name;
      S.view = 'dashboard';
      renderApp();
      toast('أهلاً بك يا ' + esc(S.name) + ' 👋');
      return;
    }
  } catch (err) {
    const msg = err.response?.data?.message || 'مفتاح الدخول غير صحيح أو الحساب مجمد';
    if (errEl) {
      errEl.textContent = msg;
      errEl.classList.remove('hidden');
    }
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = 'دخول بالنظام الكامل <i class="fas fa-lock-open ml-2"></i>'; }
  }
}
async function doLogout() {
  try {
    await api.post('/auth/logout');
  } catch {}
  S.user = null;
  S.role = 'specialist';
  S.name = '';
  renderLogin();
  toast('تم تسجيل الخروج بنجاح', 'info');
}

/* ---------- nav / shell ---------- */
const NAV = [
  { id: 'dashboard', icon: 'fa-shield-halved', label: () => 'لوحة التحكم (للأدمن)', adminOnly: true },
  { id: 'create_cv', icon: 'fa-wand-magic-sparkles', label: () => 'إنشاء سيرة ذاتية' },
  { id: 'resumes', icon: 'fa-folder-open', label: () => 'أرشيف السير السابقة' },
  { id: 'templates', icon: 'fa-swatchbook', label: () => `قوالب السيرة (${getTemplatesCount()} قالب)` },
  { id: 'ats', icon: 'fa-magnifying-glass-chart', label: () => 'فاحص ATS' }
];

function nav(view, param) {
  if (view === 'ai' || view === 'new') view = 'create_cv';
  if (view === 'clients' || view === 'drafts' || view === 'covers' || view === 'export' || view === 'aihistory') view = 'resumes';

  const adminOnlyViews = ['dashboard', 'team', 'settings', 'activity'];
  if (adminOnlyViews.includes(view) && !isSuperAdmin()) {
    toast('عفواً، لوحة التحكم مخصصة للمدير العام فقط (Super Admin) 🔒', 'err');
    S.view = 'create_cv';
    S.viewParam = null;
    renderApp();
    return;
  }
  S.view = view;
  S.viewParam = param || null;
  renderApp();
}

function renderApp() {
  if (!S.user) return renderLogin();
  const isAdmin = isSuperAdmin();

  if (!isAdmin && ['dashboard', 'team', 'settings', 'activity'].includes(S.view)) {
    S.view = 'create_cv';
  }

  const allowedNav = NAV.filter(n => !n.adminOnly || isAdmin);
  const navHtml = allowedNav.map(n => {
    const lbl = typeof n.label === 'function' ? n.label() : n.label;
    return `
    <button class="nav-item ${S.view === n.id ? 'active' : ''}" onclick="nav('${n.id}')">
      <i class="fas ${n.icon} w-5 text-center ${S.view === n.id ? 'text-white' : 'text-[#9B886F]'}"></i><span>${lbl}</span>
    </button>`;
  }).join('');

  const displayName = isAdmin ? 'إيهاب شحيطير (Super Admin)' : (S.name || 'مختص معتمد');

  el('root').innerHTML = `
  <div dir="rtl" class="min-h-screen flex bg-[#F7F5F0] text-[#242722]">
    <aside id="sidebar" class="bg-white w-64 shrink-0 flex flex-col p-4 gap-1.5 fixed md:static inset-y-0 right-0 z-40 shadow-sm border-l border-[#E6E1D6]">
      <div class="flex items-center gap-3 px-2 py-3 mb-2 border-b border-[#E6E1D6] pb-3.5">
        <div class="w-11 h-11 rounded-xl bg-[#FAF8F4] shadow-sm shrink-0 overflow-hidden border border-[#E6E1D6] flex items-center justify-center p-1">
          <img src="/static/logo.png?v=202612300440" class="w-full h-full object-cover rounded-lg" alt="CV-ATS Logo" onerror="this.outerHTML='<i class=\\'fas fa-file-invoice text-[#7D9B76] text-xl\\'></i>'">
        </div>
        <div>
          <div class="font-black text-sm text-[#242722]">CV-ATS <span class="text-[#7D9B76]">PRO</span></div>
          <div class="text-[11px] text-[#6B6860] font-bold truncate max-w-[150px]">${esc(displayName)}</div>
        </div>
      </div>
      
      <div class="text-[11px] font-bold text-[#9B886F] px-3 py-1 uppercase tracking-wider">القائمة الرئيسية</div>
      ${navHtml}
      
      <div class="mt-auto pt-3 border-t border-[#E6E1D6] space-y-1.5">
        <button class="nav-item !text-[#526B4C] !bg-[#7D9B76]/10 !border !border-[#7D9B76]/25 hover:!bg-[#7D9B76]/20 font-bold" onclick="triggerPWAInstall()"><i class="fas fa-mobile-screen-button w-5 text-center text-[#7D9B76]"></i><span>تثبيت كـ تطبيق 📲</span></button>
        <button class="nav-item !text-[#C53030] hover:!bg-[#FDF2F2]" onclick="doLogout()"><i class="fas fa-right-from-bracket w-5 text-center"></i><span>تسجيل الخروج</span></button>
      </div>
    </aside>
    <div class="flex-1 min-w-0 flex flex-col">
      <header class="bg-white/95 backdrop-blur-md sticky top-0 z-30 flex items-center gap-3 px-4 md:px-6 py-2.5 border-b border-[#E6E1D6]" style="min-height:60px">
        <button class="md:hidden btn-ghost !px-3" onclick="el('sidebar').classList.toggle('open')"><i class="fas fa-bars"></i></button>
        <button class="md:hidden btn-ghost !px-2.5 text-xs text-[#526B4C]" onclick="triggerPWAInstall()" title="تثبيت التطبيق على الجوال"><i class="fas fa-download ml-1"></i>تثبيت</button>
        <div class="relative flex-1 max-w-md">
          <i class="fas fa-search absolute top-1/2 -translate-y-1/2 right-3.5 text-[#9B886F] text-sm"></i>
          <input id="global-search" class="input-field !py-2 !pr-10 !bg-[#FAF8F4]" placeholder="ابحث في السير الذاتية بالأرشيف..." onkeydown="if(event.key==='Enter')nav('resumes',{q:this.value})">
        </div>
        <div class="flex items-center gap-2.5 mr-auto">
          <span class="hidden sm:inline-flex items-center text-xs font-bold px-3 py-1.5 rounded-full bg-[#FAF8F4] text-[#242722] border border-[#E6E1D6]"><i class="fas ${isAdmin ? 'fa-crown text-[#9B886F]' : 'fa-user-check text-[#7D9B76]'} ml-1.5"></i>${esc(displayName)}</span>
          <button class="btn-primary !py-2 !px-4 text-xs" onclick="nav('create_cv')"><i class="fas fa-plus ml-1"></i>إنشاء سيرة ذاتية</button>
        </div>
      </header>
      <main id="main" class="flex-1 p-4 md:p-7 overflow-x-hidden"></main>
    </div>
  </div>`;
  renderView();
}

function renderView() {
  const isAdmin = isSuperAdmin();
  if (['dashboard', 'team', 'settings', 'activity'].includes(S.view) && !isAdmin) {
    S.view = 'create_cv';
  }
  const map = {
    dashboard: viewDashboard,
    create_cv: viewCreateCV,
    ai: viewCreateCV,
    resumes: viewResumes,
    clients: viewResumes,
    templates: viewTemplates,
    ats: viewATS,
    team: viewDashboard,
    settings: viewDashboard,
    activity: viewDashboard
  };
  (map[S.view] || (isAdmin ? viewDashboard : viewCreateCV))();
}


/* ---------- dashboard (Admin Control Hub - Restricted to Super Admin) ---------- */
async function viewDashboard() {
  if (!isSuperAdmin()) {
    toast('عفواً، لوحة التحكم مخصصة للأدمن فقط 🔒', 'err');
    return nav('create_cv');
  }

  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  
  let st = { clients: 0, resumes: 0, drafts: 0, finals: 0, favorites: 0, ai_calls: 0, recent: [] };
  let specialists = ensureSpecialistsList();
  let resumesList = [];
  let activityList = [];

  try { st = (await api.get('/stats')).data || st; } catch (e) {}
  try { const r = await api.get('/specialists'); if (Array.isArray(r.data) && r.data.length >= 3) specialists = r.data; } catch (e) {}
  try { const r = await api.get('/resumes'); resumesList = Array.isArray(r.data) ? r.data : (r.data?.results || []); } catch (e) {}
  try { const r = await api.get('/activity'); activityList = Array.isArray(r.data) ? r.data : (r.data?.results || []); } catch (e) {}

  // Calculate real metrics for specialists
  specialists.forEach(sp => {
    const spKeywords = [sp.name, sp.access_key, sp.username, sp.email].filter(Boolean).map(k => String(k).toLowerCase());
    const isSpMatch = (str) => {
      if (!str) return false;
      const s = String(str).toLowerCase();
      return spKeywords.some(k => s === k || s.includes(k));
    };

    sp.resumesCount = resumesList.filter(r => {
      const creator = String(r.created_by || r.specialist_name || '');
      if (isSpMatch(creator)) return true;
      if (sp.id === 1 && (!creator || creator.includes('إيهاب') || creator === '1')) return true;
      return false;
    }).length;
  });

  const cards = [
    ['fa-folder-open', 'السير بالأرشيف', st.resumes || resumesList.length, 'bg-[#7D9B76]'],
    ['fa-user-shield', 'المستخدمين المعتمدين', specialists.filter(s => s.status === 'active').length + ' نشطين', 'bg-[#9B886F]'],
    ['fa-file-pdf', 'جاهزة للتصدير والطباعة', st.finals || resumesList.length, 'bg-[#688561]'],
    ['fa-wand-magic-sparkles', 'استدعاءات AI', st.ai_calls || activityList.length, 'bg-[#242722]']
  ].map(c => `
    <div class="glass rounded-2xl p-4 card-hover border border-[#E6E1D6]">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-xl ${c[3]} flex items-center justify-center shadow-sm"><i class="fas ${c[0]} text-white text-lg"></i></div>
        <div><div class="text-2xl font-black text-[#242722]">${c[2]}</div><div class="text-xs text-[#6B6860] font-semibold">${c[1]}</div></div>
      </div>
    </div>`).join('');

  // Specialists Table / Cards
  const userRows = specialists.map((sp, idx) => {
    const isVacant = sp.status === 'vacant' || sp.id === 6;
    const origin = window.location.origin;
    const directLink = `${origin}/?user=${encodeURIComponent(sp.username || ('user_' + sp.id))}&key=${encodeURIComponent(sp.access_key || '')}`;
    
    return `
      <tr class="border-b border-[#E6E1D6] hover:bg-[#FAF8F4] transition-colors">
        <td class="py-3 px-4">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl ${isVacant ? 'bg-[#FAF8F4] text-[#6B6860] border border-dashed border-[#D5CEC0]' : 'bg-[#7D9B76] text-white shadow-sm'} flex items-center justify-center font-bold text-sm shrink-0">
              ${isVacant ? '<i class="fas fa-user-plus text-xs"></i>' : esc(sp.name.charAt(0))}
            </div>
            <div>
              <div class="font-bold text-sm ${isVacant ? 'text-[#6B6860] italic' : 'text-[#242722]'}">${esc(sp.name)}</div>
              <div class="text-xs text-[#6B6860] font-mono">${esc(sp.username || '—')}</div>
            </div>
          </div>
        </td>
        <td class="py-3 px-4">
          <span class="text-xs px-2.5 py-1 rounded-full font-bold ${sp.id === 1 ? 'bg-[#9B886F]/15 text-[#7A6850] border border-[#9B886F]/30' : (isVacant ? 'bg-[#F4F1EA] text-[#6B6860] border border-[#E6E1D6]' : 'bg-[#7D9B76]/15 text-[#526B4C] border border-[#7D9B76]/30')}">
            ${esc(sp.role || (isVacant ? 'شاغر' : 'مختص سير ذاتية'))}
          </span>
        </td>
        <td class="py-3 px-4 text-xs font-mono text-[#242722]">
          ${isVacant ? '<span class="text-[#6B6860]">—</span>' : `<span class="bg-[#FAF8F4] px-2.5 py-1 rounded-lg border border-[#E6E1D6] select-all">${esc(sp.access_key)}</span>`}
        </td>
        <td class="py-3 px-4">
          <div class="text-center font-black text-sm ${sp.resumesCount > 0 ? 'text-[#7D9B76]' : 'text-[#6B6860]'}">
            ${isVacant ? '—' : `${sp.resumesCount || 0} سيرة`}
          </div>
        </td>
        <td class="py-3 px-4 text-left">
          ${isVacant ? `
            <button class="btn-primary !py-1.5 !px-3 text-xs shadow-sm" onclick="activateVacantUserModal(${sp.id})"><i class="fas fa-plus ml-1"></i>تفعيل المقعد</button>
          ` : `
            <div class="flex items-center gap-1.5 justify-end">
              <button class="btn-ghost !py-1 !px-2.5 text-xs text-[#242722]" onclick="copyDirectUserLink('${directLink}')" title="نسخ رابط الدخول المباشر لهذا المستخدم"><i class="fas fa-link ml-1 text-[#7D9B76]"></i>نسخ الرابط</button>
              <button class="btn-ghost !py-1 !px-2 text-xs text-[#9B886F]" onclick="editUserKeyModal(${sp.id})" title="تعديل كود الدخول"><i class="fas fa-key"></i></button>
            </div>
          `}
        </td>
      </tr>
    `;
  }).join('');

  // Activity Log Rows
  const actRows = (activityList.slice(0, 8)).map(a => `
    <div class="flex items-center gap-3 py-2.5 border-b border-[#E6E1D6]/70 last:border-0 text-xs">
      <div class="w-7 h-7 rounded-lg bg-[#FAF8F4] border border-[#E6E1D6] flex items-center justify-center text-[#9B886F] shrink-0"><i class="fas fa-history text-[10px]"></i></div>
      <div class="flex-1 min-w-0">
        <div class="font-semibold text-[#242722] truncate"><span class="text-[#7D9B76] font-bold">${esc(a.user_name || 'مستخدم')}</span>: ${esc(a.details || a.action || 'نشاط في النظام')}</div>
        <div class="text-[10px] text-[#6B6860]">${fmtDate(a.created_at)}</div>
      </div>
    </div>
  `).join('') || '<div class="text-center py-6 text-[#6B6860] text-xs">لا يوجد نشاطات مسجلة حديثاً</div>';

  el('main').innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E1D6] pb-4">
        <div>
          <h2 class="text-xl font-black text-[#242722] flex items-center gap-2.5"><i class="fas fa-shield-halved text-[#9B886F]"></i>لوحة التحكم والأمان (خاص بالأدمن)</h2>
          <p class="text-xs text-[#6B6860] mt-1">إدارة المستخدمين المعتمدين، إحصائيات السير المنشأة، وروابط الدخول المباشرة</p>
        </div>
        <div class="flex items-center gap-2">
          <button class="btn-primary !py-2 !px-4 text-xs font-bold" onclick="nav('create_cv')"><i class="fas fa-plus ml-1.5"></i>إنشاء سيرة جديدة</button>
          <button class="btn-ghost !py-2 !px-3 text-xs" onclick="viewDashboard()" title="تحديث البيانات"><i class="fas fa-rotate"></i></button>
        </div>
      </div>

      <!-- Quick KPI Metrics -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">${cards}</div>

      <!-- Users Management Table -->
      <div class="glass rounded-2xl p-5 border border-[#E6E1D6]">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h3 class="font-black text-base text-[#242722] flex items-center gap-2"><i class="fas fa-users-gear text-[#7D9B76]"></i>المستخدمون المعتمدون وروابط الدخول المخصصة</h3>
            <p class="text-xs text-[#6B6860] mt-0.5">يمكنك نسخ الرابط المباشر لكل مستخدم لتسجيل دخوله فوراً بدون كلمة سر</p>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-right border-collapse">
            <thead>
              <tr class="border-b border-[#E6E1D6] text-[11px] font-bold text-[#6B6860] uppercase tracking-wider">
                <th class="py-2.5 px-4">المستخدم</th>
                <th class="py-2.5 px-4">الصفة / الصلاحية</th>
                <th class="py-2.5 px-4">كود الدخول (Access Key)</th>
                <th class="py-2.5 px-4 text-center">السير المنشأة</th>
                <th class="py-2.5 px-4 text-left">رابط الدخول المباشر</th>
              </tr>
            </thead>
            <tbody>
              ${userRows}
            </tbody>
          </table>
        </div>
      </div>

      <!-- System Settings & Security Audit Log -->
      <div class="grid lg:grid-cols-2 gap-4">
        <!-- System & AI Engine Settings -->
        <div class="glass rounded-2xl p-5 border border-[#E6E1D6] space-y-4">
          <h3 class="font-black text-base text-[#242722] flex items-center gap-2"><i class="fas fa-sliders text-[#7D9B76]"></i>إعدادات محركات الذكاء الاصطناعي والأمان</h3>
          <div>
            <label class="fld">المحرك الافتراضي لتوليد السير والترجمة</label>
            <select id="adm-ai-provider" class="input-field">
              <option value="gemini" ${getLocal('ai_provider', 'gemini') === 'gemini' ? 'selected' : ''}>Google Gemini AI (سحابي مباشر - مجاني وفائق الذكاء 🚀)</option>
              <option value="deepseek" ${getLocal('ai_provider') === 'deepseek' ? 'selected' : ''}>DeepSeek AI Engine (احترافي باللغة العربية 🧠)</option>
              <option value="groq" ${getLocal('ai_provider') === 'groq' ? 'selected' : ''}>Groq Llama 3.3 (مجاني فائق السرعة ⚡)</option>
              <option value="smart" ${getLocal('ai_provider') === 'smart' ? 'selected' : ''}>المحرك الذكي الداخلي ⚡ (احتياطي دقيق بدون إنترنت)</option>
            </select>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label class="fld">Gemini API Key</label>
              <input id="adm-gem-key" type="password" class="input-field" placeholder="AIzaSy..." value="${esc(getLocal('adm_gem_key', ''))}">
            </div>
            <div>
              <label class="fld">DeepSeek API Key</label>
              <input id="adm-ds-key" type="password" class="input-field" placeholder="sk-..." value="${esc(getLocal('adm_ds_key', ''))}">
            </div>
            <div>
              <label class="fld">Groq API Key (اختياري)</label>
              <input id="adm-groq-key" type="password" class="input-field" placeholder="gsk_..." value="${esc(getLocal('adm_groq_key', ''))}">
            </div>
          </div>
          <button class="btn-primary w-full justify-center !py-2.5 font-bold" onclick="saveAdminSettings()"><i class="fas fa-save ml-2"></i>حفظ وتفعيل الإعدادات على السيرفر</button>
        </div>

        <!-- Audit Activity Log -->
        <div class="glass rounded-2xl p-5 border border-[#E6E1D6]">
          <h3 class="font-black text-base text-[#242722] flex items-center gap-2 mb-3"><i class="fas fa-clock-rotate-left text-[#9B886F]"></i>سجل النشاط والأمان (Audit Log)</h3>
          <div class="space-y-1">
            ${actRows}
          </div>
        </div>
      </div>
    </div>
  `;
}

function copyDirectUserLink(link) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(link);
    toast('تم نسخ الرابط المباشر بنجاح 📋', 'ok');
  } else {
    prompt('انسخ الرابط المباشر:', link);
  }
}

function editUserKeyModal(id) {
  const list = ensureSpecialistsList();
  const sp = list.find(x => x.id === id);
  if (!sp) return;

  openModal(`
    <h3 class="font-bold text-lg mb-3"><i class="fas fa-key text-amber-400 ml-2"></i>تعديل كود الدخول للمستخدم: ${esc(sp.name)}</h3>
    <div class="space-y-3 mb-4">
      <div>
        <label class="fld">اسم المستخدم (Username)</label>
        <input id="edit-sp-user" class="input-field" value="${esc(sp.username || '')}">
      </div>
      <div>
        <label class="fld">كود الدخول المخصص (Access Key)</label>
        <input id="edit-sp-key" class="input-field" value="${esc(sp.access_key || '')}">
      </div>
    </div>
    <div class="flex gap-2 justify-end">
      <button class="btn-ghost" onclick="closeModal()">إلغاء</button>
      <button class="btn-primary" onclick="saveUserKey(${id})"><i class="fas fa-save ml-1"></i>حفظ</button>
    </div>
  `, true);
}

function saveUserKey(id) {
  const list = ensureSpecialistsList();
  const sp = list.find(x => x.id === id);
  if (!sp) return;
  const newUsername = el('edit-sp-user').value.trim();
  const newKey = el('edit-sp-key').value.trim();
  if (!newKey) return toast('الكود لا يمكن أن يكون فارغاً', 'err');

  sp.username = newUsername || sp.username;
  sp.access_key = newKey;
  setLocal(CLIENT_STORAGE_KEYS.specialists, list);
  closeModal();
  toast('تم تحديث كود الدخول بنجاح ✅');
  viewDashboard();
}

function activateVacantUserModal(id) {
  openModal(`
    <h3 class="font-bold text-lg mb-3"><i class="fas fa-user-plus text-emerald-400 ml-2"></i>تفعيل المقعد الشاغر وإضافة مستخدم جديد</h3>
    <div class="space-y-3 mb-4">
      <div>
        <label class="fld">الاسم الكامل للمستخدم *</label>
        <input id="vac-name" class="input-field" placeholder="مثال: خالد العتيبي">
      </div>
      <div>
        <label class="fld">اسم المستخدم (Username) *</label>
        <input id="vac-user" class="input-field" placeholder="مثال: khaled_otaibi">
      </div>
      <div>
        <label class="fld">كود الدخول المخصص (Access Key) *</label>
        <input id="vac-key" class="input-field" value="khaled-ats-2026">
      </div>
      <div>
        <label class="fld">رقم الجوال أو البريد (اختياري)</label>
        <input id="vac-contact" class="input-field" placeholder="050...">
      </div>
    </div>
    <div class="flex gap-2 justify-end">
      <button class="btn-ghost" onclick="closeModal()">إلغاء</button>
      <button class="btn-primary !bg-gradient-to-r !from-emerald-600 !to-teal-600" onclick="doActivateVacant(${id})"><i class="fas fa-check ml-1"></i>تفعيل وحفظ</button>
    </div>
  `, true);
}

function doActivateVacant(id) {
  const name = el('vac-name').value.trim();
  const username = el('vac-user').value.trim();
  const key = el('vac-key').value.trim();
  if (!name || !key) return toast('يرجى كتابة الاسم وكود الدخول', 'err');

  const list = ensureSpecialistsList();
  const sp = list.find(x => x.id === id);
  if (sp) {
    sp.name = name;
    sp.username = username || ('user_' + id);
    sp.access_key = key;
    sp.role = 'مختص سير ذاتية معتمد';
    sp.status = 'active';
    sp.phone = el('vac-contact').value.trim() || '—';
    setLocal(CLIENT_STORAGE_KEYS.specialists, list);
    closeModal();
    toast('تم تفعيل المستخدم بنجاح ✅');
    viewDashboard();
  }
}

async function saveAdminSettings() {
  const prov = el('adm-ai-provider')?.value || 'smart';
  const dsKey = el('adm-ds-key')?.value.trim() || '';
  const gemKey = el('adm-gem-key')?.value.trim() || '';
  const groqKey = el('adm-groq-key')?.value.trim() || '';

  setLocal('ai_provider', prov);
  if (dsKey) setLocal('adm_ds_key', dsKey);
  if (gemKey) setLocal('adm_gem_key', gemKey);
  if (groqKey) setLocal('adm_groq_key', groqKey);

  try {
    await api.put('/settings', {
      ai_provider: prov,
      deepseek_api_key: dsKey,
      gemini_api_key: gemKey,
      groq_api_key: groqKey
    });
    toast('تم حفظ وتفعيل مفاتيح الذكاء الاصطناعي على السيرفر بنجاح ✅', 'ok');
  } catch (err) {
    toast('تم الحفظ محلياً بنجاح ✅', 'ok');
  }
}


/* ---------- viewCreateCV: Unified Resume Generator Hub ---------- */
async function viewCreateCV() {
  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  
  let pre = (S.viewParam && (S.viewParam.importedText || S.viewParam.text)) || '';
  const selectedTpl = safeResolveTpl((S.viewParam && S.viewParam.template) || 'ats1');
  const selectedLang = (S.viewParam && S.viewParam.lang) || 'ar';

  const tplOptions = Object.entries(TEMPLATE_DEFS).map(([k, t]) => `
    <option value="${k}" ${k === selectedTpl ? 'selected' : ''}>${esc(t.name)} (${esc(t.nameEn)})</option>
  `).join('');

  el('main').innerHTML = `
    <div class="max-w-4xl mx-auto space-y-5">
      <!-- Hub Header -->
      <div class="border-b border-[#E6E1D6] pb-4 text-center md:text-right">
        <h2 class="text-2xl font-black text-[#242722] flex items-center justify-center md:justify-start gap-2.5">
          <i class="fas fa-wand-magic-sparkles text-[#7D9B76]"></i>
          <span>إنشاء سيرة ذاتية احترافية</span>
        </h2>
        <p class="text-xs text-[#6B6860] mt-1">ضع معلومات السيرة في المربع أدناه أو ارفع ملف قديم، ثم اختر نمط التوليد المناسب</p>
      </div>

      <!-- Main Input Card -->
      <div class="glass rounded-3xl p-6 md:p-7 border border-[#E6E1D6] space-y-5">
        <!-- Raw Textarea Input -->
        <div>
          <div class="flex items-center justify-between mb-2">
            <label class="fld font-bold !text-[#242722] text-sm !mb-0"><i class="fas fa-pen-nib text-[#7D9B76] ml-1.5"></i>بيانات ومعلومات السيرة الذاتية</label>
            <div class="flex items-center gap-2">
              <span id="cv-lang-badge" class="text-[11px] font-bold py-0.5 px-2.5 rounded-lg bg-[#FAF8F4] text-[#6B6860] border border-[#E6E1D6] hidden"></span>
              <button class="text-xs text-[#6B6860] hover:text-[#242722] font-semibold" onclick="el('cv-raw-text').value='';el('cv-file-status').textContent='';if(el('cv-gen-lang'))el('cv-gen-lang').dataset.userLocked='';updateLiveLangBadge();"><i class="fas fa-eraser ml-1 text-[#9B886F]"></i>مسح النص</button>
            </div>
          </div>
          <textarea id="cv-raw-text" class="input-field !py-3.5 !px-4 text-sm leading-relaxed !bg-[#FAF8F4] focus:!bg-white" rows="10" placeholder="الصق هنا معلومات السيرة المتاحة (الاسم، وسائل التواصل، المدينة، المؤهلات، الخبرات، المهارات، الدورات، اللغات)..." oninput="updateLiveLangBadge()">${esc(pre)}</textarea>
        </div>

        <!-- File Upload Section -->
        <div class="border border-dashed border-[#D5CEC0] hover:border-[#7D9B76] rounded-2xl p-4 bg-[#FAF8F4] text-center transition-all">
          <div class="flex flex-col sm:flex-row items-center justify-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-[#7D9B76]/15 text-[#7D9B76] flex items-center justify-center text-lg shrink-0">
              <i class="fas fa-cloud-arrow-up"></i>
            </div>
            <div class="text-right flex-1 min-w-0">
              <div class="text-xs font-bold text-[#242722]">أو استورد من ملف CV قديم (PDF / DOCX / TXT / صورة OCR)</div>
              <div id="cv-file-status" class="text-[11px] text-[#6B6860] mt-0.5">سيتم استخراج كافة النصوص تلقائياً ووضعها في المربع</div>
            </div>
            <label class="btn-ghost !bg-white !py-1.5 !px-3.5 text-xs cursor-pointer shrink-0">
              <i class="fas fa-folder-open ml-1 text-[#9B886F]"></i>اختر ملف
              <input id="cv-file-upload" type="file" class="hidden" accept=".pdf,.docx,.txt,image/*" onchange="handleHubFileUpload(this)">
            </label>
          </div>
        </div>

        <!-- Generation Configuration Row -->
        <div class="grid sm:grid-cols-3 gap-3.5 pt-2 border-t border-[#E6E1D6]">
          <div>
            <label class="fld font-semibold">لغة السيرة</label>
            <select id="cv-gen-lang" class="input-field !py-2.5 text-xs font-semibold" onchange="this.dataset.userLocked='true'">
              <option value="ar" ${selectedLang === 'ar' ? 'selected' : ''}>🇸🇦 عربي</option>
              <option value="en" ${selectedLang === 'en' ? 'selected' : ''}>🇬🇧 English</option>
              <option value="bilingual" ${selectedLang === 'bilingual' ? 'selected' : ''}>🌐 ثنائي اللغة (عربي + إنجليزي)</option>
            </select>
          </div>
          <div>
            <label class="fld font-semibold">القالب المختار</label>
            <select id="cv-gen-tpl" class="input-field !py-2.5 text-xs font-semibold">
              ${tplOptions}
            </select>
          </div>
          <div>
            <label class="fld font-semibold">المسمى الوظيفي (اختياري)</label>
            <input id="cv-gen-job" class="input-field !py-2.5 text-xs" placeholder="اتركه فارغاً إذا لا ترغب بمسمى">
          </div>
        </div>

        <!-- The 2 Action Generation Buttons -->
        <div class="pt-3 space-y-2.5">
          <div class="text-xs font-bold text-[#6B6860] mb-1">اختر طريقة التوليد المطلوبة:</div>
          
          <div class="grid sm:grid-cols-2 gap-3.5">
            <!-- Mode 1: AI Enhance & Fill Missing Sections -->
            <button id="btn-gen-ai" class="btn-primary !py-3.5 !px-4 text-xs font-bold flex items-center justify-center gap-3 text-white text-right" onclick="executeHubGeneration('ai_enhance')">
              <i class="fas fa-wand-magic-sparkles text-[#F7F5F0] text-lg shrink-0"></i>
              <div class="min-w-0">
                <div class="font-bold text-sm">توليد ذكي متقدم بالـ AI</div>
                <div class="text-[11px] text-white/85 font-normal">إكمال الأقسام الناقصة وصياغة ملخص احترافي</div>
              </div>
            </button>

            <!-- Mode 2: Exact 1:1 Data Parsing (No Hallucination) -->
            <button id="btn-gen-exact" class="btn-secondary !py-3.5 !px-4 text-xs font-bold flex items-center justify-center gap-3 text-white text-right" onclick="executeHubGeneration('exact_data')">
              <i class="fas fa-bullseye text-[#F7F5F0] text-lg shrink-0"></i>
              <div class="min-w-0">
                <div class="font-bold text-sm">توليد من البيانات الموجودة فقط</div>
                <div class="text-[11px] text-white/85 font-normal">استخراج حرفي 1:1 بدون اختلاق بيانات</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
  setTimeout(updateLiveLangBadge, 50);
}

function updateLiveLangBadge() {
  const badge = el('cv-lang-badge');
  const text = el('cv-raw-text')?.value || '';
  const langSelect = el('cv-gen-lang');
  if (!badge) return;
  if (!text.trim() || text.length < 15) {
    badge.className = 'hidden';
    return;
  }
  const langs = (typeof detectDocumentLanguages === 'function')
    ? detectDocumentLanguages(text)
    : {
        hasArabic: /[\u0600-\u06FF]/.test(text),
        hasEnglish: (text.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '').match(/\b[a-zA-Z]{2,}\b/g) || []).length >= 8,
        isBilingual: false,
        primaryLanguage: 'ar'
      };

  if (langs.isBilingual || (langs.hasArabic && langs.hasEnglish)) {
    badge.className = 'text-[11px] font-bold py-0.5 px-2.5 rounded-lg bg-[#242722]/10 text-[#242722] border border-[#E6E1D6] flex items-center gap-1.5';
    badge.innerHTML = '<i class="fas fa-globe text-[#7D9B76]"></i> تم اكتشاف محتوى ثنائي (عربي 🇸🇦 + إنجليزي 🇬🇧)';
    if (langSelect && !langSelect.dataset.userLocked) {
      langSelect.value = 'bilingual';
    }
  } else if (langs.hasArabic) {
    badge.className = 'text-[11px] font-bold py-0.5 px-2.5 rounded-lg bg-[#7D9B76]/15 text-[#526B4C] border border-[#7D9B76]/30 flex items-center gap-1.5';
    badge.innerHTML = '🇸🇦 تم اكتشاف محتوى عربي';
    if (langSelect && !langSelect.dataset.userLocked) {
      langSelect.value = 'ar';
    }
  } else if (langs.hasEnglish) {
    badge.className = 'text-[11px] font-bold py-0.5 px-2.5 rounded-lg bg-[#9B886F]/15 text-[#7A6850] border border-[#9B886F]/30 flex items-center gap-1.5';
    badge.innerHTML = '🇬🇧 English Detected (تم اكتشاف محتوى إنجليزي)';
    if (langSelect && !langSelect.dataset.userLocked) {
      langSelect.value = 'en';
    }
  } else {
    badge.className = 'hidden';
  }
}

async function handleHubFileUpload(input) {
  const file = input.files[0];
  if (!file) return;
  const st = el('cv-file-status');
  st.innerHTML = '<span class="text-[#9B886F] font-semibold"><i class="fas fa-spinner fa-spin ml-1"></i>جاري استخراج النص من الملف...</span>';
  try {
    const text = await extractFileText(file);
    const existing = el('cv-raw-text').value.trim();
    el('cv-raw-text').value = existing ? (existing + '\n\n' + text) : text;
    st.innerHTML = `<span class="text-[#526B4C] font-bold"><i class="fas fa-check-circle ml-1"></i>تم استخراج ${text.length} حرف من الملف بنجاح!</span>`;
    updateLiveLangBadge();
    toast('تم استخراج وقراءة ملف السيرة الذاتية ✅');
  } catch (e) {
    st.innerHTML = `<span class="text-[#C53030] font-bold"><i class="fas fa-circle-xmark ml-1"></i>فشل قراءة الملف: ${esc(e.message || 'خطأ غير معروف')}</span>`;
    toast('فشل استخراج النص من الملف', 'err');
  }
}

let _hubActiveRequestId = null;

async function executeHubGeneration(mode) {
  const rawText = el('cv-raw-text').value.trim();
  const jobTitle = el('cv-gen-job').value.trim();
  const lang = el('cv-gen-lang').value || 'ar';
  const tpl = safeResolveTpl(el('cv-gen-tpl').value || 'ats1');

  if (!rawText && !jobTitle) {
    return toast('يرجى لصق بيانات السيرة أو كتابة معلومات في المربع أولاً', 'err');
  }

  const requestId = (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : ('gen-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8));
  _hubActiveRequestId = requestId;

  const btnAI = el('btn-gen-ai');
  const btnExact = el('btn-gen-exact');
  if (btnAI) btnAI.disabled = true;
  if (btnExact) btnExact.disabled = true;

  toast(mode === 'exact_data' ? 'جاري استخراج البيانات الحرفية بدقة... 🎯' : 'جاري توليد وتجهيز السيرة الذاتية... ⚡', 'info');

  try {
    const isBilingualTpl = tpl === 'ats_merged_bilingual' || tpl === 'bilingual_2col' || (tpl && tpl.includes('bilingual'));
    const effLang = (isBilingualTpl || lang === 'bilingual') ? 'bilingual' : lang;
    let resumeData;

    if (mode === 'exact_data') {
      // 1. DETERMINISTIC EXACT DATA MODE
      if (typeof extractExactBilingualResume === 'function') {
        resumeData = extractExactBilingualResume(rawText, { generationId: requestId });
      } else {
        const { data } = await api.post('/ai/generate', {
          prompt: rawText,
          task: 'literal_parse',
          language: effLang,
          requestId,
          templateId: tpl
        });
        const m = data.text.match(/\{[\s\S]*\}/);
        if (!m) throw new Error('فشل استخراج بيانات السيرة الحرفية');
        resumeData = JSON.parse(m[0]);
      }

      if (typeof buildBilingualResume === 'function') {
        resumeData = buildBilingualResume(resumeData, requestId, { targetLanguage: effLang, templateId: tpl });
      }

      const detected = resumeData.detectedLanguages || {};
      if (lang === 'en' && !detected.hasEnglish && detected.hasArabic) {
        toast('⚠️ تنبيه: المستند يحتوي على نصوص عربية فقط. تم بناء الترجمة الإنجليزية الكاملة للقالب.', 'warning');
      } else if (lang === 'ar' && !detected.hasArabic && detected.hasEnglish) {
        toast('⚠️ تنبيه: المستند يحتوي على نصوص إنجليزية فقط.', 'warning');
      } else if (lang === 'bilingual' && (!detected.hasArabic || !detected.hasEnglish)) {
        toast('تم استخراج وترجمة البيانات للقالب الثنائي 🌐', 'ok');
      }
    } else {
      // 2. SMART ADVANCED AI MODE
      const prompt = rawText ? (jobTitle ? `المسمى الوظيفي: ${jobTitle}\n\n${rawText}` : rawText) : jobTitle;
      const { data } = await api.post('/ai/generate', {
        prompt,
        task: 'full_resume',
        language: effLang,
        requestId,
        templateId: tpl,
        provider: getLocal('ai_provider', 'gemini'),
        gemini_key: getLocal('adm_gem_key', ''),
        deepseek_key: getLocal('adm_ds_key', ''),
        groq_key: getLocal('adm_groq_key', '')
      });

      const m = data.text.match(/\{[\s\S]*\}/);
      if (!m) throw new Error('فشل معالجة بيانات السيرة الذاتية');
      resumeData = JSON.parse(m[0]);
      if (typeof buildBilingualResume === 'function' && (!resumeData.ar || !resumeData.en)) {
        resumeData = buildBilingualResume(resumeData, requestId, { targetLanguage: effLang, templateId: tpl });
      }
    }

    if (requestId !== _hubActiveRequestId) {
      return;
    }

    if (!resumeData.sections) throw new Error('بنية السيرة غير صالحة');

    // Apply explicit job title if provided
    if (jobTitle && resumeData.personal) {
      resumeData.personal.titleAr = jobTitle;
      if (typeof translateTextToEnglish === 'function') {
        resumeData.personal.titleEn = translateTextToEnglish(jobTitle);
      } else if (!resumeData.personal.titleEn) {
        resumeData.personal.titleEn = jobTitle;
      }
    }

    resumeData.sections.forEach((s, i) => {
      if (!s.id) s.id = 's' + (i + 1);
      if (s.visible === undefined) s.visible = true;
    });

    if (typeof ensureBilingualResumeAsync === 'function' && (effLang === 'bilingual' || effLang === 'en')) {
      try {
        resumeData = await ensureBilingualResumeAsync(resumeData, effLang);
      } catch (e) {
        console.warn("Hub ensureBilingualResumeAsync warning:", e);
      }
    }

    if (requestId !== _hubActiveRequestId) {
      return;
    }

    resumeData.generationId = requestId;
    if (typeof logPipelineStage === 'function') {
      logPipelineStage('7. state/store', resumeData, {
        requestId,
        sourceLanguage: resumeData.sourceLanguage || 'ar',
        targetLanguage: effLang,
        templateId: tpl
      });
    }

    const candName = resumeData.personal?.nameAr || resumeData.personal?.nameEn || 'سيرة ذاتية';
    const resumeTitle = candName + (jobTitle ? ' — ' + jobTitle : '');

    const created = (await api.post('/resumes', {
      title: resumeTitle,
      language: effLang,
      template: tpl,
      data: JSON.stringify(resumeData),
      customization: JSON.stringify({})
    })).data;

    toast('تم إنشاء السيرة بنجاح 🚀');
    openBuilder(created.id);
  } catch (e) {
    if (btnAI) btnAI.disabled = false;
    if (btnExact) btnExact.disabled = false;
    console.error("Hub Generation Error:", e);
    toast('حدث خطأ أثناء التوليد: ' + (e.message || ''), 'err');
  }
}

/* ---------- clients ---------- */
async function viewClients() {
  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  const q = (S.viewParam && S.viewParam.q) || '';
  let clients = [];
  try { clients = (await api.get('/clients', { params: { q } })).data; } catch (e) {}
  const rows = clients.map(c => `
    <div class="glass rounded-2xl p-4 card-hover cursor-pointer" onclick="nav('client',{id:${c.id}})">
      <div class="flex items-center gap-3 mb-2">
        <div class="w-11 h-11 rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white font-bold shrink-0">${esc((c.name || '?')[0])}</div>
        <div class="min-w-0"><div class="font-bold truncate">${esc(c.name)}</div><div class="text-xs text-slate-400 truncate">${esc(c.job_target || '')}</div></div>
      </div>
      <div class="text-xs text-slate-400 space-y-1">
        ${c.phone ? `<div><i class="fas fa-phone w-4"></i> ${esc(c.phone)}</div>` : ''}
        ${c.email ? `<div><i class="fas fa-envelope w-4"></i> ${esc(c.email)}</div>` : ''}
        ${c.city ? `<div><i class="fas fa-location-dot w-4"></i> ${esc(c.city)}</div>` : ''}
      </div>
      ${c.tags ? `<div class="mt-2 flex flex-wrap gap-1">${c.tags.split(',').filter(Boolean).map(t => `<span class="tag bg-indigo-500/15 text-indigo-400">${esc(t.trim())}</span>`).join('')}</div>` : ''}
    </div>`).join('');
  el('main').innerHTML = `
    <div class="flex flex-wrap items-center gap-3 mb-4">
      <h2 class="text-xl font-bold"><i class="fas fa-users text-sky-400 ml-2"></i>العملاء <span class="text-sm text-slate-400">(${clients.length})</span></h2>
      <div class="mr-auto flex gap-2">
        <input id="cl-search" class="input-field !py-2 w-52" placeholder="بحث..." value="${esc(q)}" onkeydown="if(event.key==='Enter')nav('clients',{q:this.value})">
        <button class="btn-primary !py-2" onclick="newClientModal()"><i class="fas fa-user-plus ml-1"></i>عميل جديد</button>
      </div>
    </div>
    ${clients.length ? `<div class="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">${rows}</div>` : '<div class="glass rounded-2xl p-10 text-center text-slate-400"><i class="fas fa-users text-3xl mb-3 block"></i>مفيش عملاء لسه</div>'}`;
}

function newClientModal(existing) {
  const c = existing || {};
  window._curClient = c;
  const f = (id, label, val, type) => `<div><label class="fld">${label}</label><input id="c-${id}" type="${type || 'text'}" class="input-field" value="${esc(val || '')}"></div>`;
  openModal(`
    <h3 class="font-bold text-lg mb-4"><i class="fas ${c.id ? 'fa-user-pen' : 'fa-user-plus'} text-sky-400 ml-2"></i>${c.id ? 'تعديل عميل' : 'عميل جديد'}</h3>
    <div class="grid md:grid-cols-2 gap-3 mb-3">
      ${f('name', 'الاسم *', c.name)}
      ${f('phone', 'التليفون', c.phone)}
      ${f('email', 'الإيميل', c.email, 'email')}
      ${f('city', 'المدينة', c.city)}
      ${f('university', 'الجامعة', c.university)}
      ${f('major', 'التخصص', c.major)}
      ${f('job_target', 'الوظيفة المستهدفة', c.job_target)}
      ${f('tags', 'وسوم (مفصولة بفواصل)', c.tags)}
    </div>
    <div class="mb-4"><label class="fld">ملاحظات</label><textarea id="c-notes" class="input-field" rows="3">${esc(c.notes || '')}</textarea></div>
    <div class="flex gap-3 justify-end">
      <button class="btn-ghost" onclick="closeModal()">إلغاء</button>
      <button class="btn-primary" onclick="saveClient(${c.id || 'null'})"><i class="fas fa-save ml-1"></i>حفظ</button>
    </div>`, true);
}
async function saveClient(id) {
  const body = {};
  ['name', 'phone', 'email', 'city', 'university', 'major', 'job_target', 'tags', 'notes'].forEach(k => body[k] = el('c-' + k).value.trim());
  if (!body.name) return toast('الاسم مطلوب', 'err');
  try {
    if (id) await api.put('/clients/' + id, body); else await api.post('/clients', body);
    closeModal(); toast('تم حفظ العميل ✅');
    S.view === 'client' ? viewClientDetail() : viewClients();
  } catch (e) { toast('حصلت مشكلة في الحفظ', 'err'); }
}
async function viewClientDetail() {
  const id = S.viewParam && S.viewParam.id;
  if (!id) return nav('clients');
  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  let c;
  try { c = (await api.get('/clients/' + id)).data; } catch (e) { return nav('clients'); }
  const info = [['fa-phone', c.phone], ['fa-envelope', c.email], ['fa-location-dot', c.city], ['fa-building-columns', c.university], ['fa-graduation-cap', c.major], ['fa-bullseye', c.job_target]]
    .filter(x => x[1]).map(x => `<div class="flex items-center gap-2 text-sm"><i class="fas ${x[0]} text-slate-400 w-5"></i>${esc(x[1])}</div>`).join('');
  const resumes = (c.resumes || []).map(r => resumeCard(r)).join('');
  el('main').innerHTML = `
    <button class="btn-ghost mb-4" onclick="nav('clients')"><i class="fas fa-arrow-right ml-1"></i>رجوع للعملاء</button>
    <div class="grid md:grid-cols-3 gap-4">
      <div class="glass rounded-2xl p-5">
        <div class="flex items-center gap-3 mb-4">
          <div class="w-14 h-14 rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white text-xl font-bold">${esc((c.name || '?')[0])}</div>
          <div><div class="font-bold text-lg">${esc(c.name)}</div><div class="text-xs text-slate-400">${esc(c.job_target || '')}</div></div>
        </div>
        <div class="space-y-2 mb-4">${info || '<p class="text-slate-400 text-sm">مفيش بيانات إضافية</p>'}</div>
        ${c.notes ? `<div class="text-sm bg-slate-500/10 rounded-xl p-3 mb-4">${esc(c.notes)}</div>` : ''}
        <div class="flex gap-2">
          <button class="btn-primary flex-1" onclick='newClientModal(window._curClientDetail)'><i class="fas fa-pen ml-1"></i>تعديل</button>
          <button class="btn-danger" onclick="confirmDialog('متأكد من حذف العميل وكل سيره؟', async()=>{await api.delete('/clients/${c.id}'); toast('اتحذف'); nav('clients');})"><i class="fas fa-trash"></i></button>
        </div>
      </div>
      <div class="md:col-span-2">
        <div class="flex items-center mb-3">
          <h3 class="font-bold"><i class="fas fa-file-lines text-indigo-400 ml-1"></i> السير الذاتية (${(c.resumes || []).length})</h3>
          <button class="btn-primary !py-2 mr-auto" onclick="newResumeFlow(${c.id})"><i class="fas fa-plus ml-1"></i>سيرة للعميل ده</button>
        </div>
        <div class="grid md:grid-cols-2 gap-3">${resumes || '<p class="text-slate-400 text-sm">مفيش سير ذاتية لسه</p>'}</div>
      </div>
    </div>`;
  window._curClientDetail = c;
}

/* ---------- resumes ---------- */
function resumeCard(r) {
  const sc = r.ats_score || 0;
  const authorName = r.created_by || r.specialist_name || (r.id === 1 ? 'إيهاب شحيطير (Super Admin)' : 'إيهاب شحيطير');
  const isSuper = authorName.includes('Super') || authorName.includes('إيهاب');
  const resolvedTpl = safeResolveTpl(r.template);
  const tplLabel = (typeof TEMPLATE_DEFS !== 'undefined' && TEMPLATE_DEFS[resolvedTpl]?.name) || resolvedTpl;
  return `
  <div class="glass rounded-2xl p-4 card-hover border border-[#E6E1D6]">
    <div class="flex items-start gap-3">
      <div class="flex-1 min-w-0 cursor-pointer" onclick="openBuilder(${r.id})">
        <div class="font-bold text-[#242722] truncate mb-1.5">${esc(r.title)}</div>
        <div class="flex flex-wrap items-center gap-1.5 mb-2">
          ${langBadge(r.language)} ${statusBadge(r.status)}
          ${r.client_name ? `<span class="tag bg-[#FAF8F4] text-[#6B6860] border border-[#E6E1D6]"><i class="fas fa-user ml-1 text-[#9B886F]"></i>${esc(r.client_name)}</span>` : ''}
          <span class="tag ${isSuper ? 'bg-[#9B886F]/15 text-[#7A6850] border border-[#9B886F]/25' : 'bg-[#7D9B76]/15 text-[#526B4C] border border-[#7D9B76]/25'}" title="المختص الذي أنشأ هذه السيرة">
            <i class="fas ${isSuper ? 'fa-crown text-[10px]' : 'fa-user-tie text-[10px]'} ml-1"></i>بواسطة: ${esc(authorName)}
          </span>
        </div>
        <div class="text-xs text-[#6B6860]">${fmtDate(r.updated_at)} · قالب ${esc(tplLabel)}</div>
      </div>
      <div class="text-center shrink-0 bg-[#FAF8F4] border border-[#E6E1D6] rounded-xl px-2.5 py-1.5">
        <div class="text-lg font-black leading-tight" style="color:${scoreColor(sc)}">${sc}</div>
        <div class="text-[10px] text-[#6B6860] font-bold">ATS</div>
      </div>
    </div>
    <div class="flex gap-1.5 mt-3 pt-3 border-t border-[#E6E1D6]">
      <button class="mini-btn" title="فتح المحرر" onclick="openBuilder(${r.id})"><i class="fas fa-pen"></i></button>
      <button class="mini-btn" title="مفضلة" onclick="toggleFav(${r.id},${r.is_favorite ? 0 : 1})"><i class="${r.is_favorite ? 'fas text-[#C08A3E]' : 'far'} fa-star"></i></button>
      <button class="mini-btn" title="نسخ" onclick="duplicateResume(${r.id})"><i class="fas fa-copy"></i></button>
      <button class="mini-btn" title="رابط عام" onclick="window.open('/cv/${r.public_slug}','_blank')"><i class="fas fa-link"></i></button>
      <button class="mini-btn danger mr-auto" title="حذف" onclick="confirmDialog('متأكد من حذف السيرة دي؟', async()=>{await api.delete('/resumes/${r.id}'); toast('اتحذفت'); renderView();})"><i class="fas fa-trash"></i></button>
    </div>
  </div>`;
}
async function toggleFav(id, v) { try { await api.put('/resumes/' + id, { is_favorite: v }); renderView(); } catch (e) {} }
async function duplicateResume(id) { try { await api.post('/resumes/' + id + '/duplicate'); toast('اتعملت نسخة ✅'); renderView(); } catch (e) {} }

async function viewResumes() {
  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  const p = S.viewParam || {};
  const filter = p.filter || 'all';
  const params = { q: p.q || '' };
  if (filter === 'fav') params.favorite = 1;
  else if (filter !== 'all') params.status = filter;
  let list = [];
  try { list = (await api.get('/resumes', { params })).data; } catch (e) {}
  const tabs = [['all', 'الكل'], ['draft', 'مسودات'], ['final', 'نهائية'], ['archived', 'مؤرشفة'], ['fav', 'مفضلة']]
    .map(t => `<button class="tag cursor-pointer px-3.5 py-1.5 ${filter === t[0] ? 'bg-[#7D9B76] text-white shadow-sm' : 'bg-white text-[#6B6860] border border-[#E6E1D6] hover:border-[#9B886F]'}" onclick="nav('resumes',{filter:'${t[0]}',q:'${esc(p.q || '')}'})">${t[1]}</button>`).join('');
  el('main').innerHTML = `
    <div class="flex flex-wrap items-center gap-3 mb-4 border-b border-[#E6E1D6] pb-4">
      <div>
        <h2 class="text-xl font-black text-[#242722] flex items-center gap-2"><i class="fas fa-folder-open text-[#7D9B76]"></i>أرشيف السير السابقة <span class="text-xs text-[#6B6860] font-normal">(${list.length} سيرة)</span></h2>
        <p class="text-xs text-[#6B6860] mt-0.5">كافة السير التي تم إنشاؤها وطباعتها سابقاً للرجوع إليها وتعديلها في أي وقت</p>
      </div>
      <div class="mr-auto flex gap-2">
        <input class="input-field !py-2 w-52 text-xs" placeholder="بحث بالاسم أو التخصص..." value="${esc(p.q || '')}" onkeydown="if(event.key==='Enter')nav('resumes',{q:this.value,filter:'${filter}'})">
        <button class="btn-primary !py-2 text-xs font-bold" onclick="nav('create_cv')"><i class="fas fa-plus ml-1"></i>سيرة جديدة</button>
      </div>
    </div>
    <div class="flex flex-wrap gap-2 mb-5">${tabs}</div>
    ${list.length ? `<div class="grid md:grid-cols-2 lg:grid-cols-3 gap-4">${list.map(resumeCard).join('')}</div>` : '<div class="glass rounded-2xl p-10 text-center text-[#6B6860] border border-[#E6E1D6]"><i class="fas fa-folder-open text-3xl mb-3 block text-[#9B886F]"></i>الأرشيف فارغ حالياً — ابدأ بإنشاء أول سيرة ذاتية!</div>'}`;
}
function viewDrafts() { S.view = 'resumes'; S.viewParam = { filter: 'draft' }; renderApp(); }

/* ---------- sample data for template thumbnails ---------- */
const SAMPLE_DATA = {
  personal: {
    nameAr: 'محمد العتيبي', nameEn: 'Mohammed Al-Otaibi',
    titleAr: 'محاسب أول', titleEn: 'Senior Accountant',
    email: 'm.otaibi@email.com', phone: '+966 5X XXX XXXX',
    cityAr: 'الرياض، السعودية', cityEn: 'Riyadh, KSA',
    linkedin: 'linkedin.com/in/motaibi', website: '', nationality: 'سعودي',
    birthdate: '', photo: '', logo: '', signature: ''
  },
  sections: [
    { id: 's1', type: 'summary', visible: true, items: [{ textAr: 'محاسب أول بخبرة 7 سنوات في القطاع المالي السعودي، متخصص في التقارير المالية والامتثال الضريبي وأنظمة ERP، حاصل على شهادة SOCPA.', textEn: 'Senior Accountant with 7 years of experience in the Saudi financial sector, specialized in financial reporting, tax compliance and ERP systems. SOCPA certified.' }] },
    { id: 's2', type: 'experience', visible: true, items: [
      { roleAr: 'محاسب أول', roleEn: 'Senior Accountant', orgAr: 'شركة النخبة القابضة', orgEn: 'Elite Holding Co.', start: '2021', end: '', current: true, descAr: 'قيادة إعداد القوائم المالية الشهرية والربع سنوية وفق معايير IFRS، وخفض زمن الإقفال الشهري بنسبة 30%.', descEn: 'Led monthly and quarterly financial statements per IFRS, reduced monthly closing time by 30%.' },
      { roleAr: 'محاسب', roleEn: 'Accountant', orgAr: 'مجموعة الفيصل', orgEn: 'Al-Faisal Group', start: '2018', end: '2021', current: false, descAr: 'إدارة الحسابات الدائنة والمدينة ومطابقة البنوك لأكثر من 200 حساب.', descEn: 'Managed AP/AR and bank reconciliation for 200+ accounts.' }
    ] },
    { id: 's3', type: 'education', visible: true, items: [{ degreeAr: 'بكالوريوس محاسبة', degreeEn: 'B.Sc. Accounting', schoolAr: 'جامعة الملك سعود', schoolEn: 'King Saud University', year: '2018', gpa: '4.5/5' }] },
    { id: 's4', type: 'skills', visible: true, items: [
      { nameAr: 'التقارير المالية', nameEn: 'Financial Reporting', level: 5 },
      { nameAr: 'SAP ERP', nameEn: 'SAP ERP', level: 4 },
      { nameAr: 'ضريبة القيمة المضافة', nameEn: 'VAT', level: 5 },
      { nameAr: 'Excel متقدم', nameEn: 'Advanced Excel', level: 5 }
    ] },
    { id: 's5', type: 'languages', visible: true, items: [
      { nameAr: 'العربية', nameEn: 'Arabic', levelAr: 'اللغة الأم', levelEn: 'Native', level: 5 },
      { nameAr: 'الإنجليزية', nameEn: 'English', levelAr: 'متقدم', levelEn: 'Advanced', level: 4 }
    ] },
    { id: 's6', type: 'certifications', visible: true, items: [{ nameAr: 'زمالة الهيئة السعودية للمحاسبين SOCPA', nameEn: 'SOCPA Fellowship', orgAr: 'SOCPA', orgEn: 'SOCPA', year: '2020' }] }
  ]
};

/* ---------- templates gallery (100% Full A4 Frame Fit) ---------- */
let _galleryResizeObserver = null;
function fitTemplateGalleryThumbs() {
  document.querySelectorAll('.template-thumb').forEach(thumb => {
    const w = thumb.clientWidth;
    if (w > 0) {
      thumb.style.setProperty('--thumb-scale', (w / 794).toFixed(4));
    }
  });
}

function viewTemplates() {
  const groups = [
    [['ats', 'bw'], 'قوالب ATS الرسمية وأبيض وأسود المعتمدة', 'fa-file-invoice'],
    [['canva', 'color'], 'قوالب احترافية ملوّنة وتصاميم كانفا الحديثة', 'fa-palette']
  ];
  const totalCount = getTemplatesCount();
  let html = `
    <div class="border-b border-[#E6E1D6] pb-4 mb-5">
      <h2 class="text-xl font-black text-[#242722] flex items-center gap-2.5"><i class="fas fa-swatchbook text-[#7D9B76]"></i>معرض قوالب السيرة الذاتية <span class="text-xs text-[#6B6860] font-normal">(${totalCount} قالب جاهز)</span></h2>
      <p class="text-xs text-[#6B6860] mt-1">انقر على أي قالب للبدء الفوري به وتوليد سيرتك الذاتية من البيانات</p>
    </div>
  `;
  groups.forEach(g => {
    const matchGroups = g[0];
    const tpls = Object.entries(TEMPLATE_DEFS).filter(([k, v]) => matchGroups.includes(v.group));
    if (!tpls.length) return;
    html += `<h3 class="font-bold text-sm mb-3.5 mt-6 text-[#242722] flex items-center gap-2"><i class="fas ${g[2]} text-[#9B886F]"></i> ${g[1]} <span class="text-xs text-[#6B6860] font-normal">(${tpls.length})</span></h3>
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">`;
    tpls.forEach(([id, t]) => {
      html += `
      <div class="glass rounded-2xl p-3 card-hover cursor-pointer border border-[#E6E1D6] hover:border-[#7D9B76] transition-all flex flex-col justify-between bg-white" onclick="nav('create_cv', { template: '${id}' })" title="استخدام قالب ${esc(t.name)}">
        <div>
          <div class="template-thumb mb-3 rounded-xl overflow-hidden shadow-sm border border-[#E6E1D6]"><div class="thumb-inner" id="thumb-${id}"></div></div>
          <div class="font-bold text-sm text-center text-[#242722] truncate">${esc(t.name)}</div>
          <div class="text-[11px] text-[#6B6860] text-center truncate">${esc(t.nameEn)}</div>
        </div>
        <button class="btn-ghost !py-1.5 !px-2.5 text-[11.5px] font-bold justify-center text-[#526B4C] !bg-[#7D9B76]/10 !border-[#7D9B76]/30 hover:!bg-[#7D9B76] hover:!text-white w-full mt-2.5"><i class="fas fa-wand-magic-sparkles ml-1"></i>استخدم القالب</button>
      </div>`;
    });
    html += '</div>';
  });
  el('main').innerHTML = html;

  Object.keys(TEMPLATE_DEFS).forEach(id => {
    const box = el('thumb-' + id);
    if (box) {
      const sampleLang = (id === 'ats_merged_bilingual' || id === 'bilingual_2col') ? 'bilingual' : 'ar';
      try { box.innerHTML = renderTemplate(id, SAMPLE_DATA, {}, sampleLang); } catch (e) { box.innerHTML = ''; }
    }
  });

  fitTemplateGalleryThumbs();
  requestAnimationFrame(fitTemplateGalleryThumbs);
  setTimeout(fitTemplateGalleryThumbs, 80);

  if (_galleryResizeObserver) {
    try { _galleryResizeObserver.disconnect(); } catch (_e) {}
  }
  if (typeof ResizeObserver !== 'undefined') {
    _galleryResizeObserver = new ResizeObserver(() => fitTemplateGalleryThumbs());
    document.querySelectorAll('.template-thumb').forEach(th => _galleryResizeObserver.observe(th));
  }
  window.removeEventListener('resize', fitTemplateGalleryThumbs);
  window.addEventListener('resize', fitTemplateGalleryThumbs);
}

/* ---------- new resume flow ---------- */
async function newResumeFlow(clientId, template) {
  let clients = [];
  try { clients = (await api.get('/clients')).data; } catch (e) {}
  const opts = clients.map(c => `<option value="${c.id}" ${clientId == c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  const tplOpts = Object.entries(TEMPLATE_DEFS).map(([k, t]) => `<option value="${k}" ${template === k ? 'selected' : ''}>${esc(t.name)} (${esc(t.nameEn)})</option>`).join('');
  openModal(`
    <h3 class="font-bold text-lg mb-4"><i class="fas fa-file-circle-plus text-indigo-400 ml-2"></i>سيرة ذاتية جديدة</h3>
    <div class="space-y-3 mb-4">
      <div><label class="fld">عنوان السيرة *</label><input id="nr-title" class="input-field" placeholder="مثال: CV محمد - محاسب"></div>
      <div><label class="fld">العميل (اختياري)</label><select id="nr-client" class="input-field"><option value="">— بدون عميل —</option>${opts}</select></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="fld">اللغة</label><select id="nr-lang" class="input-field">
          <option value="ar">عربي</option><option value="en">English</option><option value="bilingual">ثنائي اللغة</option>
        </select></div>
        <div><label class="fld">القالب</label><select id="nr-tpl" class="input-field">${tplOpts}</select></div>
      </div>
    </div>
    <div class="flex gap-3 justify-end">
      <button class="btn-ghost" onclick="closeModal()">إلغاء</button>
      <button class="btn-primary" onclick="createResume()"><i class="fas fa-arrow-left ml-1"></i>إنشاء وفتح المحرر</button>
    </div>`);
  setTimeout(() => el('nr-title') && el('nr-title').focus(), 100);
}
async function createResume() {
  const title = el('nr-title').value.trim() || 'سيرة ذاتية جديدة';
  const body = {
    title,
    language: el('nr-lang').value,
    template: el('nr-tpl').value,
    client_id: el('nr-client').value || null,
    data: JSON.stringify(defaultResumeData()),
    customization: JSON.stringify({})
  };
  try {
    const { data } = await api.post('/resumes', body);
    closeModal(); toast('اتعملت السيرة ✅');
    openBuilder(data.id);
  } catch (e) { toast('حصلت مشكلة', 'err'); }
}

/* ---------- ATS checker ---------- */
async function viewATS() {
  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  let list = [];
  try { list = (await api.get('/resumes')).data; } catch (e) {}
  const opts = list.map(r => `<option value="${r.id}">${esc(r.title)}</option>`).join('');
  el('main').innerHTML = `
    <div class="border-b border-[#E6E1D6] pb-4 mb-5">
      <h2 class="text-xl font-black text-[#242722] flex items-center gap-2.5"><i class="fas fa-magnifying-glass-chart text-[#7D9B76]"></i>فاحص توافق السيرة مع أنظمة ATS</h2>
      <p class="text-xs text-[#6B6860] mt-1">قيّم قوة السيرة الذاتية ونسبة مطابقتها مع الوصف الوظيفي المستهدف</p>
    </div>
    <div class="grid lg:grid-cols-2 gap-5">
      <div class="glass rounded-2xl p-6 border border-[#E6E1D6]">
        <label class="fld">اختر السيرة الذاتية</label>
        <select id="ats-resume" class="input-field mb-4">${opts || '<option value="">لا توجد سير ذاتية محفوظة</option>'}</select>
        <label class="fld">الوصف الوظيفي (اختياري — لحساب نسبة التطابق)</label>
        <textarea id="ats-jd" class="input-field mb-4 !bg-[#FAF8F4] focus:!bg-white" rows="8" placeholder="الصق هنا الوصف الوظيفي للوظيفة المستهدفة..."></textarea>
        <button class="btn-primary w-full justify-center !py-3" onclick="runATSCheck()"><i class="fas fa-bolt ml-2"></i>افحص السيرة الآن</button>
      </div>
      <div id="ats-result" class="glass rounded-2xl p-6 border border-[#E6E1D6] flex items-center justify-center text-[#6B6860]">
        <div class="text-center"><i class="fas fa-chart-pie text-4xl mb-3 block text-[#9B886F]"></i>نتيجة الفحص والتوصيات ستظهر هنا</div>
      </div>
    </div>`;
}
async function runATSCheck() {
  const id = el('ats-resume').value;
  if (!id) return toast('اختار سيرة ذاتية الأول', 'err');
  el('ats-result').innerHTML = '<div class="spinner mx-auto"></div>';
  try {
    const r = (await api.get('/resumes/' + id)).data;
    const data = JSON.parse(r.data || '{}');
    const res = analyzeATS(data, r.language, el('ats-jd').value.trim());
    await api.put('/resumes/' + id, { ats_score: res.score });
    el('ats-result').innerHTML = renderATSResult(res);
  } catch (e) { el('ats-result').innerHTML = '<p class="text-rose-400">حصلت مشكلة في الفحص</p>'; }
}
function renderATSResult(res) {
  const circ = 2 * Math.PI * 52;
  const off = circ - (res.score / 100) * circ;
  const col = scoreColor(res.score);
  const checks = res.checks.map(c => `
    <div class="flex items-center gap-2 py-1.5 text-sm">
      <i class="fas ${c.ok ? 'fa-circle-check text-emerald-400' : 'fa-circle-xmark text-rose-400'}"></i>
      <span class="flex-1">${esc(c.label)}</span>
      <span class="text-xs text-slate-400">${c.got}/${c.weight}</span>
    </div>`).join('');
  const sugg = res.suggestions.map(s => `<li class="flex gap-2 text-sm py-1"><i class="fas fa-lightbulb text-amber-400 mt-1"></i><span>${esc(s)}</span></li>`).join('');
  let jd = '';
  if (res.jdMatch) {
    jd = `<div class="mt-4 pt-4 border-t border-slate-500/10">
      <div class="font-bold mb-2">تطابق الوصف الوظيفي: <span style="color:${scoreColor(res.jdMatch.percent)}">${res.jdMatch.percent}%</span></div>
      ${res.jdMatch.matched.length ? `<div class="text-xs text-slate-400 mb-1">كلمات موجودة:</div><div class="flex flex-wrap gap-1 mb-2">${res.jdMatch.matched.slice(0, 15).map(k => `<span class="tag bg-emerald-500/15 text-emerald-400">${esc(k)}</span>`).join('')}</div>` : ''}
      ${res.jdMatch.missing.length ? `<div class="text-xs text-slate-400 mb-1">كلمات ناقصة (ضيفها):</div><div class="flex flex-wrap gap-1">${res.jdMatch.missing.slice(0, 15).map(k => `<span class="tag bg-rose-500/15 text-rose-400">${esc(k)}</span>`).join('')}</div>` : ''}
    </div>`;
  }
  return `
    <div class="w-full">
      <div class="flex items-center gap-5 mb-4">
        <div class="score-ring relative shrink-0">
          <svg width="120" height="120" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(100,116,139,.2)" stroke-width="10"/>
            <circle cx="60" cy="60" r="52" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round"
              stroke-dasharray="${circ}" stroke-dashoffset="${off}" transform="rotate(-90 60 60)"/>
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center">
            <span class="text-3xl font-bold" style="color:${col}">${res.score}</span>
            <span class="text-[10px] text-slate-400">من 100</span>
          </div>
        </div>
        <div>
          <div class="text-xl font-bold" style="color:${col}">${esc(res.grade)}</div>
          <div class="text-sm text-slate-400">عدد الكلمات: ${res.wordCount}</div>
        </div>
      </div>
      <div class="mb-3">${checks}</div>
      ${sugg ? `<div class="font-bold mb-1 mt-4">اقتراحات التحسين:</div><ul>${sugg}</ul>` : ''}
      ${jd}
    </div>`;
}

async function extractFileText(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt')) return await file.text();
  if (name.endsWith('.pdf')) {
    await loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    const buf = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      text += tc.items.map(it => it.str).join(' ') + '\n';
    }
    return text;
  }
  if (name.endsWith('.docx')) {
    await loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js');
    const buf = await file.arrayBuffer();
    const res = await window.mammoth.extractRawText({ arrayBuffer: buf });
    return res.value;
  }
  if (file.type.startsWith('image/')) {
    await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
    const st = el('cv-file-status') || el('imp-status');
    if (st) st.textContent = 'جاري قراءة الصورة (OCR)... ممكن ياخد دقيقة';
    const res = await window.Tesseract.recognize(file, 'ara+eng');
    return res.data.text;
  }
  throw new Error('نوع ملف غير مدعوم');
}

/* ---------- import modal helper ---------- */
function importResumeModal() {
  openModal(`
    <h3 class="font-bold text-lg mb-4"><i class="fas fa-file-import text-sky-400 ml-2"></i>استيراد CV قديم</h3>
    <p class="text-sm text-slate-400 mb-3">الصق النص أو ارفع ملف، وهننقله لصفحة إنشاء السيرة الذاتية.</p>
    <textarea id="imp-text" class="input-field mb-3" rows="7" placeholder="الصق نص الـ CV هنا..."></textarea>
    <input id="imp-file" type="file" class="input-field mb-2" accept=".pdf,.docx,.txt,image/*" onchange="handleImportFile(this)">
    <div id="imp-status" class="text-xs text-slate-400 mb-4"></div>
    <div class="flex gap-3 justify-end">
      <button class="btn-ghost" onclick="closeModal()">إلغاء</button>
      <button class="btn-primary" onclick="doImport()"><i class="fas fa-arrow-left ml-1"></i>كمّل في إنشاء السيرة</button>
    </div>`, true);
}
async function handleImportFile(input) {
  const file = input.files[0];
  if (!file) return;
  el('imp-status').textContent = 'جاري استخراج النص...';
  try {
    const text = await extractFileText(file);
    el('imp-text').value = text;
    el('imp-status').textContent = '✅ تم استخراج ' + text.length + ' حرف';
  } catch (e) { el('imp-status').textContent = '❌ ' + (e.message || 'فشل'); }
}
function doImport() {
  const text = el('imp-text').value.trim();
  if (!text) return toast('مفيش نص للاستيراد', 'err');
  closeModal();
  nav('create_cv', { importedText: text });
}

/* ---------- cover letters ---------- */
async function viewCovers() {
  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  let covers = [];
  try { covers = (await api.get('/cover-letters')).data; } catch (e) {}
  window._covers = covers;
  const cards = covers.map(c => `
    <div class="glass rounded-2xl p-4 card-hover cursor-pointer" onclick="openCover(${c.id})">
      <div class="font-bold mb-1 truncate"><i class="fas fa-envelope-open-text text-pink-400 ml-1"></i> ${esc(c.title)}</div>
      <div class="text-xs text-slate-400 mb-2">${fmtDate(c.created_at)} ${langBadge(c.language)}</div>
      <p class="text-sm text-slate-400 line-clamp-3">${esc((c.content || '').slice(0, 180))}...</p>
    </div>`).join('');
  el('main').innerHTML = `
    <div class="flex items-center gap-3 mb-4">
      <h2 class="text-xl font-bold"><i class="fas fa-envelope-open-text text-pink-400 ml-2"></i>خطابات التقديم <span class="text-sm text-slate-400">(${covers.length})</span></h2>
      <button class="btn-primary !py-2 mr-auto" onclick="newCoverModal()"><i class="fas fa-plus ml-1"></i>خطاب جديد</button>
    </div>
    ${covers.length ? `<div class="grid md:grid-cols-2 lg:grid-cols-3 gap-3">${cards}</div>` : '<div class="glass rounded-2xl p-10 text-center text-slate-400"><i class="fas fa-envelope text-3xl mb-3 block"></i>مفيش خطابات لسه</div>'}`;
}
function newCoverModal() {
  openModal(`
    <h3 class="font-bold text-lg mb-4"><i class="fas fa-envelope-open-text text-pink-400 ml-2"></i>خطاب تقديم جديد</h3>
    <div class="space-y-3 mb-4">
      <div><label class="fld">اسم المتقدم *</label><input id="cv-name" class="input-field"></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="fld">الوظيفة *</label><input id="cv-job" class="input-field"></div>
        <div><label class="fld">الشركة</label><input id="cv-company" class="input-field"></div>
      </div>
      <div><label class="fld">نقاط قوة / خبرات مختصرة</label><textarea id="cv-points" class="input-field" rows="3"></textarea></div>
      <div><label class="fld">اللغة</label><select id="cv-lang" class="input-field"><option value="ar">عربي</option><option value="en">English</option></select></div>
    </div>
    <div class="flex gap-3 justify-end">
      <button class="btn-ghost" onclick="closeModal()">إلغاء</button>
      <button class="btn-primary" id="cv-gen" onclick="genCover()"><i class="fas fa-wand-magic-sparkles ml-1"></i>ولّد بالـ AI</button>
    </div>`, true);
}
async function genCover() {
  const name = el('cv-name').value.trim(), job = el('cv-job').value.trim();
  if (!name || !job) return toast('الاسم والوظيفة مطلوبين', 'err');
  const company = el('cv-company').value.trim(), points = el('cv-points').value.trim(), lang = el('cv-lang').value;
  const btn = el('cv-gen');
  btn.disabled = true; btn.innerHTML = '<div class="spinner !w-4 !h-4 !border-2 inline-block ml-1"></div> جاري...';
  const prompt = lang === 'ar'
    ? `اكتب خطاب تقديم (Cover Letter) احترافي بالعربية الفصحى من 3-4 فقرات للمتقدم "${name}" لوظيفة "${job}"${company ? ' في شركة "' + company + '"' : ''}.${points ? '\nنقاط القوة: ' + points : ''}\nالخطاب رسمي مقنع ومناسب لسوق العمل السعودي. أرجع نص الخطاب فقط بدون أي شرح.`
    : `Write a professional cover letter (3-4 paragraphs) in English for "${name}" applying for "${job}"${company ? ' at "' + company + '"' : ''}.${points ? '\nKey strengths: ' + points : ''}\nFormal, persuasive, suited to the Saudi job market. Return only the letter text.`;
  try {
    const { data } = await api.post('/ai/generate', { prompt, task: 'cover_letter' });
    const saved = (await api.post('/cover-letters', {
      title: job + ' — ' + name, content: data.text.trim(), language: lang
    })).data;
    closeModal(); toast('الخطاب اتولّد ✅');
    await viewCovers();
    openCover(saved.id);
  } catch (e) {
    const msg = (e.response && e.response.data && e.response.data.error) || 'فشل التوليد';
    toast(msg, 'err');
    btn.disabled = false; btn.innerHTML = '<i class="fas fa-wand-magic-sparkles ml-1"></i>ولّد بالـ AI';
  }
}
function openCover(id) {
  const c = (window._covers || []).find(x => x.id === id);
  if (!c) return;
  openModal(`
    <h3 class="font-bold text-lg mb-3"><i class="fas fa-envelope-open-text text-pink-400 ml-2"></i>${esc(c.title)}</h3>
    <textarea id="cover-content" class="input-field mb-4" rows="14" style="line-height:1.8">${esc(c.content)}</textarea>
    <div class="flex flex-wrap gap-2 justify-end">
      <button class="btn-ghost" onclick="navigator.clipboard.writeText(el('cover-content').value); toast('اتنسخ ✅')"><i class="fas fa-copy ml-1"></i>نسخ</button>
      <button class="btn-ghost" onclick="downloadText('${esc(c.title).replace(/'/g, '')}.txt', el('cover-content').value)"><i class="fas fa-download ml-1"></i>TXT</button>
      <button class="btn-danger" onclick="confirmDialog('حذف الخطاب؟', async()=>{await api.delete('/cover-letters/${c.id}'); toast('اتحذف'); viewCovers();})"><i class="fas fa-trash"></i></button>
      <button class="btn-primary" onclick="saveCover(${c.id})"><i class="fas fa-save ml-1"></i>حفظ</button>
    </div>`, true);
}
async function saveCover(id) {
  try {
    await api.put('/cover-letters/' + id, { content: el('cover-content').value });
    closeModal(); toast('اتحفظ ✅'); viewCovers();
  } catch (e) { toast('مشكلة في الحفظ', 'err'); }
}

/* ---------- export center ---------- */
async function viewExport() {
  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  let list = [];
  try { list = (await api.get('/resumes')).data; } catch (e) {}
  window._expList = list;
  const rows = list.map(r => `
    <div class="glass rounded-2xl p-4">
      <div class="flex flex-wrap items-center gap-3">
        <div class="flex-1 min-w-0">
          <div class="font-bold truncate">${esc(r.title)}</div>
          <div class="flex gap-1.5 mt-1">${langBadge(r.language)} ${statusBadge(r.status)}
            ${r.client_name ? `<span class="tag bg-sky-500/15 text-sky-400">${esc(r.client_name)}</span>` : ''}</div>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button class="btn-ghost !py-1.5 !px-3 !text-xs" onclick="window.open('/cv/${r.public_slug}','_blank')" title="افتح واطبع PDF"><i class="fas fa-file-pdf text-rose-400 ml-1"></i>PDF</button>
          <button class="btn-ghost !py-1.5 !px-3 !text-xs" onclick="exportDocx(${r.id})"><i class="fas fa-file-word text-sky-400 ml-1"></i>DOCX</button>
          <button class="btn-ghost !py-1.5 !px-3 !text-xs" onclick="exportJson(${r.id})"><i class="fas fa-code text-amber-400 ml-1"></i>JSON</button>
          <button class="btn-ghost !py-1.5 !px-3 !text-xs" onclick="exportTxt(${r.id})"><i class="fas fa-file-lines text-slate-400 ml-1"></i>TXT</button>
          <button class="btn-ghost !py-1.5 !px-3 !text-xs" onclick="navigator.clipboard.writeText(location.origin+'/cv/${r.public_slug}'); toast('الرابط اتنسخ ✅')"><i class="fas fa-link text-emerald-400 ml-1"></i>رابط</button>
        </div>
      </div>
    </div>`).join('');
  el('main').innerHTML = `
    <h2 class="text-xl font-bold mb-4"><i class="fas fa-file-export text-amber-400 ml-2"></i>مركز التصدير</h2>
    <p class="text-sm text-slate-400 mb-4">للـ PDF: افتح الرابط العام واستخدم زرار الطباعة (حفظ كـ PDF بجودة كاملة A4).</p>
    ${list.length ? `<div class="space-y-3">${rows}</div>` : '<div class="glass rounded-2xl p-10 text-center text-slate-400">مفيش سير ذاتية للتصدير</div>'}`;
}
async function exportJson(id) {
  try {
    const r = (await api.get('/resumes/' + id)).data;
    downloadText((r.title || 'resume') + '.json', JSON.stringify({ title: r.title, language: r.language, template: r.template, data: JSON.parse(r.data || '{}'), customization: JSON.parse(r.customization || '{}') }, null, 2), 'application/json');
    toast('JSON اتنزّل ✅');
  } catch (e) { toast('مشكلة في التصدير', 'err'); }
}
async function exportTxt(id) {
  try {
    const r = (await api.get('/resumes/' + id)).data;
    const data = JSON.parse(r.data || '{}');
    downloadText((r.title || 'resume') + '.txt', atsExtractText(data), 'text/plain;charset=utf-8');
    toast('TXT اتنزّل ✅');
  } catch (e) { toast('مشكلة في التصدير', 'err'); }
}
async function exportDocx(id) {
  try {
    const r = (await api.get('/resumes/' + id)).data;
    let data = JSON.parse(r.data || '{}');
    if (typeof repairBilingualResume === 'function') data = repairBilingualResume(data);
    const cust = JSON.parse(r.customization || '{}');
    const html = renderTemplate(safeResolveTpl(r.template), data, cust, r.language);
    const chosenDocFont = (r.language === 'en' ? cust.fontEn : cust.fontAr) || (r.language === 'en' ? 'Times New Roman' : 'Cairo');
    const doc = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head><meta charset="utf-8"><title>${esc(r.title)}</title>
<style>body{font-family:'${esc(chosenDocFont)}',serif,sans-serif;direction:${r.language === 'en' ? 'ltr' : 'rtl'}}</style></head>
<body>${html}</body></html>`;
    const blob = new Blob(['\ufeff' + doc], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (r.title || 'resume') + '.doc';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('DOCX اتنزّل ✅');
  } catch (e) { toast('مشكلة في التصدير', 'err'); }
}

/* ---------- activity log ---------- */
function renderActivityRow(a) {
  const isSuper = !a.user_name || a.user_name.includes('Super') || a.user_name.includes('إيهاب');
  const uName = a.user_name || (a.details?.includes('إيهاب') ? 'إيهاب شحيطير (Super Admin)' : (a.details?.includes('يزن') ? 'يزن سمير' : 'إيهاب شحيطير (Super Admin)'));
  const uRole = a.user_role || (isSuper ? 'المالك والمدير الرئيسي' : 'مختص سير ذاتية معتمد');
  
  let actionIcon = 'fa-bolt text-amber-400';
  let actionBg = 'bg-amber-500/10 border-amber-500/20';
  if (a.action?.includes('create')) { actionIcon = 'fa-circle-plus text-emerald-400'; actionBg = 'bg-emerald-500/10 border-emerald-500/20'; }
  else if (a.action?.includes('ai') || a.action === 'ai_generate') { actionIcon = 'fa-wand-magic-sparkles text-purple-400'; actionBg = 'bg-purple-500/10 border-purple-500/20'; }
  else if (a.action?.includes('login')) { actionIcon = 'fa-right-to-bracket text-sky-400'; actionBg = 'bg-sky-500/10 border-sky-500/20'; }
  else if (a.action?.includes('delete')) { actionIcon = 'fa-trash text-rose-400'; actionBg = 'bg-rose-500/10 border-rose-500/20'; }
  else if (a.action?.includes('update')) { actionIcon = 'fa-pen text-indigo-400'; actionBg = 'bg-indigo-500/10 border-indigo-500/20'; }
  else if (a.action?.includes('duplicate')) { actionIcon = 'fa-copy text-teal-400'; actionBg = 'bg-teal-500/10 border-teal-500/20'; }

  return `
    <div class="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E6E1D6] bg-[#FAF8F4] hover:bg-white transition text-xs">
      <div class="flex items-center gap-3 min-w-0 flex-1">
        <div class="w-9 h-9 rounded-xl flex items-center justify-center border ${actionBg} shrink-0 text-sm">
          <i class="fas ${actionIcon}"></i>
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 flex-wrap mb-1">
            <span class="font-bold px-2 py-0.5 rounded-lg text-[11px] ${isSuper ? 'bg-[#9B886F]/15 text-[#7A6850] border border-[#9B886F]/30' : 'bg-[#7D9B76]/15 text-[#526B4C] border border-[#7D9B76]/30'}">
              <i class="fas ${isSuper ? 'fa-crown text-[10px]' : 'fa-user-tie text-[10px]'} ml-1"></i>${esc(uName)}
            </span>
            <span class="text-[#242722] font-semibold">${esc(a.details || a.action)}</span>
          </div>
          <div class="text-[11px] text-[#6B6860] flex items-center gap-2">
            <span class="text-[#6B6860]">${esc(uRole)}</span>
            ${a.entity ? `<span>• الكيان: ${esc(a.entity)} ${a.entity_id ? '#' + a.entity_id : ''}</span>` : ''}
          </div>
        </div>
      </div>
      <div class="text-right shrink-0">
        <span class="text-[#6B6860] font-mono text-[11px] block">${fmtDate(a.created_at)}</span>
      </div>
    </div>
  `;
}

async function viewActivity() {
  if (!isSuperAdmin()) { renderAccessDenied(); return; }
  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  let acts = [];
  const specialists = ensureSpecialistsList();
  try { acts = (await api.get('/activity')).data; } catch (e) {}

  window._allActivityList = acts;
  window.filterActivityPage = function(spName, actType) {
    let filtered = window._allActivityList || [];
    if (spName && spName !== 'all') {
      filtered = filtered.filter(a => {
        const u = a.user_name || (a.details?.includes('إيهاب') ? 'إيهاب شحيطير (Super Admin)' : (a.details?.includes('يزن') ? 'يزن سمير' : 'إيهاب شحيطير (Super Admin)'));
        return u === spName || (spName.includes('إيهاب') && u.includes('إيهاب'));
      });
    }
    if (actType && actType !== 'all') {
      filtered = filtered.filter(a => a.action?.includes(actType));
    }
    const container = el('activity-items-wrap');
    if (container) {
      container.innerHTML = filtered.length ? filtered.map(renderActivityRow).join('') : '<p class="text-slate-400 text-sm py-8 text-center">لا توجد أنشطة مطابقة لهذا الفلتر</p>';
    }
  };

  const spOptions = specialists.map(sp => {
    const cnt = acts.filter(a => {
      const u = a.user_name || (a.details?.includes('إيهاب') ? 'إيهاب شحيطير (Super Admin)' : (a.details?.includes('يزن') ? 'يزن سمير' : 'إيهاب شحيطير (Super Admin)'));
      return u === sp.name || (sp.id === 1 && u.includes('إيهاب'));
    }).length;
    return `<option value="${esc(sp.name)}">${esc(sp.name)} (${cnt})</option>`;
  }).join('');

  el('main').innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div>
        <h2 class="text-xl font-bold"><i class="fas fa-clock-rotate-left text-sky-400 ml-2"></i>سجل نشاط وتفاعل المختصين والأمان <span class="text-sm text-slate-400">(${acts.length})</span></h2>
        <p class="text-xs text-slate-400 mt-1">مراقبة دقيقة لكل عملية إنشاء سيرة ذاتية، تعديل، أو توليد بالذكاء الاصطناعي مع اسم المختص والوقت.</p>
      </div>
    </div>

    <div class="glass rounded-2xl p-4 mb-4 border border-slate-700/60 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-3">
        <div class="flex items-center gap-1.5">
          <span class="text-xs text-slate-400"><i class="fas fa-user-tie text-indigo-400 ml-1"></i>المختص:</span>
          <select id="act-sp-sel" class="input-field !py-1.5 !px-3 text-xs w-auto" onchange="filterActivityPage(this.value, el('act-type-sel').value)">
            <option value="all">جميع المختصين (${acts.length})</option>
            ${spOptions}
          </select>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="text-xs text-slate-400"><i class="fas fa-filter text-amber-400 ml-1"></i>نوع النشاط:</span>
          <select id="act-type-sel" class="input-field !py-1.5 !px-3 text-xs w-auto" onchange="filterActivityPage(el('act-sp-sel').value, this.value)">
            <option value="all">جميع العمليات</option>
            <option value="create">إنشاء سيرة / عميل</option>
            <option value="ai">توليد الذكاء الاصطناعي</option>
            <option value="update">تعديل وحفظ</option>
            <option value="login">تسجيل الدخول</option>
            <option value="delete">حذف</option>
          </select>
        </div>
      </div>
      <div class="text-xs text-slate-400">
        إجمالي الأنشطة: <b class="text-amber-300">${acts.length}</b> سجل
      </div>
    </div>

    <div class="glass rounded-2xl p-4">
      <div id="activity-items-wrap" class="space-y-2.5">
        ${acts.length ? acts.map(renderActivityRow).join('') : '<p class="text-slate-400 text-sm py-6 text-center">مفيش نشاط لسه</p>'}
      </div>
    </div>`;
}

/* ---------- AI history ---------- */
async function viewAIHistory() {
  if (!isSuperAdmin()) { renderAccessDenied(); return; }
  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  let hist = [];
  try { hist = (await api.get('/ai-history')).data; } catch (e) {}
  const rows = hist.map(x => `
    <div class="glass rounded-2xl p-4">
      <div class="flex items-center gap-2 mb-2">
        <span class="tag bg-violet-500/15 text-violet-400"><i class="fas fa-robot ml-1"></i>${esc(x.provider)}</span>
        <span class="tag bg-slate-500/10 text-slate-400">${esc(x.task || 'general')}</span>
        <span class="text-xs text-slate-400 mr-auto">${fmtDate(x.created_at)}</span>
      </div>
      <div class="text-xs text-slate-400 mb-1">الطلب:</div>
      <p class="text-sm mb-2 line-clamp-2">${esc((x.prompt || '').slice(0, 200))}</p>
      <div class="text-xs text-slate-400 mb-1">الرد:</div>
      <p class="text-sm text-slate-400 line-clamp-3">${esc((x.response || '').slice(0, 300))}</p>
    </div>`).join('');
  el('main').innerHTML = `
    <h2 class="text-xl font-bold mb-4"><i class="fas fa-robot text-violet-400 ml-2"></i>سجل استدعاءات الذكاء الاصطناعي <span class="text-sm text-slate-400">(${hist.length})</span></h2>
    ${hist.length ? `<div class="grid md:grid-cols-2 gap-3">${rows}</div>` : '<div class="glass rounded-2xl p-10 text-center text-slate-400"><i class="fas fa-robot text-3xl mb-3 block"></i>مفيش استدعاءات لسه</div>'}`;
}

/* ---------- settings ---------- */
async function viewSettings() {
  if (!isSuperAdmin()) { renderAccessDenied(); return; }
  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  let st = {};
  try { st = (await api.get('/settings')).data; } catch (e) {}
  el('main').innerHTML = `
    <h2 class="text-xl font-bold mb-4"><i class="fas fa-gear text-slate-400 ml-2"></i>إعدادات النظام والأمان</h2>
    <div class="grid lg:grid-cols-2 gap-4">
      <div class="glass rounded-2xl p-5">
        <h3 class="font-bold mb-3"><i class="fas fa-robot text-violet-400 ml-1"></i> مزوّد الذكاء الاصطناعي</h3>
        <p class="text-xs text-slate-400 mb-4">يتم استخدام المحرك الذكي الداخلي كـ مجاني ومستقر 100%، أو ربط الذكاء الاصطناعي السحابي.</p>
        <div class="space-y-3">
          <div><label class="fld">المزوّد الافتراضي</label>
            <select id="set-provider" class="input-field">
              <option value="smart" ${st.ai_provider === 'smart' || !st.ai_provider ? 'selected' : ''}>المحرك الذكي الداخلي ⚡ (تلقائي بدون أخطاء API)</option>
              <option value="deepseek" ${st.ai_provider === 'deepseek' ? 'selected' : ''}>DeepSeek API (السحابي)</option>
              <option value="gemini" ${st.ai_provider === 'gemini' ? 'selected' : ''}>Gemini API (السحابي)</option>
            </select>
            <p class="text-xs text-emerald-400 mt-2"><i class="fas fa-shield-check ml-1"></i> مفاتيح API تدار بأمان تام عبر متغيرات البيئة في الخادم (Environment Variables) لحماية حسابك ورصيدك من أي تسريب.</p>
          </div>
        </div>
        <div class="flex gap-2 mt-4">
          <button class="btn-primary flex-1" onclick="saveSettings()"><i class="fas fa-save ml-1"></i>حفظ الإعدادات</button>
          <button class="btn-ghost" onclick="testAIApi()"><i class="fas fa-vial text-sky-400 ml-1"></i>فحص الاتصال</button>
        </div>
        <div id="ai-test-result" class="text-xs text-slate-400 mt-3"></div>
      </div>
      <div class="glass rounded-2xl p-5">
        <h3 class="font-bold mb-3"><i class="fas fa-shield-halved text-emerald-400 ml-1"></i> حالة الأمان والحماية</h3>
        <div class="space-y-2 text-sm text-slate-300">
          <p><i class="fas fa-check-circle text-emerald-400 ml-1"></i> الجلسات محمية بـ HttpOnly & Secure Cookies</p>
          <p><i class="fas fa-check-circle text-emerald-400 ml-1"></i> تجزئة كلمات المرور عبر خوارزميات PBKDF2 المشفرة</p>
          <p><i class="fas fa-check-circle text-emerald-400 ml-1"></i> رؤوس الحماية مفعلة (CSP, X-Content-Type, X-Frame-Options)</p>
          <p><i class="fas fa-check-circle text-emerald-400 ml-1"></i> جدار حماية لمنع هجمات التخمين (Rate Limiting)</p>
        </div>
      </div>
    </div>`;
}

async function saveSettings() {
  const body = {
    ai_provider: el('set-provider').value
  };
  try { await api.put('/settings', body); toast('تم حفظ الإعدادات بنجاح ✅'); viewSettings(); }
  catch (e) { toast('مشكلة في الحفظ', 'err'); }
}

async function testAIApi() {
  const res = el('ai-test-result');
  if (!res) return;
  res.innerHTML = '<div class="spinner !w-4 !h-4 !border-2 inline-block ml-1"></div> جاري فحص الاتصال والتوليد...';
  try {
    const { data } = await api.post('/ai/generate', { prompt: 'اختبار الاتصال لوظيفة: "مطور برمجيات"', task: 'full_resume' });
    res.innerHTML = '<span class="text-emerald-400"><i class="fas fa-circle-check ml-1"></i> الاتصال والتوليد شغال 100%! (' + esc(data.provider) + ')</span>';
  } catch (e) {
    res.innerHTML = '<span class="text-rose-400"><i class="fas fa-circle-xmark ml-1"></i> ' + esc(e.message || 'فشل الفحص') + '</span>';
  }
}

/* ---------- Team & Specialists Management (Admin Control Center) ---------- */
async function viewTeam() {
  if (!isSuperAdmin()) { renderAccessDenied(); return; }
  el('main').innerHTML = '<div class="spinner mx-auto mt-20"></div>';
  
  try {
    const spsLocal = ensureSpecialistsList();
    let specialists = [];
    let activity = [];
    let resumes = [];
    let aiHistory = [];

    try {
      const r = await api.get('/specialists');
      specialists = Array.isArray(r.data) ? r.data : (r.data?.results || []);
    } catch (e) {}

    try {
      const r = await api.get('/activity');
      activity = Array.isArray(r.data) ? r.data : (r.data?.results || []);
    } catch (e) {}

    try {
      const r = await api.get('/resumes');
      resumes = Array.isArray(r.data) ? r.data : (r.data?.results || []);
    } catch (e) {}

    try {
      const r = await api.get('/ai-history');
      aiHistory = Array.isArray(r.data) ? r.data : (r.data?.results || []);
    } catch (e) {}

    if (!Array.isArray(specialists) || specialists.length < 3) {
      specialists = Array.isArray(specialists) && specialists.length > 0 ? specialists : spsLocal;
    }
    if (!Array.isArray(activity) || activity.length === 0) {
      activity = getLocal(CLIENT_STORAGE_KEYS.activity, []);
    }
    if (!Array.isArray(resumes) || resumes.length === 0) {
      resumes = getLocal(CLIENT_STORAGE_KEYS.resumes, []);
    }
    if (!Array.isArray(aiHistory)) {
      aiHistory = getLocal(CLIENT_STORAGE_KEYS.aiHistory, []);
    }

    // Calculate live dynamic metrics for each specialist accurately
    specialists.forEach(sp => {
      const spKeywords = [sp.name, sp.access_key, sp.email].filter(Boolean).map(k => String(k).toLowerCase());
      const isSpMatch = (str) => {
        if (!str) return false;
        const s = String(str).toLowerCase();
        return spKeywords.some(k => s === k || s.includes(k));
      };

      sp.resumesCount = resumes.filter(r => {
        const creator = String(r.created_by || r.specialist_name || '');
        if (isSpMatch(creator)) return true;
        if (sp.id === 1 && (!creator || creator.includes('إيهاب') || creator === '1')) return true;
        return false;
      }).length;

      sp.aiCallsCount = activity.filter(a => {
        const actionStr = String(a.action || '');
        const isAI = actionStr.includes('ai') || actionStr === 'ai_generate' || String(a.entity || '') === 'ai';
        if (!isAI) return false;
        const user = String(a.user_name || '');
        const details = String(a.details || '');
        if (isSpMatch(user) || isSpMatch(details)) return true;
        if (sp.id === 1 && (!user || user.includes('إيهاب')) && !details.includes('يزن') && !details.includes('شهاب') && !details.includes('غانم') && !details.includes('نصر')) return true;
        return false;
      }).length + (Array.isArray(aiHistory) ? aiHistory.filter(h => isSpMatch(h.user_name) || isSpMatch(h.prompt)).length : 0);

      sp.totalActions = activity.filter(a => {
        const user = String(a.user_name || '');
        const details = String(a.details || '');
        if (isSpMatch(user) || isSpMatch(details)) return true;
        if (sp.id === 1 && (!user || user.includes('إيهاب')) && !details.includes('يزن') && !details.includes('شهاب') && !details.includes('غانم') && !details.includes('نصر')) return true;
        return false;
      }).length;
    });

    const canManage = isSuperAdmin();

    const totalTeamResumes = resumes.length;
    const totalTeamAICalls = activity.filter(a => String(a.action || '').includes('ai') || a.action === 'ai_generate').length + (Array.isArray(aiHistory) ? aiHistory.length : 0);

    const rows = specialists.map((sp, idx) => {
      const accessKey = sp.access_key || (sp.id === 1 ? 'EHAB-ATS-2025' : (spsLocal.find(l => l.id === sp.id || l.name === sp.name)?.access_key || ('sp_' + (sp.name || 'user').toLowerCase().replace(/\s+/g, '_') + '_2026')));
      const directUrl = (window.location.origin || '') + '/?key=' + accessKey;
      const isAct = sp.status === 'active';
      const isAdmin = sp.id === 1 || String(sp.role || '').includes('Admin') || String(sp.role || '').includes('المدير الرئيسي') || String(sp.name || '').includes('إيهاب');
      const waText = encodeURIComponent(`مرحباً أستاذ ${sp.name}،\nإليك رابط دخولك المباشر لمنصة السير الذاتية ATS Resume Builder:\n${directUrl}\nالمفتاح السري الخاص بك: ${accessKey}\nيمكنك الآن الدخول وإنشاء وتنزيل السير الذاتية بالذكاء الاصطناعي.`);
      const waUrl = `https://api.whatsapp.com/send?text=${waText}`;

      return `
        <div class="glass rounded-2xl p-5 border border-[#E6E1D6] flex flex-col justify-between transition-all duration-200 hover:border-[#9B886F]">
          <div>
            <!-- Card Header: Avatar & Name & Role -->
            <div class="flex items-center gap-3 mb-3">
              <div class="w-12 h-12 rounded-2xl ${isAdmin ? 'bg-[#9B886F]' : 'bg-[#7D9B76]'} flex items-center justify-center text-white font-bold text-lg shadow-sm shrink-0">
                <i class="fas ${isAdmin ? 'fa-crown' : 'fa-user-tie'}"></i>
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="font-bold text-sm text-[#242722] truncate">${esc(sp.name)}</span>
                  ${isAdmin ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#9B886F]/15 text-[#7A6850] border border-[#9B886F]/30"><i class="fas fa-crown ml-1"></i>المالك والمدير</span>' : '<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#7D9B76]/15 text-[#526B4C] border border-[#7D9B76]/25">مختص معتمد</span>'}
                </div>
                <div class="text-[11px] text-[#6B6860] truncate mt-0.5">${esc(sp.email || (isAdmin ? 'ehab@ehabats.com' : 'specialist@ehabats.com'))}</div>
              </div>
            </div>

            <!-- Stats Grid (3 Columns) -->
            <div class="grid grid-cols-3 gap-2 bg-[#FAF8F4] p-2.5 rounded-xl text-center mb-3 border border-[#E6E1D6]">
              <div>
                <div class="text-[10px] text-[#6B6860] font-semibold">السير الذاتية</div>
                <div class="text-sm font-black text-[#7D9B76] mt-0.5"><i class="fas fa-file-lines text-[11px] ml-1"></i>${sp.resumesCount}</div>
              </div>
              <div class="border-x border-[#E6E1D6]">
                <div class="text-[10px] text-[#6B6860] font-semibold">توليد AI</div>
                <div class="text-sm font-black text-[#9B886F] mt-0.5"><i class="fas fa-wand-magic-sparkles text-[11px] ml-1"></i>${sp.aiCallsCount}</div>
              </div>
              <div>
                <div class="text-[10px] text-[#6B6860] font-semibold">إجمالي النشاط</div>
                <div class="text-sm font-black text-[#242722] mt-0.5"><i class="fas fa-bolt text-[11px] ml-1"></i>${sp.totalActions}</div>
              </div>
            </div>

            <!-- Access Credentials Box -->
            <div class="bg-[#FAF8F4] p-3 rounded-xl text-xs space-y-1.5 mb-3 border border-[#E6E1D6] font-mono">
              <div class="flex items-center justify-between">
                <span class="text-[#6B6860] text-[11px]">مفتاح الدخول: <b class="text-[#242722] font-bold select-all">${esc(accessKey)}</b></span>
                <span class="px-2 py-0.5 rounded text-[10px] font-sans font-bold ${isAdmin ? 'bg-[#9B886F]/15 text-[#7A6850]' : 'bg-[#7D9B76]/15 text-[#526B4C]'}"><i class="fas fa-shield-halved ml-1"></i>${isAdmin ? 'Super Admin' : 'مختص مصرح'}</span>
              </div>
              <div class="text-[#6B6860] text-[11px] truncate flex items-center justify-between">
                <span class="truncate">الرابط: <span class="text-[#526B4C] select-all">${esc(directUrl)}</span></span>
              </div>
            </div>

            <div class="flex items-center justify-between text-xs text-slate-400 mb-3 border-t border-slate-700/40 pt-2">
              <span>آخر نشاط: <b class="text-slate-300">${fmtDate(sp.last_active)}</b></span>
              <span>الحالة: <b class="${isAct ? 'text-emerald-400' : 'text-rose-400'}">${isAct ? 'مفعل' : 'معطل'}</b></span>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="space-y-2 pt-2 border-t border-slate-700/50">
            <div class="flex gap-1.5">
              <button class="btn-primary flex-1 !py-1.5 !text-xs !bg-gradient-to-r !from-sky-600 !to-indigo-600 font-bold" onclick="navigator.clipboard.writeText('${directUrl}'); toast('تم نسخ رابط الدخول المباشر بنجاح ✅')"><i class="fas fa-copy ml-1"></i>نسخ الرابط</button>
              <a href="${waUrl}" target="_blank" class="btn-ghost !py-1.5 !px-3 text-xs text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/30 flex items-center gap-1 font-bold" title="إرسال بيانات الدخول عبر واتساب"><i class="fa-brands fa-whatsapp text-sm"></i>واتساب</a>
            </div>

            ${canManage && !isAdmin ? `
            <div class="flex gap-1.5 text-xs">
              <button class="btn-ghost flex-1 !py-1 text-slate-300 hover:bg-slate-700/50" onclick="editSpecialistModal(${sp.id})" title="تعديل اسم وبيانات المختص"><i class="fas fa-pen ml-1 text-sky-400"></i>تعديل</button>
              <button class="btn-ghost flex-1 !py-1 ${isAct ? 'text-amber-400 hover:bg-amber-500/10' : 'text-emerald-400 hover:bg-emerald-500/10'}" onclick="toggleSpecialistStatus(${sp.id}, '${isAct ? 'inactive' : 'active'}')"><i class="fas ${isAct ? 'fa-ban' : 'fa-check'} ml-1"></i>${isAct ? 'تجميد' : 'تفعيل'}</button>
              <button class="btn-ghost !py-1 text-rose-400 hover:!bg-rose-500/20 border border-rose-500/30" onclick="delSpecialist(${sp.id})" title="حذف وإزالة المختص نهائياً من الموقع"><i class="fas fa-trash ml-1"></i>إزالة</button>
            </div>` : ''}
          </div>
        </div>
      `;
    }).join('');

  window._teamActivityList = activity;
  window.filterTeamActivityList = function(spName) {
    let filtered = window._teamActivityList || [];
    if (spName && spName !== 'all') {
      filtered = filtered.filter(a => {
        const detailsStr = String(a.details || '');
        const u = a.user_name || (detailsStr.includes('إيهاب') ? 'إيهاب شحيطير (Super Admin)' : (detailsStr.includes('يزن') ? 'يزن سمير' : 'إيهاب شحيطير (Super Admin)'));
        return u === spName || (String(spName).includes('إيهاب') && String(u).includes('إيهاب'));
      });
    }
    const container = el('team-act-rows-wrap');
    if (container) {
      container.innerHTML = filtered.length ? filtered.slice(0, 30).map(renderActivityRow).join('') : '<p class="text-slate-400 text-xs py-6 text-center">لا توجد نشاطات لهذا المختص حتى الآن</p>';
    }
  };

  const spFilterButtons = [
    `<button class="tag cursor-pointer bg-indigo-500 text-white font-bold" onclick="filterTeamActivityList('all'); document.querySelectorAll('.sp-flt-btn').forEach(b=>b.classList.replace('bg-indigo-500','bg-slate-500/10')); this.classList.add('bg-indigo-500');">الكل (${activity.length})</button>`
  ].concat(specialists.map(sp => {
    return `<button class="tag sp-flt-btn cursor-pointer bg-slate-500/10 text-slate-300 hover:bg-slate-500/20" onclick="filterTeamActivityList('${esc(sp.name)}'); document.querySelectorAll('.sp-flt-btn').forEach(b=>b.classList.replace('bg-indigo-500','bg-slate-500/10')); this.classList.replace('bg-slate-500/10','bg-indigo-500');">${esc(sp.name)} (${sp.totalActions})</button>`;
  })).join('');

  el('main').innerHTML = `
    <div class="flex flex-wrap items-center gap-3 mb-6">
      <div>
        <h2 class="text-xl font-bold"><i class="fas fa-user-shield text-indigo-400 ml-2"></i>إدارة ومراقبة أداء المختصين <span class="text-sm text-slate-400">(${specialists.length})</span></h2>
        <p class="text-xs text-slate-400 mt-1">لوحة مراقبة شاملة تمكنك من تتبع نشاط كل مختص، عدد السير الذاتية التي أنشأها، وعدد عمليات الذكاء الاصطناعي بالتفصيل.</p>
      </div>
      ${canManage ? `
      <div class="mr-auto flex gap-2">
        <button class="btn-primary !py-2 !bg-gradient-to-r !from-amber-500 !to-indigo-600 shadow-md font-bold text-xs" onclick="newSpecialistModal()"><i class="fas fa-user-plus ml-1"></i>إضافة مصرح له جديد</button>
      </div>` : `
      <div class="mr-auto">
        <span class="text-xs text-amber-300 font-bold px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20"><i class="fas fa-lock ml-1"></i>لوحة حصرية لـ إيهاب شحيطير</span>
      </div>`}
    </div>

    <!-- Overview Counters -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
      <div class="glass rounded-2xl p-4 border border-slate-700/50 flex items-center gap-3">
        <div class="w-11 h-11 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center text-xl font-bold"><i class="fas fa-users-gear"></i></div>
        <div><div class="text-2xl font-black text-white">${specialists.length}</div><div class="text-xs text-slate-400">عدد المختصين</div></div>
      </div>
      <div class="glass rounded-2xl p-4 border border-slate-700/50 flex items-center gap-3">
        <div class="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center text-xl font-bold"><i class="fas fa-file-circle-check"></i></div>
        <div><div class="text-2xl font-black text-white">${totalTeamResumes}</div><div class="text-xs text-slate-400">إجمالي السير المولدة</div></div>
      </div>
      <div class="glass rounded-2xl p-4 border border-slate-700/50 flex items-center gap-3">
        <div class="w-11 h-11 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center text-xl font-bold"><i class="fas fa-wand-magic-sparkles"></i></div>
        <div><div class="text-2xl font-black text-white">${totalTeamAICalls}</div><div class="text-xs text-slate-400">توليد الذكاء الاصطناعي</div></div>
      </div>
      <div class="glass rounded-2xl p-4 border border-slate-700/50 flex items-center gap-3">
        <div class="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center text-xl font-bold"><i class="fas fa-bolt"></i></div>
        <div><div class="text-2xl font-black text-white">${activity.length}</div><div class="text-xs text-slate-400">إجمالي العمليات المسجلة</div></div>
      </div>
    </div>

    <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
      ${rows}
    </div>

    <div class="glass rounded-2xl p-5 border border-slate-700/60">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-700/50">
        <div>
          <h3 class="font-bold text-base flex items-center gap-2"><i class="fas fa-clock-rotate-left text-sky-400"></i>سجل نشاطات وتفاعل المختصين المباشر</h3>
          <p class="text-xs text-slate-400 mt-0.5">انقر على اسم أي مختص لتصفية ورؤية سجل العمليات والتوليد الخاص به فقط.</p>
        </div>
        <div class="text-xs text-slate-400 font-mono">
          Live Tracking Enabled <i class="fas fa-circle text-emerald-400 text-[9px] animate-pulse mr-1"></i>
        </div>
      </div>

      <div class="flex flex-wrap gap-2 mb-4">
        ${spFilterButtons}
      </div>

      <div id="team-act-rows-wrap" class="space-y-2">
        ${activity.length ? activity.slice(0, 30).map(renderActivityRow).join('') : '<p class="text-slate-400 text-xs py-6 text-center">مفيش نشاط مسجل لسه</p>'}
      </div>
    </div>
  `;
  } catch (err) {
    console.error('viewTeam error:', err);
    el('main').innerHTML = `
      <div class="glass rounded-2xl p-8 max-w-xl mx-auto my-12 text-center border border-rose-500/30 shadow-2xl">
        <div class="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center text-2xl mx-auto mb-4"><i class="fas fa-triangle-exclamation"></i></div>
        <h3 class="font-bold text-lg text-white mb-2">تعذر تحميل لوحة المختصين</h3>
        <p class="text-xs text-slate-400 mb-6">${esc(err.message || 'حدث خطأ أثناء تحميل البيانات')}</p>
        <button class="btn-primary !py-2 !px-6 text-xs" onclick="viewTeam()"><i class="fas fa-rotate-right ml-1"></i>إعادة المحاولة</button>
      </div>
    `;
  }
}

function newSpecialistModal() {
  openModal(`
    <h3 class="font-bold text-lg mb-4"><i class="fas fa-user-plus text-indigo-400 ml-2"></i>إضافة مصرح له / مختص جديد</h3>
    <div class="space-y-3 mb-4">
      <div><label class="fld">الاسم الكامل *</label><input id="sp-name" class="input-field" placeholder="مثال: يزن سمير"></div>
      <div><label class="fld">الدور / المسمى الوظيفي</label><input id="sp-role" class="input-field" placeholder="مثال: مختص سير ذاتية معتمد"></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="fld">البريد الإلكتروني</label><input id="sp-email" type="email" class="input-field" placeholder="email@example.com"></div>
        <div><label class="fld">رقم الجوال</label><input id="sp-phone" class="input-field" placeholder="050..."></div>
      </div>
    </div>
    <div class="flex gap-3 justify-end">
      <button class="btn-ghost" onclick="closeModal()">إلغاء</button>
      <button class="btn-primary" onclick="saveSpecialist()"><i class="fas fa-save ml-1"></i>حفظ وتوليد المفتاح</button>
    </div>
  `);
  setTimeout(() => el('sp-name') && el('sp-name').focus(), 100);
}

async function saveSpecialist() {
  const name = (el('sp-name')?.value || '').trim();
  if (!name) return toast('ادخل اسم المختص أولاً', 'err');
  const body = {
    name,
    role: el('sp-role')?.value?.trim() || 'مختص سير ذاتية',
    email: el('sp-email')?.value?.trim() || '',
    phone: el('sp-phone')?.value?.trim() || ''
  };
  try {
    await api.post('/specialists', body);
    toast('تمت إضافة المختص وتوليد رابط دخوله المشفر بنجاح ✅');
    closeModal();
    viewTeam();
  } catch (e) {
    toast('حدث خطأ أثناء إضافة المختص', 'err');
  }
}

async function editSpecialistModal(id) {
  const sps = ensureSpecialistsList();
  const sp = sps.find(x => x.id === id);
  if (!sp) return;
  openModal(`
    <h3 class="font-bold text-lg mb-4"><i class="fas fa-user-pen text-sky-400 ml-2"></i>تعديل بيانات المختص</h3>
    <div class="space-y-3 mb-4">
      <div><label class="fld">الاسم الكامل *</label><input id="sp-edit-name" class="input-field" value="${esc(sp.name)}"></div>
      <div><label class="fld">الدور / المسمى الوظيفي</label><input id="sp-edit-role" class="input-field" value="${esc(sp.role || '')}"></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="fld">البريد الإلكتروني</label><input id="sp-edit-email" type="email" class="input-field" value="${esc(sp.email || '')}"></div>
        <div><label class="fld">رقم الجوال</label><input id="sp-edit-phone" class="input-field" value="${esc(sp.phone || '')}"></div>
      </div>
    </div>
    <div class="flex gap-3 justify-end">
      <button class="btn-ghost" onclick="closeModal()">إلغاء</button>
      <button class="btn-primary" onclick="updateSpecialist(${id})"><i class="fas fa-save ml-1"></i>حفظ التعديلات</button>
    </div>
  `);
}

async function updateSpecialist(id) {
  const name = (el('sp-edit-name')?.value || '').trim();
  if (!name) return toast('ادخل الاسم', 'err');
  const sps = getLocal(CLIENT_STORAGE_KEYS.specialists);
  const idx = sps.findIndex(x => x.id === id);
  if (idx !== -1) {
    sps[idx].name = name;
    sps[idx].role = el('sp-edit-role')?.value?.trim() || 'مختص سير ذاتية';
    sps[idx].email = el('sp-edit-email')?.value?.trim() || '';
    sps[idx].phone = el('sp-edit-phone')?.value?.trim() || '';
    setLocal(CLIENT_STORAGE_KEYS.specialists, sps);
  }
  toast('تم تحديث بيانات المختص ✅');
  closeModal();
  viewTeam();
}

async function toggleSpecialistStatus(id, newStatus) {
  try {
    await api.put('/specialists/' + id + '/status', { status: newStatus });
    toast(newStatus === 'active' ? 'تم تفعيل حساب المختص ✅' : 'تم تجميد حساب المختص ⛔');
    viewTeam();
  } catch (e) {
    toast('تعذر تغيير الحالة', 'err');
  }
}

async function delSpecialist(id) {
  confirmDialog('هل أنت متأكد من حذف هذا المختص نهائياً من النظام؟', async () => {
    try {
      await api.delete('/specialists/' + id);
      toast('تم حذف المختص بنجاح 🗑️');
      viewTeam();
    } catch (e) {
      toast('تعذر الحذف', 'err');
    }
  });
}

/* ---------- boot & direct link auto-login & public view ---------- */
async function renderPublicResumeView(slug) {
  const root = document.getElementById('root');
  if (!root) return;
  root.innerHTML = '<div class="min-h-screen flex items-center justify-center p-4 bg-[#F7F5F0]"><div class="spinner !w-8 !h-8 ml-3"></div><p class="text-[#242722] font-bold text-sm">جاري تحميل السيرة الذاتية...</p></div>';

  let r = null;
  const rs = getLocal(CLIENT_STORAGE_KEYS.resumes, []);
  r = rs.find(x => x.public_slug === slug || x.id == slug);

  if (!r) {
    try {
      const res = await api.get('/api/public/cv/' + slug);
      r = res.data;
    } catch (e) {}
  }

  if (!r) {
    root.innerHTML = `
    <div class="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[#F7F5F0]" dir="rtl">
      <div class="glass-strong p-8 rounded-3xl max-w-md w-full border border-[#E6E1D6]">
        <i class="fas fa-file-circle-xmark text-5xl text-[#C53030] mb-3"></i>
        <h2 class="text-xl font-bold text-[#242722] mb-2">السيرة الذاتية غير متوفرة</h2>
        <p class="text-[#6B6860] text-xs mb-6">يرجى التأكد من صحة الرابط أو طلب ملف الـ PDF مباشرة من صاحب السيرة.</p>
        <a href="/" class="btn-primary !py-2 !px-5 text-xs">الصفحة الرئيسية</a>
      </div>
    </div>`;
    return;
  }

  let data = typeof r.data === 'string' ? JSON.parse(r.data || '{}') : (r.data || {});
  if (typeof repairBilingualResume === 'function') data = repairBilingualResume(data);
  const cust = typeof r.customization === 'string' ? JSON.parse(r.customization || '{}') : (r.customization || {});
  const p = data.personal || {};
  const candName = p.nameAr || p.nameEn || r.title || 'سيرة ذاتية';
  const lang = r.language || 'ar';
  const tpl = safeResolveTpl(r.template || 'ats1');

  let cvHtml = '';
  try {
    cvHtml = renderTemplate(tpl, data, cust, lang);
  } catch(e) {
    cvHtml = '<p class="p-6 text-[#C53030]">فشل عرض القالب: ' + esc(e.message) + '</p>';
  }

  root.innerHTML = `
  <div dir="${lang === 'en' ? 'ltr' : 'rtl'}" class="min-h-screen flex flex-col bg-[#F7F5F0] text-[#242722]">
    <header class="bg-white/95 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between px-4 md:px-6 py-2.5 border-b border-[#E6E1D6] flex-wrap gap-2 shadow-sm">
      <div class="flex items-center gap-3">
        <img src="/static/favicon.png?v=202612300440" alt="CV-ATS" class="w-8 h-8 rounded-xl shadow-sm border border-[#E6E1D6]">
        <div>
          <h1 class="font-bold text-sm text-[#242722]">${esc(candName)}</h1>
          <div class="flex items-center gap-1.5 text-[11px] text-[#7D9B76] font-semibold">
            <i class="fas fa-circle-check"></i>
            <span>سيرة ذاتية متوافقة مع أنظمة ATS</span>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <button class="btn-ghost !py-1.5 !px-3 text-xs font-bold text-[#526B4C]" onclick="sharePublicWhatsApp('${esc(candName)}')"><i class="fab fa-whatsapp text-sm text-[#7D9B76]"></i><span>مشاركة واتساب</span></button>
        <button id="pub-download-btn" class="btn-primary !py-1.5 !px-3.5 text-xs font-bold" onclick="downloadPublicPDF()"><i class="fas fa-download"></i><span>تحميل ملف PDF 📄</span></button>
        <button class="btn-secondary !py-1.5 !px-3 text-xs font-bold" onclick="printPublicA4('${esc(candName)}')" title="طباعة A4 فورية"><i class="fas fa-print"></i><span>طباعة A4</span></button>
      </div>
    </header>

    <main class="flex-1 flex justify-center p-3 md:p-8 overflow-y-auto bg-[#EFECE4]">
      <div id="pub-cv-wrap" class="shadow-xl rounded-sm overflow-hidden" style="width:794px; min-height:1123px; background:#fff; transform-origin: top center;">
        ${cvHtml}
      </div>
    </main>
  </div>`;

  window.sharePublicWhatsApp = function(name) {
    const publicUrl = window.location.href;
    const text = `📄 سيرة ذاتية احترافية:\n👤 *${name || 'سيرة ذاتية'}*\n🔗 رابط المعاينة والتحميل:\n${publicUrl}`;
    if (navigator.share && /mobile|android|iphone|ipad/i.test(navigator.userAgent)) {
      navigator.share({ title: name + ' - CV', text, url: publicUrl }).catch(() => {
        window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
      });
    } else {
      window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
    }
  };

  window.printPublicA4 = async function(name) {
    toast('جاري تجهيز الطباعة القياسية A4... 🖨️');
    let iframe = document.getElementById('pub-print-iframe');
    if (iframe) iframe.remove();
    iframe = document.createElement('iframe');
    iframe.id = 'pub-print-iframe';
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = '794px';
    iframe.style.height = '1123px';
    iframe.style.border = 'none';
    iframe.style.zIndex = '-99999';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`<!DOCTYPE html>
<html dir="${lang === 'en' ? 'ltr' : 'rtl'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=794, initial-scale=1">
  <title>${esc(name || 'Resume')} - ATS CV</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;600;700&family=Almarai:wght@300;400;700&family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@400;700&family=Cairo:wght@300;400;600;700;800&family=Changa:wght@400;600;700&family=El+Messiri:wght@400;600;700&family=Fira+Sans:wght@300;400;500;700&family=IBM+Plex+Sans+Arabic:wght@300;400;600;700&family=Inter:wght@300;400;600;700&family=Kufam:wght@400;600;700&family=Lateef:wght@400;700&family=Lato:wght@300;400;700&family=Lemonada:wght@400;600;700&family=Mada:wght@400;600;700&family=Marhey:wght@400;600;700&family=Merriweather:wght@300;400;700&family=Montserrat:wght@300;400;600;700&family=Noto+Kufi+Arabic:wght@400;600;700&family=Noto+Sans+Arabic:wght@300;400;600;700&family=Open+Sans:wght@300;400;600;700&family=Oswald:wght@400;600;700&family=Outfit:wght@300;400;600;700&family=Playfair+Display:wght@400;600;700&family=Plus+Jakarta+Sans:wght@300;400;600;700&family=Poppins:wght@300;400;500;600;700&family=Raleway:wght@300;400;600;700&family=Readex+Pro:wght@300;400;600;700&family=Reem+Kufi:wght@400;600;700&family=Roboto:wght@300;400;500;700&family=Rubik:wght@300;400;500;700&family=Scheherazade+New:wght@400;700&family=Space+Grotesk:wght@400;600;700&family=Tajawal:wght@300;400;500;700&family=Tinos:ital,wght@0,400;0,700;1,400;1,700&family=Work+Sans:wght@300;400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/static/styles.css">
  <link rel="stylesheet" href="/static/templates.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
  <style>
    * { box-sizing: border-box !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    @page { size: A4 portrait !important; margin: 0 !important; }
    @media print {
      html, body { width: 210mm !important; height: 297mm !important; margin: 0 !important; padding: 0 !important; background: #ffffff !important; color: #0f172a !important; }
      .cv-page, .cv-merged-bilingual-page { width: 210mm !important; min-height: 297mm !important; max-height: 297mm !important; margin: 0 !important; padding: 10px 14px !important; box-shadow: none !important; border: none !important; }
    }
    body { width: 794px !important; margin: 0 !important; padding: 0 !important; background: #ffffff !important; }
  </style>
</head>
<body>${cvHtml}</body>
</html>`);
    doc.close();
    if (doc.fonts && doc.fonts.ready) {
      await doc.fonts.ready;
    }
    await new Promise(r => setTimeout(r, 250));
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  };

  function scalePubView() {
    const wrap = document.getElementById('pub-cv-wrap');
    if (!wrap) return;
    const winW = window.innerWidth;
    if (winW < 840) {
      const avail = winW - 20;
      const scale = Math.min(1, Math.max(0.35, avail / 794));
      wrap.style.transform = 'scale(' + scale + ')';
      const pageEl = wrap.querySelector('.cv-page') || wrap;
      const naturalH = pageEl.scrollHeight || 1123;
      wrap.style.height = (naturalH * scale + 20) + 'px';
      wrap.style.margin = '0 auto';
    } else {
      wrap.style.transform = 'none';
      wrap.style.height = 'auto';
      wrap.style.margin = '0';
    }
  }
  scalePubView();
  window.addEventListener('resize', scalePubView);

  window.downloadPublicPDF = async function() {
    const btn = document.getElementById('pub-download-btn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<div class="spinner !w-3.5 !h-3.5 !border-2 inline-block ml-1"></div> جاري التجهيز...'; }
    toast('جاري تجهيز وتنزيل ملف الـ PDF النصي... 📄');

    try {
      const targetEl = document.querySelector('#pub-cv-wrap [data-pdf-root="true"]') || document.querySelector('#pub-cv-wrap .cv-page') || document.getElementById('pub-cv-wrap');
      const stylesArr = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
        .map(el => (el.tagName.toLowerCase() === 'link' && el.href) ? `<link rel="stylesheet" href="${el.href}">` : el.outerHTML)
        .join('\n');
      const fullHtml = `<!DOCTYPE html><html lang="${lang === 'en' ? 'en' : 'ar'}" dir="${lang === 'en' ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><base href="${window.location.origin}/"><meta name="viewport" content="width=794, initial-scale=1"><title>${esc(candName || 'Resume')}</title>${stylesArr}<style>@page{size:A4 portrait;margin:0;}html,body{width:210mm;min-width:210mm;margin:0!important;padding:0!important;background:#fff!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}</style></head><body>${targetEl.outerHTML}</body></html>`;
      const response = await fetch('/api/generate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: fullHtml, title: candName || 'Resume' })
      });
      if (response.ok) {
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = (candName || 'Resume') + '.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => window.URL.revokeObjectURL(blobUrl), 15000);
        toast('تم تنزيل السيرة بنجاح ✅');
        return;
      }
      throw new Error('Server vector PDF failed');
    } catch(e) {
      window.printPublicA4(candName);
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-download ml-1.5"></i>تحميل ملف PDF 📄'; }
    }
  };
}

async function renderPrintView(idOrSlug) {
  const root = el('root');
  root.innerHTML = '<div class="min-h-screen bg-[#F7F5F0] flex items-center justify-center text-[#242722]"><div class="spinner mr-2"></div> جاري تجهيز صفحة الطباعة A4...</div>';
  
  let r = null;
  try {
    const res = await api.get('/resumes/' + idOrSlug);
    r = res.data;
  } catch(e) {
    try {
      const res = await api.get('/cv/' + idOrSlug);
      r = res.data;
    } catch(err) {}
  }
  
  if (!r) {
    root.innerHTML = '<div class="p-8 text-center text-[#C53030] font-bold">تعذر العثور على السيرة الذاتية أو غير مصرح بعرضها</div>';
    return;
  }
  
  const rawData = r.data || r.data_json || '{}';
  let data = typeof rawData === 'object' ? rawData : JSON.parse(rawData);
  if (typeof repairBilingualResume === 'function') data = repairBilingualResume(data);
  const rawCust = r.customization || '{}';
  const cust = typeof rawCust === 'object' ? rawCust : JSON.parse(rawCust);
  const tpl = safeResolveTpl(r.template || r.template_id || 'ats1');
  const lang = r.language || 'ar';
  const candName = data.personal?.nameAr || data.personal?.nameEn || r.title || 'Resume';
  
  const cvHtml = renderTemplate(tpl, data, cust, lang);
  document.title = candName + ' - ATS CV';
  
  root.innerHTML = `
  <div class="print-page-wrapper" dir="${lang === 'en' ? 'ltr' : 'rtl'}" style="background:#EFECE4; min-height:100vh; padding:14px 0 60px 0;">
    <!-- Top Floating Action Toolbar (Hidden during Print) -->
    <div class="no-print sticky top-3 z-50 max-w-2xl mx-auto mb-4 px-3">
      <div class="glass-strong p-3 rounded-2xl border border-[#E6E1D6] shadow-lg flex items-center justify-between gap-2 flex-wrap bg-white">
        <div class="flex items-center gap-2">
          <button class="btn-ghost !py-1.5 !px-3 text-xs font-bold" onclick="window.history.length > 1 ? window.history.back() : window.location.href='/'"><i class="fas fa-arrow-right ml-1"></i>رجوع</button>
          <span class="font-bold text-xs text-[#242722] truncate max-w-[160px]">${esc(candName)}</span>
        </div>
        
        <div class="flex items-center gap-2 flex-wrap">
          <button class="btn-ghost !py-1.5 !px-3 text-xs font-bold text-[#526B4C]" onclick="sharePublicWhatsApp('${esc(candName)}')"><i class="fab fa-whatsapp text-sm text-[#7D9B76]"></i><span>مشاركة واتساب</span></button>
          <button id="btn-dl-pdf" class="btn-primary !py-1.5 !px-3.5 text-xs font-bold" onclick="downloadDirectPDFFromPrint('${esc(candName)}')"><i class="fas fa-file-arrow-down"></i><span>تنزيل PDF ⚡</span></button>
          <button class="btn-secondary !py-1.5 !px-3.5 text-xs font-bold" onclick="window.print()"><i class="fas fa-print"></i><span>طباعة A4</span></button>
        </div>
      </div>
    </div>
    
    <!-- Exact A4 Viewport Container -->
    <div class="flex justify-center px-2">
      <div id="print-cv-container" class="shadow-xl overflow-hidden bg-white" style="width:794px; min-height:1123px; box-sizing:border-box;">
        ${cvHtml}
      </div>
    </div>
  </div>`;
  
  window.downloadDirectPDFFromPrint = async function(name) {
    const btn = el('btn-dl-pdf');
    if (btn) { btn.disabled = true; btn.innerHTML = '<div class="spinner !w-3.5 !h-3.5 !border-2 inline-block ml-1"></div> جاري التنزيل...'; }
    toast('جاري تجهيز وتنزيل ملف PDF نصي عالي الجودة... 📄');
    try {
      const targetEl = document.querySelector('#print-cv-container [data-pdf-root="true"]') || document.getElementById('print-cv-container');
      const stylesArr = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
        .map(el => (el.tagName.toLowerCase() === 'link' && el.href) ? `<link rel="stylesheet" href="${el.href}">` : el.outerHTML)
        .join('\n');
      const fullHtml = `<!DOCTYPE html><html lang="${lang === 'en' ? 'en' : 'ar'}" dir="${lang === 'en' ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><base href="${window.location.origin}/"><meta name="viewport" content="width=794, initial-scale=1"><title>${esc(name || 'Resume')}</title>${stylesArr}<style>@page{size:A4 portrait;margin:0;}html,body{width:210mm;min-width:210mm;margin:0!important;padding:0!important;background:#fff!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}</style></head><body>${targetEl.outerHTML}</body></html>`;
      const response = await fetch('/api/generate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: fullHtml, title: name || 'Resume' })
      });
      if (response.ok) {
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = (name || 'Resume') + '.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => window.URL.revokeObjectURL(blobUrl), 15000);
        toast('تم تنزيل السيرة بنجاح ✅');
        return;
      }
      throw new Error('Server vector PDF failed');
    } catch(e) {
      window.print();
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-file-arrow-down text-amber-300 ml-1"></i><span>تنزيل PDF ⚡</span>'; }
    }
  };
}

async function initAppBoot() {
  const root = el('root');
  if (!root) {
    setTimeout(initAppBoot, 50);
    return;
  }
  const params = new URLSearchParams(window.location.search);
  const printId = params.get('print');
  if (printId) {
    return renderPrintView(printId);
  }
  const cvSlug = params.get('cv') || params.get('view');
  if (cvSlug) {
    return renderPublicResumeView(cvSlug);
  }

  // Automatic Direct Link Login via URL Parameters (?user=...&key=...)
  const urlKey = params.get('key');
  const urlUser = params.get('user');
  if (urlKey || urlUser) {
    const list = ensureSpecialistsList();
    let matchedKey = urlKey;
    if (!matchedKey && urlUser) {
      const sp = list.find(x => (x.username && x.username.toLowerCase() === urlUser.toLowerCase()) || (x.name && x.name.toLowerCase().includes(urlUser.toLowerCase())));
      if (sp) matchedKey = sp.access_key;
    }
    if (matchedKey) {
      try {
        const { data } = await api.post('/auth/login', { key: matchedKey });
        if (data && (data.success || data.ok || data.user) && data.user) {
          S.user = data.user;
          S.role = data.user.role;
          S.name = data.user.name;
          S.view = S.role === 'super_admin' ? 'dashboard' : 'create_cv';
          window.history.replaceState({}, document.title, window.location.pathname);
          renderApp();
          toast('أهلاً بك يا ' + esc(S.name) + ' 👋');
          return;
        }
      } catch (e) {}
    }
  }

  try {
    const { data } = await api.get('/auth/me');
    if (data && (data.authenticated || data.ok || data.user) && data.user) {
      S.user = data.user;
      S.role = data.user.role;
      S.name = data.user.name;
      if (S.role !== 'super_admin' && S.view === 'dashboard') {
        S.view = 'create_cv';
      }
      renderApp();
      return;
    }
  } catch (err) {
    console.warn('Auth check notice:', err?.response?.status || 'unauthenticated');
  }
  renderLogin();
}

let _booted = false;
function safeBoot() {
  if (_booted) return;
  _booted = true;
  initAppBoot();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', safeBoot);
} else {
  safeBoot();
}

