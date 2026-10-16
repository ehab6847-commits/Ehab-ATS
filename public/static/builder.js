/* ============ Ehab ATS - Resume Builder (builder.js) ============ */
const B = { liveEditMode: false, id: null, resume: null, data: null, cust: null, dirty: false, saveTimer: null, verCounter: 0 };

function bEsc(s) { return (s == null ? '' : String(s)).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function bid() { return 'x' + Math.random().toString(36).slice(2, 9); }

const ARABIC_FONTS = [
  { name: 'Cairo', ar: 'Cairo (كايرو - عصري رسمي)' },
  { name: 'Tajawal', ar: 'Tajawal (تاجوال - احترافي للشركات)' },
  { name: 'Almarai', ar: 'Almarai (المراعي - ناعم وأنيق)' },
  { name: 'IBM Plex Sans Arabic', ar: 'IBM Plex (آي بي إم بلكس - تقني عالمي)' },
  { name: 'Alexandria', ar: 'Alexandria (الإسكندرية - حديث ومقروء)' },
  { name: 'Readex Pro', ar: 'Readex Pro (ريدكس برو - هندسي عصري)' },
  { name: 'Noto Sans Arabic', ar: 'Noto Sans (نوتو سانس - قياسي ومعتمد)' },
  { name: 'Amiri', ar: 'Amiri (أميري - كلاسيكي عريق)' },
  { name: 'Changa', ar: 'Changa (شانجا - عريض وجريء)' },
  { name: 'Kufam', ar: 'Kufam (كوفام - كوفي حديث)' },
  { name: 'Rubik', ar: 'Rubik (روبيك - انسيابي ودائري)' },
  { name: 'Noto Kufi Arabic', ar: 'Noto Kufi (نوتو كوفي - هندسي رسمي)' },
  { name: 'Mada', ar: 'Mada (مدى - بسيط وواضح)' },
  { name: 'Marhey', ar: 'Marhey (مرحي - جذاب وحيوي)' },
  { name: 'Reem Kufi', ar: 'Reem Kufi (ريم كوفي - كوفي تراثي عصري)' },
  { name: 'Aref Ruqaa', ar: 'Aref Ruqaa (عارف رقعة - رقعة مميز)' },
  { name: 'Lateef', ar: 'Lateef (لطيف - رشيق وواضح)' },
  { name: 'Scheherazade New', ar: 'Scheherazade (شهرزاد - نسخي كلاسيكي)' },
  { name: 'El Messiri', ar: 'El Messiri (المسيري - فني أنيق)' },
  { name: 'Lemonada', ar: 'Lemonada (ليمونادة - مرح وعصري)' }
];

const ENGLISH_FONTS = [
  { name: 'Times New Roman', en: 'Times New Roman (تايمز نيو رومان - كلاسيكي رسمي)' },
  { name: 'Inter', en: 'Inter (إنتر - معيار الـ ATS العالمي)' },
  { name: 'Roboto', en: 'Roboto (روبوتو - قياسي واحترافي)' },
  { name: 'Montserrat', en: 'Montserrat (مونتسيرات - هندسي أنيق)' },
  { name: 'Outfit', en: 'Outfit (أوتفيت - مودرن وعصري)' },
  { name: 'Poppins', en: 'Poppins (بوبينز - متناسق ودائري)' },
  { name: 'Open Sans', en: 'Open Sans (أوبن سانس - مقروء وواضح)' },
  { name: 'Lato', en: 'Lato (لاتو - كلاسيكي وتنفيذي)' },
  { name: 'Plus Jakarta Sans', en: 'Plus Jakarta (جاكرتا سانس - تقني فاخر)' },
  { name: 'Space Grotesk', en: 'Space Grotesk (سبيس غروتسك - حديث ومبتكر)' },
  { name: 'Raleway', en: 'Raleway (ريلواي - راقي ورفيع)' },
  { name: 'Playfair Display', en: 'Playfair Display (بليفير ديسبلاي - سيرف فاخر)' },
  { name: 'Merriweather', en: 'Merriweather (ميريويذر - مقروء ورسمي)' },
  { name: 'Fira Sans', en: 'Fira Sans (فيرا سانس - تنفيذي متقن)' },
  { name: 'Work Sans', en: 'Work Sans (ورك سانس - عملي للوظائف)' },
  { name: 'Oswald', en: 'Oswald (أوزوالد - بارز للعناوين)' }
];

const FONTS_LIST = ARABIC_FONTS;

function bRenderFontOptions(type, currentVal) {
  const list = type === 'en' ? ENGLISH_FONTS : ARABIC_FONTS;
  const def = type === 'en' ? 'Inter' : 'Cairo';
  const val = currentVal || def;
  return list.map(f => {
    const label = type === 'en' ? (f.en || f.name) : (f.ar || f.name);
    return `<option value="${f.name}" ${val === f.name ? 'selected' : ''} style="font-family:'${f.name}', sans-serif;">${bEsc(label)}</option>`;
  }).join('');
}

async function openBuilder(id) {
  try {
    const r = (await api.get('/resumes/' + id)).data;
    B.id = id;
    B.resume = r;
    const rawData = r.data || r.data_json || '{}';
    B.data = typeof rawData === 'object' ? rawData : JSON.parse(rawData);
    if (!B.data.personal) B.data = defaultResumeData();
    if (!B.data.sections) B.data.sections = [];
    const rawCust = r.customization || '{}';
    B.cust = typeof rawCust === 'object' ? rawCust : JSON.parse(rawCust);
    B.resume.template = r.template || r.template_id || 'ats1';
    B.dirty = false;
    B.verCounter = 0;
    renderBuilder();
  } catch (e) { toast('تعذر فتح السيرة الذاتية', 'err'); }
}

function renderBuilder() {
  const r = B.resume;
  const c = B.cust || {};
  const tplOpts = Object.entries(TEMPLATE_DEFS).map(([k, t]) => `<option value="${k}" ${r.template === k ? 'selected' : ''}>${bEsc(t.name)}</option>`).join('');
  const fontOptsAr = bRenderFontOptions('ar', c.fontAr);
  const fontOptsEn = bRenderFontOptions('en', c.fontEn);
  
  const isEnOnly = r.language === 'en';
  const isBilingual = r.language === 'bilingual';

  document.getElementById('root').innerHTML = `
  <div dir="rtl" class="min-h-screen flex flex-col">
    <header class="glass-strong sticky top-0 z-30 flex items-center justify-between gap-1.5 px-2.5 py-1.5 flex-wrap" style="min-height:50px">
      <!-- Left: Return & Title -->
      <div class="flex items-center gap-1.5 shrink-0">
        <button class="btn-ghost !px-2 !py-1 text-xs" onclick="exitBuilder()" title="رجوع"><i class="fas fa-arrow-right"></i></button>
        <input id="b-title" class="input-field !py-1 !px-2 w-28 sm:w-44 md:w-56 font-bold text-xs sm:text-sm truncate" value="${bEsc(r.title)}" onchange="bSet('title', this.value)">
      </div>
      
      <!-- Central Controls: Language & Font Size & Template (Visible on ALL devices) -->
      <div class="flex items-center gap-1.5 flex-wrap">
        <!-- Language Selector (Always visible on mobile & desktop) -->
        <select id="b-lang" class="input-field !py-1 !px-2 !w-auto text-xs font-bold bg-slate-900 border-indigo-500/40 text-indigo-300 hover:border-indigo-400" onchange="bSet('language', this.value)" title="تغيير لغة السيرة الذاتية (عربي / English / ثنائي اللغة)">
          <option value="ar" ${r.language === 'ar' ? 'selected' : ''}>🇸🇦 عربي</option>
          <option value="en" ${r.language === 'en' ? 'selected' : ''}>🇬🇧 English</option>
          <option value="bilingual" ${r.language === 'bilingual' ? 'selected' : ''}>🌐 ثنائي اللغة</option>
        </select>

        <!-- Quick Font Size Controls (Always visible on mobile & desktop) -->
        <div class="flex items-center gap-0.5 glass px-1.5 py-0.5 rounded-lg border border-slate-700/80 bg-slate-900/80" title="تكبير وتصغير حجم خط السيرة">
          <button class="mini-btn !py-0.5 !px-1.5 text-slate-300 hover:text-white" onclick="bChangeFontSize(-1)" title="تصغير الخط"><i class="fas fa-minus text-[10px]"></i></button>
          <span class="text-xs font-bold w-5 text-center text-white" id="b-fs-label">${c.fontSize || 14}</span>
          <button class="mini-btn !py-0.5 !px-1.5 text-slate-300 hover:text-white" onclick="bChangeFontSize(1)" title="تكبير الخط"><i class="fas fa-plus text-[10px]"></i></button>
        </div>

        <!-- Desktop-only Extra Template & Font selectors -->
        <div class="hidden lg:flex items-center gap-1.5">
          <select id="b-tpl" class="input-field !py-1 !px-2 !w-auto text-xs font-semibold" onchange="bSet('template', this.value)">${tplOpts}</select>
          
          ${!isEnOnly ? `
          <select id="b-font-ar" class="input-field !py-1 !px-2 !w-auto text-xs font-semibold" onchange="bCust('fontAr', this.value)" title="نوع الخط العربي (20 خط)">
            ${fontOptsAr}
          </select>` : ''}

          ${(isEnOnly || isBilingual) ? `
          <select id="b-font-en" class="input-field !py-1 !px-2 !w-auto text-xs font-semibold" onchange="bCust('fontEn', this.value)" title="نوع الخط الإنجليزي (16 خط)">
            ${fontOptsEn}
          </select>` : ''}
        </div>
      </div>

      <!-- Right Actions: AI, Single Unified Export Button, Save -->
      <div class="flex items-center gap-1.5 flex-wrap">
        <span id="b-save-ind" class="text-[11px] text-slate-400 font-semibold hidden sm:flex items-center gap-1"><i class="fas fa-check text-emerald-400"></i> محفوظ</span>
        
        <button class="btn-primary !bg-gradient-to-r !from-purple-600 !to-indigo-600 !py-1 !px-2 text-xs shadow-md font-bold" onclick="bOneShotAIModal()" title="توليد وتنسيق السيرة من نص خام"><i class="fas fa-wand-magic-sparkles text-amber-300 sm:ml-1"></i><span class="hidden sm:inline">توليد من نص</span></button>
        <button class="btn-ghost !py-1 !px-1.5 text-xs font-bold text-violet-300 border border-violet-500/30 hover:!bg-violet-950/40" onclick="bAIModal()" title="مساعد الذكاء الاصطناعي الشامل"><i class="fas fa-wand-magic-sparkles text-violet-400 ml-0.5"></i>AI</button>
        
        <!-- Primary Single Unified Export Button (No duplicate) -->
        <button class="btn-primary !bg-gradient-to-r !from-emerald-600 !to-teal-600 hover:!from-emerald-500 hover:!to-teal-500 !py-1 !px-3 text-xs font-bold shadow-lg flex items-center gap-1 text-white" onclick="bExportMenu()" title="تصدير السيرة الذاتية (PDF نصوص حقيقية 100%، طباعة A4، مشاركة واتساب)"><i class="fas fa-file-export text-amber-300"></i><span>تصدير 🚀</span></button>

        <button class="btn-primary !py-1 !px-2.5 text-xs font-bold shadow-md" onclick="bSave(true)"><i class="fas fa-save ml-1"></i>حفظ</button>
      </div>
    </header>
    
    <!-- Mobile View Switcher Tab Bar (Clean 2 Tabs without duplicate export) -->
    <div class="md:hidden flex items-center justify-between p-1.5 bg-slate-900 border-b border-slate-700/60 sticky top-[50px] z-20 gap-2">
      <button id="b-tab-form" class="btn-primary !py-1.5 !px-3 text-xs font-bold shadow-md flex-1 !bg-indigo-600 text-white" onclick="bSwitchMobileTab('form')"><i class="fas fa-pen-to-square ml-1.5"></i>تعديل السيرة</button>
      <button id="b-tab-preview" class="btn-ghost !py-1.5 !px-3 text-xs font-bold flex-1 text-slate-300 border border-slate-700 bg-slate-800/80" onclick="bSwitchMobileTab('preview')"><i class="fas fa-eye ml-1.5 text-sky-400"></i>معاينة كاملة 👁️</button>
    </div>

    <div class="builder-grid flex-1">
      <div class="builder-form-col" id="b-form"></div>
      
      <div class="builder-preview-col" id="b-preview-col" dir="ltr" style="display:flex; flex-direction:column; align-items:center; position:relative; overflow-y:auto; overflow-x:hidden; width:100%; height:100%; background:#0b0f19; padding:0 0 160px 0;">
        <!-- Top Customizer Floating Bar with Organized Scrolling Strips -->
        <div id="b-preview-customizer" class="w-full sticky top-0 z-20 glass-strong border-b border-slate-700/80 px-2.5 py-1.5 flex flex-col gap-1.5 shadow-xl bg-slate-950/95 backdrop-blur-md">
          <!-- Row 1: Themes + Font Selectors + Live Edit -->
          <div class="flex items-center justify-between gap-2 overflow-x-auto scrollbar-thin py-0.5" style="scrollbar-width:thin;">
            <!-- Quick Themes -->
            <div class="flex items-center gap-1 shrink-0">
              <span class="text-[10px] font-bold text-slate-400">الثيم:</span>
              <button class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-900 border border-slate-700 text-sky-400 hover:bg-slate-800" onclick="bApplyTheme('#0f172a','#0284c7')" title="كحلي"><span class="w-2 h-2 rounded-full bg-sky-500 inline-block ml-0.5"></span>كحلي</button>
              <button class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-900 border border-slate-700 text-rose-400 hover:bg-slate-800" onclick="bApplyTheme('#881337','#be123c')" title="نبيذي"><span class="w-2 h-2 rounded-full bg-rose-600 inline-block ml-0.5"></span>نبيذي</button>
              <button class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-900 border border-slate-700 text-emerald-400 hover:bg-slate-800" onclick="bApplyTheme('#064e3b','#059669')" title="زيتوني"><span class="w-2 h-2 rounded-full bg-emerald-600 inline-block ml-0.5"></span>زيتوني</button>
              <button class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800" onclick="bApplyTheme('#1e293b','#475569')" title="رمادي"><span class="w-2 h-2 rounded-full bg-slate-500 inline-block ml-0.5"></span>رمادي</button>
              <button class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-900 border border-slate-700 text-amber-300 hover:bg-slate-800" onclick="bApplyTheme('#000000','#d97706')" title="ذهبي"><span class="w-2 h-2 rounded-full bg-amber-500 inline-block ml-0.5"></span>ذهبي</button>
              <button class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-900 border border-slate-700 text-white hover:bg-slate-800" onclick="bApplyTheme('#000000','#000000')" title="أسود"><span class="w-2 h-2 rounded-full bg-black inline-block ml-0.5"></span>أسود</button>
            </div>

            <!-- Quick Font Selectors (Arabic 20 Fonts & English 16 Fonts) -->
            <div class="flex items-center gap-1.5 shrink-0">
              ${!isEnOnly ? `
              <div class="flex items-center gap-1">
                <span class="text-[10px] font-bold text-amber-400 flex items-center gap-0.5"><i class="fas fa-font text-[9px]"></i>خط عربي:</span>
                <select id="b-prev-font-ar" class="input-field !py-0.5 !px-1.5 text-xs font-semibold !w-auto bg-slate-900 border-slate-700 text-amber-300" onchange="bCust('fontAr', this.value)" title="تغيير الخط العربي (20 خط)">
                  ${fontOptsAr}
                </select>
              </div>` : ''}

              ${(isEnOnly || isBilingual) ? `
              <div class="flex items-center gap-1">
                <span class="text-[10px] font-bold text-sky-400 flex items-center gap-0.5"><i class="fas fa-font text-[9px]"></i>English:</span>
                <select id="b-prev-font-en" class="input-field !py-0.5 !px-1.5 text-xs font-semibold !w-auto bg-slate-900 border-slate-700 text-sky-300" onchange="bCust('fontEn', this.value)" title="Choose English Font (16 Fonts)">
                  ${fontOptsEn}
                </select>
              </div>` : ''}
            </div>

            <!-- Single Page Auto-fit & Inline Live Edit -->
            <div class="flex items-center gap-1 shrink-0">
              <button class="mini-btn !py-1 !px-2 text-[11px] font-bold text-indigo-300 border border-indigo-500/40 bg-slate-900 rounded-lg hover:bg-indigo-950/50" onclick="bAutoFitSinglePage()" title="ضبط استيعاب صفحة واحدة A4"><i class="fas fa-compress-arrows-alt ml-0.5 text-amber-300"></i>A4 صفحة</button>
              <button id="b-btn-live-edit" class="btn-ghost !py-0.5 !px-2 text-[11px] font-bold ${B.liveEditMode ? '!bg-amber-500 !text-slate-950 shadow-md' : 'text-slate-300 border border-slate-700 bg-slate-900'}" onclick="bToggleLiveEditMode()" title="تعديل مباشر بالكتابة داخل السيرة مباشرة">
                <i class="fas fa-pen-to-square ml-1 text-sky-400"></i><span>${B.liveEditMode ? 'إيقاف' : 'تعديل مباشر ✏️'}</span>
              </button>
            </div>
          </div>

          <!-- Row 2: 3 Dedicated Layout Selectors (Skills, Courses, Languages) -->
          <div class="flex items-center gap-2 overflow-x-auto scrollbar-thin py-0.5" style="scrollbar-width:thin;">
            <!-- 1. Skills Layout Selector -->
            <div class="flex items-center gap-1 shrink-0">
              <span class="text-[10px] font-bold text-sky-400">شكل المهارات:</span>
              <select id="b-skills-layout-sel" class="input-field !py-0.5 !px-1.5 text-xs font-semibold !w-auto bg-slate-900 border-slate-700 text-sky-300" onchange="bSetSkillsLayout(this.value)">
                <option value="cards_plus" ${(c.skillsLayout === 'cards_plus' || !c.skillsLayout) ? 'selected' : ''}>➕ بطاقات (+)</option>
                <option value="chips" ${c.skillsLayout === 'chips' ? 'selected' : ''}>🏷️ كبسولات ملونة</option>
                <option value="columns_clean" ${c.skillsLayout === 'columns_clean' ? 'selected' : ''}>📑 أعمدة متوازية</option>
                <option value="progress" ${c.skillsLayout === 'progress' ? 'selected' : ''}>📊 شريط تقدم ومستوى</option>
                <option value="grid_dots" ${c.skillsLayout === 'grid_dots' ? 'selected' : ''}>• شبكة منقطة (عمودين)</option>
                <option value="list_classic" ${c.skillsLayout === 'list_classic' ? 'selected' : ''}>📜 قائمة كلاسيكية</option>
                <option value="dots_flow" ${c.skillsLayout === 'dots_flow' ? 'selected' : ''}>• مصفوفة تنقيط ورا بعض</option>
                <option value="hyphens_dash" ${c.skillsLayout === 'hyphens_dash' ? 'selected' : ''}>— شرطي (شرطات -)</option>
              </select>
            </div>

            <!-- 2. Courses Layout Selector -->
            <div class="flex items-center gap-1 shrink-0">
              <span class="text-[10px] font-bold text-purple-400">شكل الدورات:</span>
              <select id="b-courses-layout-sel" class="input-field !py-0.5 !px-1.5 text-xs font-semibold !w-auto bg-slate-900 border-slate-700 text-purple-300" onchange="bSetCoursesLayout(this.value)">
                <option value="cards_plus" ${(c.coursesLayout === 'cards_plus' || !c.coursesLayout) ? 'selected' : ''}>➕ بطاقات (+)</option>
                <option value="chips" ${c.coursesLayout === 'chips' ? 'selected' : ''}>🏷️ كبسولات (Tags)</option>
                <option value="columns_clean" ${c.coursesLayout === 'columns_clean' ? 'selected' : ''}>📑 أعمدة متوازية</option>
                <option value="org_badge" ${c.coursesLayout === 'org_badge' ? 'selected' : ''}>🏛️ بطاقات مع الجهة</option>
                <option value="grid_dots" ${c.coursesLayout === 'grid_dots' ? 'selected' : ''}>• شبكة منقطة (عمودين)</option>
                <option value="list_classic" ${c.coursesLayout === 'list_classic' ? 'selected' : ''}>📜 قائمة كلاسيكية</option>
              </select>
            </div>

            <!-- 3. Languages Layout Selector -->
            <div class="flex items-center gap-1 shrink-0">
              <span class="text-[10px] font-bold text-emerald-400">شكل اللغات:</span>
              <select id="b-languages-layout-sel" class="input-field !py-0.5 !px-1.5 text-xs font-semibold !w-auto bg-slate-900 border-slate-700 text-emerald-300" onchange="bSetLanguagesLayout(this.value)">
                <option value="pills_level" ${(c.languagesLayout === 'pills_level' || !c.languagesLayout) ? 'selected' : ''}>🏷️ كبسولات بالمستوى</option>
                <option value="progress" ${c.languagesLayout === 'progress' ? 'selected' : ''}>📊 أشرطة تقدم ومستوى</option>
                <option value="columns_clean" ${c.languagesLayout === 'columns_clean' ? 'selected' : ''}>📑 أعمدة متوازية</option>
                <option value="cards_plus" ${c.languagesLayout === 'cards_plus' ? 'selected' : ''}>➕ بطاقات (+)</option>
                <option value="grid_dots" ${c.languagesLayout === 'grid_dots' ? 'selected' : ''}>• نقاط مدمجة (عمودين)</option>
                <option value="list_classic" ${c.languagesLayout === 'list_classic' ? 'selected' : ''}>📜 قائمة كلاسيكية</option>
              </select>
            </div>
          </div>
        </div>

        <div id="b-preview-outer" style="display:flex; justify-content:center; align-items:flex-start; width:100%; max-width:100%; margin-top:12px; margin-bottom:20px; padding:0 4px; box-sizing:border-box; overflow-x:hidden;">
          <div id="b-preview-wrap" dir="${r.language === 'en' ? 'ltr' : 'rtl'}" style="transform-origin:top center; width:794px; min-width:794px; max-width:794px; margin:0 auto; display:block;"></div>
        </div>

        <!-- Bottom Template Carousel Dock -->
        <div id="b-template-carousel-dock" class="w-full fixed bottom-0 left-0 right-0 z-30 glass-strong border-t border-slate-700/80 px-3 py-2 shadow-2xl">
          <div class="flex items-center justify-between mb-1.5 px-2">
            <span class="text-xs font-bold text-slate-300 flex items-center gap-1.5"><i class="fas fa-layer-group text-sky-400"></i>اختر قالب السيرة لمعاينته فوراً بنقرة واحدة (${Object.keys(TEMPLATE_DEFS).length} قالب متاح):</span>
            <span class="text-[11px] text-emerald-400 font-semibold">القالب المختار: <b class="text-white">${bEsc(TEMPLATE_DEFS[r.template]?.name || r.template)}</b></span>
          </div>
          <div class="flex items-center gap-2 overflow-x-auto py-1 scrollbar-thin px-1" id="b-tpl-cards-row" style="scrollbar-width:thin;">
            ${bRenderTemplateCarouselCards(r.template)}
          </div>
        </div>
      </div>
    </div>
  </div>`;

  renderBuilderForm();
  bPreview();

  if (window.innerWidth <= 900) {
    const formCol = document.getElementById('b-form');
    const prevCol = document.getElementById('b-preview-col');
    if (formCol) formCol.style.setProperty('display', 'block', 'important');
    if (prevCol) prevCol.style.setProperty('display', 'none', 'important');
  }

  window.addEventListener('resize', bScalePreview);
}

function bSwitchMobileTab(tab) {
  const formCol = document.getElementById('b-form');
  const prevCol = document.getElementById('b-preview-col');
  const btnForm = document.getElementById('b-tab-form');
  const btnPrev = document.getElementById('b-tab-preview');
  if (!formCol || !prevCol) return;

  if (tab === 'preview') {
    formCol.style.setProperty('display', 'none', 'important');
    prevCol.style.setProperty('display', 'flex', 'important');
    prevCol.style.setProperty('flex-direction', 'column', 'important');
    prevCol.style.setProperty('align-items', 'center', 'important');
    prevCol.style.setProperty('visibility', 'visible', 'important');
    prevCol.style.setProperty('width', '100%', 'important');
    prevCol.style.setProperty('min-height', 'calc(100vh - 110px)', 'important');
    prevCol.style.setProperty('background', '#0b0f19', 'important');
    prevCol.style.setProperty('padding', '0 0 160px 0', 'important');
    prevCol.style.setProperty('overflow-x', 'hidden', 'important');
    prevCol.style.setProperty('overflow-y', 'auto', 'important');

    if (btnPrev) {
      btnPrev.className = 'btn-primary !py-1.5 !px-3 text-xs font-bold shadow-lg flex-1 !bg-indigo-600 text-white';
    }
    if (btnForm) {
      btnForm.className = 'btn-ghost !py-1.5 !px-3 text-xs font-bold flex-1 text-slate-300 border border-slate-700 bg-slate-800/80';
    }
    bPreview();
    requestAnimationFrame(bScalePreview);
    setTimeout(bScalePreview, 40);
    setTimeout(bScalePreview, 180);
  } else {
    prevCol.style.setProperty('display', 'none', 'important');
    formCol.style.setProperty('display', 'block', 'important');
    formCol.style.setProperty('visibility', 'visible', 'important');
    formCol.style.setProperty('width', '100%', 'important');

    if (btnForm) {
      btnForm.className = 'btn-primary !py-1.5 !px-3 text-xs font-bold shadow-lg flex-1 !bg-indigo-600 text-white';
    }
    if (btnPrev) {
      btnPrev.className = 'btn-ghost !py-1.5 !px-3 text-xs font-bold flex-1 text-slate-300 border border-slate-700 bg-slate-800/80';
    }
  }
}

function bChangeFontSize(delta) {
  const current = B.cust.fontSize || 14;
  const updated = Math.max(9, Math.min(26, current + delta));
  bCust('fontSize', updated);
  document.querySelectorAll('#b-fs-label, #b-prev-fs-label, #cs-fs').forEach(el => {
    if (el) el.textContent = updated;
  });
}

function exitBuilder() {
  window.removeEventListener('resize', bScalePreview);
  if (B.saveTimer) { clearTimeout(B.saveTimer); bSave(); }
  nav('resumes');
}

/* ---------- state & autosave ---------- */
function bSet(field, val) {
  B.resume[field] = val;
  if (field === 'language') {
    if (typeof buildBilingualResume === 'function') {
      B.data = buildBilingualResume(B.data, B.data.generationId, { targetLanguage: val });
    } else if (typeof translateResume === 'function') {
      B.data = translateResume(B.data, { targetLanguage: val });
    } else if (typeof ensureEnglishData === 'function') {
      ensureEnglishData(B.data, true);
    }
    bTouched();
    renderBuilder();
    bPreview();

    // Async GTX / API translation enhancement when switching language
    if (typeof ensureBilingualResumeAsync === 'function' && (val === 'bilingual' || val === 'en')) {
      ensureBilingualResumeAsync(B.data, val).then(updated => {
        B.data = updated;
        bTouched();
        renderBuilder();
        bPreview();
      }).catch(console.error);
    }
    return;
  }
  bTouched();
  if (field === 'template') {
    const isBilingualTpl = val === 'ats_merged_bilingual' || val === 'bilingual_2col' || (val && val.includes('bilingual'));
    if (isBilingualTpl && B.resume.language !== 'bilingual') {
      bSet('language', 'bilingual');
      return;
    }
    bPreview();
  }
}
function bTouched() {
  B.dirty = true;
  const ind = document.getElementById('b-save-ind');
  if (ind) ind.innerHTML = '<i class="fas fa-pen text-amber-400"></i> بيتحفظ...';
  if (B.saveTimer) clearTimeout(B.saveTimer);
  B.saveTimer = setTimeout(() => bSave(), 1500);
}
async function bSave(withVersion) {
  if (B.saveTimer) { clearTimeout(B.saveTimer); B.saveTimer = null; }
  B.verCounter++;
  const saveVer = withVersion || B.verCounter % 10 === 0;
  try {
    await api.put('/resumes/' + B.id, {
      title: B.resume.title, language: B.resume.language, template: B.resume.template,
      status: B.resume.status,
      data: JSON.stringify(B.data), customization: JSON.stringify(B.cust),
      save_version: saveVer, version_note: withVersion ? 'حفظ يدوي' : 'حفظ تلقائي'
    });
    B.dirty = false;
    const ind = document.getElementById('b-save-ind');
    if (ind) ind.innerHTML = '<i class="fas fa-check text-emerald-400"></i> محفوظ';
    if (withVersion) toast('اتحفظ مع نسخة إصدار ✅');
  } catch (e) {
    const ind = document.getElementById('b-save-ind');
    if (ind) ind.innerHTML = '<i class="fas fa-triangle-exclamation text-rose-400"></i> فشل الحفظ';
  }
}

/* ---------- live preview ---------- */
function bPreview() {
  const wrap = document.getElementById('b-preview-wrap');
  if (!wrap) return;
  try { wrap.innerHTML = renderTemplate(B.resume.template, B.data, B.cust, B.resume.language); }
  catch (e) { wrap.innerHTML = '<p class="text-rose-400 p-4">خطأ في المعاينة: ' + bEsc(e.message) + '</p>'; }
  bScalePreview();
  if (B.liveEditMode) {
    bApplyLiveEditToPreview();
  }
  const row = document.getElementById('b-tpl-cards-row');
  if (row && typeof bRenderTemplateCarouselCards === 'function') {
    row.innerHTML = bRenderTemplateCarouselCards(B.resume.template);
  }
}
function bScalePreview() {
  const col = document.getElementById('b-preview-col');
  const wrap = document.getElementById('b-preview-wrap');
  if (!col || !wrap) return;

  const isMobile = window.innerWidth <= 900;
  const colWidth = (col.clientWidth > 0 && col.clientWidth <= window.innerWidth) ? col.clientWidth : window.innerWidth;
  const padding = isMobile ? 8 : 40;
  const avail = Math.max(260, colWidth - padding);
  const scale = Math.min(1, avail / 794);

  wrap.style.transform = 'scale(' + scale + ')';
  wrap.style.transformOrigin = 'top center';
  wrap.style.width = '794px';
  wrap.style.minWidth = '794px';
  wrap.style.maxWidth = '794px';
  wrap.style.margin = '0 auto';
  wrap.style.display = 'block';

  const pageEl = wrap.querySelector('.cv-page, .cv-merged-bilingual-page') || wrap.firstElementChild || wrap;
  const naturalH = (pageEl && pageEl.scrollHeight > 0) ? pageEl.scrollHeight : 1123;
  wrap.style.height = (naturalH * scale + (isMobile ? 24 : 40)) + 'px';

  const outer = document.getElementById('b-preview-outer');
  if (outer) {
    outer.style.width = '100%';
    outer.style.maxWidth = '100%';
    outer.style.display = 'flex';
    outer.style.justifyContent = 'center';
    outer.style.alignItems = 'flex-start';
    outer.style.overflowX = 'hidden';
    outer.style.boxSizing = 'border-box';
    outer.style.padding = isMobile ? '8px 0 160px 0' : '20px 0 140px 0';
  }
}

/* ---------- form ---------- */
function renderBuilderForm() {
  if (typeof ensureEnglishData === 'function') {
    ensureEnglishData(B.data);
  }
  const p = B.data.personal || {};
  const pf = (k, label, dir) => `<div class="mb-1.5"><label class="fld !text-[11px] !mb-1">${label}</label><input class="input-field !py-1 !px-2.5 text-xs rounded-lg" ${dir ? 'dir="' + dir + '"' : ''} value="${bEsc(p[k] || '')}" oninput="bPersonal('${k}', this.value)"></div>`;
  const sections = (B.data.sections || []).map((sec, i) => bSectionCard(sec, i)).join('');
  
  // Quick Section Jump Pills
  const secPills = [
    `<button class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 shrink-0" onclick="bToggleAccordion('personal')"><i class="fas fa-user ml-1 text-sky-400"></i>البيانات الشخصية</button>`,
    ...(B.data.sections || []).map((sec, i) => {
      const def = SECTION_TYPES[sec.type] || { ar: sec.type, icon: 'fa-list' };
      return `<button class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 shrink-0" onclick="bToggleAccordion(${i})"><i class="fas ${def.icon} ml-1 text-indigo-400"></i>${bEsc(sec.titleAr || def.ar)}</button>`;
    })
  ].join('');

  document.getElementById('b-form').innerHTML = `
    <!-- Top Action & Quick Navigation Strip -->
    <div class="mb-3">
      <div class="flex items-center justify-between gap-2 mb-2">
        <span class="text-xs font-bold text-slate-300 flex items-center gap-1.5"><i class="fas fa-bars-staggered text-indigo-400"></i>أقسام السيرة الذاتية:</span>
        <div class="flex items-center gap-1">
          <button class="mini-btn !text-[11px] !py-0.5 !px-2 text-slate-400 border border-slate-700 hover:text-white" onclick="bToggleAllSections(true)" title="فتح كل الأقسام"><i class="fas fa-angles-down ml-1"></i>فتح الكل</button>
          <button class="mini-btn !text-[11px] !py-0.5 !px-2 text-slate-400 border border-slate-700 hover:text-white" onclick="bToggleAllSections(false)" title="طي كل الأقسام"><i class="fas fa-angles-up ml-1"></i>طي الكل</button>
        </div>
      </div>
      <div class="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
        ${secPills}
      </div>
    </div>

    <!-- Personal Info Card (Collapsible) -->
    <div class="section-card collapsed mb-2" id="sec-card-personal">
      <div class="section-head" onclick="bToggleAccordion('personal')">
        <i class="fas fa-user text-sky-400"></i>
        <span class="font-bold flex-1">البيانات الشخصية والمعلومات <span class="text-xs text-slate-400 font-normal">(${p.nameAr || 'الاسم'})</span></span>
        <i class="fas fa-chevron-down text-slate-400 text-xs transition-transform duration-200" id="chevron-personal"></i>
      </div>
      <div class="section-body p-3" style="display:none;">
        <div class="grid grid-cols-2 gap-2">
          ${pf('nameAr', 'الاسم (عربي) *')} ${pf('nameEn', 'Name (En)', 'ltr')}
          ${pf('titleAr', 'المسمى الوظيفي (اختياري)')} ${pf('titleEn', 'Job Title (En - اختياري)', 'ltr')}
          ${pf('email', 'الإيميل', 'ltr')} ${pf('phone', 'التليفون', 'ltr')}
          ${pf('cityAr', 'المدينة (عربي)')} ${pf('cityEn', 'City (En)', 'ltr')}
          ${pf('linkedin', 'LinkedIn', 'ltr')} ${pf('website', 'موقع/Portfolio', 'ltr')}
          ${pf('birthdate', 'تاريخ الميلاد (اختياري)', 'ltr')}
        </div>
        <div class="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-700/50">
          <div><label class="fld !text-[10px]">صورة شخصية</label><input type="file" accept="image/*" class="input-field !py-1 !text-[10px]" onchange="bUploadImg(this,'photo')"></div>
          <div><label class="fld !text-[10px]">لوجو</label><input type="file" accept="image/*" class="input-field !py-1 !text-[10px]" onchange="bUploadImg(this,'logo')"></div>
          <div><label class="fld !text-[10px]">توقيع</label><input type="file" accept="image/*" class="input-field !py-1 !text-[10px]" onchange="bUploadImg(this,'signature')"></div>
        </div>
        <div class="flex gap-2 mt-1 text-xs">
          ${p.photo ? '<button class="mini-btn danger" onclick="bPersonal(\'photo\',\'\');renderBuilderForm()">حذف الصورة</button>' : ''}
          ${p.logo ? '<button class="mini-btn danger" onclick="bPersonal(\'logo\',\'\');renderBuilderForm()">حذف اللوجو</button>' : ''}
          ${p.signature ? '<button class="mini-btn danger" onclick="bPersonal(\'signature\',\'\');renderBuilderForm()">حذف التوقيع</button>' : ''}
        </div>
      </div>
    </div>
    
    <div id="b-sections" class="space-y-2">${sections}</div>
    
    <div class="mt-3">
      <button class="btn-primary w-full !py-2 text-sm shadow-md !bg-gradient-to-r !from-indigo-600 !to-purple-600" onclick="bOpenAddSectionModal()"><i class="fas fa-plus ml-1.5"></i>إضافة قسم جديد للسيرة الذاتية</button>
    </div>

    ${bCustomizationPanel()}
  `;
}

function bPersonal(k, v) {
  if (!B.data.personal) B.data.personal = {};
  B.data.personal[k] = v;
  if (k === 'nameAr' || k === 'nameEn') { B.data.personal.fullName = B.data.personal.nameAr; B.data.personal.fullNameEn = B.data.personal.nameEn; }
  if (k === 'titleAr' || k === 'titleEn') { B.data.personal.jobTitle = B.data.personal.titleAr; B.data.personal.jobTitleEn = B.data.personal.titleEn; }
  bTouched();
  bPreviewDebounced();
}

let _pvTimer = null;
function bPreviewDebounced() { if (_pvTimer) clearTimeout(_pvTimer); _pvTimer = setTimeout(bPreview, 300); }

function bUploadImg(input, key) {
  const f = input.files[0];
  if (!f) return;
  if (f.size > 1024 * 1024) return toast('الصورة كبيرة — أقصى حجم 1MB', 'err');
  const rd = new FileReader();
  rd.onload = () => { bPersonal(key, rd.result); renderBuilderForm(); toast('اترفعت ✅'); };
  rd.readAsDataURL(f);
}

/* ---------- sections ---------- */
function bSectionCard(sec, i) {
  const def = SECTION_TYPES[sec.type] || { ar: sec.type, icon: 'fa-list', kind: 'list' };
  const items = (sec.items || []).map((it, j) => bItemCard(sec, i, it, j)).join('');
  const isTextKind = def.kind === 'text';

  return `
  <div class="section-card ${sec.visible === false ? 'opacity-50' : ''} collapsed" data-idx="${i}">
    <div class="section-head" onclick="bToggleCollapse(${i})">
      <span class="drag-handle" onclick="event.stopPropagation()"><i class="fas fa-grip-vertical"></i></span>
      <i class="fas ${def.icon} text-indigo-400" onclick="bToggleCollapse(${i})"></i>
      <span class="font-bold flex-1 cursor-pointer" onclick="bToggleCollapse(${i})">${bEsc(sec.titleAr || def.ar)} <span class="text-xs text-slate-400 font-normal">(${isTextKind ? ((sec.textAr || sec.textEn) ? '1' : '0') : (sec.items || []).length})</span></span>
      <i class="fas fa-chevron-down text-slate-400 text-xs transition-transform cursor-pointer ml-1" onclick="bToggleCollapse(${i})"></i>
      
      <!-- Quick Section AI Button -->
      <button class="mini-btn !bg-violet-500/20 !text-violet-300 hover:!bg-violet-500/40" title="مساعد الذكاء الاصطناعي لهذا القسم" onclick="event.stopPropagation(); bSectionAIModal(${i})"><i class="fas fa-wand-magic-sparkles"></i> AI</button>
      
      <button class="mini-btn" title="أعلى" onclick="bMoveSection(${i},-1)"><i class="fas fa-chevron-up"></i></button>
      <button class="mini-btn" title="أسفل" onclick="bMoveSection(${i},1)"><i class="fas fa-chevron-down"></i></button>
      <button class="mini-btn" title="إظهار/إخفاء" onclick="bToggleVisible(${i})"><i class="fas ${sec.visible === false ? 'fa-eye-slash text-slate-400' : 'fa-eye text-emerald-400'}"></i></button>
      <button class="mini-btn" title="نسخ القسم" onclick="bDupSection(${i})"><i class="fas fa-copy"></i></button>
      <button class="mini-btn danger" title="حذف" onclick="bDelSection(${i})"><i class="fas fa-trash"></i></button>
    </div>
    <div class="section-body" style="display:none;">
      <div class="grid grid-cols-2 gap-2 mb-2">
        <div><label class="fld">عنوان القسم (عربي)</label><input class="input-field !py-1.5" value="${bEsc(sec.titleAr || '')}" placeholder="${bEsc(def.ar)}" oninput="bSecField(${i},'titleAr',this.value)"></div>
        <div><label class="fld">Section Title (En)</label><input class="input-field !py-1.5" dir="ltr" value="${bEsc(sec.titleEn || '')}" placeholder="${bEsc(def.en || '')}" oninput="bSecField(${i},'titleEn',this.value)"></div>
      </div>
      ${isTextKind ? `
        <div class="space-y-2 mb-2">
          <div><label class="fld">محتوى ونص القسم (عربي)</label><textarea class="input-field !py-1.5 text-xs" rows="3" oninput="bSecField(${i},'textAr',this.value)">${bEsc(sec.textAr || '')}</textarea></div>
          <div><label class="fld">Section Content (En)</label><textarea class="input-field !py-1.5 text-xs" dir="ltr" rows="3" oninput="bSecField(${i},'textEn',this.value)">${bEsc(sec.textEn || '')}</textarea></div>
        </div>
      ` : ''}
      ${def.kind === 'skills' ? `<label class="flex items-center gap-2 text-xs text-slate-400 mb-2"><input type="checkbox" ${sec.showBars ? 'checked' : ''} onchange="bSecField(${i},'showBars',this.checked)"> عرض كأشرطة مستوى بدل شرائح</label>` : ''}
      ${items}
      ${!isTextKind ? `<button class="btn-ghost w-full !py-1.5 !text-sm mt-1" onclick="bAddItem(${i})"><i class="fas fa-plus ml-1"></i>إضافة عنصر للقسم</button>` : ''}
    </div>
  </div>`;
}

function bToggleCollapse(i) {
  const card = document.querySelector(`.section-card[data-idx="${i}"]`);
  if (!card) return;
  const isCollapsed = card.classList.toggle('collapsed');
  const body = card.querySelector('.section-body');
  if (body) {
    body.style.display = isCollapsed ? 'none' : 'block';
  }
  const chev = card.querySelector('.fa-chevron-down');
  if (chev) chev.style.transform = isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)';
}

function bItemCard(sec, i, it, j) {
  const def = SECTION_TYPES[sec.type] || { kind: 'list' };
  const kind = def.kind;
  const F = (k, label, val, dir, full) => `<div class="${full ? 'col-span-2' : ''}"><label class="fld">${label}</label><input class="input-field !py-1.5" ${dir ? 'dir="' + dir + '"' : ''} value="${bEsc(val || '')}" oninput="bItemField(${i},${j},'${k}',this.value)"></div>`;
  const T = (k, label, val, rows) => `<div class="col-span-2"><label class="fld">${label}</label><textarea class="input-field !py-1.5" rows="${rows || 2}" oninput="bItemField(${i},${j},'${k}',this.value)">${bEsc(val || '')}</textarea></div>`;
  let fields = '';
  if (kind === 'text') {
    fields = T('textAr', 'النص (عربي)', it.textAr, 3) + T('textEn', 'Text (En)', it.textEn, 3);
  } else if (kind === 'timeline') {
    fields = F('roleAr', 'المسمى (عربي)', it.roleAr) + F('roleEn', 'Role (En)', it.roleEn, 'ltr')
      + F('orgAr', 'الجهة/الشركة (عربي)', it.orgAr || it.companyAr) + F('orgEn', 'Organization (En)', it.orgEn || it.companyEn, 'ltr')
      + F('start', 'من', it.start, 'ltr') + F('end', 'إلى', it.end, 'ltr')
      + `<div class="col-span-2"><label class="flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" ${it.current ? 'checked' : ''} onchange="bItemField(${i},${j},'current',this.checked)"> شغال فيها حالياً</label></div>`
      + T('descAr', 'الوصف والإنجازات (عربي)', it.descAr, 3) + T('descEn', 'Description & KPIs (En)', it.descEn, 3);
  } else if (kind === 'education') {
    fields = F('degreeAr', 'الدرجة العلمية (عربي)', it.degreeAr) + F('degreeEn', 'Degree (En)', it.degreeEn, 'ltr')
      + F('schoolAr', 'الجامعة/المؤسسة (عربي)', it.schoolAr) + F('schoolEn', 'School (En)', it.schoolEn, 'ltr')
      + F('year', 'سنة التخرج', it.year, 'ltr') + F('gpa', 'المعدل GPA', it.gpa, 'ltr');
  } else if (kind === 'skills') {
    fields = F('nameAr', 'المهارة (عربي)', it.nameAr) + F('nameEn', 'Skill (En)', it.nameEn, 'ltr')
      + `<div class="col-span-2"><label class="fld">المستوى: <span id="lv-${i}-${j}">${it.level || 4}</span>/5</label><input type="range" min="1" max="5" value="${it.level || 4}" class="w-full" oninput="document.getElementById('lv-${i}-${j}').textContent=this.value; bItemField(${i},${j},'level',+this.value)"></div>`;
  } else if (kind === 'languages') {
    fields = F('nameAr', 'اللغة (عربي)', it.nameAr) + F('nameEn', 'Language (En)', it.nameEn, 'ltr')
      + F('levelAr', 'المستوى (عربي)', it.levelAr) + F('levelEn', 'Level (En)', it.levelEn, 'ltr')
      + `<div class="col-span-2"><label class="fld">المستوى الرقمي: <span id="lv-${i}-${j}">${it.level || 4}</span>/5</label><input type="range" min="1" max="5" value="${it.level || 4}" class="w-full" oninput="document.getElementById('lv-${i}-${j}').textContent=this.value; bItemField(${i},${j},'level',+this.value)"></div>`;
  } else if (kind === 'certs') {
    fields = F('nameAr', 'اسم الشهادة / الدورة (عربي)', it.nameAr) + F('nameEn', 'Certificate / Course (En)', it.nameEn, 'ltr')
      + F('orgAr', 'الجهة المانحة (عربي)', it.orgAr || it.issuerAr) + F('orgEn', 'Issuer (En)', it.orgEn || it.issuerEn, 'ltr')
      + F('year', 'السنة', it.year, 'ltr');
  } else if (kind === 'references') {
    fields = F('nameAr', 'الاسم', it.nameAr) + F('nameEn', 'Name (En)', it.nameEn, 'ltr')
      + F('titleAr', 'الصفة/الجهة', it.titleAr) + F('phone', 'التواصل', it.phone, 'ltr');
  } else {
    fields = F('textAr', 'العنصر (عربي)', it.textAr, null, false) + F('textEn', 'Item (En)', it.textEn, 'ltr', false);
  }
  return `
  <div class="item-card">
    <div class="flex items-center gap-1 mb-1">
      <span class="text-xs text-slate-400 flex-1">عنصر ${j + 1}</span>
      <button class="mini-btn" onclick="bMoveItem(${i},${j},-1)"><i class="fas fa-chevron-up"></i></button>
      <button class="mini-btn" onclick="bMoveItem(${i},${j},1)"><i class="fas fa-chevron-down"></i></button>
      <button class="mini-btn" onclick="bDupItem(${i},${j})"><i class="fas fa-copy"></i></button>
      <button class="mini-btn danger" onclick="bDelItem(${i},${j})"><i class="fas fa-trash"></i></button>
    </div>
    <div class="grid grid-cols-2 gap-2">${fields}</div>
  </div>`;
}

function bSecField(i, k, v) { B.data.sections[i][k] = v; bTouched(); bPreviewDebounced(); }
function bItemField(i, j, k, v) { B.data.sections[i].items[j][k] = v; bTouched(); bPreviewDebounced(); }

function bOpenAddSectionModal() {
  const opts = Object.entries(SECTION_TYPES).map(([k, v]) => `
    <button class="glass p-3 rounded-xl card-hover flex items-center gap-3 text-right" onclick="bAddSectionWithType('${k}')">
      <div class="w-10 h-10 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
        <i class="fas ${v.icon}"></i>
      </div>
      <div>
        <div class="font-bold text-sm text-slate-100">${bEsc(v.ar)}</div>
        <div class="text-xs text-slate-400">${bEsc(v.en)}</div>
      </div>
    </button>
  `).join('');

  openModal(`
    <h3 class="font-bold text-lg mb-3"><i class="fas fa-plus-circle text-indigo-400 ml-2"></i>إضافة قسم جديد للسيرة الذاتية</h3>
    <p class="text-xs text-slate-400 mb-4">اختر نوع القسم الذي تريد إضافته للسيرة الذاتية:</p>
    <div class="grid grid-cols-2 gap-2.5 max-h-96 overflow-y-auto pr-1">${opts}</div>
    <div class="flex justify-end mt-4"><button class="btn-ghost" onclick="closeModal()">إلغاء</button></div>
  `, true);
}

function bAddSectionWithType(type) {
  closeModal();
  const def = SECTION_TYPES[type] || SECTION_TYPES.custom;
  B.data.sections.push({
    id: bid(),
    type: type,
    titleAr: def.ar,
    titleEn: def.en,
    visible: true,
    items: [{}]
  });
  bTouched();
  renderBuilderForm();
  bPreview();
  toast('تم إضافة قسم ' + def.ar + ' ✅');
}

function bDelSection(i) { confirmDialog('حذف القسم ده بكل عناصره؟', () => { B.data.sections.splice(i, 1); bTouched(); renderBuilderForm(); bPreview(); }); }
function bDupSection(i) {
  const copy = JSON.parse(JSON.stringify(B.data.sections[i]));
  copy.id = bid();
  B.data.sections.splice(i + 1, 0, copy);
  bTouched(); renderBuilderForm(); bPreview();
}
function bToggleVisible(i) { B.data.sections[i].visible = B.data.sections[i].visible === false; bTouched(); renderBuilderForm(); bPreview(); }
function bMoveSection(i, d) {
  const j = i + d;
  if (j < 0 || j >= B.data.sections.length) return;
  const t = B.data.sections[i]; B.data.sections[i] = B.data.sections[j]; B.data.sections[j] = t;
  bTouched(); renderBuilderForm(); bPreview();
}
function bAddItem(i) { if (!B.data.sections[i].items) B.data.sections[i].items = []; B.data.sections[i].items.push({}); bTouched(); renderBuilderForm(); document.querySelector(`.section-card[data-idx="${i}"]`)?.classList.remove('collapsed'); }
function bDelItem(i, j) { B.data.sections[i].items.splice(j, 1); bTouched(); renderBuilderForm(); document.querySelector(`.section-card[data-idx="${i}"]`)?.classList.remove('collapsed'); bPreview(); }
function bDupItem(i, j) { B.data.sections[i].items.splice(j + 1, 0, JSON.parse(JSON.stringify(B.data.sections[i].items[j]))); bTouched(); renderBuilderForm(); document.querySelector(`.section-card[data-idx="${i}"]`)?.classList.remove('collapsed'); bPreview(); }
function bMoveItem(i, j, d) {
  const arr = B.data.sections[i].items, k = j + d;
  if (k < 0 || k >= arr.length) return;
  const t = arr[j]; arr[j] = arr[k]; arr[k] = t;
  bTouched(); renderBuilderForm(); document.querySelector(`.section-card[data-idx="${i}"]`)?.classList.remove('collapsed'); bPreview();
}

/* ---------- Section AI Assistant Modal ---------- */
function bSectionAIModal(secIndex) {
  const sec = B.data.sections[secIndex];
  if (!sec) return;
  const secTitleStr = sec.titleAr || (SECTION_TYPES[sec.type] || {}).ar || 'القسم';
  
  openModal(`
    <h3 class="font-bold text-lg mb-2"><i class="fas fa-wand-magic-sparkles text-violet-400 ml-2"></i>مساعد الذكاء الاصطناعي لقسم (${bEsc(secTitleStr)})</h3>
    <p class="text-xs text-slate-400 mb-4">اختر الإجراء المطلوب لتعديل هذا القسم تحديداً بالذكاء الاصطناعي:</p>
    
    <div class="space-y-2 mb-4">
      <button class="btn-ghost w-full !justify-start text-sm" onclick="runSectionAI(${secIndex}, 'rewrite')">
        <i class="fas fa-sparkles ml-2 text-amber-400"></i>🪄 إعادة صياغة احترافية وتقوية المصطلحات (ATS-Friendly)
      </button>
      <button class="btn-ghost w-full !justify-start text-sm" onclick="runSectionAI(${secIndex}, 'shorten')">
        <i class="fas fa-compress ml-2 text-sky-400"></i>✂️ اختصار وتكثيف النص ليكون مركزاً
      </button>
      <button class="btn-ghost w-full !justify-start text-sm" onclick="runSectionAI(${secIndex}, 'kpi')">
        <i class="fas fa-chart-line ml-2 text-emerald-400"></i>📊 تزويد أرقام وإنجازات قابلة للقياس (KPIs & Metrics)
      </button>
      <button class="btn-ghost w-full !justify-start text-sm" onclick="runSectionAI(${secIndex}, 'translate')">
        <i class="fas fa-language ml-2 text-violet-400"></i>🌐 استكمال الترجمة التلقائية (عربي ↔ إنجليزي)
      </button>
    </div>

    <div class="pt-3 border-t border-slate-500/20">
      <label class="fld mb-1">أو اكتب طلباً مخصصاً للذكاء الاصطناعي:</label>
      <div class="flex gap-2">
        <input id="sec-ai-prompt" class="input-field !py-1.5 flex-1" placeholder="مثال: أضف مهارات أمن معلومات / اختصر إلى 3 نقاط فقط">
        <button class="btn-primary !py-1.5 text-xs" onclick="runSectionAI(${secIndex}, 'custom')">تنفيذ</button>
      </div>
    </div>

    <div id="sec-ai-status" class="text-xs text-slate-400 mt-3"></div>
    <div class="flex justify-end mt-4"><button class="btn-ghost" onclick="closeModal()">إغلاق</button></div>
  `, true);
}

async function runSectionAI(secIndex, action) {
  const sec = B.data.sections[secIndex];
  if (!sec) return;
  const st = document.getElementById('sec-ai-status');
  if (st) st.innerHTML = '<div class="spinner !w-4 !h-4 !border-2 inline-block ml-1"></div> جاري التعديل بالذكاء الاصطناعي...';

  const customPrompt = action === 'custom' ? (document.getElementById('sec-ai-prompt')?.value || '').trim() : '';

  const actionPrompts = {
    rewrite: 'أعد صياغة هذا القسم بأسلوب مهني رفيع وتعبيرات قوية تناسب أنظمة التوظيف والـ ATS.',
    shorten: 'اختصر كود هذا القسم وركز على النقاط الجوهرية بدون حشو.',
    kpi: 'أعد صياغة الخبرات/النقاط في هذا القسم بوضع أرقام ونسب مئوية وإنجازات محددة (% وساعات وريال).',
    translate: 'ترجم جميع الحقول في هذا القسم: أي حقل Ar فاضي ترجمه من En والعكس.',
    custom: customPrompt || 'حسّن هذا القسم بأسلوب احترافي.'
  };

  const prompt = `${actionPrompts[action] || actionPrompts.rewrite}
بيانات هذا القسم JSON الحالية:
${JSON.stringify(sec)}
أرجع نفس الـ JSON الخاص بهذا القسم فقط معدّلاً، بدون أي شرح أو markdown فنس.`;

  try {
    const { data } = await api.post('/ai/generate', { prompt, task: 'assist_section', resume_id: B.id });
    const m = data.text.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('رد غير صالح');
    const updSec = JSON.parse(m[0]);
    
    // Maintain section ID
    updSec.id = sec.id;
    B.data.sections[secIndex] = updSec;

    bTouched();
    renderBuilderForm();
    bPreview();
    closeModal();
    toast('تم تعديل القسم بنجاح ✅ (' + bEsc(data.provider) + ')');
  } catch (e) {
    if (st) st.innerHTML = '<span class="text-rose-400"><i class="fas fa-circle-xmark ml-1"></i> ' + bEsc(e.message || 'فشل التعديل') + '</span>';
  }
}

/* ---------- customization panel ---------- */
function bCustomizationPanel() {
  const c = B.cust || {};
  const fontOptsAr = bRenderFontOptions('ar', c.fontAr);
  const fontOptsEn = bRenderFontOptions('en', c.fontEn);

  return `
  <div class="section-card mt-3 collapsed" id="b-cust-card">
    <div class="section-head" onclick="document.getElementById('b-cust-card').classList.toggle('collapsed')">
      <i class="fas fa-palette text-pink-400"></i><span class="font-bold">التخصيص والألوان والخطوط (20 خط عربي + 16 خط إنجليزي)</span>
      <i class="fas fa-chevron-down mr-auto text-slate-400 text-xs"></i>
    </div>
    <div class="section-body">
      <div class="grid grid-cols-2 gap-2">
        <div><label class="fld">اللون الأساسي</label><input type="color" class="input-field !p-1 !h-9" value="${bEsc(c.themeColor || '#1a3a5c')}" oninput="bCust('themeColor', this.value)"></div>
        <div><label class="fld">لون التمييز</label><input type="color" class="input-field !p-1 !h-9" value="${bEsc(c.accentColor || '#2d6da3')}" oninput="bCust('accentColor', this.value)"></div>
        <div><label class="fld">خط النص العربي (20 خط)</label><select id="b-cust-font-ar" class="input-field !py-1.5 text-xs font-semibold" onchange="bCust('fontAr', this.value)">${fontOptsAr}</select></div>
        <div><label class="fld">خط النص الإنجليزي (16 خط)</label><select id="b-cust-font-en" class="input-field !py-1.5 text-xs font-semibold" onchange="bCust('fontEn', this.value)">${fontOptsEn}</select></div>
        <div><label class="fld">حجم الخط: <span id="cs-fs">${c.fontSize || 14}</span>px</label><input type="range" min="9" max="24" value="${c.fontSize || 14}" class="w-full" oninput="document.getElementById('cs-fs').textContent=this.value; bCust('fontSize', +this.value)"></div>
        <div><label class="fld">تباعد الأسطر: <span id="cs-lh">${c.lineHeight || 1.55}</span></label><input type="range" min="1.1" max="2.2" step="0.05" value="${c.lineHeight || 1.55}" class="w-full" oninput="document.getElementById('cs-lh').textContent=this.value; bCust('lineHeight', +this.value)"></div>
        <div><label class="fld">التباعد بين الأقسام: <span id="cs-sg">${c.secGap || 16}</span>px</label><input type="range" min="2" max="40" value="${c.secGap || 16}" class="w-full" oninput="document.getElementById('cs-sg').textContent=this.value; bCust('secGap', +this.value)"></div>
        <div><label class="fld">التباعد بين العناصر: <span id="cs-ig">${c.itemGap || 8}</span>px</label><input type="range" min="1" max="24" value="${c.itemGap || 8}" class="w-full" oninput="document.getElementById('cs-ig').textContent=this.value; bCust('itemGap', +this.value)"></div>
        <div><label class="fld">الهوامش الخارجية: <span id="cs-mg">${c.margin || 40}</span>px</label><input type="range" min="10" max="80" value="${c.margin || 40}" class="w-full" oninput="document.getElementById('cs-mg').textContent=this.value; bCust('margin', +this.value)"></div>
        <div class="flex flex-col justify-end gap-1">
          <label class="flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" ${c.showIcons !== false ? 'checked' : ''} onchange="bCust('showIcons', this.checked)"> إظهار أيقونات الأقسام</label>
          <label class="flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" ${c.showPhoto !== false ? 'checked' : ''} onchange="bCust('showPhoto', this.checked)"> إظهار الصورة الشخصية</label>
        </div>
      </div>
      <div class="flex gap-2 mt-3">
        <button class="btn-primary !py-1.5 !text-xs flex-1 !bg-gradient-to-r !from-indigo-600 !to-violet-600 shadow-md" onclick="bAutoFitSinglePage()"><i class="fas fa-compress-arrows-alt ml-1"></i>ضبط تلقائي لاستيعاب السيرة في صفحة واحدة ⚡</button>
        <button class="btn-ghost !py-1.5 !text-xs" onclick="bGenQR()"><i class="fas fa-qrcode ml-1"></i>${c.qrDataUrl ? 'تحديث QR' : 'كود QR'}</button>
        ${c.qrDataUrl ? '<button class="mini-btn danger" onclick="bCust(\'qrDataUrl\',\'\');renderBuilderForm()"><i class="fas fa-trash"></i></button>' : ''}
      </div>
    </div>
  </div>`;
}

function bAutoFitSinglePage(silent = false) {
  const previewPage = document.querySelector('#b-preview .cv-page') || document.querySelector('.cv-page');
  if (!previewPage) return;
  let currentHeight = previewPage.scrollHeight;

  if (currentHeight > 1115) {
    // Compress long content to fit 1 single page
    const ratio = Math.max(0.74, 1115 / currentHeight);
    const newFs = Math.max(10.5, Math.round(((B.cust.fontSize || 14) * ratio) * 10) / 10);
    const newLh = Math.max(1.22, Math.round(((B.cust.lineHeight || 1.55) * ratio) * 100) / 100);
    const newMg = Math.max(16, Math.round((B.cust.margin || 40) * ratio));
    const newSecGap = Math.max(12, Math.round((B.cust.secGap || 24) * ratio));
    const newItemGap = Math.max(8, Math.round((B.cust.itemGap || 14) * ratio));

    B.cust.fontSize = newFs;
    B.cust.lineHeight = newLh;
    B.cust.margin = newMg;
    B.cust.secGap = newSecGap;
    B.cust.itemGap = newItemGap;

    bTouched();
    renderBuilderForm();
    bPreview();
    if (!silent) toast(`تم ضغط السيرة لتستوعب صفحة واحدة A4! (خط: ${newFs}px) ✅`);
  } else if (currentHeight < 980) {
    // Expand short/medium content to fill the full A4 page elegantly
    const ratio = Math.min(1.35, 1070 / currentHeight);
    const newFs = Math.min(16, Math.round(((B.cust.fontSize || 14) * ratio) * 10) / 10);
    const newLh = Math.min(1.85, Math.round(((B.cust.lineHeight || 1.55) * ratio) * 100) / 100);
    const newMg = Math.min(54, Math.round((B.cust.margin || 40) * ratio));
    const newSecGap = Math.min(36, Math.round((B.cust.secGap || 24) * ratio));
    const newItemGap = Math.min(22, Math.round((B.cust.itemGap || 14) * ratio));

    B.cust.fontSize = newFs;
    B.cust.lineHeight = newLh;
    B.cust.margin = newMg;
    B.cust.secGap = newSecGap;
    B.cust.itemGap = newItemGap;

    bTouched();
    renderBuilderForm();
    bPreview();
    if (!silent) toast(`تمت توسعة وتعبئة السيرة لتغطي الصفحة بالكامل بدون حواشي فارغة! (خط: ${newFs}px) 🎨✅`);
  } else if (!silent) {
    toast('السيرة الذاتية متناسقة ومكتملة في صفحة واحدة بالفعل 👍', 'info');
  }
}

function bCust(k, v) {
  if (!B) return;
  if (!B.cust) B.cust = {};
  B.cust[k] = v;

  if (k === 'fontAr') {
    ['b-font-ar', 'b-prev-font-ar', 'b-cust-font-ar', 'pdf-font-select'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.value !== v) el.value = v;
    });
  }
  if (k === 'fontEn') {
    ['b-font-en', 'b-prev-font-en', 'b-cust-font-en', 'pdf-font-en-select'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.value !== v) el.value = v;
    });
  }

  bTouched();
  bPreview();
}

async function bGenQR() {
  try {
    await loadScript('https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js');
    const url = location.origin + '/cv/' + B.resume.public_slug;
    const dataUrl = await window.QRCode.toDataURL(url, { width: 200, margin: 1 });
    bCust('qrDataUrl', dataUrl);
    renderBuilderForm();
    toast('QR اتضاف — بيوجّه للرابط العام ✅');
  } catch (e) { toast('فشل توليد QR', 'err'); }
}

/* ---------- versions ---------- */
async function bVersionsModal() {
  openModal('<div class="spinner mx-auto my-8"></div>', true);
  let vers = [];
  try { vers = (await api.get('/resumes/' + B.id + '/versions')).data; } catch (e) {}
  const rows = vers.map(v => `
    <div class="flex items-center gap-3 py-2.5 border-b border-slate-500/10 last:border-0">
      <i class="fas fa-clock-rotate-left text-amber-400"></i>
      <div class="flex-1"><div class="text-sm font-semibold">${bEsc(v.note || 'نسخة')}</div>
        <div class="text-xs text-slate-400">${fmtDate(v.created_at)}</div></div>
      <button class="btn-ghost !py-1 !px-3 !text-xs" onclick="bRestoreVersion(${v.id})"><i class="fas fa-rotate-right ml-1"></i>استعادة</button>
    </div>`).join('');
  openModal(`
    <h3 class="font-bold text-lg mb-3"><i class="fas fa-clock-rotate-left text-amber-400 ml-2"></i>سجل الإصدارات (${vers.length})</h3>
    <p class="text-xs text-slate-400 mb-3">بنحتفظ بآخر 30 نسخة. الاستعادة بتحفظ نسخة من الوضع الحالي الأول.</p>
    <div class="max-h-80 overflow-y-auto">${rows || '<p class="text-slate-400 text-sm py-4 text-center">مفيش إصدارات لسه</p>'}</div>
    <div class="flex justify-end mt-4"><button class="btn-ghost" onclick="closeModal()">إغلاق</button></div>`, true);
}

async function bRestoreVersion(vid) {
  try {
    await api.post('/resumes/' + B.id + '/restore/' + vid);
    closeModal(); toast('اتم الاستعادة ✅');
    openBuilder(B.id);
  } catch (e) { toast('فشل الاستعادة', 'err'); }
}

/* ---------- AI assist ---------- */
function bAIModal() {
  openModal(`
    <h3 class="font-bold text-lg mb-4"><i class="fas fa-wand-magic-sparkles text-violet-400 ml-2"></i>مساعد الذكاء الاصطناعي الشامل</h3>
    <div class="space-y-2">
      <button class="btn-primary w-full !bg-gradient-to-r !from-purple-600 !to-indigo-600 !justify-start my-2 shadow-md" onclick="bOneShotAIModal()"><i class="fas fa-wand-magic-sparkles ml-2 text-amber-300"></i>توليد وتعبئة السيرة بالكامل من نص / معلومات دفعة واحدة 🚀</button>
      <button class="btn-ghost w-full !justify-start" onclick="bAIAction('summary')"><i class="fas fa-align-right ml-2 text-sky-400"></i>حسّن الملخص المهني للـ ATS</button>
      <button class="btn-ghost w-full !justify-start" onclick="bAIAction('skills')"><i class="fas fa-lightbulb ml-2 text-amber-400"></i>اقترح مهارات إضافية مطلوبة في السوق</button>
      <button class="btn-ghost w-full !justify-start" onclick="bAIAction('translate')"><i class="fas fa-language ml-2 text-emerald-400"></i>كمّل الترجمة الناقصة (عربي ↔ إنجليزي)</button>
      <button class="btn-ghost w-full !justify-start" onclick="bAIAction('improve')"><i class="fas fa-rocket ml-2 text-pink-400"></i>قوّي صياغة الخبرات (أفعال إنجاز + أرقام)</button>
    </div>
    <div id="b-ai-status" class="text-sm text-slate-400 mt-4"></div>
    <div class="flex justify-end mt-3"><button class="btn-ghost" onclick="closeModal()">إغلاق</button></div>`, true);
}

/* ---------- AI One-Shot Generation Modal ---------- */
function bOneShotAIModal() {
  const currentTplName = (TEMPLATE_DEFS[B.resume.template] || {}).name || 'القالب الحالي';
  openModal(`
    <h3 class="font-bold text-lg mb-2 flex items-center gap-2">
      <i class="fas fa-wand-magic-sparkles text-amber-400"></i>
      توليد وتعبئة السيرة الذاتية دفعة واحدة بالذكاء الاصطناعي
    </h3>
    <p class="text-xs text-slate-400 mb-3">
      ضع كامل معلومات صاحب السيرة الذاتية هنا جملة واحدة (سواء نص غير مرتب، أو CV قديم، أو نبذة عشوائية). سيقوم الذكاء الاصطناعي بتنظيم البيانات وتعبئة جميع الحقول وتوليد السيرة فوراً على القالب المختار حالياً (<b>${bEsc(currentTplName)}</b>):
    </p>

    <div class="mb-3">
      <label class="fld mb-1">بيانات والمعلومات (ضع كل التفاصيل جملة واحدة هنا):</label>
      <textarea id="oneshot-text" class="input-field !py-2 text-sm" rows="7" placeholder="مثال: أحمد محمد العتيبي، محاسب أول بالرياض، تليفون 0501234567، بريد ahmed@example.com، خبرة 5 سنوات في إعداد القوائم والزكاة بشركة الرياض المالية، بكالوريوس محاسبة جامعة الملك سعود 2019 بمعدل 4.5، مهارات تحليل مالي وإكسل متقدم واللغة الإنجليزية..."></textarea>
    </div>

    <div class="flex items-center gap-2 mb-4">
      <label class="fld shrink-0">لغة التوليد المطلوب والتنسيق:</label>
      <select id="oneshot-lang" class="input-field !py-1 text-xs !w-auto">
        <option value="ar" ${B.resume.language === 'ar' ? 'selected' : ''}>عربي</option>
        <option value="en" ${B.resume.language === 'en' ? 'selected' : ''}>English</option>
        <option value="bilingual" ${B.resume.language === 'bilingual' ? 'selected' : ''}>ثنائي اللغة (عربي + إنجليزي)</option>
      </select>
    </div>

    <div id="oneshot-status" class="text-xs text-slate-400 mb-3"></div>

    <div class="flex justify-end gap-2">
      <button class="btn-primary !bg-gradient-to-r !from-purple-600 !to-indigo-600 shadow-md" onclick="runOneShotAI()"><i class="fas fa-rocket ml-1"></i>توليد وتعبئة السيرة الذاتية الآن</button>
      <button class="btn-ghost" onclick="closeModal()">إلغاء</button>
    </div>
  `, true);
}

async function runOneShotAI() {
  const text = (document.getElementById('oneshot-text')?.value || '').trim();
  if (!text) return toast('اكتب أو إلصق المعلومات أولاً', 'err');

  const lang = document.getElementById('oneshot-lang')?.value || B.resume.language || 'ar';
  const st = document.getElementById('oneshot-status');
  if (st) st.innerHTML = '<div class="spinner !w-4 !h-4 !border-2 inline-block ml-1"></div> جاري تنظيم البيانات وتوليد محتوى السيرة الذاتية بالذكاء الاصطناعي...';

  const genId = (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'gen-' + Date.now());
  const reqId = genId;
  B.activeRequestId = reqId;

  try {
    let upd = null;
    const bilingualBuilderFn = (typeof window !== 'undefined' && window.buildBilingualResume) || (typeof buildBilingualResume === 'function' ? buildBilingualResume : null);
    const translateFn = (typeof window !== 'undefined' && window.translateResume) || (typeof translateResume === 'function' ? translateResume : null);
    const parserFn = (typeof window !== 'undefined' && window.parseUserRawResumeText) || (typeof parseUserRawResumeText === 'function' ? parseUserRawResumeText : null);

    if (bilingualBuilderFn) {
      upd = bilingualBuilderFn(text, genId, { targetLanguage: lang });
    } else if (translateFn) {
      upd = translateFn(text, { targetLanguage: lang });
    } else if (parserFn) {
      upd = parserFn(text, lang);
    }

    if (!upd || !upd.sections || !upd.personal) {
      try {
        const { data } = await api.post('/ai/generate', { prompt: text, task: 'full_resume', language: lang, resume_id: B.id });
        const m = (data.text || '').match(/\{[\s\S]*\}/);
        if (m) {
          const rawParsed = JSON.parse(m[0]);
          if (bilingualBuilderFn) {
            upd = bilingualBuilderFn(rawParsed, genId, { targetLanguage: lang });
          } else {
            upd = rawParsed;
          }
        }
      } catch (err) {
        console.warn('Backend AI fallback error:', err);
      }
    }

    if (B.activeRequestId !== reqId) {
      console.warn('Dropping stale AI generation response', reqId);
      return;
    }

    if (!upd || !upd.sections || !upd.personal) throw new Error('تعذر معالجة النص، يرجى التأكد من كتابة البيانات بوضوح');

    // Deep clone with structuredClone (or JSON clone fallback)
    const cloned = typeof structuredClone === 'function' ? structuredClone(upd) : JSON.parse(JSON.stringify(upd));

    // Retain existing uploaded photos/logos/signatures if any
    if (B.data && B.data.personal) {
      cloned.personal.photo = B.data.personal.photo || '';
      cloned.personal.logo = B.data.personal.logo || '';
      cloned.personal.signature = B.data.personal.signature || '';
    }

    cloned.generationId = genId;
    B.data = cloned;
    B.resume.language = lang;

    const bLangSelect = document.getElementById('b-lang');
    if (bLangSelect) bLangSelect.value = lang;

    bTouched();
    renderBuilderForm();
    bPreview();
    await bSave();
    closeModal();
    toast('تم تعبئة وتوليد السيرة الذاتية بنجاح على القالب المختار ✅');
  } catch (e) {
    if (st) st.innerHTML = '<span class="text-rose-400"><i class="fas fa-circle-xmark ml-1"></i> ' + bEsc(e.message || 'فشل التوليد') + '</span>';
  }
}

async function bAIAction(action) {
  const st = document.getElementById('b-ai-status');
  if (st) st.innerHTML = '<div class="spinner !w-5 !h-5 !border-2 inline-block ml-2"></div> الذكاء الاصطناعي شغال...';
  const dataJson = JSON.stringify(B.data);
  const prompts = {
    summary: 'حسّن الملخص المهني (قسم summary) في السيرة دي وخلّيه أقوى وأكثر إقناعاً ومناسب لأنظمة ATS.',
    skills: 'أضف مهارات إضافية مطلوبة في سوق العمل السعودي لنفس المجال في قسم skills (من غير حذف الموجود).',
    translate: 'كمّل كل الحقول الناقصة: أي حقل Ar فاضي ترجمه من En والعكس، في كل الأقسام والبيانات الشخصية.',
    improve: 'أعد صياغة أوصاف الخبرات (descAr/descEn) بأفعال قوية وأرقام وإنجازات قابلة للقياس.'
  };
  const prompt = `${prompts[action]}
دي بيانات السيرة الذاتية JSON:
${dataJson}
أرجع نفس الـ JSON كامل بعد التعديل فقط، بدون أي شرح أو markdown، بنفس البنية والمفاتيح بالظبط.`;

  try {
    const { data } = await api.post('/ai/generate', { prompt, task: 'assist_' + action, resume_id: B.id });
    const m = data.text.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('رد غير صالح');
    const upd = JSON.parse(m[0]);
    if (!upd.sections || !upd.personal) throw new Error('بنية غير صحيحة');
    upd.personal.photo = B.data.personal.photo || '';
    upd.personal.logo = B.data.personal.logo || '';
    upd.personal.signature = B.data.personal.signature || '';
    B.data = upd;
    bTouched(); renderBuilderForm(); bPreview();
    if (st) st.innerHTML = '<i class="fas fa-circle-check text-emerald-400 ml-1"></i> تم التعديل (' + bEsc(data.provider) + ') — شوف المعاينة';
    toast('التعديل اتطبق ✅');
  } catch (e) {
    const msg = (e.response && e.response.data && e.response.data.error) || e.message || 'فشل';
    if (st) st.innerHTML = '<i class="fas fa-circle-xmark text-rose-400 ml-1"></i> ' + bEsc(msg);
  }
}

/* ---------- share & export modal ---------- */
async function bSharePDFFile() {
  if (!B || !B.data) return toast('لا توجد سيرة مفتوحة للمشاركة', 'err');
  const p = (B && B.data && B.data.personal) || {};
  const filename = (p.nameAr || p.nameEn || (B && B.resume && B.resume.title) || 'CV-ATS') + '.pdf';
  const tpl = (B && B.resume && B.resume.template) || 'ats1';
  const lang = (B && B.resume && B.resume.language) || 'ar';
  const cust = B.cust || {};

  toast('جاري تجهيز ملف الـ PDF للمشاركة المباشرة... 📄📲');

  const ensureScript = (src, globalKey) => {
    return new Promise((resolve) => {
      if (window[globalKey] || window[globalKey.toLowerCase()]) return resolve(true);
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        existing.addEventListener('load', () => resolve(true));
        return setTimeout(() => resolve(!!window[globalKey]), 1500);
      }
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  };

  await ensureScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'html2canvas');
  await ensureScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'jspdf');

  const renderSandbox = document.createElement('div');
  renderSandbox.style.position = 'fixed';
  renderSandbox.style.left = '-9999px';
  renderSandbox.style.top = '0';
  renderSandbox.style.width = '794px';
  renderSandbox.style.minHeight = '1123px';
  renderSandbox.style.background = '#ffffff';
  renderSandbox.style.zIndex = '-9999';
  renderSandbox.style.opacity = '1';
  renderSandbox.style.pointerEvents = 'none';

  renderSandbox.innerHTML = renderTemplate(tpl, B.data, cust, lang);
  document.body.appendChild(renderSandbox);

  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await new Promise(r => setTimeout(r, 200));

    const targetEl = renderSandbox.querySelector('.cv-page') || renderSandbox;
    const html2canvasFunc = window.html2canvas;
    const jsPDFClass = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;

    if (html2canvasFunc && jsPDFClass) {
      const canvas = await html2canvasFunc(targetEl, {
        scale: 2.2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: 794,
        windowWidth: 1200
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      const pdf = new jsPDFClass({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);

      // Embed clickable PDF hyperlink annotations
      try {
        const targetRect = targetEl.getBoundingClientRect();
        const links = targetEl.querySelectorAll('a[href]');
        links.forEach((a) => {
          const href = a.getAttribute('href');
          if (!href) return;
          const rect = a.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 && targetRect.width > 0 && targetRect.height > 0) {
            const xMm = ((rect.left - targetRect.left) / targetRect.width) * 210;
            const yMm = ((rect.top - targetRect.top) / targetRect.height) * 297;
            const wMm = (rect.width / targetRect.width) * 210;
            const hMm = (rect.height / targetRect.height) * 297;
            pdf.link(xMm, yMm, wMm, hMm, { url: href });
          }
        });
      } catch (e) {}

      const pdfBlob = pdf.output('blob');
      const pdfFile = new File([pdfBlob], filename, { type: 'application/pdf' });

      // Native Device Share (WhatsApp, Telegram, AirDrop, etc.) with the actual PDF attached!
      if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        try {
          await navigator.share({
            files: [pdfFile],
            title: filename,
            text: '📄 ملف السيرة الذاتية المهنية: ' + (p.nameAr || p.nameEn || '')
          });
          toast('تمت مشاركة ملف الـ PDF بنجاح 📲✅');
          return;
        } catch (shareErr) {
          if (shareErr.name === 'AbortError') return; // User cancelled
        }
      }

      // If navigator.share with files is not supported (e.g. desktop browser):
      // Download the PDF file and open the share options modal with the direct file link!
      const blobUrl = URL.createObjectURL(pdfBlob);
      pdf.save(filename);
      bShareModal(blobUrl);
    }
  } catch (err) {
    console.error(err);
    toast('فشل تجهيز ملف المشاركة', 'err');
  } finally {
    if (renderSandbox.parentNode) {
      renderSandbox.parentNode.removeChild(renderSandbox);
    }
  }
}

function bShareModal(pdfBlobUrl) {
  if (!B || !B.data) return toast('لا توجد سيرة مفتوحة للمشاركة', 'err');
  const p = B.data.personal || {};
  const name = p.nameAr || p.nameEn || 'المتقدم';
  const title = B.resume.title || 'سيرة ذاتية احترافية';
  const slug = B.resume.public_slug || ('cv-' + B.id);
  const publicUrl = location.origin + '/?cv=' + slug;

  openModal(`
    <div class="text-center mb-3">
      <div class="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center text-xl mb-2">
        <i class="fas fa-file-pdf text-2xl text-emerald-400"></i>
      </div>
      <h3 class="font-bold text-lg">خيارات مشاركة وفتح ملف السيرة 🚀</h3>
      <p class="text-xs text-slate-400 mt-1">${bEsc(title)} — ${bEsc(name)}</p>
    </div>

    <!-- Direct File Actions: Share File / Open File -->
    <div class="space-y-2 mb-4">
      <button class="btn-primary w-full !py-2.5 !px-4 text-xs font-bold !bg-gradient-to-r !from-emerald-600 !to-teal-600 shadow-lg flex items-center justify-center gap-2" onclick="closeModal(); bSharePDFFile()">
        <i class="fa-brands fa-whatsapp text-lg"></i>
        <span>مشاركة ملف الـ PDF مباشرة عبر واتساب والتطبيقات 📲</span>
      </button>

      ${pdfBlobUrl ? `
      <a href="${pdfBlobUrl}" target="_blank" class="btn-ghost w-full !py-2 !px-4 text-xs font-bold border border-emerald-500/40 text-emerald-300 flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20">
        <i class="fas fa-arrow-up-right-from-square"></i>
        <span>فتح وعرض ملف الـ PDF الآن 👁️</span>
      </a>
      ` : `
      <button class="btn-ghost w-full !py-2 !px-4 text-xs font-bold border border-slate-700 text-slate-200 flex items-center justify-center gap-2" onclick="closeModal(); generateDirectPDF()">
        <i class="fas fa-download text-emerald-400"></i>
        <span>تنزيل نسخة PDF إلى الجهاز 📥</span>
      </button>
      `}
    </div>

    <!-- Direct Download Options -->
    <div class="border-t border-slate-700/60 pt-3">
      <div class="text-xs text-slate-400 font-bold mb-2.5">تنسيقات إضافية:</div>
      <div class="grid grid-cols-3 gap-2">
        <button class="btn-ghost !py-2 text-xs text-sky-300" onclick="closeModal(); exportDocx(${B.id})"><i class="fas fa-file-word ml-1 text-sky-400"></i>Word (DOCX)</button>
        <button class="btn-ghost !py-2 text-xs text-slate-300" onclick="closeModal(); exportTxt(${B.id})"><i class="fas fa-file-lines ml-1 text-amber-400"></i>نص ATS (TXT)</button>
        <button class="btn-ghost !py-2 text-xs text-purple-300" onclick="bPDFEditorModal()"><i class="fas fa-sliders ml-1 text-purple-400"></i>محرر PDF</button>
      </div>
    </div>

    <!-- Direct Download Options -->
    <div class="border-t border-slate-700/60 pt-3">
      <div class="text-xs text-slate-400 font-bold mb-2.5">تنزيل السيرة فوراً:</div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button class="btn-primary !bg-gradient-to-r !from-emerald-600 !to-teal-600 !py-2 text-xs font-bold shadow-md" onclick="closeModal(); generateDirectPDF()"><i class="fas fa-file-pdf ml-1"></i>PDF فوري</button>
        <button class="btn-ghost !py-2 text-xs text-sky-300" onclick="closeModal(); exportDocx(${B.id})"><i class="fas fa-file-word ml-1 text-sky-400"></i>Word (DOCX)</button>
        <button class="btn-ghost !py-2 text-xs text-slate-300" onclick="closeModal(); exportTxt(${B.id})"><i class="fas fa-file-lines ml-1 text-amber-400"></i>نص ATS (TXT)</button>
        <button class="btn-ghost !py-2 text-xs text-slate-300" onclick="bPDFEditorModal()"><i class="fas fa-sliders ml-1 text-purple-400"></i>محرر PDF</button>
      </div>
    </div>

    <div class="flex justify-end mt-4">
      <button class="btn-ghost" onclick="closeModal()">إغلاق</button>
    </div>
  `, true);
}

/* ---------- export menu & print PDF ---------- */
/* ---------- export menu & print PDF ---------- */
function bExportMenu() {
  if (!B) return toast('لا توجد سيرة مفتوحة للتصدير', 'err');
  const slug = B.resume?.public_slug || '';
  const p = (B && B.data && B.data.personal) || {};
  const candName = (p.nameAr || p.nameEn || (B && B.resume && B.resume.title) || 'CV-ATS').trim();
  
  openModal(`
    <div class="flex items-center justify-between border-b border-slate-700/50 pb-3 mb-4">
      <div class="flex items-center gap-2.5">
        <div class="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-lg shadow-inner">
          <i class="fas fa-file-export"></i>
        </div>
        <div>
          <h3 class="font-bold text-base text-white">خيارات تصدير ومشاركة السيرة الذاتية</h3>
          <p class="text-xs text-slate-400">${bEsc(candName)} — متوافق 100% مع أنظمة الـ ATS</p>
        </div>
      </div>
      <button class="mini-btn text-slate-400 hover:text-white" onclick="closeModal()"><i class="fas fa-xmark text-lg"></i></button>
    </div>

    <!-- 1. Primary Vector ATS PDF Export (Puppeteer 100% Selectable Text) -->
    <div class="bg-gradient-to-br from-emerald-950/90 via-slate-900 to-slate-900 border-2 border-emerald-500/50 rounded-2xl p-4 mb-3 shadow-xl">
      <div class="flex items-start justify-between gap-3 mb-3">
        <div class="flex items-center gap-2.5">
          <div class="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center text-xl font-black shadow-lg shadow-emerald-500/30 shrink-0">
            <i class="fas fa-file-pdf"></i>
          </div>
          <div>
            <div class="font-bold text-sm text-white flex items-center gap-1.5 flex-wrap">
              <span>تصدير PDF عالي الدقة</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">نص حقيقي 100% Vector ATS</span>
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">تصدير DOM نقي ومباشر بدون تحويل لصور، نصوص قابلة للتحديد والنسخ ومطابقة للمعاينة</div>
          </div>
        </div>
      </div>
      <button class="btn-primary w-full !py-2.5 !bg-gradient-to-r !from-emerald-500 !to-teal-500 hover:!from-emerald-400 hover:!to-teal-400 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2" onclick="closeModal(); exportVectorPdf()">
        <i class="fas fa-download text-amber-200 text-base"></i>
        <span>تنزيل ملف الـ PDF الآن 📥</span>
      </button>
    </div>

    <!-- 2. Quick Print & WhatsApp Action Grid -->
    <div class="grid grid-cols-2 gap-2.5 mb-4">
      <button class="glass p-3 rounded-xl border border-sky-500/40 hover:border-sky-400 hover:bg-slate-800/80 text-right transition-all flex items-center gap-3" onclick="closeModal(); exportVectorPdf(true)">
        <div class="w-9 h-9 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center text-base shrink-0"><i class="fas fa-print"></i></div>
        <div class="min-w-0">
          <div class="font-bold text-xs text-white truncate">طباعة A4 فورية</div>
          <div class="text-[10px] text-slate-400 truncate">طباعة نظيفة بدون أي هوامش</div>
        </div>
      </button>

      <button class="glass p-3 rounded-xl border border-emerald-500/40 hover:border-emerald-400 hover:bg-slate-800/80 text-right transition-all flex items-center gap-3" onclick="closeModal(); bShareWhatsApp()">
        <div class="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center text-base shrink-0"><i class="fab fa-whatsapp"></i></div>
        <div class="min-w-0">
          <div class="font-bold text-xs text-white truncate">مشاركة عبر واتساب</div>
          <div class="text-[10px] text-slate-400 truncate">إرسال رابط وملف السيرة</div>
        </div>
      </button>
    </div>

    <!-- 3. Additional Formats -->
    <div class="border-t border-slate-700/60 pt-3">
      <div class="text-xs text-slate-400 font-bold mb-2">تنسيقات إضافية:</div>
      <div class="grid grid-cols-3 gap-2">
        <button class="btn-ghost !py-2 text-xs text-sky-300" onclick="closeModal(); exportDocx(${B.id})"><i class="fas fa-file-word ml-1 text-sky-400"></i>Word (DOCX)</button>
        <button class="btn-ghost !py-2 text-xs text-slate-300" onclick="closeModal(); exportTxt(${B.id})"><i class="fas fa-file-lines ml-1 text-amber-400"></i>نص ATS (TXT)</button>
        <button class="btn-ghost !py-2 text-xs text-amber-300" onclick="closeModal(); exportJson(${B.id})"><i class="fas fa-code ml-1 text-amber-400"></i>نسخة (JSON)</button>
      </div>
    </div>

    ${slug ? `
    <div class="pt-3 mt-3 border-t border-slate-700/50 flex items-center justify-between gap-2">
      <span class="text-xs text-slate-400 truncate">رابط العرض المباشر: <span class="text-sky-300 font-mono">${bEsc(location.origin + '/?cv=' + slug)}</span></span>
      <button class="mini-btn text-xs text-sky-300 hover:text-white font-bold shrink-0" onclick="navigator.clipboard.writeText(location.origin+'/?cv=${slug}'); toast('تم نسخ الرابط المباشر بنجاح ✅')"><i class="fas fa-copy ml-1"></i>نسخ</button>
    </div>` : ''}
  `, true);
}

function bPDFEditorModal() {
  closeModal();
  if (!B || !B.data) return toast('لا توجد سيرة مفتوحة', 'err');

  const p = B.data.personal || {};
  const tpl = B.resume.template || 'ats1';
  const lang = B.resume.language || 'ar';
  const cust = B.cust || {};
  const cvHtml = renderTemplate(tpl, B.data, cust, lang);

  const fontOptsAr = bRenderFontOptions('ar', cust.fontAr);
  const fontOptsEn = bRenderFontOptions('en', cust.fontEn);

  openModal(`
    <div class="flex items-center justify-between border-b border-slate-700/50 pb-3 mb-3">
      <div class="flex items-center gap-2">
        <div class="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center text-lg font-bold">
          <i class="fas fa-file-pdf"></i>
        </div>
        <div>
          <h3 class="font-bold text-base text-white">المحرر الداخلي للـ PDF (Built-in PDF Editor & Real-Text Printing)</h3>
          <p class="text-[11px] text-slate-400">تعديل شكل الخط، الحجم، والألوان ومعاينة وطباعة السيرة كنص حقيقي 100% بدقة فيكتورية عالية</p>
        </div>
      </div>
      <button class="mini-btn text-slate-400 hover:text-white" onclick="closeModal()"><i class="fas fa-xmark text-lg"></i></button>
    </div>

    <!-- PDF Editor Live Control Strip -->
    <div class="bg-slate-900/90 p-3 rounded-2xl mb-4 border border-slate-700/80 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div class="flex items-center gap-2 flex-wrap">
        ${(lang !== 'en') ? `
        <label class="font-bold text-slate-300 flex items-center gap-1"><i class="fas fa-font text-amber-400"></i>الخط العربي:</label>
        <select id="pdf-font-select" class="input-field !py-1 !px-2 text-xs !w-auto font-semibold bg-slate-800 border-slate-700 text-amber-300" onchange="bSetPDFFont('fontAr', this.value)" title="تغيير نوع الخط العربي فوراً">
          ${fontOptsAr}
        </select>` : ''}

        ${(lang === 'en' || lang === 'bilingual') ? `
        <label class="font-bold text-slate-300 mr-2 flex items-center gap-1"><i class="fas fa-font text-sky-400"></i>English Font:</label>
        <select id="pdf-font-en-select" class="input-field !py-1 !px-2 text-xs !w-auto font-semibold bg-slate-800 border-slate-700 text-sky-300" onchange="bSetPDFFont('fontEn', this.value)" title="Choose English Font">
          ${fontOptsEn}
        </select>` : ''}

        <label class="font-bold text-slate-300 mr-2 flex items-center gap-1"><i class="fas fa-text-height text-indigo-400"></i>حجم الخط:</label>
        <select id="pdf-size-select" class="input-field !py-1 !px-2 text-xs !w-auto bg-slate-800 border-slate-700" onchange="bSetPDFFontSize(this.value)">
          <option value="11" ${cust.fontSize == 11 ? 'selected' : ''}>11px (مدمج جداً)</option>
          <option value="12" ${cust.fontSize == 12 ? 'selected' : ''}>12px (مدمج)</option>
          <option value="13" ${cust.fontSize == 13 ? 'selected' : ''}>13px (متوسط خفيف)</option>
          <option value="14" ${(!cust.fontSize || cust.fontSize == 14) ? 'selected' : ''}>14px (قياسي - موصى به)</option>
          <option value="15" ${cust.fontSize == 15 ? 'selected' : ''}>15px (واضح كبير)</option>
          <option value="16" ${cust.fontSize == 16 ? 'selected' : ''}>16px (عريض جداً)</option>
        </select>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <div class="flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700">
          <span class="text-slate-400 px-1 text-[11px]">المعاينة:</span>
          <button class="mini-btn !py-0.5 !px-2 text-[11px]" onclick="bScalePDFCanvas(0.85)">85%</button>
          <button class="mini-btn !py-0.5 !px-2 text-[11px] !bg-indigo-600 !text-white font-bold" id="pdf-zoom-100" onclick="bScalePDFCanvas(1)">100%</button>
          <button class="mini-btn !py-0.5 !px-2 text-[11px]" onclick="bScalePDFCanvas(1.15)">115%</button>
        </div>

        <button class="btn-primary !py-2 !px-4 shadow-xl !bg-gradient-to-r !from-emerald-600 !to-teal-600 hover:!from-emerald-500 hover:!to-teal-500 font-bold text-xs flex items-center gap-1.5 text-white" onclick="printFromPDFEditor()"><i class="fas fa-print text-amber-300"></i><span>طباعة / حفظ PDF نص حقيقي (100% Vector)</span></button>
        <button class="btn-ghost !py-2 !px-3 text-xs text-sky-300 hover:bg-sky-500/10 border border-sky-500/30 font-semibold" onclick="generateDirectPDF()"><i class="fas fa-download ml-1 text-sky-400"></i>تنزيل فوري</button>
      </div>
    </div>

    <!-- PDF Canvas Viewport -->
    <div class="pdf-editor-viewport bg-slate-950 p-4 md:p-6 rounded-2xl overflow-auto max-h-[65vh] flex justify-center border border-slate-800">
      <div id="pdf-editor-canvas" class="transition-transform origin-top duration-200 shadow-2xl">
        ${cvHtml}
      </div>
    </div>
  `, true);
}

function bSetPDFFont(typeOrFont, maybeFont) {
  if (!B) return;
  if (!B.cust) B.cust = {};
  if (typeOrFont === 'fontEn') {
    B.cust.fontEn = maybeFont;
    bCust('fontEn', maybeFont);
  } else if (typeOrFont === 'fontAr') {
    B.cust.fontAr = maybeFont;
    bCust('fontAr', maybeFont);
  } else {
    B.cust.fontAr = typeOrFont;
    bCust('fontAr', typeOrFont);
  }
  updatePDFEditorCanvas();
}

function bSetPDFFontSize(sz) {
  if (!B) return;
  if (!B.cust) B.cust = {};
  B.cust.fontSize = parseInt(sz, 10) || 14;
  bTouched();
  updatePDFEditorCanvas();
  bPreview();
}

function bScalePDFCanvas(sc) {
  const canvas = document.getElementById('pdf-editor-canvas');
  if (canvas) {
    canvas.style.transform = 'scale(' + sc + ')';
  }
}

function updatePDFEditorCanvas() {
  const canvas = document.getElementById('pdf-editor-canvas');
  if (!canvas || !B || !B.data) return;
  const tpl = B.resume.template || 'ats1';
  const lang = B.resume.language || 'ar';
  canvas.innerHTML = renderTemplate(tpl, B.data, B.cust, lang);
}

function printFromPDFEditor() {
  closeModal();
  setTimeout(() => {
    printResumePDF();
  }, 100);
}

async function generateDirectPDF() {
  if (!B || !B.data) return toast('لا توجد سيرة مفتوحة', 'err');
  
  const p = (B && B.data && B.data.personal) || {};
  const filename = (p.nameAr || p.nameEn || (B && B.resume && B.resume.title) || 'CV-ATS') + '.pdf';
  const tpl = (B && B.resume && B.resume.template) || 'ats1';
  const lang = (B && B.resume && B.resume.language) || 'ar';
  const cust = B.cust || {};

  toast('جاري تجهيز وتنزيل ملف الـ PDF عالي الدقة... 📄');

  const ensureScript = (src, globalKey) => {
    return new Promise((resolve) => {
      if (window[globalKey] || window[globalKey.toLowerCase()]) return resolve(true);
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        existing.addEventListener('load', () => resolve(true));
        return setTimeout(() => resolve(!!window[globalKey]), 1500);
      }
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  };

  await ensureScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'html2canvas');
  await ensureScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'jspdf');

  // Create isolated off-screen rendering sandbox at exact standard A4 width (794px)
  // This guarantees full rendering regardless of mobile screen width or hidden tabs!
  const renderSandbox = document.createElement('div');
  renderSandbox.style.position = 'fixed';
  renderSandbox.style.left = '-9999px';
  renderSandbox.style.top = '0';
  renderSandbox.style.width = '794px';
  renderSandbox.style.minHeight = '1123px';
  renderSandbox.style.background = '#ffffff';
  renderSandbox.style.zIndex = '-9999';
  renderSandbox.style.opacity = '1';
  renderSandbox.style.pointerEvents = 'none';

  renderSandbox.innerHTML = renderTemplate(tpl, B.data, cust, lang);
  document.body.appendChild(renderSandbox);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    await new Promise(r => setTimeout(r, 200));

    const targetEl = renderSandbox.querySelector('.cv-page') || renderSandbox;
    const html2canvasFunc = window.html2canvas;
    const jsPDFClass = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;

    if (html2canvasFunc && jsPDFClass) {
      const canvas = await html2canvasFunc(targetEl, {
        scale: 2.2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: 794,
        windowWidth: 1200
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      const pdf = new jsPDFClass({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);

      // Embed clickable PDF hyperlink annotations for email (mailto), LinkedIn, website, and phone
      try {
        const targetRect = targetEl.getBoundingClientRect();
        const links = targetEl.querySelectorAll('a[href]');
        links.forEach((a) => {
          const href = a.getAttribute('href');
          if (!href) return;
          const rect = a.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 && targetRect.width > 0 && targetRect.height > 0) {
            const xMm = ((rect.left - targetRect.left) / targetRect.width) * 210;
            const yMm = ((rect.top - targetRect.top) / targetRect.height) * 297;
            const wMm = (rect.width / targetRect.width) * 210;
            const hMm = (rect.height / targetRect.height) * 297;
            pdf.link(xMm, yMm, wMm, hMm, { url: href });
          }
        });
      } catch (e) {
        console.warn('PDF Link annotations notice:', e);
      }

      const pdfBlob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);

      pdf.save(filename);
      toast('تم تنزيل السيرة بصيغة PDF مع روابط تفاعلية بنجاح 📄✅');

      setTimeout(() => {
        bShareModal(blobUrl);
      }, 500);
    } else {
      printResumePDF();
    }
  } catch (err) {
    console.error('PDF Export Error:', err);
    printResumePDF();
  } finally {
    if (renderSandbox.parentNode) {
      renderSandbox.parentNode.removeChild(renderSandbox);
    }
  }
}

function bShareWhatsApp() {
  if (!B || !B.resume) return toast('لا توجد سيرة مفتوحة للمشاركة', 'err');
  const p = (B.data && B.data.personal) || {};
  const name = p.nameAr || p.nameEn || (B.resume && B.resume.title) || 'سيرة ذاتية';
  const job = p.titleAr || p.titleEn || p.jobTitle || '';
  const slug = B.resume.public_slug || B.resume.slug || B.resume.id;
  const publicUrl = window.location.origin + '/?cv=' + slug;
  const text = `📄 سيرة ذاتية احترافية ATS:\n👤 *${name}*\n${job ? `🎯 *المسمى:* ${job}\n` : ''}🔗 رابط المعاينة والتحميل:\n${publicUrl}`;

  if (navigator.share && /mobile|android|iphone|ipad/i.test(navigator.userAgent)) {
    navigator.share({
      title: name + ' - CV',
      text: text,
      url: publicUrl
    }).catch(() => {
      window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
    });
  } else {
    window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
  }
}

async function printInCleanA4Iframe() {
  try {
    closeModal();
    if (!B || !B.data) return toast('لا توجد سيرة مفتوحة للطباعة', 'err');
    
    // Auto-save changes first so print view always has latest candidate data
    if (B.dirty) {
      await bSave(false);
    }

    // On both mobile and desktop, opening the dedicated standalone print page gives the cleanest 100% accurate A4 output
    const printUrl = window.location.origin + '/?print=' + (B.id || B.resume?.id);
    const win = window.open(printUrl, '_blank');
    if (win) {
      toast('تم فتح صفحة الطباعة القياسية A4 في نافذة مستقلة بنجاح 🖨️');
      return;
    }

    toast('جاري تجهيز صفحة الطباعة القياسية A4... 🖨️');
    const p = B.data.personal || {};
    const candName = p.nameAr || p.nameEn || (B.resume && B.resume.title) || 'Resume';
    const tpl = (B.resume && B.resume.template) || 'ats1';
    const lang = (B.resume && B.resume.language) || 'ar';
    const cust = B.cust || {};
    const wrapEl = document.getElementById('b-preview-wrap');
    const cvHtml = (wrapEl && wrapEl.firstElementChild) ? wrapEl.innerHTML : renderTemplate(tpl, B.data, cust, lang);

    // Create isolated sandbox iframe fallback for 100% clean A4 print
    let iframe = document.getElementById('cv-print-iframe');
    if (iframe) iframe.remove();

    iframe = document.createElement('iframe');
    iframe.id = 'cv-print-iframe';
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
  <title>${bEsc(candName)} - ATS CV</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;600;700&family=Almarai:wght@300;400;700&family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@400;700&family=Cairo:wght@300;400;600;700;800&family=Changa:wght@400;600;700&family=El+Messiri:wght@400;600;700&family=Fira+Sans:wght@300;400;500;700&family=IBM+Plex+Sans+Arabic:wght@300;400;600;700&family=Inter:wght@300;400;600;700&family=Kufam:wght@400;600;700&family=Lateef:wght@400;700&family=Lato:wght@300;400;700&family=Lemonada:wght@400;600;700&family=Mada:wght@400;600;700&family=Marhey:wght@400;600;700&family=Merriweather:wght@300;400;700&family=Montserrat:wght@300;400;600;700&family=Noto+Kufi+Arabic:wght@400;600;700&family=Noto+Sans+Arabic:wght@300;400;600;700&family=Open+Sans:wght@300;400;600;700&family=Oswald:wght@400;600;700&family=Outfit:wght@300;400;600;700&family=Playfair+Display:wght@400;600;700&family=Plus+Jakarta+Sans:wght@300;400;600;700&family=Poppins:wght@300;400;500;600;700&family=Raleway:wght@300;400;600;700&family=Readex+Pro:wght@300;400;600;700&family=Reem+Kufi:wght@400;600;700&family=Roboto:wght@300;400;500;700&family=Rubik:wght@300;400;500;700&family=Scheherazade+New:wght@400;700&family=Space+Grotesk:wght@400;600;700&family=Tajawal:wght@300;400;500;700&family=Work+Sans:wght@300;400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/static/templates.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
  <style>
    * {
      box-sizing: border-box !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }
    @page {
      size: A4 portrait;
      margin: 0 !important;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: 210mm !important;
      height: 297mm !important;
      max-height: 297mm !important;
      overflow: hidden !important;
      background: #ffffff !important;
      color: #0f172a !important;
    }
    .cv-page, .cv-merged-bilingual-page, [class*="cv-"] {
      width: 210mm !important;
      max-height: 297mm !important;
      margin: 0 auto !important;
      padding: 0 !important;
      box-shadow: none !important;
      border: none !important;
      overflow: hidden !important;
      page-break-after: avoid !important;
      page-break-inside: avoid !important;
      break-after: avoid !important;
      break-inside: avoid !important;
    }
    .cv-contact, .cv-merged-contact-box {
      display: flex !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      justify-content: space-around !important;
      align-items: center !important;
    }
    .cv-contact span, .cv-contact a, .cv-merged-contact-box span, .cv-merged-contact-box a {
      display: inline-flex !important;
      align-items: center !important;
      white-space: nowrap !important;
    }
    .cv-section, .cv-item, .cv-merged-section-block {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
  </style>
</head>
<body>
  ${cvHtml}
</body>
</html>`);
    doc.close();

    if (doc.fonts && doc.fonts.ready) {
      await doc.fonts.ready;
    }
    await new Promise(r => setTimeout(r, 300));
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  } catch (error) {
    console.error("Iframe Vector PDF Print Error:", error);
    window.print();
  }
}

async function generatePdf(forPrint = false) {
  if (!B || !B.data) return toast('لا توجد سيرة مفتوحة', 'err');
  
  const p = (B && B.data && B.data.personal) || {};
  const candName = (p.nameAr || p.nameEn || (B && B.resume && B.resume.title) || 'CV-ATS').trim();
  const filename = candName + '.pdf';
  const tpl = (B && B.resume && B.resume.template) || 'ats1';
  const lang = (B && B.resume && B.resume.language) || 'ar';
  const cust = B.cust || {};

  toast('جاري تصدير ملف الـ PDF بنصوص حقيقية عبر السيرفر... 🚀', 'info');

  // 1. Get HTML of the main CV A4 container with verified root element selection
  const previewWrap = document.getElementById('b-preview-wrap');
  const cvEl = document.querySelector('#b-preview-wrap [data-pdf-root="true"]')
    || document.querySelector('#b-preview-wrap > .cv-page, #b-preview-wrap > .cv-merged-bilingual-page')
    || (previewWrap ? previewWrap.firstElementChild : null);

  if (!cvEl) {
    toast('لم يتم العثور على عنصر السيرة الذاتية للتصدير', 'err');
    return;
  }

  const previewTextLen = (previewWrap ? previewWrap.innerText : '').trim().length;
  const extractedTextLen = (cvEl.innerText || '').trim().length;

  console.log('[PDF Export Diagnosis]', {
    selectedTag: cvEl.tagName,
    className: cvEl.className,
    dataPdfRoot: cvEl.getAttribute('data-pdf-root'),
    childrenCount: cvEl.children.length,
    innerTextLength: extractedTextLen,
    outerHtmlLength: cvEl.outerHTML.length,
    previewTextLength: previewTextLen
  });

  if (previewTextLen > 50 && extractedTextLen < (previewTextLen * 0.5)) {
    console.error('Extracted root element text is much shorter than preview wrap!', { extractedTextLen, previewTextLen });
    toast('تنبيه: محتوى السيرة غير مكتمل، يرجى الانتظار ثانية ثم إعادة المحاولة', 'warn');
  }

  const containerHtml = cvEl.outerHTML;

  // 2. Collect all active Tailwind and CSS stylesheets with base href
  const stylesArr = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map(el => {
      if (el.tagName.toLowerCase() === 'link' && el.href) {
        return `<link rel="stylesheet" href="${el.href}">`;
      }
      return el.outerHTML;
    })
    .join('\n');

  // 3. Assemble complete formatted HTML
  const fullHtml = `<!DOCTYPE html>
<html lang="${lang === 'en' ? 'en' : 'ar'}" dir="${lang === 'en' ? 'ltr' : 'rtl'}">
<head>
  <meta charset="utf-8">
  <base href="${window.location.origin}/">
  <meta name="viewport" content="width=794, initial-scale=1">
  <title>${bEsc(candName)}</title>
  ${stylesArr}
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    html, body {
      width: 210mm;
      min-width: 210mm;
      margin: 0 !important;
      padding: 0 !important;
      overflow: visible !important;
      background: #ffffff !important;
      color: #0f172a !important;
      font-family: 'Cairo', 'Inter', sans-serif;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    [data-pdf-root="true"], .cv-page, .cv-merged-bilingual-page {
      width: 210mm !important;
      min-height: 297mm !important;
      height: auto !important;
      max-height: none !important;
      margin: 0 !important;
      overflow: visible !important;
      transform: none !important;
      box-shadow: none !important;
      border: none !important;
    }
    @media print {
      .no-print, .editor-toolbar, .preview-controls, button, textarea, input {
        display: none !important;
      }
      .cv-section, .cv-item, .cv-merged-section-block {
        break-inside: avoid;
      }
    }
  </style>
</head>
<body class="font-cairo">
  ${containerHtml}
</body>
</html>`;

  try {
    const response = await fetch('/api/generate-pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        html: fullHtml,
        title: candName
      })
    });

    if (!response.ok) {
      throw new Error(`Server PDF export failed (status: ${response.status})`);
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);

    if (forPrint) {
      const printWin = window.open(blobUrl, '_blank');
      if (printWin) {
        printWin.focus();
        toast('تم فتح ملف الـ PDF للطباعة الفورية 🖨️');
        return;
      }
    }

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 15000);

    toast('تم تنزيل ملف الـ PDF بنجاح ✅');
  } catch (err) {
    console.error('generatePdf error:', err);
    toast('تعذر التصدير من الخادم: ' + err.message, 'err');
  }
}

const exportVectorPdf = generatePdf;
window.generatePdf = generatePdf;
window.exportVectorPdf = exportVectorPdf;

function bRenderTemplateCarouselCards(activeTpl) {
  const p = (B && B.data && B.data.personal) || {};
  const candName = (p.nameAr || p.nameEn || (B && B.resume && B.resume.title) || 'الاسم الكامل').trim();
  const candRole = (p.roleAr || p.roleEn || 'المسمى الوظيفي').trim();

  return Object.entries(TEMPLATE_DEFS).map(([key, tpl]) => {
    const isAct = key === activeTpl;
    const color = tpl.color || '#0f172a';
    const isSplit = key.includes('bilingual') || key.includes('split') || key.includes('sidebar') || key.includes('spine');
    const isBand = key.includes('band') || key.includes('accent') || key.includes('top') || key.includes('bold') || key.includes('navy') || key.includes('purple');
    const isFramed = key.includes('frame') || key.includes('beige') || key.includes('gold') || key.includes('box');

    let previewInner = '';
    if (isBand) {
      previewInner = `
        <div class="h-4 w-full flex items-center justify-between px-1" style="background:${color}; color:#fff;">
          <div class="text-[7px] font-bold truncate max-w-[80px] leading-tight">${bEsc(candName)}</div>
          <div class="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0"></div>
        </div>
        <div class="p-1 space-y-0.5 flex-1 bg-white">
          <div class="text-[6px] text-slate-500 font-semibold truncate leading-none">${bEsc(candRole)}</div>
          <div class="h-0.5 w-full bg-slate-200 rounded"></div>
          <div class="h-0.5 w-4/5 bg-slate-200 rounded"></div>
          <div class="flex gap-0.5 mt-0.5">
            <div class="h-1 w-6 rounded" style="background:${color}33;"></div>
            <div class="h-1 w-4 rounded" style="background:${color}33;"></div>
          </div>
        </div>
      `;
    } else if (isSplit) {
      previewInner = `
        <div class="flex h-full w-full">
          <div class="w-1/3 p-1 flex flex-col justify-between" style="background:${color}; color:#fff;">
            <div class="text-[6px] font-bold leading-tight truncate">${bEsc(candName)}</div>
            <div class="space-y-0.5">
              <div class="h-0.5 w-full bg-white/40 rounded"></div>
              <div class="h-0.5 w-3/4 bg-white/40 rounded"></div>
            </div>
          </div>
          <div class="w-2/3 p-1 space-y-0.5 bg-white">
            <div class="text-[6px] font-bold text-slate-800 truncate leading-none">${bEsc(candRole)}</div>
            <div class="h-0.5 w-full bg-slate-200 rounded"></div>
            <div class="h-0.5 w-5/6 bg-slate-200 rounded"></div>
            <div class="h-0.5 w-2/3 bg-slate-200 rounded"></div>
          </div>
        </div>
      `;
    } else if (isFramed) {
      previewInner = `
        <div class="h-full w-full p-1 bg-amber-50/60 border border-amber-600/40 flex flex-col justify-between">
          <div class="text-center border-b border-amber-600/30 pb-0.5">
            <div class="text-[7px] font-bold text-slate-900 truncate leading-none">${bEsc(candName)}</div>
            <div class="text-[5.5px] text-amber-800 font-semibold truncate leading-none mt-0.5">${bEsc(candRole)}</div>
          </div>
          <div class="space-y-0.5 py-0.5">
            <div class="h-0.5 w-full bg-slate-300 rounded"></div>
            <div class="h-0.5 w-4/5 bg-slate-300 rounded"></div>
          </div>
          <div class="h-0.5 w-1/2 bg-amber-600/40 rounded mx-auto"></div>
        </div>
      `;
    } else {
      previewInner = `
        <div class="h-full w-full p-1 bg-white flex flex-col justify-between border-t-2" style="border-top-color:${color};">
          <div>
            <div class="text-[7px] font-black text-slate-900 truncate leading-none">${bEsc(candName)}</div>
            <div class="text-[5.5px] text-slate-500 font-semibold truncate leading-none mt-0.5">${bEsc(candRole)}</div>
            <div class="h-px w-full my-0.5" style="background:${color}66;"></div>
          </div>
          <div class="space-y-0.5">
            <div class="h-0.5 w-full bg-slate-200 rounded"></div>
            <div class="h-0.5 w-4/5 bg-slate-200 rounded"></div>
            <div class="h-0.5 w-3/5 bg-slate-200 rounded"></div>
          </div>
        </div>
      `;
    }

    return `
      <div class="tpl-dock-card shrink-0 cursor-pointer rounded-2xl p-2 transition-all duration-200 ${isAct ? 'ring-2 ring-sky-400 bg-gradient-to-b from-sky-950/90 to-slate-900 shadow-xl shadow-sky-500/25 scale-[1.04] -translate-y-1' : 'border border-slate-700/80 bg-slate-900/90 hover:border-slate-500 hover:bg-slate-800/90 hover:-translate-y-0.5'}" style="min-width:145px; max-width:160px;" onclick="bSwitchTemplateFromDock('${key}')">
        <div class="h-20 rounded-xl overflow-hidden relative border border-slate-300 shadow-md flex flex-col">
          ${previewInner}
          ${isAct ? `<div class="absolute top-1 left-1 bg-sky-500 text-white rounded-full px-1.5 py-0.5 text-[8px] font-black shadow-md flex items-center gap-0.5">✓ مفعّل</div>` : ''}
        </div>
        <div class="text-[11px] font-bold truncate mt-1.5 text-center ${isAct ? 'text-sky-300' : 'text-slate-200'}">${bEsc(tpl.name)}</div>
      </div>
    `;
  }).join('');
}

function bSwitchTemplateFromDock(tplKey) {
  if (!B || !B.resume) return;
  B.resume.template = tplKey;
  const sel = document.getElementById('b-tpl');
  if (sel) sel.value = tplKey;

  const isBilingualTpl = tplKey === 'ats_merged_bilingual' || tplKey === 'bilingual_2col' || tplKey.includes('bilingual');
  if (isBilingualTpl && B.resume.language !== 'bilingual') {
    B.resume.language = 'bilingual';
    const langSel = document.getElementById('b-lang');
    if (langSel) langSel.value = 'bilingual';
    if (typeof buildBilingualResume === 'function') {
      B.data = buildBilingualResume(B.data, B.data.generationId, { targetLanguage: 'bilingual' });
    }
    toast('جاري تجهيز وترجمة محتوى القالب الثنائي... 🌐', 'info');
    if (typeof ensureBilingualResumeAsync === 'function') {
      ensureBilingualResumeAsync(B.data, 'bilingual').then(updated => {
        B.data = updated;
        bTouched();
        renderBuilder();
        bPreview();
      }).catch(console.error);
    }
  }

  bTouched();
  bPreview();
  const row = document.getElementById('b-tpl-cards-row');
  if (row) row.innerHTML = bRenderTemplateCarouselCards(tplKey);
  toast('تم تطبيق قالب: ' + (TEMPLATE_DEFS[tplKey]?.name || tplKey) + ' ✨');
}

function bApplyTheme(primary, accent) {
  if (!B) return;
  if (!B.cust) B.cust = {};
  B.cust.primaryColor = primary;
  B.cust.themeColor = primary;
  B.cust.accentColor = accent;
  bTouched();
  bPreview();
  toast('تم تطبيق الثيم اللوني بنجاح 🎨');
}

function bSetSkillsLayout(layout) {
  if (!B) return;
  if (!B.cust) B.cust = {};
  B.cust.skillsLayout = layout;
  bTouched();
  bPreview();
  toast('تم تحديث تنسيق المهارات 🧩');
}

function bSetCoursesLayout(layout) {
  if (!B) return;
  if (!B.cust) B.cust = {};
  B.cust.coursesLayout = layout;
  bTouched();
  bPreview();
  toast('تم تحديث تنسيق الدورات والشهادات 📜');
}

function bSetLanguagesLayout(layout) {
  if (!B) return;
  if (!B.cust) B.cust = {};
  B.cust.languagesLayout = layout;
  bTouched();
  bPreview();
  toast('تم تحديث تنسيق اللغات 🌐');
}

function bToggleLiveEditMode() {
  B.liveEditMode = !B.liveEditMode;
  const btn = document.getElementById('b-btn-live-edit');
  if (btn) {
    btn.className = 'btn-ghost !py-1 !px-2.5 text-xs font-bold ' + (B.liveEditMode ? '!bg-amber-500 !text-slate-950 shadow-md' : 'text-slate-300 border border-slate-700 bg-slate-900');
    btn.innerHTML = '<i class="fas fa-pen-to-square ml-1 ' + (B.liveEditMode ? 'text-slate-950' : 'text-sky-400') + '"></i><span>' + (B.liveEditMode ? 'إيقاف التعديل المباشر' : 'تعديل مباشر ✏️') + '</span>';
  }
  bApplyLiveEditToPreview();
  if (B.liveEditMode) {
    toast('تم تفعيل وضع التعديل المباشر ✏️ — انقر على أي نص لتعديله فوراً!');
  } else {
    toast('تم حفظ التعديلات المباشرة بنجاح ✅');
  }
}

function bApplyLiveEditToPreview() {
  const wrap = document.getElementById('b-preview-wrap');
  if (!wrap) return;
  if (B.liveEditMode) {
    wrap.classList.add('cv-live-editing');
    wrap.querySelectorAll('.cv-name-ar, .cv-name-en, .cv-name, .cv-jobtitle, .cv-item-role, .cv-item-org, .cv-item-desc, .cv-summary-text, .cv-card-plus span, .cv-chip-pill, .cv-degree-title, .cv-school-name, p, span').forEach(el => {
      if (!el.querySelector('input') && !el.querySelector('button') && el.textContent.trim().length > 0) {
        el.setAttribute('contenteditable', 'true');
        el.oninput = function() {
          bTouched();
        };
      }
    });
  } else {
    wrap.classList.remove('cv-live-editing');
    wrap.querySelectorAll('[contenteditable]').forEach(el => el.removeAttribute('contenteditable'));
  }
}


function bToggleAccordion(target) {
  if (target === 'personal') {
    const card = document.getElementById('sec-card-personal');
    if (!card) return;
    const isCollapsed = card.classList.toggle('collapsed');
    const body = card.querySelector('.section-body');
    if (body) {
      body.style.display = isCollapsed ? 'none' : 'block';
    }
    const chev = document.getElementById('chevron-personal');
    if (chev) chev.style.transform = isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)';
    return;
  }
  bToggleCollapse(target);
}

function bToggleAllSections(expand) {
  const pCard = document.getElementById('sec-card-personal');
  if (pCard) {
    const body = pCard.querySelector('.section-body');
    const chev = document.getElementById('chevron-personal');
    if (expand) {
      pCard.classList.remove('collapsed');
      if (body) body.style.display = 'block';
      if (chev) chev.style.transform = 'rotate(180deg)';
    } else {
      pCard.classList.add('collapsed');
      if (body) body.style.display = 'none';
      if (chev) chev.style.transform = 'rotate(0deg)';
    }
  }

  document.querySelectorAll('.section-card[data-idx]').forEach(card => {
    const body = card.querySelector('.section-body');
    const chev = card.querySelector('.fa-chevron-down');
    if (expand) {
      card.classList.remove('collapsed');
      if (body) body.style.display = 'block';
      if (chev) chev.style.transform = 'rotate(180deg)';
    } else {
      card.classList.add('collapsed');
      if (body) body.style.display = 'none';
      if (chev) chev.style.transform = 'rotate(0deg)';
    }
  });
}

if (typeof window !== 'undefined') {
  window.openBuilder = typeof openBuilder !== 'undefined' ? openBuilder : null;
  window.bOneShotAIModal = typeof bOneShotAIModal !== 'undefined' ? bOneShotAIModal : null;
  window.runOneShotAI = typeof runOneShotAI !== 'undefined' ? runOneShotAI : null;
  window.bPDFEditorModal = typeof bPDFEditorModal !== 'undefined' ? bPDFEditorModal : null;
  window.printResumePDF = typeof printResumePDF !== 'undefined' ? printResumePDF : (typeof printInCleanA4Iframe !== 'undefined' ? printInCleanA4Iframe : null);
  window.exportToVectorPDF = typeof exportVectorPdf !== 'undefined' ? exportVectorPdf : (typeof printInCleanA4Iframe !== 'undefined' ? printInCleanA4Iframe : null);
  window.exportVectorPdf = typeof exportVectorPdf !== 'undefined' ? exportVectorPdf : (typeof printInCleanA4Iframe !== 'undefined' ? printInCleanA4Iframe : null);
  window.generateDirectPDF = typeof exportVectorPdf !== 'undefined' ? exportVectorPdf : (typeof printInCleanA4Iframe !== 'undefined' ? printInCleanA4Iframe : null);
  window.bExportMenu = typeof bExportMenu !== 'undefined' ? bExportMenu : null;
  window.ARABIC_FONTS = ARABIC_FONTS;
  window.ENGLISH_FONTS = ENGLISH_FONTS;
  window.bRenderFontOptions = bRenderFontOptions;
}
