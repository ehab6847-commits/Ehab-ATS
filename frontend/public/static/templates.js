/* ===== Ehab ATS — Template Engine ===== */

const TEMPLATE_DEFS = {
  canva_framed_beige:  { name: 'كانفا شبكي مؤطر بيج 📐', nameEn: 'Canva Beige Framed Grid', group: 'canva', layout: 'canva_framed_beige', header: 'framed_top', color: '#000000', accent: '#334155', line: '2px solid #000000' },
  canva_sage_banner:   { name: 'كانفا زيتي بالأشرطة العريضة 🌿', nameEn: 'Canva Sage Green Banner', group: 'canva', layout: 'canva_sage_banner', header: 'sage_top', color: '#4d5b53', accent: '#62736a', line: '2px solid #4d5b53' },

  canva_navy_ribbon:   { name: 'كانفا كحلي بأشرطة متباينة 🎨', nameEn: 'Canva Navy Ribbon Pro', group: 'canva', layout: 'canva_ribbon', header: 'ribbon_top', color: '#162c46', accent: '#254870', line: '1.5px solid #162c46' },
  canva_violet_ribbon: { name: 'كانفا بنفسجي ملكي بأشرطة 🎨', nameEn: 'Canva Royal Plum Ribbon', group: 'canva', layout: 'canva_ribbon', header: 'ribbon_top', color: '#4c2a58', accent: '#703c7e', line: '1.5px solid #4c2a58' },
  canva_emerald_ribbon:{ name: 'كانفا زمردي بأشرطة متباينة 💎', nameEn: 'Canva Emerald Ribbon Pro', group: 'canva', layout: 'canva_ribbon', header: 'ribbon_top', color: '#064e3b', accent: '#0d6951', line: '1.5px solid #064e3b' },
  canva_spine_navy:    { name: 'كانفا تايم لاين كحلي مع الشريط الجانبي ⭐', nameEn: 'Canva Timeline Navy Spine', group: 'canva', layout: 'canva_spine', header: 'spine_top', color: '#162c46', accent: '#0284c7', line: '2px solid #162c46' },
  canva_spine_emerald: { name: 'كانفا تايم لاين زمردي جانبي 💎', nameEn: 'Canva Timeline Emerald Spine', group: 'canva', layout: 'canva_spine', header: 'spine_top', color: '#064e3b', accent: '#10b981', line: '2px solid #064e3b' },

  classic_ruled: { name: 'مسطر كلاسيكي احترافي ⭐ (ATS)', nameEn: 'Classic Ruled ATS', group: 'bw', layout: 'classic_ruled', header: 'ruled_split', color: '#000000', accent: '#000000', line: '2px solid #000000', ats: true },
  ats_merged_bilingual:{ name: 'سيرة مدمج وفق نظام ATS ⚡', nameEn: 'ATS Merged Bilingual Pro', group: 'ats', layout: 'ats_merged_bilingual', header: 'center', color: '#000000', accent: '#0f172a', line: '1.5px solid #000000', ats: true },
  ats_tinted_cards:{ name: 'البطاقات المظللة الحديث ⭐', nameEn: 'Modern Tinted Cards ATS', group: 'ats', layout: 'tinted_cards', header: 'tinted_top', color: '#0f172a', accent: '#0284c7', line: '2px solid #0284c7', ats: true },
  formal_pro:    { name: 'رسمي احترافي ⭐', nameEn: 'Professional Formal', group: 'bw', layout: 'formal_pro', header: 'formal_center', color: '#000000', accent: '#1e293b', line: '1.5px solid #000000', ats: true },
  ats1:          { name: 'ATS كلاسيكي', nameEn: 'ATS Classic', group: 'bw', layout: 'single', header: 'center', color: '#111827', accent: '#374151', line: '2px solid #111827', ats: true },
  ats2:          { name: 'ATS بسيط', nameEn: 'ATS Simple', group: 'bw', layout: 'single', header: 'right', color: '#111827', accent: '#4b5563', line: '1px solid #9ca3af', ats: true },
  ats3:          { name: 'ATS مضغوط', nameEn: 'ATS Compact', group: 'bw', layout: 'single', header: 'split', color: '#000000', accent: '#374151', line: '1.5px solid #000', ats: true },
  executive_frosted:{ name: 'تنفيذي زجاجي راقي 💎', nameEn: 'Modern Executive Frosted', group: 'color', layout: 'frosted_cards', header: 'frosted_band', color: '#1e1b4b', accent: '#4338ca', bandBg: 'linear-gradient(135deg,#0f172a,#1e1b4b)', line: '2px solid #4338ca' },
  tech_modern_grid:{ name: 'تقني شبكي عصري ⚡', nameEn: 'Modern Tech Grid', group: 'ats', layout: 'tech_grid', header: 'tech_header', color: '#0f172a', accent: '#2563eb', line: '2px solid #2563eb', ats: true },
  creative_subtle:{ name: 'إبداعي هادئ انسيابي 🎨', nameEn: 'Subtle Creative Pastel', group: 'color', layout: 'subtle_cards', header: 'subtle_header', color: '#831843', accent: '#db2777', line: '2px solid #db2777' },
  academic_boxed:{ name: 'أكاديمي بصناديق منظمة 🎓', nameEn: 'Boxed Academic Pro', group: 'bw', layout: 'academic_boxed', header: 'academic_header', color: '#1e293b', accent: '#475569', line: '2px solid #1e293b', ats: true },
  bilingual_2col:{ name: 'ثنائي بحارتين (عمودين متساويين)', nameEn: 'Bilingual 2-Col Split', group: 'bw', layout: 'bilingual_split', header: 'center', color: '#0f172a', accent: '#334155', line: '2px solid #0f172a', ats: true },
  canva_emerald: { name: 'كانفا زمردي فخم 💎', nameEn: 'Canva Royal Emerald', group: 'canva', layout: 'canva_card', header: 'canva_circle', color: '#047857', accent: '#10b981', bandBg: 'linear-gradient(135deg,#064e3b,#047857)' },
  canva_coral:   { name: 'كانفا غروب مرجاني 🌅', nameEn: 'Canva Sunset Coral', group: 'canva', layout: 'canva_card', header: 'canva_circle', color: '#be123c', accent: '#f43f5e', bandBg: 'linear-gradient(135deg,#9f1239,#fb7185)' },
  canva_dark_gold:{ name: 'كانفا كحلي وذهبي 👑', nameEn: 'Canva Dark Navy & Gold', group: 'canva', layout: 'canva_card', header: 'canva_circle', color: '#0f172a', accent: '#d97706', bandBg: 'linear-gradient(135deg,#020617,#1e293b)' },
  corporate:     { name: 'مؤسسي', nameEn: 'Corporate', group: 'bw', layout: 'topbar', header: 'band', color: '#1f2937', accent: '#4b5563', line: '2px solid #1f2937', bandBg: '#1f2937' },
  executive:     { name: 'تنفيذي', nameEn: 'Executive', group: 'bw', layout: 'single', header: 'center', color: '#111827', accent: '#6b7280', line: '3px double #111827', serif: true },
  blue:          { name: 'أزرق احترافي', nameEn: 'Blue Professional', group: 'color', layout: 'sidebar', header: 'side', color: '#1e293b', accent: '#475569', line: '2px solid #cbd5e1', sideBg: '#f1f5f9', sideText: '#0f172a' },
  navy:          { name: 'كحلي', nameEn: 'Navy', group: 'color', layout: 'sidebar', header: 'side', color: '#0f172a', accent: '#334155', line: '2px solid #0f172a', sideBg: '#0f172a', sideText: '#f1f5f9' },
  academic:      { name: 'أكاديمي', nameEn: 'Academic', group: 'color', layout: 'single', header: 'center', color: '#5b21b6', accent: '#7c3aed', line: '1.5px solid #7c3aed', serif: true },
  healthcare:    { name: 'صحي', nameEn: 'Healthcare', group: 'color', layout: 'topbar', header: 'band', color: '#0d9488', accent: '#14b8a6', line: '2px solid #0d9488', bandBg: 'linear-gradient(135deg,#0f766e,#115e59)' }
};

const REMOVED_TEMPLATE_FALLBACKS = {
  green: 'ats1',
  engineering: 'ats1',
  modern: 'ats1',
  minimal: 'ats1',
  elegant: 'ats1'
};

function resolveTemplateId(templateId) {
  if (templateId && TEMPLATE_DEFS[templateId]) return templateId;
  if (templateId && REMOVED_TEMPLATE_FALLBACKS[templateId] && TEMPLATE_DEFS[REMOVED_TEMPLATE_FALLBACKS[templateId]]) {
    return REMOVED_TEMPLATE_FALLBACKS[templateId];
  }
  return TEMPLATE_DEFS.ats1 ? 'ats1' : Object.keys(TEMPLATE_DEFS)[0];
}

const SECTION_TYPES = {
  summary:        { ar: 'الملخص المهني', en: 'Professional Summary', icon: 'fa-user-tie', kind: 'text' },
  objective:      { ar: 'الهدف الوظيفي', en: 'Career Objective', icon: 'fa-bullseye', kind: 'text' },
  experience:     { ar: 'الخبرات العملية', en: 'Work Experience', icon: 'fa-briefcase', kind: 'timeline' },
  education:      { ar: 'التعليم', en: 'Education', icon: 'fa-graduation-cap', kind: 'education' },
  internship:     { ar: 'التدريب التعاوني', en: 'Internships', icon: 'fa-id-badge', kind: 'timeline' },
  training:       { ar: 'الدورات والشهادات', en: 'Training & Courses', icon: 'fa-chalkboard-teacher', kind: 'certs' },
  projects:       { ar: 'المشاريع', en: 'Projects', icon: 'fa-diagram-project', kind: 'timeline' },
  skills:         { ar: 'المهارات', en: 'Skills', icon: 'fa-star', kind: 'skills' },
  techskills:     { ar: 'المهارات التقنية', en: 'Technical Skills', icon: 'fa-laptop-code', kind: 'skills' },
  softskills:     { ar: 'المهارات الشخصية', en: 'Soft Skills', icon: 'fa-people-group', kind: 'skills' },
  languages:      { ar: 'اللغات', en: 'Languages', icon: 'fa-language', kind: 'languages' },
  certifications: { ar: 'الشهادات الاحترافية', en: 'Certifications', icon: 'fa-certificate', kind: 'certs' },
  courses:        { ar: 'الكورسات', en: 'Courses', icon: 'fa-book-open', kind: 'certs' },
  achievements:   { ar: 'الإنجازات', en: 'Achievements', icon: 'fa-trophy', kind: 'list' },
  volunteer:      { ar: 'العمل التطوعي', en: 'Volunteering', icon: 'fa-hand-holding-heart', kind: 'timeline' },
  references:     { ar: 'المعرّفون', en: 'References', icon: 'fa-address-book', kind: 'references' },
  custom:         { ar: 'قسم مخصص', en: 'Custom Section', icon: 'fa-puzzle-piece', kind: 'custom' }
};

function tplEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function resolveName(p) {
  const ar = (p.nameAr || p.fullNameAr || p.fullName || p.name || '').trim();
  let en = (p.nameEn || p.fullNameEn || '').trim();
  if ((!en || /[\u0600-\u06FF]/.test(en)) && ar && typeof translateArabicNameToEnglish === 'function') {
    en = translateArabicNameToEnglish(ar);
  }
  return { ar, en, main: ar || en };
}

function resolveTitle(p) {
  const ar = (p.titleAr || p.jobTitleAr || p.jobTitle || p.title || '').trim();
  let en = (p.titleEn || p.jobTitleEn || '').trim();
  if ((!en || /[\u0600-\u06FF]/.test(en)) && ar && typeof translateTextToEnglish === 'function') {
    en = translateTextToEnglish(ar);
  }
  return { ar, en, main: ar || en };
}

function mkPick(lang) {
  return function (item, arKey, enKey) {
    if (!item) return '';
    const baseKey = arKey ? arKey.replace(/Ar$/, '') : '';
    const cleanFn = typeof cleanGeneratedText === 'function' ? cleanGeneratedText : s => String(s || '').trim();

    const arRaw = (item[arKey] || item[baseKey + 'Ar'] || (lang === 'ar' ? item[baseKey] : '') || '').trim();
    const enRaw = (item[enKey] || item[baseKey + 'En'] || (lang === 'en' ? item[baseKey] : '') || '').trim();

    const ar = cleanFn(arRaw);
    const en = cleanFn(enRaw);

    if (lang === 'en') {
      if (en && !/[\u0600-\u06FF]/.test(en)) {
        return en;
      }
      if (ar && typeof translateTextToEnglish === 'function') {
        const autoEn = cleanFn(translateTextToEnglish(ar));
        if (autoEn && !/[\u0600-\u06FF]/.test(autoEn)) return autoEn;
      }
      return en || ar || '';
    }
    if (lang === 'bilingual') {
      let enVal = (en && !/[\u0600-\u06FF]/.test(en)) ? en : '';
      if (!enVal && ar && typeof translateTextToEnglish === 'function') {
        const autoEn = cleanFn(translateTextToEnglish(ar));
        if (autoEn && !/[\u0600-\u06FF]/.test(autoEn)) enVal = autoEn;
      }
      if (ar && enVal && ar !== enVal) {
        return ar + ' | ' + enVal;
      }
      return ar || enVal;
    }
    // Strict Arabic
    return ar || en || '';
  };
}

function secTitle(sec, lang, showIcons = true) {
  const def = SECTION_TYPES[sec.type] || SECTION_TYPES.custom;
  let t;
  if (sec.type === 'custom') {
    t = lang === 'en' ? (sec.titleEn || (typeof translateTextToEnglish === 'function' ? translateTextToEnglish(sec.titleAr) : '') || sec.titleAr || 'Custom Section') : (sec.titleAr || sec.titleEn || 'قسم');
  } else {
    let enTitle = sec.titleEn || def.en;
    if (sec.type === 'experience' && (!enTitle || enTitle === 'Practical' || /[\u0600-\u06FF]/.test(enTitle))) {
      enTitle = 'Work Experience';
    }
    const arTitle = sec.titleAr || def.ar;
    t = lang === 'en' ? enTitle : (lang === 'bilingual' ? arTitle + ' | ' + enTitle : arTitle);
  }
  t = String(t).replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').replace(/[#\*\_#~`─━]/g, '').trim();
  const icon = showIcons ? `<i class="fas ${def.icon}"></i>` : '';
  return `<h2 class="cv-sec-title">${icon}${tplEsc(t)}</h2>`;
}

function secTitleText(sec, lang) {
  const def = SECTION_TYPES[sec.type] || SECTION_TYPES.custom;
  if (sec.type === 'custom') {
    return lang === 'en' ? (sec.titleEn || sec.titleAr || 'Custom Section') : (sec.titleAr || sec.titleEn || 'قسم مخصص');
  }
  let enTitle = sec.titleEn || def.en;
  if (sec.type === 'experience' && (!enTitle || enTitle === 'Practical' || /[\u0600-\u06FF]/.test(enTitle))) {
    enTitle = 'Work Experience';
  }
  const arTitle = sec.titleAr || def.ar;
  const t = lang === 'en' ? enTitle : (lang === 'bilingual' ? arTitle + ' | ' + enTitle : arTitle);
  return String(t).replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').replace(/[#\*\_#~`─━]/g, '').trim();
}

function _tplWestDigits(s) {
  if (typeof toWesternDigits === 'function') return toWesternDigits(s);
  return String(s || '')
    .replace(/[\u0660-\u0669]/g, ch => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, ch => String(ch.charCodeAt(0) - 0x06F0));
}

function _tplIsOrphanCal(s) {
  if (typeof isOrphanCalendarMarker === 'function') return isOrphanCalendarMarker(s);
  const c = _tplWestDigits(s).replace(/[\s\.\-_=–—─━*#~`•▪🔹■()\[\]{}:،,\/\\|ـ]+/g, ' ').trim();
  if (!c) return true;
  if (/\d/.test(c)) return false;
  return /^(?:ه|م|هجري|هجرية|ميلادي|ميلادية|AH|AD|H)$/i.test(c);
}

function _tplNormArDate(s) {
  const raw = String(s || '').trim();
  if (!raw || _tplIsOrphanCal(raw)) return '';
  if (typeof normalizeDateForAr === 'function') return normalizeDateForAr(raw);
  return _tplWestDigits(raw)
    .replace(/(\d)\s*(?:هـ+|ه(?=\s|$|[\)\]\-–—،,.\/|])|AH\b|H\b)/gi, '$1هـ')
    .replace(/(\d)\s*(?:م(?=\s|$|[\)\]\-–—،,.\/|])|AD\b)/gi, '$1م')
    .trim();
}

function _tplNormEnDate(s) {
  const raw = String(s || '').trim();
  if (!raw || _tplIsOrphanCal(raw)) return '';
  if (typeof translateDateToEnglish === 'function') return translateDateToEnglish(raw);
  let out = _tplWestDigits(raw)
    .replace(/(?:حتى\s*الآن|إلى\s*الآن|الحالي|مستمر)/gi, 'Present')
    .replace(/(\d)\s*(?:هـ+|ه(?=\s|$|[\)\]\-–—،,.\/|])|AH\b|H\b)/gi, '$1 AH')
    .replace(/(\d)\s*(?:م(?=\s|$|[\)\]\-–—،,.\/|])|AD\b)/gi, '$1');
  if (/[\u0600-\u06FF]/.test(out) && typeof translateTextToEnglish === 'function') {
    out = translateTextToEnglish(out);
  }
  return out.replace(/[\u0600-\u06FFـ]+/g, '').replace(/\s+/g, ' ').trim();
}

function formatItemYear(item, lang) {
  if (!item) return '';
  const arYr = _tplNormArDate(item.yearAr || item.year || '');
  const enYr = _tplNormEnDate(item.yearEn || item.yearAr || item.year || '');
  if (lang === 'en') return enYr;
  if (lang === 'bilingual') {
    if (arYr && enYr && arYr !== enYr) return `${arYr} | ${enYr}`;
    return arYr || enYr;
  }
  return arYr || _tplNormArDate(item.yearEn || '');
}

function dateRangeText(item, lang) {
  if (!item) return '';
  const hasExplicitStartEnd = Boolean(item.start || item.end || item.current || item.durationAr || item.durationEn);

  let arText = '';
  let enText = '';

  if (hasExplicitStartEnd) {
    const startAr = item.durationAr ? _tplWestDigits(item.durationAr) : _tplNormArDate(item.start || '');
    const endAr = item.current ? 'حتى الآن' : _tplNormArDate(item.end || '');
    arText = [startAr, endAr].filter(Boolean).join(' – ');

    const startEn = item.durationEn ? _tplWestDigits(item.durationEn) : _tplNormEnDate(item.startEn || item.start || '');
    const endEn = item.current ? 'Present' : _tplNormEnDate(item.endEn || item.end || '');
    enText = [startEn, endEn].filter(Boolean).join(' – ');
  } else {
    arText = _tplNormArDate(item.datesAr || item.dates || '');
    enText = _tplNormEnDate(item.datesEn || item.dates || item.datesAr || '');
  }

  if (lang === 'en') return enText;
  if (lang === 'bilingual') {
    if (arText && enText && arText !== enText) return `${arText} | ${enText}`;
    return arText || enText;
  }
  return arText;
}

function dateRange(item, lang) {
  const txt = dateRangeText(item, lang);
  if (!txt) return '';
  return `<span class="cv-item-date" style="unicode-bidi:isolate;"><bdi>${tplEsc(txt)}</bdi></span>`;
}

function renderBulletList(desc) {
  if (!desc) return '';
  const lines = String(desc)
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => Boolean(l) && !/^[\s\.\-_=–—─━*#~`•▪▫■□●◆◇►✔✓/\\|]+$/.test(l));
  if (lines.length === 0) return '';
  return lines.map(line => {
    let cleanL = line
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/__(.*?)__/g, '$1')
      .replace(/\[\s*[\sxX✓✔]?\s*\]/g, '')
      .replace(/^(?:[•\-\*▪▫■□●◆◇►✔✓]+\s*|[\d\u0660-\u0669]{1,2}[\.\)\-]\s+)/, '')
      .replace(/^[\s\.\-_=–—─━*#~`•▪▫■□●◆◇►✔✓/\\|]+$/, '')
      .trim();
    if (!cleanL || /^[\s\.\-_=–—─━*#~`•▪▫■□●◆◇►✔✓/\\|]+$/.test(cleanL) || _tplIsOrphanCal(cleanL)) return '';
    return `<div class="cv-bullet-item cv-exp-bullet" style="display:flex;align-items:flex-start;gap:8px;line-height:1.5;margin:2px 0;padding:0;"><span class="cv-bullet-dot" style="display:inline-block;width:5.5px;height:5.5px;min-width:5.5px;min-height:5.5px;border-radius:50%!important;background-color:#000000!important;flex-shrink:0;margin-top:8px;"></span><span style="font-weight:400;color:#1e293b;line-height:1.5;">${tplEsc(cleanL)}</span></div>`;
  }).filter(Boolean).join('');
}

function extractSkillSubGroups(items, lang, vFn) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const v = vFn || mkPick(lang);
  const hasAnyCat = items.some(it => it && ((it.categoryAr && String(it.categoryAr).trim()) || (it.categoryEn && String(it.categoryEn).trim())));
  if (!hasAnyCat) return null;

  const groups = [];
  const map = new Map();
  items.forEach(it => {
    if (!it) return;
    let cat = '';
    if (lang === 'en') {
      cat = (it.categoryEn && !/[\u0600-\u06FF]/.test(it.categoryEn) ? it.categoryEn : '') ||
            (it.categoryAr && typeof translateTextToEnglish === 'function' ? translateTextToEnglish(it.categoryAr) : '') ||
            it.categoryEn || it.categoryAr || 'General Skills';
    } else if (lang === 'bilingual') {
      const cAr = (it.categoryAr || '').trim();
      const cEn = (it.categoryEn && !/[\u0600-\u06FF]/.test(it.categoryEn) ? it.categoryEn.trim() : (cAr && typeof translateTextToEnglish === 'function' ? translateTextToEnglish(cAr) : ''));
      cat = (cAr && cEn && cAr !== cEn) ? `${cAr} | ${cEn}` : (cAr || cEn || 'مهارات عامة | General Skills');
    } else {
      cat = (it.categoryAr || it.categoryEn || 'مهارات عامة').trim();
    }
    const key = cat.toLowerCase();
    if (!map.has(key)) {
      const grp = { category: cat, items: [] };
      map.set(key, grp);
      groups.push(grp);
    }
    map.get(key).items.push(it);
  });
  return groups.length > 0 ? groups : null;
}

function renderSkillItemsWithLayout(items, skillLayout, v) {
  if (skillLayout === 'chips') {
    return `
      <div class="cv-chips-wrap" style="display:flex;flex-wrap:wrap;gap:6px;">
        ${items.map(it => `
          <span class="cv-chip-pill" style="display:inline-flex;align-items:center;gap:5px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:20px;padding:4px 12px;font-size:0.88em;font-weight:600;color:#1e293b;">
            <i class="fas fa-check text-[10px] text-emerald-600"></i>${tplEsc(v(it, 'nameAr', 'nameEn'))}
          </span>
        `).join('')}
      </div>
    `;
  }

  if (skillLayout === 'columns_clean') {
    return `
      <div class="cv-columns-clean" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px 20px;">
        ${items.map(it => `
          <div class="cv-col-item" style="padding:4px 0;border-bottom:1px dashed #cbd5e1;font-weight:600;font-size:0.9em;color:#0f172a;display:flex;align-items:center;justify-content:space-between;">
            <span>${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>
            <span style="color:#0284c7;font-weight:bold;font-size:0.85em;">✓</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (skillLayout === 'progress') {
    return `
      <div class="cv-progress-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px 20px;">
        ${items.map(it => {
          const lv = it.level || 4;
          const pct = Math.min(100, Math.max(20, lv * 20));
          return `
            <div class="cv-prog-item">
              <div style="display:flex;justify-content:space-between;font-weight:700;font-size:0.88em;color:#0f172a;margin-bottom:3px;">
                <span>${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>
                <span style="font-size:0.8em;color:#64748b;">${pct}%</span>
              </div>
              <div style="height:6px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
                <div style="height:100%;width:${pct}%;background:var(--cv-accent,#0284c7);border-radius:999px;"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  if (skillLayout === 'list_classic') {
    return `
      <div class="cv-list-classic" style="display:flex;flex-direction:column;gap:3px;">
        ${items.map(it => `
          <div class="cv-bullet-item" style="display:flex;align-items:center;gap:8px;line-height:1.5;margin:2px 0;">
            <span class="cv-bullet-dot" style="display:inline-block;width:5.5px;height:5.5px;min-width:5.5px;min-height:5.5px;border-radius:50%!important;background-color:#000000!important;flex-shrink:0;"></span>
            <span style="font-weight:600;font-size:0.92em;color:#0f172a;">${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (skillLayout === 'grid_dots') {
    return `
      <div class="cv-grid-2col" style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px 20px;">
        ${items.map(it => `
          <div class="cv-bullet-item" style="display:flex;align-items:center;gap:8px;line-height:1.5;margin:2px 0;">
            <span class="cv-bullet-dot" style="display:inline-block;width:5.5px;height:5.5px;min-width:5.5px;min-height:5.5px;border-radius:50%!important;background-color:#000000!important;flex-shrink:0;"></span>
            <span style="font-weight:600;font-size:0.92em;color:#0f172a;">${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (skillLayout === 'dots_flow' || skillLayout === 'matrix_dots') {
    return `
      <div class="cv-flow-dots-wrap" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;line-height:1.6;padding:2px 0;">
        ${items.map(it => `
          <span class="cv-flow-item" style="display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:0.92em;color:#0f172a;">
            <span class="cv-bullet-dot" style="display:inline-block;width:5.5px;height:5.5px;min-width:5.5px;min-height:5.5px;border-radius:50%!important;background-color:#000000!important;flex-shrink:0;"></span>
            <span>${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>
          </span>
        `).join('')}
      </div>
    `;
  }

  if (skillLayout === 'hyphens_dash' || skillLayout === 'hyphen_list') {
    return `
      <div class="cv-grid-hyphens" style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px 20px;">
        ${items.map(it => `
          <div class="cv-hyphen-item" style="display:flex;align-items:center;gap:6px;line-height:1.4;margin:2px 0;">
            <span style="color:#0284c7;font-weight:700;font-size:1.1em;line-height:1;flex-shrink:0;">—</span>
            <span style="font-weight:600;font-size:0.92em;color:#0f172a;">${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  // Default: cards_plus
  return `
    <div class="cv-cards-plus-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px 12px;">
      ${items.map(it => `
        <div class="cv-card-plus" style="display:flex;align-items:center;gap:8px;background:rgba(241,245,249,0.85);border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;font-size:0.9em;font-weight:600;color:#1e293b;">
          <span class="cv-plus-icon" style="color:#0284c7;font-weight:900;font-size:1.1em;line-height:1;">+</span>
          <span>${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>
        </div>
      `).join('')}
    </div>
  `;
}
function renderSectionBody(sec, lang, tpl, cust = {}) {
  const v = mkPick(lang);
  const kind = SECTION_TYPES[sec.type]?.kind || 'custom';
  const isFormal = tpl.layout === 'formal_pro';
  const isTinted = tpl.layout === 'tinted_cards' || tpl.layout === 'frosted_cards' || tpl.layout === 'subtle_cards' || tpl.layout === 'academic_boxed';
  const items = sec.items || [];
  const skillLayout = cust.skillsLayout || (isTinted ? 'cards_plus' : (isFormal ? 'grid_dots' : 'grid_dots'));
  const courseLayout = cust.coursesLayout || skillLayout;
  const langLayout = cust.languagesLayout || (isTinted ? 'pills_level' : (isFormal ? 'grid_dots' : 'pills_level'));

  if (kind === 'text') {
    let txt = v(sec, 'textAr', 'textEn');
    if (txt && !/^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(txt)) {
      return `<div class="cv-item cv-summary-text" style="font-weight:400;text-align:justify;line-height:1.6;color:#1e293b;">${tplEsc(txt).replace(/\n/g, '<br>')}</div>`;
    }
    const filteredItems = items.filter(it => {
      const val = String(v(it, 'textAr', 'textEn') || v(it, 'nameAr', 'nameEn') || '');
      return val && !/^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(val);
    });
    return filteredItems.map(it => `<div class="cv-item cv-summary-text" style="font-weight:400;text-align:justify;line-height:1.6;color:#1e293b;">${tplEsc(String(v(it, 'textAr', 'textEn') || v(it, 'nameAr', 'nameEn'))).replace(/\n/g, '<br>')}</div>`).join('');
  }

  if (kind === 'education') {
    return items.filter(it => {
      const deg = v(it, 'degreeAr', 'degreeEn');
      const sch = v(it, 'schoolAr', 'schoolEn');
      const yr = formatItemYear(it, lang);
      return Boolean((deg && !_tplIsOrphanCal(deg)) || (sch && !_tplIsOrphanCal(sch)) || yr);
    }).map(it => {
      const deg = v(it, 'degreeAr', 'degreeEn');
      const sch = v(it, 'schoolAr', 'schoolEn');
      const det = v(it, 'detailsAr', 'detailsEn');
      const yr = formatItemYear(it, lang);
      let rawGpa = '';
      if (lang === 'en') {
        rawGpa = it.gpaEn || (it.gpa && !/[\u0600-\u06FF]/.test(it.gpa) ? it.gpa : (typeof translateTextToEnglish === 'function' ? translateTextToEnglish(it.gpaAr || it.gpa || '') : (it.gpaEn || it.gpa || '')));
      } else if (lang === 'bilingual') {
        const arG = it.gpaAr || it.gpa || '';
        const enG = it.gpaEn || (typeof translateTextToEnglish === 'function' && arG ? translateTextToEnglish(arG) : arG);
        rawGpa = arG && enG && arG !== enG ? `${arG} | ${enG}` : (arG || enG);
      } else {
        rawGpa = it.gpaAr || it.gpa || '';
      }
      const gpa = rawGpa ? tplEsc(String(rawGpa)) : '';
      const extraDet = (det && det !== sch && det !== deg && (!rawGpa || !det.includes(rawGpa))) ? tplEsc(det) : '';
      const subParts = [sch ? tplEsc(sch) : '', extraDet, gpa].filter(Boolean);
      const hasHead = deg || yr;
      return `
      <div class="cv-item cv-edu-item" style="margin-bottom:10px;">
        ${hasHead ? `
          <div class="cv-item-head" style="display:flex;justify-content:flex-start;align-items:baseline;gap:6px;flex-wrap:wrap;">
            ${deg ? `<span class="cv-item-role cv-degree-title" style="font-weight:700;font-size:1.02em;color:#0f172a;">${tplEsc(deg)}</span>` : ''}
            ${yr ? `<span class="cv-item-date" style="font-weight:700;font-size:0.88em;color:#475569;unicode-bidi:isolate;">${deg ? '(' : ''}<bdi>${tplEsc(yr)}</bdi>${deg ? ')' : ''}</span>` : ''}
          </div>` : ''}
        ${subParts.length > 0 ? `<div class="cv-item-org cv-school-name" style="font-weight:500;font-size:0.95em;color:#334155;margin-top:2px;">${subParts.join(' · ')}</div>` : ''}
      </div>`;
    }).join('');
  }

  if (kind === 'timeline') {
    return items.filter(it => {
      const role = v(it, 'roleAr', 'roleEn');
      const org = v(it, 'orgAr', 'orgEn');
      const dTxt = dateRangeText(it, lang);
      const desc = v(it, 'descAr', 'descEn');
      return Boolean((role && !_tplIsOrphanCal(role)) || org || dTxt || desc);
    }).map(it => {
      const role = v(it, 'roleAr', 'roleEn');
      const org = v(it, 'orgAr', 'orgEn');
      const dTxt = dateRangeText(it, lang);
      const desc = v(it, 'descAr', 'descEn');
      const dateInlineHtml = dTxt ? `<span class="cv-item-date" style="font-weight:700;font-size:0.88em;color:#475569;unicode-bidi:isolate;">(<bdi>${tplEsc(dTxt)}</bdi>)</span>` : '';
      return `
      <div class="cv-item cv-exp-item" style="margin-bottom:12px;">
        <div class="cv-item-head" style="display:flex;justify-content:flex-start;align-items:baseline;gap:6px;flex-wrap:wrap;margin-bottom:2px;">
          <span class="cv-item-role" style="font-weight:700;font-size:1.02em;color:#0f172a;">${tplEsc(role)}</span>
          ${org ? `<span class="cv-item-org" style="font-weight:600;font-size:0.94em;color:#475569;">— ${tplEsc(org)}</span>` : ''}
          ${dateInlineHtml}
        </div>
        ${desc ? `<div class="cv-item-desc" style="font-weight:400;margin-top:3px;">${renderBulletList(desc)}</div>` : ''}
      </div>`;
    }).join('');
  }

  // --- Skills Section Layouts (Supports Categorized Sub-Groups) ---
  if (kind === 'skills') {
    const subGroups = extractSkillSubGroups(items, lang, v);
    if (subGroups) {
      return `
        <div class="cv-skill-subgroups" style="display:flex;flex-direction:column;gap:10px;">
          ${subGroups.map(grp => `
            <div class="cv-skill-subgroup">
              <div class="cv-skill-cat-title" style="font-weight:700;font-size:0.93em;color:var(--cv-color,#0f172a);margin-bottom:5px;padding-bottom:2px;border-bottom:1px dashed rgba(100,116,139,0.35);">${tplEsc(grp.category)}</div>
              ${renderSkillItemsWithLayout(grp.items, skillLayout, v)}
            </div>
          `).join('')}
        </div>
      `;
    }
    return renderSkillItemsWithLayout(items, skillLayout, v);
  }

  // --- Courses / Certifications Section Layouts ---
  if (kind === 'certs') {
    const fmtCourseLabel = (it) => {
      const nm = v(it, 'nameAr', 'nameEn') || '';
      const iss = v(it, 'issuerAr', 'issuerEn') || v(it, 'orgAr', 'orgEn') || '';
      const yr = formatItemYear(it, lang);
      const withIss = tplEsc(nm) + (iss && !nm.includes(iss) ? ' — ' + tplEsc(iss) : '');
      return withIss + (yr && !nm.includes(yr) ? ` (<bdi>${tplEsc(yr)}</bdi>)` : '');
    };

    if (courseLayout === 'chips') {
      return `
        <div class="cv-chips-wrap" style="display:flex;flex-wrap:wrap;gap:6px;">
          ${items.map(it => `
            <span class="cv-chip-pill" style="display:inline-flex;align-items:center;gap:5px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:20px;padding:4px 12px;font-size:0.88em;font-weight:600;color:#1e293b;">
              <i class="fas fa-certificate text-[10px] text-sky-600"></i><span>${fmtCourseLabel(it)}</span>
            </span>
          `).join('')}
        </div>
      `;
    }

    if (courseLayout === 'columns_clean') {
      return `
        <div class="cv-columns-clean" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px 20px;">
          ${items.map(it => `
            <div class="cv-col-item" style="padding:4px 0;border-bottom:1px dashed #cbd5e1;font-weight:600;font-size:0.9em;color:#0f172a;display:flex;align-items:center;justify-content:space-between;">
              <span>${fmtCourseLabel(it)}</span>
              <span style="color:#0284c7;font-weight:bold;font-size:0.85em;">✓</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (courseLayout === 'org_badge') {
      return `
        <div class="cv-org-badge-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px 12px;">
          ${items.map(it => {
            const nm = v(it, 'nameAr', 'nameEn') || '';
            const rawIss = v(it, 'issuerAr', 'issuerEn') || v(it, 'orgAr', 'orgEn') || '';
            const iss = rawIss && !nm.includes(rawIss) ? rawIss : '';
            const yr = formatItemYear(it, lang);
            return `
            <div class="cv-org-badge-card" style="background:rgba(241,245,249,0.9);border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;">
              <div style="font-weight:700;font-size:0.92em;color:#0f172a;">${tplEsc(nm)}${!iss && yr && !nm.includes(yr) ? ` (<bdi>${tplEsc(yr)}</bdi>)` : ''}</div>
              ${iss ? `<div style="font-size:0.82em;color:#64748b;margin-top:2px;">${tplEsc(iss)}${yr && !nm.includes(yr) ? ` (<bdi>${tplEsc(yr)}</bdi>)` : ''}</div>` : ''}
            </div>
          `;
          }).join('')}
        </div>
      `;
    }

    if (courseLayout === 'bullets' || courseLayout === 'list_classic') {
      return `
        <div class="cv-bullet-list" style="display:flex;flex-direction:column;gap:5px;">
          ${items.map(it => `
            <div class="cv-bullet-item" style="display:flex;align-items:center;gap:8px;line-height:1.5;margin:2px 0;">
              <span class="cv-bullet-dot" style="display:inline-block;width:5.5px;height:5.5px;min-width:5.5px;min-height:5.5px;border-radius:50%!important;background-color:currentColor!important;flex-shrink:0;"></span>
              <span style="font-weight:600;font-size:0.92em;color:inherit;">${fmtCourseLabel(it)}</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (courseLayout === 'grid_dots') {
      return `
        <div class="cv-grid-2col" style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px 20px;">
          ${items.map(it => `
            <div class="cv-bullet-item" style="display:flex;align-items:center;gap:8px;line-height:1.5;margin:2px 0;">
              <span class="cv-bullet-dot" style="display:inline-block;width:5.5px;height:5.5px;min-width:5.5px;min-height:5.5px;border-radius:50%!important;background-color:currentColor!important;flex-shrink:0;"></span>
              <span style="font-weight:600;font-size:0.92em;color:inherit;">${fmtCourseLabel(it)}</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    // Default: cards_plus
    return `
      <div class="cv-cards-plus-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px 12px;">
        ${items.map(it => `
          <div class="cv-card-plus" style="display:flex;align-items:center;gap:8px;background:rgba(241,245,249,0.85);border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;font-size:0.9em;font-weight:600;color:#1e293b;">
            <span class="cv-plus-icon" style="color:#0284c7;font-weight:900;font-size:1.1em;line-height:1;">+</span>
            <span>${fmtCourseLabel(it)}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  // --- Languages Section Layouts ---
  if (kind === 'languages') {
    if (langLayout === 'progress') {
      return `
        <div class="cv-lang-progress-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px 20px;">
          ${items.map(it => {
            const lv = it.level || (/(?:أصيل|متقن|ممتاز|Native|Fluent|Excellent)/i.test(it.levelAr || it.levelEn) ? 5 : 4);
            const pct = Math.min(100, Math.max(20, lv * 20));
            return `
              <div class="cv-prog-item">
                <div style="display:flex;justify-content:space-between;font-weight:700;font-size:0.88em;color:#0f172a;margin-bottom:3px;">
                  <span>${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>
                  <span style="font-size:0.8em;color:#64748b;">${tplEsc(v(it, 'levelAr', 'levelEn')) || pct + '%'}</span>
                </div>
                <div style="height:6px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
                  <div style="height:100%;width:${pct}%;background:var(--cv-accent,#0284c7);border-radius:999px;"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    if (langLayout === 'columns_clean') {
      return `
        <div class="cv-lang-columns" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px 20px;">
          ${items.map(it => `
            <div class="cv-col-item" style="padding:4px 0;border-bottom:1px dashed #cbd5e1;font-weight:600;font-size:0.9em;color:#0f172a;display:flex;align-items:center;justify-content:space-between;">
              <span style="font-weight:700;">${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>
              <span style="color:#64748b;font-size:0.85em;font-weight:500;">${tplEsc(v(it, 'levelAr', 'levelEn'))}</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (langLayout === 'cards_plus') {
      return `
        <div class="cv-cards-plus-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px 12px;">
          ${items.map(it => `
            <div class="cv-card-plus" style="display:flex;align-items:center;gap:8px;background:rgba(241,245,249,0.85);border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;font-size:0.9em;font-weight:600;color:#1e293b;">
              <span class="cv-plus-icon" style="color:#0284c7;font-weight:900;font-size:1.1em;line-height:1;">+</span>
              <span>${tplEsc(v(it, 'nameAr', 'nameEn'))} ${(it.levelAr || it.levelEn) ? '(' + tplEsc(v(it, 'levelAr', 'levelEn')) + ')' : ''}</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (langLayout === 'bullets') {
      return `
        <div class="cv-bullet-list" style="display:flex;flex-direction:column;gap:5px;">
          ${items.map(it => `
            <div class="cv-bullet-item" style="display:flex;align-items:center;gap:8px;line-height:1.5;margin:2px 0;">
              <span class="cv-bullet-dot" style="display:inline-block;width:5.5px;height:5.5px;min-width:5.5px;min-height:5.5px;border-radius:50%!important;background-color:currentColor!important;flex-shrink:0;"></span>
              <span style="font-weight:700;font-size:0.92em;color:inherit;">${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>
              ${(it.levelAr || it.levelEn) ? `<span style="font-weight:500;font-size:0.88em;color:inherit;opacity:0.85;">— ${tplEsc(v(it, 'levelAr', 'levelEn'))}</span>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    }

    if (langLayout === 'grid_dots') {
      return `
        <div class="cv-grid-2col" style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px 20px;">
          ${items.map(it => `
            <div class="cv-bullet-item" style="display:flex;align-items:center;gap:8px;line-height:1.5;margin:2px 0;">
              <span class="cv-bullet-dot" style="display:inline-block;width:5.5px;height:5.5px;min-width:5.5px;min-height:5.5px;border-radius:50%!important;background-color:currentColor!important;flex-shrink:0;"></span>
              <span style="font-weight:700;font-size:0.92em;color:inherit;">${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>
              ${(it.levelAr || it.levelEn) ? `<span style="font-weight:500;font-size:0.88em;color:inherit;opacity:0.85;">(${tplEsc(v(it, 'levelAr', 'levelEn'))})</span>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    }

    // Default: pills_level
    return `
      <div class="cv-lang-tinted-wrap" style="display:flex;flex-wrap:wrap;gap:8px;">
        ${items.map(it => `
          <div class="cv-lang-pill" style="display:inline-flex;align-items:center;gap:6px;background:rgba(241,245,249,0.9);border:1px solid #cbd5e1;border-radius:6px;padding:5px 12px;font-size:0.9em;color:#1e293b;">
            <b style="font-weight:700;">${tplEsc(v(it, 'nameAr', 'nameEn'))}</b>
            ${(it.levelAr || it.levelEn) ? `<span style="color:#64748b;font-weight:500;">(${tplEsc(v(it, 'levelAr', 'levelEn'))})</span>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  if (kind === 'references') {
    if (sec.onRequest) {
      return `<p class="cv-refs-note" style="font-weight:400">${lang === 'en' ? 'Available upon request' : 'متاحة عند الطلب'}</p>`;
    }
    return items.map(it => `
      <div class="cv-item" style="margin-bottom:7px">
        <span class="cv-item-role" style="font-weight:600">${tplEsc(String(v(it, 'nameAr', 'nameEn')).replace(/[\*\_#~\`]/g, '').trim())}</span>
        ${(it.orgAr || it.orgEn) ? ` <span class="cv-item-org" style="font-weight:400">— ${tplEsc(String(v(it, 'orgAr', 'orgEn')).replace(/[\*\_#~\`]/g, '').trim())}</span>` : ''}
        ${it.phone ? `<div class="cv-sub" dir="ltr" style="text-align:inherit;font-weight:400"><a href="tel:${tplEsc(String(it.phone).replace(/\s+/g, ''))}" class="cv-link cv-link-blue" style="color:#2563eb;text-decoration:none;font-weight:600;">${tplEsc(it.phone)}</a>${it.email ? ' • ' + tplEsc(it.email) : ''}</div>` : (it.email ? `<div class="cv-sub" style="font-weight:400">${tplEsc(it.email)}</div>` : '')}
      </div>`).join('');
  }

  // custom
  if (sec.textAr || sec.textEn) {
    return `<p class="cv-item-desc" style="margin:0;font-weight:400;line-height:1.6">${tplEsc(String(v(sec, 'textAr', 'textEn')).replace(/[\*\_#~\`]/g, '').trim())}</p>`;
  }
  return items.map(it => `<div class="cv-item" style="font-weight:400"><span class="cv-item-role" style="font-weight:600">${tplEsc(String(v(it, 'nameAr', 'nameEn') || v(it, 'textAr', 'textEn')).replace(/[\*\_#~\`]/g, '').trim())}</span>${(it.descAr || it.descEn) ? `<div class="cv-item-desc" style="font-weight:400">${tplEsc(String(v(it, 'descAr', 'descEn')).replace(/[\*\_#~\`]/g, '').trim())}</div>` : ''}</div>`).join('');
}

function getSvgIcon(type, color = 'currentColor', size = '11px') {
  const s = `style="width:${size};height:${size};display:inline-block;vertical-align:middle;fill:${color};flex-shrink:0;"`;
  if (type === 'phone') {
    return `<svg ${s} viewBox="0 0 512 512" aria-hidden="true"><path d="M164.9 24.6c-7.7-18.6-28-28.5-47.4-23.2l-88 24C12.1 30.2 0 46 0 64C0 311.4 200.6 512 448 512c18 0 33.8-12.1 38.6-29.5l24-88c5.3-19.4-4.6-39.7-23.2-47.4l-96-40c-16.3-6.8-35.2-2.1-46.3 11.6L304.7 368C234.3 334.7 177.3 277.7 144 207.3L193.3 167c13.7-11.2 18.4-30 11.6-46.3l-40-96z"/></svg>`;
  }
  if (type === 'email' || type === 'envelope') {
    return `<svg ${s} viewBox="0 0 512 512" aria-hidden="true"><path d="M48 64C21.5 64 0 85.5 0 112c0 15.1 7.1 29.3 19.2 38.4L236.8 313.6c11.4 8.5 27 8.5 38.4 0L492.8 150.4c12.1-9.1 19.2-23.3 19.2-38.4c0-26.5-21.5-48-48-48L48 64zM0 176L0 384c0 35.3 28.7 64 64 64l384 0c35.3 0 64-28.7 64-64l0-208L294.4 339.2c-22.8 17.1-54 17.1-76.8 0L0 176z"/></svg>`;
  }
  if (type === 'location' || type === 'marker' || type === 'map-marker-alt') {
    return `<svg ${s} viewBox="0 0 384 512" aria-hidden="true"><path d="M215.7 499.2C267 435 384 279.4 384 192C384 86 298 0 192 0S0 86 0 192c0 87.4 117 243 168.3 307.2c12.3 15.3 35.1 15.3 47.4 0zM192 128a64 64 0 1 1 0 128 64 64 0 1 1 0-128z"/></svg>`;
  }
  if (type === 'linkedin') {
    return `<svg ${s} viewBox="0 0 448 512" aria-hidden="true"><path d="M100.28 448H7.4V148.9h92.88zM53.79 108.1C24.09 108.1 0 83.5 0 53.8a53.79 53.79 0 0 1 107.58 0c0 29.7-24.1 54.3-53.79 54.3zM447.9 448h-92.68V302.4c0-34.7-.7-79.2-48.29-79.2-48.3 0-55.7 37.7-55.7 76.7V448h-92.78V148.9h89.08v40.8h1.3c12.4-23.5 42.7-48.3 87.9-48.3 94 0 111.3 61.9 111.3 142.3V448z"/></svg>`;
  }
  if (type === 'website' || type === 'globe') {
    return `<svg ${s} viewBox="0 0 512 512" aria-hidden="true"><path d="M352 256c0 22.2-1.2 43.6-3.3 64l-185.3 0c-2.2-20.4-3.3-41.8-3.3-64s1.2-43.6 3.3-64l185.4 0c2.2 20.4 3.3 41.8 3.3 64zm28.8-64l76.2 0c-11.6-48.3-43.1-88.2-86.4-109.4c18.5 32.7 30.6 69.5 35.8 109.4l-25.6 0zm0 128c-5.2 39.9-17.3 76.7-35.8 109.4c43.3-21.2 74.8-61.1 86.4-109.4l-50.6 0zm-245.6 0c11.6 48.3 43.1 88.2 86.4 109.4c-18.5-32.7-30.6-69.5-35.8-109.4l-50.6 0zm0-128l76.2 0c5.2-39.9 17.3-76.7 35.8-109.4c-43.3 21.2-74.8 61.1-86.4 109.4l-25.6 0zM256 32c123.7 0 224 100.3 224 224s-100.3 224-224 224S32 379.7 32 256S132.3 32 256 32z"/></svg>`;
  }
  return '';
}

function buildContactStripItems(p, lang, opts = {}) {
  if (!p) return [];
  const show = opts.showIcons !== false;
  const linkColor = opts.linkColor || '#2563eb';
  const textColor = opts.textColor || 'inherit';
  const iconColor = opts.iconColor || null;
  const iconSize = opts.iconSize || '11.5px';
  const bits = [];

  if (p.phone && String(p.phone).trim()) {
    const rawPhone = String(p.phone).replace(/\s+/g, '');
    const ic = iconColor || linkColor;
    bits.push(`<span class="cv-contact-item" dir="ltr" style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;"><a href="tel:${tplEsc(rawPhone)}" class="cv-link${opts.neutralLinks ? '' : ' cv-link-blue'}" style="color:${linkColor};text-decoration:none;font-weight:600;display:inline-flex;align-items:center;gap:5px;">${show ? getSvgIcon('phone', ic, iconSize) : ''}<span>${tplEsc(p.phone)}</span></a></span>`);
  }
  if (p.email && String(p.email).trim()) {
    const ic = iconColor || linkColor;
    bits.push(`<span class="cv-contact-item" dir="ltr" style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;"><a href="mailto:${tplEsc(p.email)}" class="cv-link${opts.neutralLinks ? '' : ' cv-link-blue'}" target="_blank" rel="noopener" style="color:${linkColor};text-decoration:none;font-weight:600;display:inline-flex;align-items:center;gap:5px;">${show ? getSvgIcon('email', ic, iconSize) : ''}<span>${tplEsc(p.email)}</span></a></span>`);
  }
  const city = opts.cityOverride !== undefined
    ? opts.cityOverride
    : (lang === 'en'
        ? (p.cityEn || p.location || '')
        : (lang === 'bilingual'
            ? ((p.cityAr && p.cityEn && p.cityAr !== p.cityEn) ? `${p.cityAr} | ${p.cityEn}` : (p.cityAr || p.cityEn || p.city || p.location || ''))
            : (p.cityAr || p.city || p.location || '')));
  if (city && String(city).trim()) {
    const ic = iconColor || '#475569';
    bits.push(`<span class="cv-contact-item" style="display:inline-flex;align-items:center;gap:5px;color:${textColor};white-space:nowrap;">${show ? getSvgIcon('location', ic, iconSize) : ''}<span>${tplEsc(city)}</span></span>`);
  }
  if (p.linkedin && String(p.linkedin).trim()) {
    let lkUrl = String(p.linkedin).trim();
    if (!lkUrl.startsWith('http://') && !lkUrl.startsWith('https://')) {
      lkUrl = 'https://' + (lkUrl.startsWith('linkedin.com') ? '' : 'linkedin.com/in/') + lkUrl.replace(/^@/, '');
    }
    const ic = iconColor || (opts.neutralLinks ? linkColor : '#0a66c2');
    const lc = opts.neutralLinks ? linkColor : '#0a66c2';
    bits.push(`<span class="cv-contact-item" dir="ltr" style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;"><a href="${tplEsc(lkUrl)}" class="cv-link${opts.neutralLinks ? '' : ' cv-link-blue'}" target="_blank" rel="noopener" style="color:${lc};text-decoration:none;font-weight:600;display:inline-flex;align-items:center;gap:5px;">${show ? getSvgIcon('linkedin', ic, iconSize) : ''}<span>${tplEsc(p.linkedin)}</span></a></span>`);
  }
  if (p.website && String(p.website).trim()) {
    let webUrl = String(p.website).trim();
    if (!webUrl.startsWith('http://') && !webUrl.startsWith('https://')) webUrl = 'https://' + webUrl;
    const ic = iconColor || (opts.neutralLinks ? linkColor : '#0284c7');
    const wc = opts.neutralLinks ? linkColor : '#0284c7';
    bits.push(`<span class="cv-contact-item" dir="ltr" style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;"><a href="${tplEsc(webUrl)}" class="cv-link${opts.neutralLinks ? '' : ' cv-link-blue'}" target="_blank" rel="noopener" style="color:${wc};text-decoration:none;font-weight:600;display:inline-flex;align-items:center;gap:5px;">${show ? getSvgIcon('globe', ic, iconSize) : ''}<span>${tplEsc(p.website)}</span></a></span>`);
  }
  return bits;
}

function joinContactItemsWithPipe(bits, sepColor = '#94a3b8') {
  if (!bits || bits.length === 0) return '';
  const sep = `<span class="cv-contact-sep" aria-hidden="true" style="color:${sepColor};font-weight:400;line-height:1;user-select:none;">|</span>`;
  return bits.join(sep);
}

function renderContact(p, lang, allowContactIcons) {
  const bits = buildContactStripItems(p, lang, { showIcons: allowContactIcons !== false });
  if (bits.length === 0) return '';
  return `<div class="cv-contact" style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px 12px;margin-top:8px;">${joinContactItemsWithPipe(bits)}</div>`;
}

function renderSideContact(p, lang, sideTextColor = '#ffffff') {
  const bits = [];
  const iconColor = sideTextColor;
  
  if (p.phone) {
    const rawPhone = String(p.phone).replace(/\s+/g, '');
    bits.push(`
      <div class="cv-side-contact-item" style="display:flex;align-items:center;gap:8px;font-size:0.86em;word-break:break-all;">
        <span style="flex-shrink:0;">${getSvgIcon('phone', iconColor, '12px')}</span>
        <a href="tel:${tplEsc(rawPhone)}" dir="ltr" style="color:inherit;text-decoration:none;font-weight:600;">${tplEsc(p.phone)}</a>
      </div>
    `);
  }
  if (p.email) {
    bits.push(`
      <div class="cv-side-contact-item" style="display:flex;align-items:center;gap:8px;font-size:0.86em;word-break:break-all;">
        <span style="flex-shrink:0;">${getSvgIcon('email', iconColor, '12px')}</span>
        <a href="mailto:${tplEsc(p.email)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;font-weight:600;">${tplEsc(p.email)}</a>
      </div>
    `);
  }
  const city = lang === 'en'
    ? (p.cityEn || '')
    : (lang === 'bilingual'
        ? ((p.cityAr && p.cityEn && p.cityAr !== p.cityEn) ? `${p.cityAr} | ${p.cityEn}` : (p.cityAr || p.cityEn || ''))
        : (p.cityAr || p.city || ''));
  if (city) {
    bits.push(`
      <div class="cv-side-contact-item" style="display:flex;align-items:center;gap:8px;font-size:0.86em;word-break:break-all;">
        <span style="flex-shrink:0;">${getSvgIcon('location', iconColor, '12px')}</span>
        <span style="font-weight:600;">${tplEsc(city)}</span>
      </div>
    `);
  }
  if (p.linkedin) {
    let lkUrl = p.linkedin.trim();
    if (!lkUrl.startsWith('http://') && !lkUrl.startsWith('https://')) {
      lkUrl = 'https://' + (lkUrl.startsWith('linkedin.com') ? '' : 'linkedin.com/in/') + lkUrl.replace(/^@/, '');
    }
    bits.push(`
      <div class="cv-side-contact-item" style="display:flex;align-items:center;gap:8px;font-size:0.86em;word-break:break-all;">
        <span style="flex-shrink:0;">${getSvgIcon('linkedin', iconColor, '12px')}</span>
        <a href="${tplEsc(lkUrl)}" target="_blank" rel="noopener" dir="ltr" style="color:inherit;text-decoration:none;font-weight:600;">${tplEsc(p.linkedin)}</a>
      </div>
    `);
  }
  if (p.website) {
    let webUrl = p.website.trim();
    if (!webUrl.startsWith('http://') && !webUrl.startsWith('https://')) webUrl = 'https://' + webUrl;
    bits.push(`
      <div class="cv-side-contact-item" style="display:flex;align-items:center;gap:8px;font-size:0.86em;word-break:break-all;">
        <span style="flex-shrink:0;">${getSvgIcon('website', iconColor, '12px')}</span>
        <a href="${tplEsc(webUrl)}" target="_blank" rel="noopener" dir="ltr" style="color:inherit;text-decoration:none;font-weight:600;">${tplEsc(p.website)}</a>
      </div>
    `);
  }

  if (bits.length === 0) return '';
  return `<div class="cv-side-contact" style="display:flex;flex-direction:column;gap:8px;margin:14px 0 20px;">${bits.join('')}</div>`;
}

function renderHeader(tpl, data, cust, lang) {
  const p = data.personal || {};
  const showIcons = cust.showIcons !== false && !tpl.ats;
  const nr = resolveName(p);
  const tr = resolveTitle(p);

  const name = lang === 'en' ? nr.en : nr.ar;
  const nameSub = (lang === 'bilingual' && nr.en && nr.ar && nr.ar !== nr.en)
    ? `<div class="cv-sub" dir="ltr" style="font-weight:600;text-align:inherit">${tplEsc(nr.en)}</div>`
    : '';

  const hasTitle = Boolean(tr.ar || tr.en);
  const jt = lang === 'en' ? tr.en : tr.ar;
  const jtSub = (lang === 'bilingual' && tr.en && tr.ar && tr.ar !== tr.en)
    ? ` <span class="cv-sub" dir="ltr">| ${tplEsc(tr.en)}</span>`
    : '';
  const jtHtml = hasTitle ? `<div class="cv-jobtitle">${tplEsc(jt || '')}${jtSub}</div>` : '';

  const photo = (cust.showPhoto !== false && p.photo && !tpl.ats) ? `<img class="cv-photo" src="${p.photo}" alt="">` : '';
  const logo = p.logo ? `<img class="cv-logo" src="${p.logo}" alt="">` : '';

  if (tpl.layout === 'formal_pro' || tpl.header === 'formal_center') {
    const nameAr = lang === 'en' ? nr.en : (nr.ar || '');
    const nameEn = lang === 'en' ? '' : (nr.en || '');
    const jtFormal = jt ? `<div class="cv-job-title-formal" style="font-size:1.05em;font-weight:600;color:#334155;margin-top:4px;text-align:center;">${tplEsc(jt)}</div>` : '';
    return `
    <header class="cv-header-formal" style="text-align:center;margin-bottom:18px;">
      <h1 class="cv-name-ar" style="font-size:2.05em;font-weight:800;margin:0;color:#000;line-height:1.2;">${tplEsc(nameAr)}</h1>
      ${nameEn ? `<div class="cv-name-en" style="font-size:0.9em;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:2px;margin-top:4px;">${tplEsc(nameEn)}</div>` : ''}
      ${jtFormal}
      ${renderContact(p, lang, cust.showIcons !== false)}
    </header>`;
  }

  const core = `<h1 class="cv-name">${tplEsc(name || '')}</h1>${nameSub}${jtHtml}${renderContact(p, lang, cust.showIcons !== false)}`;

  if (tpl.header === 'center') return `<header class="cv-header-center">${photo ? `<div style="margin-bottom:10px">${photo}</div>` : ''}${core}${logo ? `<div style="margin-top:8px">${logo}</div>` : ''}</header>`;
  if (tpl.header === 'band') return `<header class="cv-header-band"><div class="cv-header-split"><div>${core}</div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">${photo}${logo}</div></div></header>`;
  return `<header class="cv-header-split"><div>${core}</div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">${photo}${logo}</div></header>`;
}

const SIDE_SECTION_KINDS = ['languages', 'certs', 'list'];

function isBadOrPhoneticEnglish(text) {
  if (!text || typeof text !== 'string') return true;
  const t = text.trim();
  if (!t || t === '.') return true;
  if (/[\u0600-\u06FF]/.test(t)) return true;
  if (typeof looksLikeArabicTransliteration === 'function' && looksLikeArabicTransliteration(t)) return true;
  if (/\bAl\s+-\s+/.test(t) || /\bAl-[a-z]{2,}\b/.test(t)) return true;
  const phoneticRegex = /\b(?:Asay|Lhwl|Frst|Wzyfyt|Atmkn|Khlalha|Twyr|Mharaty|Mjm|Astqbal|Amla|Wald|Atsfsarat|Msaadt|Tnzym|Mlfat|Mham|Ywmyt|Taaml|Mrajayn|Tqdym|Dam|Adary|Asasy|Ahtyajat|Astkhdam|Andbat|Bfaalyt|Thqyq|Arshftha|Alktrwnya|Dwryt|Mraslat|Shkawy|Mlahzat|Skrtaryt|Executingyt|Rnamj|Nsws|Khurij|Thanawiya|Tumouh|Aammah|Khadamat|Etisal|Masooliya|Moazzf|Modir|Khibrah|Mutadareb|Jeed|Jiddan|Aml)\b/i;
  if (phoneticRegex.test(t)) return true;
  if (t.toLowerCase() === 'practical') return true;
  return false;
}

function hasPopulatedContent(data) {
  if (!data || !Array.isArray(data.sections)) return false;
  return data.sections.some(s =>
    Boolean((s.textAr && s.textAr.trim()) || (s.textEn && s.textEn.trim()) || (Array.isArray(s.items) && s.items.length > 0))
  );
}

function renderArabicColumn(arResume) {
  if (!arResume) return '';
  const p = arResume.personal || {};
  const eduHtml = (arResume.education || []).map(it => {
    const showDetails = it.details && it.details !== it.institution ? it.details : '';
    const yr = _tplNormArDate(it.year || '');
    return `
      <div class="cv-ar-edu-item">
        <div style="font-weight:700;">${tplEsc(it.degree || '')}${yr ? ` (<bdi>${tplEsc(yr)}</bdi>)` : ''}</div>
        ${it.institution ? `<div style="font-weight:500;">${tplEsc(it.institution)}</div>` : ''}
        ${showDetails ? `<div style="font-weight:400;">${tplEsc(showDetails)}</div>` : ''}
      </div>
    `;
  }).join('');

  const expHtml = (arResume.experience || []).map(it => {
    const dts = _tplNormArDate(it.dates || '');
    return `
    <div class="cv-ar-exp-item">
      <div style="font-weight:700;">${tplEsc(it.title || '')}${it.company ? ' - ' + tplEsc(it.company) : ''}${dts ? ` (<bdi>${tplEsc(dts)}</bdi>)` : ''}</div>
      ${(it.bullets || []).map(b => `<div class="cv-bullet-item">• ${tplEsc(b)}</div>`).join('')}
    </div>
  `;
  }).join('');

  const coursesHtml = (arResume.courses || []).map(c => `<div class="cv-ar-course-item">• ${tplEsc(c)}</div>`).join('');
  const skillsHtml = Array.isArray(arResume.skillGroups) && arResume.skillGroups.length > 0
    ? arResume.skillGroups.map(grp => `
        <div class="cv-ar-skill-group" style="margin-bottom:6px;">
          <div style="font-weight:700;margin-bottom:2px;">${tplEsc(grp.category)}:</div>
          ${(grp.items || []).map((s, i) => `<div class="cv-ar-skill-item">${String(i + 1).padStart(2, '0')}. ${tplEsc(s)}</div>`).join('')}
        </div>
      `).join('')
    : (arResume.skills || []).map((s, i) => `<div class="cv-ar-skill-item">${String(i + 1).padStart(2, '0')}. ${tplEsc(s)}</div>`).join('');
  const langsHtml = (arResume.languages || []).map(l => `<div class="cv-ar-lang-item"><span>${tplEsc(l.name || '')}</span>: <span>${tplEsc(l.level || '')}</span></div>`).join('');

  return `
    <div class="cv-arabic-column" dir="rtl">
      <div class="cv-ar-header">
        <h1>${tplEsc(p.name || '')}</h1>
        ${p.title ? `<div>${tplEsc(p.title)}</div>` : ''}
        <div class="cv-contact" style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px 12px;">${joinContactItemsWithPipe(buildContactStripItems({ phone: p.phone, email: p.email, cityAr: p.location }, 'ar'))}</div>
      </div>
      ${arResume.objective ? `<section class="cv-ar-sec"><h2>الهدف المهني</h2><div>${tplEsc(arResume.objective)}</div></section>` : ''}
      ${eduHtml ? `<section class="cv-ar-sec"><h2>المؤهلات العلمية</h2>${eduHtml}</section>` : ''}
      ${expHtml ? `<section class="cv-ar-sec"><h2>الخبرات العملية</h2>${expHtml}</section>` : ''}
      ${coursesHtml ? `<section class="cv-ar-sec"><h2>الشهادات والدورات</h2>${coursesHtml}</section>` : ''}
      ${skillsHtml ? `<section class="cv-ar-sec"><h2>المهارات المهنية</h2>${skillsHtml}</section>` : ''}
      ${langsHtml ? `<section class="cv-ar-sec"><h2>اللغات</h2>${langsHtml}</section>` : ''}
    </div>
  `;
}

function renderEnglishColumn(enResume, sourceResume) {
  if (!enResume && sourceResume && typeof repairBilingualResume === 'function') {
    repairBilingualResume(sourceResume);
    enResume = sourceResume.en;
  }
  if (!enResume) {
    enResume = { personal: {}, objective: '', education: [], experience: [], courses: [], skills: [], languages: [] };
  }
  if (typeof parseAndValidateFullTranslation === 'function') {
    try {
      parseAndValidateFullTranslation(enResume, sourceResume);
    } catch (_validationErr) {
      if (sourceResume && typeof repairBilingualResume === 'function') {
        repairBilingualResume(sourceResume);
        enResume = sourceResume.en || enResume;
      }
    }
  }
  const p = enResume.personal || {};
  const eduHtml = (enResume.education || []).map(it => {
    const showDetails = it.details && it.details !== it.institution ? it.details : '';
    const yr = _tplNormEnDate(it.year || '');
    return `
      <div class="cv-en-edu-item">
        <div style="font-weight:700;">${tplEsc(it.degree || '')}${yr ? ` (<bdi>${tplEsc(yr)}</bdi>)` : ''}</div>
        ${it.institution ? `<div style="font-weight:500;">${tplEsc(it.institution)}</div>` : ''}
        ${showDetails ? `<div style="font-weight:400;">${tplEsc(showDetails)}</div>` : ''}
      </div>
    `;
  }).join('');

  const expHtml = (enResume.experience || []).map(it => {
    const dts = _tplNormEnDate(it.dates || '');
    return `
    <div class="cv-en-exp-item">
      <div style="font-weight:700;">${tplEsc(it.title || '')}${it.company ? ' - ' + tplEsc(it.company) : ''}${dts ? ` (<bdi>${tplEsc(dts)}</bdi>)` : ''}</div>
      ${(it.bullets || []).map(b => `<div class="cv-bullet-item">• ${tplEsc(b)}</div>`).join('')}
    </div>
  `;
  }).join('');

  const coursesHtml = (enResume.courses || []).map(c => `<div class="cv-en-course-item">• ${tplEsc(c)}</div>`).join('');
  const skillsHtml = Array.isArray(enResume.skillGroups) && enResume.skillGroups.length > 0
    ? enResume.skillGroups.map(grp => `
        <div class="cv-en-skill-group" style="margin-bottom:6px;">
          <div style="font-weight:700;margin-bottom:2px;">${tplEsc(grp.category)}:</div>
          ${(grp.items || []).map((s, i) => `<div class="cv-en-skill-item">${String(i + 1).padStart(2, '0')}. ${tplEsc(s)}</div>`).join('')}
        </div>
      `).join('')
    : (enResume.skills || []).map((s, i) => `<div class="cv-en-skill-item">${String(i + 1).padStart(2, '0')}. ${tplEsc(s)}</div>`).join('');
  const langsHtml = (enResume.languages || []).map(l => `<div class="cv-en-lang-item"><span>${tplEsc(l.name || '')}</span>: <span>${tplEsc(l.level || '')}</span></div>`).join('');

  return `
    <div class="cv-english-column" dir="ltr">
      <div class="cv-en-header">
        <h1>${tplEsc(p.name || '')}</h1>
        ${p.title ? `<div>${tplEsc(p.title)}</div>` : ''}
        <div class="cv-contact" style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px 12px;">${joinContactItemsWithPipe(buildContactStripItems({ phone: p.phone, email: p.email, cityEn: p.location }, 'en'))}</div>
      </div>
      ${enResume.objective ? `<section class="cv-en-sec"><h2>CAREER OBJECTIVE</h2><div>${tplEsc(enResume.objective)}</div></section>` : ''}
      ${eduHtml ? `<section class="cv-en-sec"><h2>EDUCATION</h2>${eduHtml}</section>` : ''}
      ${expHtml ? `<section class="cv-en-sec"><h2>WORK EXPERIENCE</h2>${expHtml}</section>` : ''}
      ${coursesHtml ? `<section class="cv-en-sec"><h2>CERTIFICATES AND COURSES</h2>${coursesHtml}</section>` : ''}
      ${skillsHtml ? `<section class="cv-en-sec"><h2>PROFESSIONAL SKILLS</h2>${skillsHtml}</section>` : ''}
      ${langsHtml ? `<section class="cv-en-sec"><h2>LANGUAGES</h2>${langsHtml}</section>` : ''}
    </div>
  `;
}

function renderBilingualTemplate(bilingualResume) {
  return {
    arabicColumn: renderArabicColumn(bilingualResume?.ar),
    englishColumn: renderEnglishColumn(bilingualResume?.en, bilingualResume)
  };
}

function ensureEnglishData(data) {
  if (!data) return;
  if (data.mode === 'exact_data') return;
  if (data.ar && data.en) return;
  if (typeof buildBilingualResume === 'function') {
    const res = buildBilingualResume(data, data.generationId, { targetLanguage: 'bilingual' });
    Object.assign(data, res);
  }
}

const SERIF_FONT_NAMES = new Set([
  'Times New Roman',
  'Playfair Display',
  'Merriweather',
  'Georgia',
  'Amiri',
  'Scheherazade New',
  'Lateef',
  'Aref Ruqaa'
]);

function buildCvFontStack(fontName, fallbackLang) {
  const f = String(fontName || (fallbackLang === 'en' ? 'Inter' : 'Cairo')).trim();
  if (f === 'Times New Roman') {
    return `'Times New Roman', 'Tinos', 'Liberation Serif', Times, 'Nimbus Roman', Georgia, serif`;
  }
  if (SERIF_FONT_NAMES.has(f)) {
    return `'${f}', 'Tinos', 'Liberation Serif', Georgia, serif`;
  }
  return `'${f}', sans-serif`;
}

function renderTemplate(templateId, inputData, cust, language) {
  templateId = resolveTemplateId(templateId);
  const tpl = TEMPLATE_DEFS[templateId] || TEMPLATE_DEFS.ats1;
  cust = cust || {};
  inputData = inputData || {};
  const isBilingualLayout = tpl.layout === 'ats_merged_bilingual' || tpl.layout === 'bilingual_split' || templateId === 'ats_merged_bilingual' || templateId === 'bilingual_2col';
  const lang = isBilingualLayout ? 'bilingual' : (language || 'ar');

  let data = inputData;
  if (inputData.mode !== 'exact_data') {
    if (inputData.ar && inputData.en) {
      // Never mutate or re-translate an already constructed bilingualResume object
      data = inputData;
    } else if (typeof buildBilingualResume === 'function') {
      data = buildBilingualResume(JSON.parse(JSON.stringify(inputData)), inputData.generationId, { targetLanguage: lang, templateId });
    }
  }

  if (typeof logPipelineStage === 'function') {
    logPipelineStage('8. template input', data, {
      requestId: data.generationId,
      sourceLanguage: data.sourceLanguage || 'ar',
      targetLanguage: lang,
      templateId
    });
  }

  // Graceful validation & automatic self-healing for archived or incomplete bilingual/English resumes (never crash preview)
  if ((lang === 'en' || lang === 'bilingual' || isBilingualLayout) && hasPopulatedContent(data)) {
    if (!data.en && typeof repairBilingualResume === 'function') {
      data = repairBilingualResume(data);
    } else if (data.en && typeof parseAndValidateFullTranslation === 'function') {
      try {
        parseAndValidateFullTranslation(data.en, data);
      } catch (_validationErr) {
        if (typeof repairBilingualResume === 'function') {
          data = repairBilingualResume(data);
        } else if (typeof buildBilingualResume === 'function') {
          data = buildBilingualResume(JSON.parse(JSON.stringify(data)), data.generationId, { targetLanguage: lang, templateId });
        }
      }
    }
  }

  if (typeof logPipelineStage === 'function') {
    if (lang === 'ar' || lang === 'bilingual' || isBilingualLayout) {
      logPipelineStage('9. rendered Arabic column', { ar: data.ar }, {
        requestId: data.generationId,
        sourceLanguage: data.sourceLanguage || 'ar',
        targetLanguage: lang,
        templateId
      });
    }
    if (lang === 'en' || lang === 'bilingual' || isBilingualLayout) {
      logPipelineStage('10. rendered English column', { en: data.en }, {
        requestId: data.generationId,
        sourceLanguage: data.sourceLanguage || 'ar',
        targetLanguage: lang,
        templateId
      });
    }
  }
  const dir = lang === 'en' ? 'ltr' : 'rtl';
  const color = cust.themeColor || tpl.color;
  const accent = cust.accentColor || tpl.accent || color;
  const secGap = cust.secGap != null ? cust.secGap : 24;
  const itemGap = cust.itemGap != null ? cust.itemGap : 14;
  const selectedFont = lang === 'en' ? (cust.fontEn || 'Inter') : (cust.fontAr || 'Cairo');
  const selectedFontStack = buildCvFontStack(selectedFont, lang === 'en' ? 'en' : 'ar');
  const arFontStack = buildCvFontStack(cust.fontAr || 'Cairo', 'ar');
  const enFontStack = buildCvFontStack(cust.fontEn || 'Inter', 'en');
  const vars = [
    `--cv-color:${color}`, `--cv-accent:${accent}`,
    `--cv-line:${tpl.line || '2px solid ' + color}`,
    `--cv-fs:${cust.fontSize || 14}px`, `--cv-lh:${cust.lineHeight || 1.55}`,
    `--cv-margin:${cust.margin != null ? cust.margin : 40}px`,
    `--cv-sec-gap:${secGap}px`, `--cv-item-gap:${itemGap}px`,
    `--cv-font:${selectedFontStack}`,
    `--cv-font-ar:${arFontStack}`,
    `--cv-font-en:${enFontStack}`,
    `font-family:${selectedFontStack} !important`
  ];
  if (tpl.bandBg) vars.push(`--cv-band-bg:${cust.themeColor || tpl.bandBg}`);
  if (tpl.sideBg) vars.push(`--cv-side-bg:${cust.themeColor || tpl.sideBg}`);
  if (tpl.sideText) vars.push(`--cv-side-text:${tpl.sideText}`);

  const sections = (data.sections || []).filter(s => s.visible !== false && (s.textAr || s.textEn || (s.items && s.items.length > 0)));
  const showIcons = cust.showIcons !== false && !tpl.ats;
  const secHtml = (s) => `<section class="cv-section">${secTitle(s, lang, showIcons)}${renderSectionBody(s, lang, tpl, cust)}</section>`;

  const qr = cust.qrDataUrl ? `<div class="cv-qr-wrap"><img class="cv-qr" src="${cust.qrDataUrl}" alt="QR"><div class="cv-qr-label">${lang === 'en' ? 'Online CV' : 'نسخة أونلاين'}</div></div>` : '';
  const sig = (data.personal && data.personal.signature) ? `<div class="cv-signature-wrap"><img class="cv-signature" src="${data.personal.signature}" alt=""></div>` : '';

  const cls = `cv-page cv-template-${templateId}${tpl.layout === 'formal_pro' ? ' cv-formal-pro' : ''}${tpl.layout === 'tinted_cards' ? ' cv-tinted-cards' : ''}${tpl.serif ? ' cv-serif' : ''}${tpl.ats ? ' cv-ats' : ''}`;
  const styleAttr = `style="${vars.join(';')}"`;

  // Classic Ruled ATS Layout (Matching User Mockup with End-to-End Section Extension Rules & Contact Icons)
  if (tpl.layout === 'classic_ruled' || templateId === 'classic_ruled') {
    const p = data.personal || {};
    const nr = resolveName(p);
    const tr = resolveTitle(p);
    const name = lang === 'en' ? nr.en : nr.ar;
    const jt = lang === 'en' ? tr.en : tr.ar;
    const jtHtml = jt ? `<div class="cv-jobtitle" style="font-size:1.1em;font-weight:700;color:#334155;margin-top:2px;">${tplEsc(jt)}</div>` : '';
    const nameSub = (lang === 'bilingual' && nr.en && nr.ar && nr.ar !== nr.en)
      ? `<div style="font-size:0.92em;font-weight:600;color:#475569;margin-top:2px;" dir="ltr">${tplEsc(nr.en)}</div>`
      : '';

    // Contact Items with SVG Icons and Active Clickable Links
    const contactBits = [];
    const cleanPhone = String(p.phone || '').replace(/\s+/g, '');
    if (p.phone) {
      contactBits.push(`
        <div class="cv-ruled-contact-row" style="display:flex;align-items:center;gap:7px;justify-content:${dir === 'rtl' ? 'flex-start' : 'flex-end'};">
          <span>${getSvgIcon('phone', '#000000', '12px')}</span>
          <a href="tel:${tplEsc(cleanPhone)}" dir="ltr" class="cv-link" style="color:#000000;text-decoration:none;font-weight:700;">${tplEsc(p.phone)}</a>
        </div>
      `);
    }
    if (p.email) {
      contactBits.push(`
        <div class="cv-ruled-contact-row" style="display:flex;align-items:center;gap:7px;justify-content:${dir === 'rtl' ? 'flex-start' : 'flex-end'};">
          <span>${getSvgIcon('email', '#2563eb', '12px')}</span>
          <a href="mailto:${tplEsc(p.email)}" target="_blank" rel="noopener" class="cv-link" style="color:#2563eb;text-decoration:none;font-weight:700;">${tplEsc(p.email)}</a>
        </div>
      `);
    }
    const city = lang === 'en' ? (p.cityEn || '') : (p.cityAr || p.city || '');
    if (city) {
      contactBits.push(`
        <div class="cv-ruled-contact-row" style="display:flex;align-items:center;gap:7px;justify-content:${dir === 'rtl' ? 'flex-start' : 'flex-end'};">
          <span>${getSvgIcon('location', '#000000', '12px')}</span>
          <span>${tplEsc(city)}</span>
        </div>
      `);
    }
    if (p.linkedin) {
      let lkUrl = p.linkedin.trim();
      if (!lkUrl.startsWith('http://') && !lkUrl.startsWith('https://')) {
        lkUrl = 'https://' + (lkUrl.startsWith('linkedin.com') ? '' : 'linkedin.com/in/') + lkUrl.replace(/^@/, '');
      }
      contactBits.push(`
        <div class="cv-ruled-contact-row" style="display:flex;align-items:center;gap:7px;justify-content:${dir === 'rtl' ? 'flex-start' : 'flex-end'};">
          <span>${getSvgIcon('linkedin', '#0a66c2', '12px')}</span>
          <a href="${tplEsc(lkUrl)}" target="_blank" rel="noopener" dir="ltr" class="cv-link" style="color:#0a66c2;text-decoration:none;font-weight:700;">${tplEsc(p.linkedin)}</a>
        </div>
      `);
    }
    if (p.website) {
      let webUrl = p.website.trim();
      if (!webUrl.startsWith('http://') && !webUrl.startsWith('https://')) webUrl = 'https://' + webUrl;
      contactBits.push(`
        <div class="cv-ruled-contact-row" style="display:flex;align-items:center;gap:7px;justify-content:${dir === 'rtl' ? 'flex-start' : 'flex-end'};">
          <span>${getSvgIcon('website', '#0284c7', '12px')}</span>
          <a href="${tplEsc(webUrl)}" target="_blank" rel="noopener" dir="ltr" class="cv-link" style="color:#0284c7;text-decoration:none;font-weight:700;">${tplEsc(p.website)}</a>
        </div>
      `);
    }

    const headerHtml = `
      <header class="cv-ruled-header" style="display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:12px;margin-bottom:16px;border-bottom:2px solid #000000;direction:${dir};">
        <div class="cv-ruled-name-col" style="text-align:${dir === 'rtl' ? 'right' : 'left'};">
          <h1 class="cv-name" style="font-size:2.2em;font-weight:900;color:#000000;margin:0;line-height:1.2;letter-spacing:0.3px;">${tplEsc(name)}</h1>
          ${nameSub}
          ${jtHtml}
        </div>
        <div class="cv-ruled-contact-col" style="text-align:${dir === 'rtl' ? 'left' : 'right'};direction:ltr;display:flex;flex-direction:column;gap:3px;font-size:0.88em;font-weight:600;color:#000000;flex-shrink:0;">
          ${contactBits.join('')}
        </div>
      </header>
    `;

    const v = mkPick(lang);

    const sectionsHtml = sections.map(s => {
      const title = secTitleText(s, lang);
      const isText = s.type === 'summary' || s.type === 'objective' || (SECTION_TYPES[s.type] || {}).kind === 'text';
      const isEdu = s.type === 'education' || (SECTION_TYPES[s.type] || {}).kind === 'education';
      const isExp = s.type === 'experience' || s.type === 'internship' || s.type === 'volunteer' || (SECTION_TYPES[s.type] || {}).kind === 'timeline';
      const isCourses = s.type === 'training' || s.type === 'courses' || s.type === 'certifications' || (SECTION_TYPES[s.type] || {}).kind === 'certs';
      const isSkills = s.type === 'skills' || s.type === 'techskills' || s.type === 'softskills' || (SECTION_TYPES[s.type] || {}).kind === 'skills';
      const isLangs = s.type === 'languages' || (SECTION_TYPES[s.type] || {}).kind === 'languages';
      const items = s.items || [];

      // Section Head: Heading on start edge + line rule immediately continuing to opposite edge
      const secHeadHtml = `
        <div class="cv-ruled-sec-head" style="display:flex;align-items:center;gap:12px;margin:16px 0 8px;direction:${dir};">
          <h2 class="cv-sec-title-text" style="margin:0;font-size:1.24em;font-weight:900;color:#000000;white-space:nowrap;line-height:1.2;">${tplEsc(title)}</h2>
          <div class="cv-sec-line-rule" style="flex:1;height:2px;background:#000000;"></div>
        </div>
      `;

      let bodyHtml = '';

      if (isText) {
        const txt = v(s, 'textAr', 'textEn') || (items[0] && v(items[0], 'textAr', 'textEn')) || '';
        bodyHtml = `<div style="text-align:justify;line-height:1.65;font-size:0.92em;font-weight:500;color:#000000;">${tplEsc(txt).replace(/\n/g, '<br>')}</div>`;
      } else if (isEdu) {
        bodyHtml = items.filter(it => Boolean(v(it, 'degreeAr', 'degreeEn') || v(it, 'schoolAr', 'schoolEn') || formatItemYear(it, lang))).map(it => {
          const deg = v(it, 'degreeAr', 'degreeEn') || '';
          const sch = v(it, 'schoolAr', 'schoolEn') || '';
          const yr = formatItemYear(it, lang);
          let gpa = '';
          if (lang === 'en') {
            gpa = it.gpaEn || (it.gpa && !/[\u0600-\u06FF]/.test(it.gpa) ? it.gpa : (typeof translateTextToEnglish === 'function' ? translateTextToEnglish(it.gpaAr || it.gpa || '') : (it.gpaEn || it.gpa || '')));
          } else if (lang === 'bilingual') {
            const arG = it.gpaAr || it.gpa || '';
            const enG = it.gpaEn || (typeof translateTextToEnglish === 'function' && arG ? translateTextToEnglish(arG) : arG);
            gpa = arG && enG && arG !== enG ? `${arG} | ${enG}` : (arG || enG);
          } else {
            gpa = it.gpaAr || it.gpa || '';
          }
          const gpaLabel = lang === 'en' ? 'GPA' : 'المعدل';
          return `
            <div style="display:flex;align-items:baseline;gap:8px;font-size:0.92em;line-height:1.55;margin-bottom:5px;color:#000000;">
              <span style="font-weight:900;font-size:1.15em;line-height:1;flex-shrink:0;">•</span>
              <span><strong style="font-weight:700;">${tplEsc(deg)}</strong>${sch ? ' - ' + tplEsc(sch) : ''}${gpa ? ` (${gpaLabel}: ${tplEsc(gpa)})` : ''}${yr ? ` (<bdi>${tplEsc(yr)}</bdi>)` : ''}</span>
            </div>
          `;
        }).join('');
      } else if (isExp) {
        bodyHtml = items.map(it => {
          const role = v(it, 'roleAr', 'roleEn') || '';
          const org = v(it, 'orgAr', 'orgEn') || '';
          const dRange = dateRange(it, lang);
          const desc = v(it, 'descAr', 'descEn');
          const bulletLines = desc ? desc.split(/\r?\n/).map(l => l.replace(/^(?:[•\-\*▪🔹■]+\s*|[\d\u0660-\u0669]{1,2}[\.\)\-]\s+)/, '').trim()).filter(l => Boolean(l) && !_tplIsOrphanCal(l)) : [];
          return `
            <div style="margin-bottom:10px;font-size:0.92em;color:#000000;">
              <div style="display:flex;align-items:baseline;gap:8px;line-height:1.55;">
                <span style="font-weight:900;font-size:1.15em;line-height:1;flex-shrink:0;">•</span>
                <span style="font-weight:700;">${tplEsc(role)}${org ? ' - ' + tplEsc(org) : ''}${dRange ? ` (${dRange})` : ''}</span>
              </div>
              ${bulletLines.length > 0 ? `
                <div style="padding-inline-start:18px;margin-top:2px;">
                  ${bulletLines.map(line => `
                    <div style="display:flex;align-items:baseline;gap:8px;line-height:1.55;margin:2px 0;">
                      <span style="font-weight:900;font-size:1em;line-height:1;flex-shrink:0;">•</span>
                      <span>${tplEsc(line)}</span>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('');
      } else if (isCourses) {
        bodyHtml = `
          <div style="display:flex;flex-direction:column;gap:5px;font-size:0.92em;color:#000000;">
            ${items.map(it => {
              const name = v(it, 'nameAr', 'nameEn') || '';
              const issuer = v(it, 'issuerAr', 'issuerEn') || v(it, 'orgAr', 'orgEn') || '';
              const yr = formatItemYear(it, lang);
              return `
                <div style="display:flex;align-items:baseline;gap:8px;line-height:1.55;">
                  <span style="font-weight:900;font-size:1.15em;line-height:1;flex-shrink:0;">•</span>
                  <span><strong style="font-weight:700;">${tplEsc(name)}</strong>${issuer && !name.includes(issuer) ? ' - ' + tplEsc(issuer) : ''}${yr && !name.includes(yr) ? ` (<bdi>${tplEsc(yr)}</bdi>)` : ''}</span>
                </div>
              `;
            }).join('')}
          </div>
        `;
      } else if (isSkills) {
        // 2-Column Numbered Skills Grid (with sub-group support when categorized)
        const subGroups = extractSkillSubGroups(items, lang, v);
        if (subGroups) {
          bodyHtml = `
            <div style="display:flex;flex-direction:column;gap:8px;font-size:0.92em;color:#000000;">
              ${subGroups.map(grp => `
                <div>
                  <div style="font-weight:800;margin-bottom:3px;color:#000000;">${tplEsc(grp.category)}:</div>
                  <div class="cv-ruled-skills-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:4px 28px;">
                    ${grp.items.map((it, idx) => `
                      <div style="display:flex;align-items:baseline;gap:6px;line-height:1.55;">
                        <span style="font-weight:700;min-width:18px;flex-shrink:0;">${idx + 1}.</span>
                        <span>${tplEsc(v(it, 'nameAr', 'nameEn') || '')}.</span>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        } else {
          bodyHtml = `
            <div class="cv-ruled-skills-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:4px 28px;font-size:0.92em;color:#000000;">
              ${items.map((it, idx) => {
                const skillName = v(it, 'nameAr', 'nameEn') || '';
                return `
                  <div style="display:flex;align-items:baseline;gap:6px;line-height:1.55;">
                    <span style="font-weight:700;min-width:18px;flex-shrink:0;">${idx + 1}.</span>
                    <span>${tplEsc(skillName)}.</span>
                  </div>
                `;
              }).join('')}
            </div>
          `;
        }
      } else if (isLangs) {
        bodyHtml = `
          <div style="display:flex;flex-direction:column;gap:5px;font-size:0.92em;color:#000000;">
            ${items.map(it => {
              const lName = v(it, 'nameAr', 'nameEn') || '';
              const lLevel = v(it, 'levelAr', 'levelEn') || (lang === 'en' ? 'Good' : 'جيد');
              return `
                <div style="display:flex;align-items:baseline;gap:8px;line-height:1.55;">
                  <span style="font-weight:900;font-size:1.15em;line-height:1;flex-shrink:0;">•</span>
                  <span><strong style="font-weight:700;">${tplEsc(lName)}:</strong> ${tplEsc(lLevel)}.</span>
                </div>
              `;
            }).join('')}
          </div>
        `;
      } else {
        bodyHtml = renderSectionBody(s, lang, tpl, cust);
      }

      return `
        <section class="cv-section cv-ruled-section" style="margin-bottom:6px;">
          ${secHeadHtml}
          <div class="cv-ruled-sec-body" style="padding-inline-start:4px;">
            ${bodyHtml}
          </div>
        </section>
      `;
    }).join('');

    return `
      <div class="${cls} cv-ruled-modern-page" data-pdf-root="true" dir="${dir}" ${styleAttr}>
        <div class="cv-inner" style="padding:28px 36px;">
          ${headerHtml}
          <div class="cv-ruled-sections">
            ${sectionsHtml}
          </div>
          ${sig}
        </div>
        ${qr}
      </div>
    `;
  }

  // Modern Tinted Cards ATS Layout with Top 3 Info Metric Boxes
  if (tpl.layout === 'tinted_cards' || templateId === 'ats_tinted_cards') {
    const p = data.personal || {};
    const eduSection = (data.sections || []).find(s => s.type === 'education');
    const firstEdu = eduSection?.items?.[0] || {};
    const gradYear = formatItemYear(firstEdu, lang);
    const degreeTitle = (lang === 'en' ? firstEdu.degreeEn : firstEdu.degreeAr) || '';
    const university = (lang === 'en' ? firstEdu.schoolEn : firstEdu.schoolAr) || '';
    const targetJob = (lang === 'en' ? p.titleEn : p.titleAr) || '';

    const metricBoxes = [];
    if (gradYear) {
      metricBoxes.push(`
        <div class="cv-metric-box" style="background:rgba(241,245,249,0.85);border:1.5px solid #cbd5e1;border-radius:8px;padding:8px 12px;border-top:3px solid var(--cv-accent,#0284c7);">
          <div class="cv-metric-title" style="font-size:0.75em;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">${lang === 'en' ? 'GRADUATION YEAR' : 'سنة التخرج'}</div>
          <div class="cv-metric-val" style="font-size:0.95em;font-weight:700;color:#0f172a;margin-top:3px;">${tplEsc(gradYear)}</div>
        </div>
      `);
    }
    if (degreeTitle || university) {
      const combined = degreeTitle && university ? `${tplEsc(degreeTitle)} — ${tplEsc(university)}` : tplEsc(degreeTitle || university);
      metricBoxes.push(`
        <div class="cv-metric-box" style="background:rgba(241,245,249,0.85);border:1.5px solid #cbd5e1;border-radius:8px;padding:8px 12px;border-top:3px solid var(--cv-accent,#0284c7);">
          <div class="cv-metric-title" style="font-size:0.75em;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">${lang === 'en' ? 'DEGREE & INSTITUTION' : 'المؤهل والجهة'}</div>
          <div class="cv-metric-val" style="font-size:0.9em;font-weight:700;color:#0f172a;margin-top:3px;">${combined}</div>
        </div>
      `);
    }
    if (targetJob) {
      metricBoxes.push(`
        <div class="cv-metric-box" style="background:rgba(241,245,249,0.85);border:1.5px solid #cbd5e1;border-radius:8px;padding:8px 12px;border-top:3px solid var(--cv-accent,#0284c7);">
          <div class="cv-metric-title" style="font-size:0.75em;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">${lang === 'en' ? 'TARGET SPECIALTY' : 'المسمى المستهدف'}</div>
          <div class="cv-metric-val" style="font-size:0.9em;font-weight:700;color:#0f172a;margin-top:3px;">${tplEsc(targetJob)}</div>
        </div>
      `);
    }

    const topMetricsHtml = metricBoxes.length > 0 ? `
      <div class="cv-top-metrics-grid" style="display:grid;grid-template-columns:repeat(${metricBoxes.length},1fr);gap:12px;margin:14px 0 18px;">
        ${metricBoxes.join('')}
      </div>
    ` : '';

    const secCards = sections.map(s => `
      <section class="cv-section cv-section-tinted" style="background:rgba(248,250,252,0.8);border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;margin-bottom:14px;">
        ${secTitle(s, lang, showIcons)}
        ${renderSectionBody(s, lang, tpl, cust)}
      </section>
    `).join('');

    return `
      <div class="${cls} cv-tinted-cards" data-pdf-root="true" dir="${dir}" ${styleAttr}>
        <div class="cv-inner">
          ${renderHeader(tpl, data, cust, lang)}
          ${topMetricsHtml}
          ${secCards}
          ${sig}
        </div>
        ${qr}
      </div>
    `;
  }

  
  // ATS Merged Bilingual Pro Template (Modern Dual-Language Layout with Translucent Gray Boxes & Dividers)
  if (tpl.layout === 'ats_merged_bilingual' || templateId === 'ats_merged_bilingual') {
    const p = data.personal || {};
    const arObj = data.ar || {};
    const enObj = data.en || {};

    const nameAr = arObj.personal?.name || p.nameAr || 'الاسم الكامل';
    const nameEn = enObj.personal?.name || p.nameEn || 'Full Name';
    const phoneVal = arObj.personal?.phone || enObj.personal?.phone || p.phone || '';
    const emailVal = arObj.personal?.email || enObj.personal?.email || p.email || '';
    const cityAr = arObj.personal?.location || p.cityAr || 'المملكة العربية السعودية';
    const cityEn = enObj.personal?.location || p.cityEn || 'Saudi Arabia';
    const cityText = (cityAr && cityEn && cityAr !== cityEn) ? `${cityAr} | ${cityEn}` : (cityAr || cityEn);
    const mergedContactBits = buildContactStripItems(
      { phone: phoneVal, email: emailVal, linkedin: p.linkedin, website: p.website },
      'bilingual',
      { showIcons: true, linkColor: '#0f172a', textColor: '#0f172a', iconColor: '#1e293b', iconSize: '11.5px', cityOverride: cityText, neutralLinks: true }
    );

    const headerHtml = `
      <div class="cv-merged-header" style="text-align:center;margin-bottom:3px!important;padding:0!important;">
        <h1 class="cv-name" style="font-size:calc(var(--cv-fs, 10.5px) * 1.95);font-weight:900;color:#000000;margin:0 0 1px;letter-spacing:normal;line-height:1.15;">${tplEsc(nameAr)}</h1>
        <div class="cv-name-en" style="font-size:calc(var(--cv-fs, 10.5px) * 1.15);font-weight:800;color:#334155;letter-spacing:0.5px;margin-bottom:3px;">${tplEsc(nameEn)}</div>
        ${mergedContactBits.length > 0 ? `
        <div class="cv-merged-contact-wrap" style="width:100%;margin-bottom:2px;box-sizing:border-box;">
          <div class="cv-merged-contact-box cv-contact" style="width:100%;display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:4px;padding:4px 10px;font-size:calc(var(--cv-fs, 10.5px) * 0.92);color:#0f172a;direction:rtl;box-sizing:border-box;">
            ${joinContactItemsWithPipe(mergedContactBits, '#94a3b8')}
          </div>
        </div>` : ''}
        <!-- First Top Horizontal Divider: Solid Bold Black Line -->
        <div style="border-bottom:2px solid #000000;margin-top:3px;width:100%;"></div>
      </div>
    `;

    const sectionPairs = sections.map((s) => {
      const isText = s.type === 'summary' || s.type === 'objective' || s.type === 'custom';
      const isEdu = s.type === 'education';
      const isSkills = s.type === 'skills' || s.type === 'techskills' || s.type === 'softskills';
      const isLangs = s.type === 'languages';
      const isCerts = s.type === 'training' || s.type === 'certifications' || s.type === 'courses';

      // Standard Professional English and Arabic Titles
      const titleMap = {
        summary: { en: 'PROFESSIONAL SUMMARY', ar: 'الملخص المهني' },
        objective: { en: 'CAREER OBJECTIVE', ar: 'الهدف الوظيفي' },
        education: { en: 'EDUCATION', ar: 'المؤهلات العلمية' },
        experience: { en: 'WORK EXPERIENCE', ar: 'الخبرات العملية' },
        training: { en: 'CERTIFICATES AND COURSES', ar: 'الشهادات والدورات' },
        certifications: { en: 'CERTIFICATIONS', ar: 'الشهادات المهنية' },
        courses: { en: 'COURSES', ar: 'الدورات التدريبية' },
        skills: { en: 'PROFESSIONAL SKILLS', ar: 'المهارات المهنية' },
        techskills: { en: 'TECHNICAL SKILLS', ar: 'المهارات التقنية' },
        softskills: { en: 'SOFT SKILLS', ar: 'المهارات الشخصية' },
        languages: { en: 'LANGUAGES', ar: 'اللغات' }
      };

      const mapped = titleMap[s.type] || {};
      const defaultBareAr = { summary: 'الهدف المهني', objective: 'الهدف المهني', education: 'التعليم', experience: 'الخبرات العملية', training: 'الدورات التدريبية', skills: 'المهارات', languages: 'اللغات' };
      const hasCustomTitleAr = Boolean(s.titleAr && s.titleAr !== defaultBareAr[s.type]);
      const arTitle = hasCustomTitleAr ? s.titleAr : (mapped.ar || s.titleAr || s.type);
      const enTitle = ((hasCustomTitleAr && s.titleEn && !/[\u0600-\u06FF]/.test(s.titleEn)) ? s.titleEn : (mapped.en || s.titleEn || s.type)).toUpperCase();

      // Arabic Content (Right Side) - Strictly from arObj / Arabic fields only (Zero English fallback)
      let arContent = '';
      if (isText) {
        const txtAr = (s.type === 'summary' || s.type === 'objective') ? (arObj.objective ?? s.textAr ?? '') : (s.textAr || (s.items?.[0]?.textAr) || '');
        arContent = `<div style="text-align:justify;line-height:var(--cv-lh, 1.3);font-size:var(--cv-fs, 10.5px);color:#0f172a;margin:0;padding:0;">${tplEsc(txtAr).replace(/\n/g, '<br>')}</div>`;
      } else if (isEdu) {
        const eduArList = Array.isArray(arObj.education) ? arObj.education : (s.items || []).map(it => ({
          degree: it.degreeAr || '',
          institution: it.schoolAr || '',
          details: it.detailsAr || it.gpaAr || it.gpa || '',
          year: _tplNormArDate(it.yearAr || it.year || ''),
          gpa: it.gpaAr || it.gpa || ''
        }));
        arContent = eduArList.filter(it => it.degree || it.institution || it.details || it.year).map(it => {
          const yrAr = _tplNormArDate(it.year || '');
          const subLine = [it.institution, (it.details && it.details !== it.institution) ? it.details : (it.gpa ? `المعدل: ${it.gpa}` : '')].filter(Boolean).join(' · ');
          return `
          <div style="border:1px solid #e2e8f0;border-right:3.5px solid #475569;padding:2.5px 6px;background:#f8fafc;margin-bottom:var(--cv-item-gap, 2px);font-size:var(--cv-fs, 10.5px);font-weight:700;color:#0f172a;border-radius:2px;box-sizing:border-box;">
            <div>${tplEsc(it.degree || '')}${yrAr ? ` <span style="color:#475569;font-weight:700;unicode-bidi:isolate;">(<bdi>${tplEsc(yrAr)}</bdi>)</span>` : ''}</div>
            ${subLine ? `<div style="font-weight:500;color:#475569;font-size:calc(var(--cv-fs, 10.5px) * 0.9);margin-top:1px;">${tplEsc(subLine)}</div>` : ''}
          </div>
        `;
        }).join('');
      } else if (isSkills) {
        const subGroupsAr = extractSkillSubGroups(s.items || [], 'ar');
        if (subGroupsAr) {
          arContent = subGroupsAr.map(grp => `
            <div style="margin-bottom:4px;">
              <div style="font-weight:800;font-size:var(--cv-fs, 10.5px);color:#0f172a;margin-bottom:2px;">${tplEsc(grp.category)}:</div>
              ${grp.items.map((it, idx) => `
                <div style="display:flex;align-items:baseline;gap:4px;font-size:var(--cv-fs, 10.5px);line-height:var(--cv-lh, 1.28);margin-bottom:calc(var(--cv-item-gap, 2px) * 0.5);color:#0f172a;">
                  <span style="font-weight:800;color:#475569;flex-shrink:0;min-width:16px;">${String(idx + 1).padStart(2, '0')}.</span>
                  <span style="font-weight:600;">${tplEsc(it.nameAr || '')}</span>
                </div>
              `).join('')}
            </div>
          `).join('');
        } else {
          const skillsArList = Array.isArray(arObj.skills) ? arObj.skills : (s.items || []).map(it => it.nameAr).filter(Boolean);
          arContent = skillsArList.map((skillName, idx) => `
            <div style="display:flex;align-items:baseline;gap:4px;font-size:var(--cv-fs, 10.5px);line-height:var(--cv-lh, 1.28);margin-bottom:calc(var(--cv-item-gap, 2px) * 0.5);color:#0f172a;">
              <span style="font-weight:800;color:#475569;flex-shrink:0;min-width:16px;">${String(idx + 1).padStart(2, '0')}.</span>
              <span style="font-weight:600;">${tplEsc(skillName || '')}</span>
            </div>
          `).join('');
        }
      } else if (isLangs) {
        const langArList = Array.isArray(arObj.languages) ? arObj.languages : (s.items || []).map(it => ({ name: it.nameAr, level: it.levelAr }));
        arContent = langArList.filter(it => it.name).map(it => `
          <div style="display:flex;justify-content:space-between;align-items:center;border:1px solid #e2e8f0;border-right:3.5px solid #475569;background:#f8fafc;padding:2px 6px;border-radius:2px;margin-bottom:calc(var(--cv-item-gap, 2px) * 0.5);font-size:var(--cv-fs, 10.5px);line-height:1.2;box-sizing:border-box;">
            <span style="font-weight:700;color:#0f172a;display:inline-flex;align-items:center;">${tplEsc(it.name || '')}</span>
            <span style="color:#475569;font-weight:700;display:inline-flex;align-items:center;font-size:calc(var(--cv-fs, 10.5px) * 0.9);">${tplEsc(it.level || '')}</span>
          </div>
        `).join('');
      } else if (isCerts) {
        const coursesArList = Array.isArray(arObj.courses) ? arObj.courses : (s.items || []).map(it => (it.nameAr || '') + (it.issuerAr ? ` (${it.issuerAr})` : '')).filter(Boolean);
        arContent = coursesArList.map(courseName => `
          <div style="display:flex;align-items:flex-start;gap:4px;line-height:var(--cv-lh, 1.28);margin-bottom:calc(var(--cv-item-gap, 2px) * 0.5);font-size:var(--cv-fs, 10.5px);color:#0f172a;">
            <span style="color:#b91c1c;font-weight:900;line-height:1.2;font-size:1.15em;flex-shrink:0;">•</span>
            <span style="font-weight:600;">${tplEsc(courseName || '')}</span>
          </div>
        `).join('');
      } else {
        const expArList = Array.isArray(arObj.experience) ? arObj.experience : (s.items || []).map(it => ({
          title: it.roleAr || '',
          company: it.orgAr || '',
          dates: dateRangeText(it, 'ar'),
          bullets: it.descAr ? String(it.descAr).split(/\r?\n/).filter(Boolean) : []
        }));
        arContent = expArList.filter(it => it.title || it.dates || (it.bullets && it.bullets.length > 0)).map(it => {
          const role = it.title || '';
          const org = it.company || '';
          const dts = _tplNormArDate(it.dates || '');
          const desc = (it.bullets || []).join('\n');
          return `
            <div style="margin-bottom:var(--cv-item-gap, 2px);font-size:var(--cv-fs, 10.5px);">
              <div style="font-weight:700;color:#0f172a;line-height:1.3;font-size:calc(var(--cv-fs, 10.5px) * 1.02);margin-bottom:1px;">
                ${tplEsc(role)}${org ? ' - ' + tplEsc(org) : ''}${dts ? ` <span style="color:#475569;font-weight:700;unicode-bidi:isolate;">(<bdi>${tplEsc(dts)}</bdi>)</span>` : ''}
              </div>
              ${desc ? `<div style="padding-inline-start:2px;margin-top:1px;font-weight:400;color:#334155;font-size:calc(var(--cv-fs, 10.5px) * 0.95);line-height:var(--cv-lh, 1.28);">${renderBulletList(desc)}</div>` : ''}
            </div>
          `;
        }).join('');
      }

      // English Content (Left Side) - Strictly from enObj / English fields only (Zero Arabic fallback)
      let enContent = '';
      if (isText) {
        const txtEn = (s.type === 'summary' || s.type === 'objective') ? (enObj.objective ?? s.textEn ?? '') : (s.textEn || (s.items?.[0]?.textEn) || '');
        enContent = `<div style="text-align:justify;line-height:var(--cv-lh, 1.3);font-size:var(--cv-fs, 10.5px);color:#0f172a;margin:0;padding:0;">${tplEsc(txtEn).replace(/\n/g, '<br>')}</div>`;
      } else if (isEdu) {
        const eduEnList = Array.isArray(enObj.education) ? enObj.education : (s.items || []).map(it => ({
          degree: it.degreeEn || '',
          institution: it.schoolEn || '',
          details: it.detailsEn || it.gpaEn || '',
          year: _tplNormEnDate(it.yearEn || it.yearAr || it.year || ''),
          gpa: it.gpaEn || ''
        }));
        enContent = eduEnList.filter(it => it.degree || it.institution || it.details || it.year).map(it => {
          const yrEn = _tplNormEnDate(it.year || '');
          const subLine = [it.institution, (it.details && it.details !== it.institution) ? it.details : (it.gpa ? `GPA: ${it.gpa}` : '')].filter(Boolean).join(' · ');
          return `
          <div style="border:1px solid #e2e8f0;border-left:3.5px solid #475569;padding:2.5px 6px;background:#f8fafc;margin-bottom:var(--cv-item-gap, 2px);font-size:var(--cv-fs, 10.5px);font-weight:700;color:#0f172a;border-radius:2px;box-sizing:border-box;">
            <div>${tplEsc(it.degree || '')}${yrEn ? ` <span style="color:#475569;font-weight:700;unicode-bidi:isolate;">(<bdi>${tplEsc(yrEn)}</bdi>)</span>` : ''}</div>
            ${subLine ? `<div style="font-weight:500;color:#475569;font-size:calc(var(--cv-fs, 10.5px) * 0.9);margin-top:1px;">${tplEsc(subLine)}</div>` : ''}
          </div>
        `;
        }).join('');
      } else if (isSkills) {
        const subGroupsEn = extractSkillSubGroups(s.items || [], 'en');
        if (subGroupsEn) {
          enContent = subGroupsEn.map(grp => `
            <div style="margin-bottom:4px;">
              <div style="font-weight:800;font-size:var(--cv-fs, 10.5px);color:#0f172a;margin-bottom:2px;">${tplEsc(grp.category)}:</div>
              ${grp.items.map((it, idx) => `
                <div style="display:flex;align-items:baseline;gap:4px;font-size:var(--cv-fs, 10.5px);line-height:var(--cv-lh, 1.28);margin-bottom:calc(var(--cv-item-gap, 2px) * 0.5);color:#0f172a;">
                  <span style="font-weight:800;color:#475569;flex-shrink:0;min-width:16px;">${String(idx + 1).padStart(2, '0')}.</span>
                  <span style="font-weight:600;">${tplEsc(it.nameEn || '')}</span>
                </div>
              `).join('')}
            </div>
          `).join('');
        } else {
          const skillsEnList = Array.isArray(enObj.skills) ? enObj.skills : (s.items || []).map(it => it.nameEn).filter(Boolean);
          enContent = skillsEnList.map((skillName, idx) => `
            <div style="display:flex;align-items:baseline;gap:4px;font-size:var(--cv-fs, 10.5px);line-height:var(--cv-lh, 1.28);margin-bottom:calc(var(--cv-item-gap, 2px) * 0.5);color:#0f172a;">
              <span style="font-weight:800;color:#475569;flex-shrink:0;min-width:16px;">${String(idx + 1).padStart(2, '0')}.</span>
              <span style="font-weight:600;">${tplEsc(skillName || '')}</span>
            </div>
          `).join('');
        }
      } else if (isLangs) {
        const langEnList = Array.isArray(enObj.languages) ? enObj.languages : (s.items || []).map(it => ({ name: it.nameEn, level: it.levelEn }));
        enContent = langEnList.filter(it => it.name).map(it => `
          <div style="display:flex;justify-content:space-between;align-items:center;border:1px solid #e2e8f0;border-left:3.5px solid #475569;background:#f8fafc;padding:2px 6px;border-radius:2px;margin-bottom:calc(var(--cv-item-gap, 2px) * 0.5);font-size:var(--cv-fs, 10.5px);line-height:1.2;box-sizing:border-box;">
            <span style="font-weight:700;color:#0f172a;display:inline-flex;align-items:center;">${tplEsc(it.name || '')}</span>
            <span style="color:#475569;font-weight:700;display:inline-flex;align-items:center;font-size:calc(var(--cv-fs, 10.5px) * 0.9);">${tplEsc(it.level || '')}</span>
          </div>
        `).join('');
      } else if (isCerts) {
        const coursesEnList = Array.isArray(enObj.courses) ? enObj.courses : (s.items || []).map(it => (it.nameEn || '') + (it.issuerEn ? ` (${it.issuerEn})` : '')).filter(Boolean);
        enContent = coursesEnList.map(courseName => `
          <div style="display:flex;align-items:flex-start;gap:4px;line-height:var(--cv-lh, 1.28);margin-bottom:calc(var(--cv-item-gap, 2px) * 0.5);font-size:var(--cv-fs, 10.5px);color:#0f172a;">
            <span style="color:#b91c1c;font-weight:900;line-height:1.2;font-size:1.15em;flex-shrink:0;">•</span>
            <span style="font-weight:600;">${tplEsc(courseName || '')}</span>
          </div>
        `).join('');
      } else {
        const expEnList = Array.isArray(enObj.experience) ? enObj.experience : (s.items || []).map(it => ({
          title: it.roleEn || '',
          company: it.orgEn || '',
          dates: dateRangeText(it, 'en'),
          bullets: it.descEn ? String(it.descEn).split(/\r?\n/).filter(Boolean) : []
        }));
        enContent = expEnList.filter(it => it.title || it.dates || (it.bullets && it.bullets.length > 0)).map(it => {
          const role = it.title || '';
          const org = it.company || '';
          const dts = _tplNormEnDate(it.dates || '');
          const desc = (it.bullets || []).join('\n');
          return `
            <div style="margin-bottom:var(--cv-item-gap, 2px);font-size:var(--cv-fs, 10.5px);">
              <div style="font-weight:700;color:#0f172a;line-height:1.3;font-size:calc(var(--cv-fs, 10.5px) * 1.02);margin-bottom:1px;">
                ${tplEsc(role)}${org ? ' - ' + tplEsc(org) : ''}${dts ? ` <span style="color:#475569;font-weight:700;unicode-bidi:isolate;">(<bdi>${tplEsc(dts)}</bdi>)</span>` : ''}
              </div>
              ${desc ? `<div style="padding-inline-start:2px;margin-top:1px;font-weight:400;color:#334155;font-size:calc(var(--cv-fs, 10.5px) * 0.95);line-height:var(--cv-lh, 1.28);">${renderBulletList(desc)}</div>` : ''}
            </div>
          `;
        }).join('');
      }

      return `
        <div class="cv-merged-section-block" style="margin-top:2px!important;margin-bottom:3px!important;padding:0!important;box-sizing:border-box;">
          <!-- Continuous Section Title Row (English on Left, Arabic on Right) -->
          <div style="display:flex;flex-direction:row;justify-content:space-between;align-items:flex-end;width:100%;direction:ltr;padding-bottom:1px;box-sizing:border-box;">
            <div class="cv-merged-en-title" dir="ltr" style="width:49%;font-weight:900;font-size:calc(var(--cv-fs, 10.5px) * 1.05);color:#0f172a;letter-spacing:0.5px;text-transform:uppercase;text-align:left;box-sizing:border-box;">${tplEsc(enTitle)}</div>
            <div style="width:2%;"></div>
            <div class="cv-merged-ar-title" dir="rtl" style="width:49%;font-weight:900;font-size:calc(var(--cv-fs, 10.5px) * 1.05);color:#0f172a;text-align:right;box-sizing:border-box;">${tplEsc(arTitle)}</div>
          </div>
          
          <!-- ONE SINGLE CONTINUOUS SOLID LINE under the titles across the entire width of the section -->
          <div style="width:100%;border-bottom:1.5px solid #475569;margin:1px 0 2px 0;"></div>

          <!-- Dual Column Content Row with Vertical Divider starting below the underline -->
          <div class="cv-merged-row" style="display:flex;flex-direction:row;width:100%;direction:ltr;margin:0!important;padding:0!important;box-sizing:border-box;">
            <div class="cv-merged-col-en" dir="ltr" style="width:49%;flex:0 0 49%;padding-right:8px;padding-left:0;text-align:left;box-sizing:border-box;">
              ${enContent}
            </div>
            <div class="cv-merged-divider-col" style="width:2%;flex:0 0 2%;border-left:1.5px solid #cbd5e1;box-sizing:border-box;"></div>
            <div class="cv-merged-col-ar" dir="rtl" style="width:49%;flex:0 0 49%;padding-left:8px;padding-right:0;text-align:right;box-sizing:border-box;">
              ${arContent}
            </div>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="${cls} cv-merged-bilingual-page" data-pdf-root="true" dir="rtl" ${styleAttr}>
        <div class="cv-inner" style="padding:var(--cv-margin, 10px 16px);width:100%;box-sizing:border-box;">
          ${headerHtml}
          <div class="cv-merged-sections-wrap" style="width:100%;box-sizing:border-box;">
            ${sectionPairs}
          </div>
          ${sig}
        </div>
        ${qr}
      </div>
    `;
  }




  // 2-Column Split Bilingual Layout: Activated whenever language is bilingual OR bilingual template is selected
  if (lang === 'bilingual' || tpl.layout === 'bilingual_split' || templateId === 'bilingual_2col') {
    const p = data.personal || {};
    const nr = resolveName(p);
    const tr = resolveTitle(p);

    const hasTitle = Boolean(tr.ar || tr.en);
    const jtHtml = hasTitle ? `<div class="cv-job-title-strip">${tplEsc(tr.ar)} ${tr.en && tr.ar && tr.ar !== tr.en ? `<span dir="ltr"> | ${tplEsc(tr.en)}</span>` : ''}</div>` : '';

    const headerHtml = `
      <div class="header-container">
        <h1 class="cv-name-ar">${tplEsc(nr.ar)}</h1>
        ${nr.en && nr.ar && nr.ar !== nr.en ? `<div class="cv-name-en">${tplEsc(nr.en)}</div>` : ''}
        ${jtHtml}
        ${renderContact(p, 'bilingual', cust.showIcons !== false)}
      </div>
    `;

    const sectionRows = sections.map(s => `
      <div class="bilingual-row" style="display:table-row;">
        <div class="column-ar" dir="rtl" style="display:table-cell; width:48%; text-align:right; vertical-align:top; padding-right:10px;">
          <section class="cv-section">
            ${secTitle(s, 'ar', showIcons)}
            ${renderSectionBody(s, 'ar', tpl, cust)}
          </section>
        </div>
        <div class="column-divider" style="display:table-cell; width:4%; border-left:2px solid var(--cv-accent,#b0b0b0); vertical-align:top;"></div>
        <div class="column-en" dir="ltr" style="display:table-cell; width:48%; text-align:left; vertical-align:top; padding-left:10px;">
          <section class="cv-section">
            ${secTitle(s, 'en', showIcons)}
            ${renderSectionBody(s, 'en', tpl, cust)}
          </section>
        </div>
      </div>
    `).join('');

    return `
      <div class="${cls} cv-bilingual-split-page" data-pdf-root="true" dir="rtl" ${styleAttr}>
        <div class="cv-inner">
          ${headerHtml}
          <div class="bilingual-container" dir="rtl" style="display:table; width:100%; table-layout:fixed;">
            ${sectionRows}
          </div>
          ${sig}
        </div>
        ${qr}
      </div>
    `;
  }

  
  // --- 1. Canva Ribbon Templates (Matching Ahmad Saeed / Mayar Mahmoud layouts) ---
  if (tpl.layout === 'canva_ribbon') {
    const p = data.personal || {};
    const nr = resolveName(p);
    const tr = resolveTitle(p);
    const v = mkPick(lang);

    const name = v(nr, 'ar', 'en') || (lang === 'en' ? 'Full Name' : 'الاسم الكامل');
    const jobTitle = v(tr, 'ar', 'en') || '';
    const city = v(p, 'cityAr', 'cityEn') || '';
    const contactParts = buildContactStripItems(p, lang, {
      showIcons: true,
      linkColor: 'var(--cv-color)',
      textColor: 'var(--cv-color)',
      iconColor: 'var(--cv-color)',
      iconSize: '11.5px',
      cityOverride: city,
      neutralLinks: true
    });

    // Filter bottom sections (languages, training, volunteer/talents) for 3-column banner block
    const bottomTypes = ['languages', 'training', 'certifications', 'courses', 'softskills', 'volunteer'];
    const mainSections = sections.filter(s => !bottomTypes.includes(s.type));
    const footerSections = sections.filter(s => bottomTypes.includes(s.type));

    const mainSectionsHtml = mainSections.map(s => {
      const isSkills = s.type === 'skills' || s.type === 'techskills';
      const isText = s.type === 'summary' || s.type === 'objective' || s.type === 'custom';
      const title = secTitleText(s, lang);
      const items = s.items || [];

      if (isSkills) {
        const subGroups = extractSkillSubGroups(items, lang, v);
        if (subGroups) {
          return `
            <div class="cv-canva-section" style="margin-bottom:14px;">
              <div style="font-weight:800;font-size:14px;color:var(--cv-color);margin-bottom:4px;">${tplEsc(title)}</div>
              <div style="display:flex;flex-direction:column;gap:6px;">
                ${subGroups.map(grp => `
                  <div style="background:var(--cv-color);color:#ffffff;padding:7px 14px;font-size:11.5px;border-radius:0;">
                    <div style="font-weight:800;opacity:0.9;margin-bottom:4px;border-bottom:1px solid rgba(255,255,255,0.25);padding-bottom:2px;">${tplEsc(grp.category)}</div>
                    <div style="display:flex;flex-wrap:wrap;justify-content:flex-start;align-items:center;gap:6px 14px;font-weight:700;">
                      ${grp.items.map(it => `<span>• ${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>`).join('')}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }
        return `
          <div class="cv-canva-section" style="margin-bottom:14px;">
            <div style="font-weight:800;font-size:14px;color:var(--cv-color);margin-bottom:4px;">${tplEsc(title)}</div>
            <div style="background:var(--cv-color);color:#ffffff;padding:8px 14px;display:flex;flex-wrap:wrap;justify-content:space-around;align-items:center;gap:8px 14px;font-size:11.5px;font-weight:700;border-radius:0;">
              ${items.map(it => `<span>${tplEsc(v(it, 'nameAr', 'nameEn'))}</span>`).join('')}
            </div>
          </div>
        `;
      }

      if (isText) {
        const txt = v(s, 'textAr', 'textEn') || (items[0] && v(items[0], 'textAr', 'textEn')) || '';
        return `
          <div class="cv-canva-section" style="margin-bottom:14px;">
            <div style="font-weight:800;font-size:14px;color:var(--cv-color);margin-bottom:3px;">${tplEsc(title)}</div>
            <div style="border-bottom:1.5px solid var(--cv-color);margin-bottom:6px;"></div>
            <div style="text-align:justify;line-height:1.6;font-size:11.5px;color:#1e293b;">${tplEsc(txt).replace(/\n/g, '<br>')}</div>
          </div>
        `;
      }

      // Experience, Education, Timeline
      return `
        <div class="cv-canva-section" style="margin-bottom:14px;">
          <div style="font-weight:800;font-size:14px;color:var(--cv-color);margin-bottom:3px;">${tplEsc(title)}</div>
          <div style="border-bottom:1.5px solid var(--cv-color);margin-bottom:8px;"></div>
          ${items.map(it => {
            const role = v(it, 'roleAr', 'roleEn') || v(it, 'degreeAr', 'degreeEn') || v(it, 'nameAr', 'nameEn') || '';
            let org = v(it, 'orgAr', 'orgEn') || v(it, 'schoolAr', 'schoolEn') || v(it, 'detailsAr', 'detailsEn') || '';
            const dTxt = dateRangeText(it, lang) || formatItemYear(it, lang);
            const desc = v(it, 'descAr', 'descEn');
            const eduGpa = s.type === 'education' ? v(it, 'gpaAr', 'gpaEn') : '';
            if (!role && !org && !dTxt && !desc) return '';
            return `
              <div style="margin-bottom:10px;text-align:${dir === 'rtl' ? 'right' : 'left'};">
                <div style="display:flex;justify-content:flex-start;align-items:baseline;gap:6px;flex-wrap:wrap;">
                  <span style="font-weight:800;font-size:12.5px;color:var(--cv-color);">${tplEsc(role)}</span>
                  ${dTxt ? `<span class="cv-item-date" style="font-weight:700;font-size:11.5px;color:#475569;unicode-bidi:isolate;">(<bdi>${tplEsc(dTxt)}</bdi>)</span>` : ''}
                </div>
                ${(org || eduGpa) ? `<div style="font-weight:700;font-size:11.5px;color:#334155;margin-top:1px;">${tplEsc(org)}${eduGpa ? (org ? ' · ' : '') + tplEsc(eduGpa) : ''}</div>` : ''}
                ${desc ? `<div style="margin-top:3px;font-size:11px;color:#1e293b;">${renderBulletList(desc)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `;
    }).join('');

    // Bottom Banner Block (Languages & Courses & Extra)
    let footerBannerHtml = '';
    if (footerSections.length > 0) {
      const colsCount = Math.min(3, Math.max(1, footerSections.length));
      footerBannerHtml = `
        <div class="cv-canva-footer-banner" style="margin-top:16px;">
          <!-- Tinted Header Band -->
          <div style="background:#e8eef5;padding:6px 14px;display:grid;grid-template-columns:repeat(${colsCount},1fr);gap:12px;font-weight:800;font-size:13px;color:var(--cv-color);text-align:center;">
            ${footerSections.slice(0, colsCount).map(s => `<div>${tplEsc(secTitleText(s, lang))}</div>`).join('')}
          </div>
          <!-- Solid Colored Body Ribbon -->
          <div style="background:var(--cv-color);color:#ffffff;padding:12px 16px;display:grid;grid-template-columns:repeat(${colsCount},1fr);gap:12px;font-size:11px;line-height:1.55;">
            ${footerSections.slice(0, colsCount).map(s => {
              const items = s.items || [];
              return `
                <div style="text-align:center;">
                  ${items.map(it => {
                    const name = v(it, 'nameAr', 'nameEn') || '';
                    const level = v(it, 'levelAr', 'levelEn') || '';
                    const issuer = v(it, 'issuerAr', 'issuerEn') || '';
                    const yr = formatItemYear(it, lang);
                    return `<div style="margin-bottom:4px;">${tplEsc(name)}${level ? ': ' + tplEsc(level) : ''}${issuer && !name.includes(issuer) ? ' (' + tplEsc(issuer) + ')' : ''}${yr && !name.includes(yr) ? ` (<bdi>${tplEsc(yr)}</bdi>)` : ''}</div>`;
                  }).join('')}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    return `
      <div class="${cls} cv-canva-ribbon-page" data-pdf-root="true" dir="${dir}" ${styleAttr}>
        <div class="cv-inner" style="padding:28px 36px;">
          <!-- Top Header -->
          <div style="text-align:center;margin-bottom:14px;">
            <h1 class="cv-name" style="font-size:28px;font-weight:900;color:var(--cv-color);margin:0 0 2px;letter-spacing:0.5px;">${tplEsc(name)}</h1>
            ${jobTitle ? `<div class="cv-jobtitle" style="font-size:15px;font-weight:700;color:var(--cv-color);margin-bottom:10px;">${tplEsc(jobTitle)}</div>` : ''}
            ${contactParts.length > 0 ? `<div class="cv-contact" style="width:100%;border:1.5px solid var(--cv-color);padding:6px 14px;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px 12px;font-size:11.5px;font-weight:600;color:var(--cv-color);box-sizing:border-box;">
              ${joinContactItemsWithPipe(contactParts, '#94a3b8')}
            </div>` : ''}
          </div>

          <div class="cv-canva-main-sections">
            ${mainSectionsHtml}
          </div>
          ${footerBannerHtml}
          ${sig}
        </div>
        ${qr}
      </div>
    `;
  }

  // --- 2. Canva Vertical Timeline Spine with Side Accent Stripe (Matching Sara Nasser layout) ---
  if (tpl.layout === 'canva_spine') {
    const p = data.personal || {};
    const nr = resolveName(p);
    const tr = resolveTitle(p);
    const v = mkPick(lang);

    const name = v(nr, 'ar', 'en') || (lang === 'en' ? 'Full Name' : 'الاسم الكامل');
    const jobTitle = v(tr, 'ar', 'en') || '';
    const phoneRaw = String(p.phone || '').replace(/\s+/g, '');
    const phoneLink = phoneRaw ? `<a href="tel:${tplEsc(phoneRaw)}" style="color:#1e293b;text-decoration:none;font-weight:600;">${tplEsc(p.phone)}</a>` : '';
    const emailLink = p.email ? `<a href="mailto:${tplEsc(p.email)}" style="color:#1e293b;text-decoration:none;font-weight:600;">${tplEsc(p.email)}</a>` : '';
    const city = v(p, 'cityAr', 'cityEn') || '';

    const sectionsHtml = sections.map((s, idx) => {
      const typeDef = SECTION_TYPES[s.type] || { icon: 'fa-folder-open' };
      const icon = typeDef.icon || 'fa-circle';
      const title = secTitleText(s, lang);
      const isLangs = s.type === 'languages';
      const items = s.items || [];

      let contentHtml = '';
      if (isLangs) {
        contentHtml = `
          <div style="display:flex;flex-direction:column;gap:5px;">
            ${items.map(it => {
              const name = v(it, 'nameAr', 'nameEn');
              const lvText = v(it, 'levelAr', 'levelEn');
              const lv = it.level || 4;
              const fullBlocks = Math.min(5, Math.max(1, lv));
              const emptyBlocks = 5 - fullBlocks;
              const blocksStr = '▮'.repeat(fullBlocks) + '▯'.repeat(emptyBlocks);
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:700;color:#0f172a;max-width:320px;">
                  <span>${tplEsc(name)}${lvText ? ': ' + tplEsc(lvText) : ''}</span>
                  <span style="color:var(--cv-color);letter-spacing:2px;font-size:13px;">${blocksStr}</span>
                </div>
              `;
            }).join('')}
          </div>
        `;
      } else {
        contentHtml = renderSectionBody(s, lang, tpl, cust);
      }

      return `
        <div class="cv-spine-section" style="position:relative;margin-bottom:18px;">
          <!-- Node Badge on Spine -->
          <div style="position:absolute;${dir === 'rtl' ? 'right:-32px;' : 'left:-32px;'}top:2px;width:22px;height:22px;border-radius:50%;background:var(--cv-color);color:#ffffff;display:flex;align-items:center;justify-content:center;font-size:9.5px;box-shadow:0 0 0 3px #ffffff;z-index:4;">
            <i class="fas ${icon}"></i>
          </div>

          <!-- Section Rectangular Badge Header -->
          <div style="display:inline-block;background:var(--cv-color);color:#ffffff;padding:4px 14px;font-weight:800;font-size:12px;border-radius:2px;margin-bottom:8px;">
            ${tplEsc(title)}
          </div>

          <div class="cv-spine-content" style="padding-inline-start:4px;">
            ${contentHtml}
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="${cls} cv-canva-spine-page" data-pdf-root="true" dir="${dir}" style="${vars.join(';')};position:relative;overflow:hidden;background:#ffffff;">
        <!-- Rightmost Side Accent Stripe -->
        <div style="position:absolute;${dir === 'rtl' ? 'right:0;' : 'left:0;'}top:0;bottom:0;width:34px;background:var(--cv-color);z-index:1;"></div>

        <div class="cv-inner" style="padding:28px ${dir === 'rtl' ? '48px 28px 28px' : '28px 28px 48px'};position:relative;z-index:2;">
          <!-- Top Header: Name on Right, Contact Details on Left -->
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;">
            <!-- Candidate Name + Title -->
            <div style="text-align:${dir === 'rtl' ? 'right' : 'left'};">
              <h1 class="cv-name" style="font-size:32px;font-weight:900;color:var(--cv-color);margin:0 0 2px;letter-spacing:normal;">${tplEsc(name)}</h1>
              ${jobTitle ? `<div class="cv-jobtitle" style="font-size:15px;font-weight:700;color:var(--cv-accent);margin-top:2px;">${tplEsc(jobTitle)}</div>` : ''}
            </div>

            <!-- Contact Information Block -->
            <div style="text-align:${dir === 'rtl' ? 'right' : 'left'};font-size:11.5px;line-height:1.7;color:#334155;">
              ${phoneLink ? `<div style="display:flex;align-items:center;gap:4px;">${getSvgIcon('phone', 'var(--cv-color)', '11px')}${phoneLink}</div>` : ''}
              ${emailLink ? `<div style="display:flex;align-items:center;gap:4px;">${getSvgIcon('email', 'var(--cv-color)', '11px')}${emailLink}</div>` : ''}
              ${city ? `<div style="display:flex;align-items:center;gap:4px;">${getSvgIcon('location', 'var(--cv-color)', '11px')}<span>${tplEsc(city)}</span></div>` : ''}
            </div>
          </div>

          <div style="border-bottom:2px solid var(--cv-color);margin-bottom:18px;"></div>

          <!-- Connected Spine Body -->
          <div class="cv-spine-body" style="position:relative;padding-inline-start:24px;">
            <!-- Continuous vertical spine line -->
            <div style="position:absolute;${dir === 'rtl' ? 'right:10px;' : 'left:10px;'}top:8px;bottom:14px;width:1.5px;background:#cbd5e1;z-index:2;"></div>
            ${sectionsHtml}
          </div>
          ${sig}
        </div>
        ${qr}
      </div>
    `;
  }

  
  // --- Canva Beige Framed Grid Template (Matching Shareef Younis layout) ---
  if (tpl.layout === 'canva_framed_beige') {
    const p = data.personal || {};
    const nr = resolveName(p);
    const tr = resolveTitle(p);
    const v = mkPick(lang);

    const name = v(nr, 'ar', 'en') || (lang === 'en' ? 'Full Name' : 'الاسم الكامل');
    const jobTitle = v(tr, 'ar', 'en') || '';
    const phoneRaw = String(p.phone || '').replace(/\s+/g, '');
    const phoneLink = phoneRaw ? `<a href="tel:${tplEsc(phoneRaw)}" style="color:#000;text-decoration:none;font-weight:600;display:inline-flex;align-items:center;gap:4px;">${getSvgIcon('phone', '#000', '11px')}<span dir="ltr" style="direction:ltr;unicode-bidi:embed;">${tplEsc(p.phone)}</span></a>` : '';
    const emailLink = p.email ? `<a href="mailto:${tplEsc(p.email)}" style="color:#000;text-decoration:none;font-weight:600;display:inline-flex;align-items:center;gap:4px;">${getSvgIcon('email', '#000', '11px')}<span dir="ltr">${tplEsc(p.email)}</span></a>` : '';
    const city = v(p, 'cityAr', 'cityEn') || '';
    const cityHtml = city ? `<span style="display:inline-flex;align-items:center;gap:4px;">${getSvgIcon('location', '#000', '11px')}<span>${tplEsc(city)}</span></span>` : '';
    const websiteHtml = p.website ? `<span style="display:inline-flex;align-items:center;gap:4px;">${getSvgIcon('website', '#000', '11px')}<span>${tplEsc(p.website)}</span></span>` : '';

    const iconMap = {
      summary: 'fa-circle-info',
      objective: 'fa-bullseye',
      experience: 'fa-brain',
      education: 'fa-graduation-cap',
      skills: 'fa-gear',
      techskills: 'fa-laptop-code',
      softskills: 'fa-users',
      languages: 'fa-language',
      training: 'fa-certificate',
      certifications: 'fa-award',
      courses: 'fa-book-open'
    };

    const sectionsHtml = sections.map((s, sIdx) => {
      const icon = iconMap[s.type] || 'fa-folder-open';
      const title = secTitleText(s, lang);
      const isText = s.type === 'summary' || s.type === 'objective' || s.type === 'custom';
      const isExp = s.type === 'experience' || s.type === 'timeline' || s.type === 'internship';
      const isEdu = s.type === 'education';
      const isSkills = s.type === 'skills' || s.type === 'techskills' || s.type === 'softskills';
      const isLangs = s.type === 'languages';
      const items = s.items || [];

      let bodyHtml = '';
      if (isText) {
        const txt = v(s, 'textAr', 'textEn') || (items[0] && v(items[0], 'textAr', 'textEn')) || '';
        bodyHtml = `<div style="text-align:justify;line-height:1.65;font-size:11.5px;font-weight:600;color:#111827;">${tplEsc(txt).replace(/\n/g, '<br>')}</div>`;
      } else if (isExp) {
        bodyHtml = items.map(it => {
          const role = v(it, 'roleAr', 'roleEn') || '';
          const org = v(it, 'orgAr', 'orgEn') || '';
          const dTxt = dateRangeText(it, lang);
          const desc = v(it, 'descAr', 'descEn');
          return `
            <div style="margin-bottom:10px;direction:${dir};text-align:${dir === 'rtl' ? 'right' : 'left'};">
              <div style="display:flex;justify-content:flex-start;align-items:baseline;gap:6px;flex-wrap:wrap;">
                <span style="font-weight:900;font-size:13px;color:#000;">${tplEsc(role)}</span>
                ${org ? `<span style="font-weight:700;font-size:11.5px;color:#1e293b;">— ${tplEsc(org)}</span>` : ''}
                ${dTxt ? `<span class="cv-item-date" style="font-weight:700;font-size:11px;color:#334155;unicode-bidi:isolate;">(<bdi>${tplEsc(dTxt)}</bdi>)</span>` : ''}
              </div>
              ${desc ? `<div style="margin-top:3px;font-size:11.5px;line-height:1.55;color:#111827;font-weight:600;">${renderBulletList(desc)}</div>` : ''}
            </div>
          `;
        }).join('');
      } else if (isEdu) {
        bodyHtml = items.map(it => {
          const deg = v(it, 'degreeAr', 'degreeEn') || '';
          const sch = v(it, 'schoolAr', 'schoolEn') || v(it, 'detailsAr', 'detailsEn') || '';
          const yr = formatItemYear(it, lang);
          const eduGpa = v(it, 'gpaAr', 'gpaEn');
          if (!deg && !sch && !yr) return '';
          return `
            <div style="margin-bottom:8px;direction:${dir};text-align:${dir === 'rtl' ? 'right' : 'left'};">
              <div style="display:flex;justify-content:flex-start;align-items:baseline;gap:6px;flex-wrap:wrap;">
                <span style="font-weight:900;font-size:13px;color:#000;">${tplEsc(deg)}</span>
                ${yr ? `<span class="cv-item-date" style="font-size:11.5px;font-weight:700;color:#334155;unicode-bidi:isolate;">(<bdi>${tplEsc(yr)}</bdi>)</span>` : ''}
              </div>
              ${(sch || eduGpa) ? `<div style="font-weight:700;font-size:11.5px;color:#1e293b;margin-top:1px;">${tplEsc(sch)}${eduGpa ? (sch ? ' · ' : '') + tplEsc(eduGpa) : ''}</div>` : ''}
            </div>
          `;
        }).join('');
      } else if (isSkills) {
        const subGroups = extractSkillSubGroups(items, lang, v);
        bodyHtml = subGroups
          ? `<div style="display:flex;flex-direction:column;gap:8px;font-size:11.5px;font-weight:700;color:#000;line-height:1.5;">
              ${subGroups.map(grp => `
                <div>
                  <div style="font-weight:900;margin-bottom:2px;text-decoration:underline;">${tplEsc(grp.category)}:</div>
                  ${grp.items.map(it => `<div>• ${tplEsc(v(it, 'nameAr', 'nameEn'))}.</div>`).join('')}
                </div>
              `).join('')}
            </div>`
          : `<div style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:700;color:#000;line-height:1.5;">
              ${items.map(it => `<div>${tplEsc(v(it, 'nameAr', 'nameEn'))}.</div>`).join('')}
            </div>`;
      } else if (isLangs) {
        bodyHtml = `
          <div style="display:flex;flex-direction:column;gap:5px;font-size:11.5px;font-weight:700;color:#000;">
            ${items.map(it => `
              <div>${tplEsc(v(it, 'nameAr', 'nameEn'))}: ${tplEsc(v(it, 'levelAr', 'levelEn'))}</div>
            `).join('')}
          </div>
        `;
      } else {
        bodyHtml = renderSectionBody(s, lang, tpl, cust);
      }

      return `
        <div class="cv-framed-section-box" style="border:2px solid #000000;border-top:none;padding:12px 18px;background:transparent;box-sizing:border-box;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;direction:${dir};text-align:${dir === 'rtl' ? 'right' : 'left'};">
            <i class="fas ${icon}" style="font-size:16px;color:#000;flex-shrink:0;"></i>
            <span style="font-weight:900;font-size:15px;color:#000;letter-spacing:normal;">${tplEsc(title)}</span>
          </div>
          ${bodyHtml}
        </div>
      `;
    }).join('');

    return `
      <div class="${cls} cv-canva-framed-beige-page" data-pdf-root="true" dir="${dir}" style="${vars.join(';')};background:#f6ede4!important;color:#000;padding:var(--cv-margin, 20px 24px);">
        <!-- Top Header Box -->
        <div style="border:2px solid #000000;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;background:transparent;box-sizing:border-box;direction:${dir};">
          <!-- Candidate Name + Title (On the Right in RTL, Left in LTR) -->
          <div style="text-align:${dir === 'rtl' ? 'right' : 'left'};">
            <h1 class="cv-name" style="font-size:calc(var(--cv-fs, 12px) * 2.2);font-weight:900;color:#000;margin:0 0 2px;letter-spacing:normal;line-height:1.2;">${tplEsc(name)}</h1>
            ${jobTitle ? `<div class="cv-jobtitle" style="font-size:calc(var(--cv-fs, 12px) * 1.15);font-weight:800;color:#000;margin-top:2px;">${tplEsc(jobTitle)}</div>` : ''}
          </div>

          <!-- Contact Information Grid (On the Left in RTL, Right in LTR) -->
          <div style="display:grid;grid-template-columns:repeat(2,auto);gap:4px 16px;font-size:calc(var(--cv-fs, 12px) * 0.9);font-weight:700;color:#000;direction:${dir};text-align:${dir === 'rtl' ? 'right' : 'left'};">
            <div>${phoneLink}</div>
            <div>${emailLink}</div>
            <div>${cityHtml || ''}</div>
            <div>${websiteHtml || ''}</div>
          </div>
        </div>

        <!-- Section Box Stack with Connected Borders -->
        <div class="cv-framed-stack" style="margin-top:0;">
          ${sectionsHtml}
        </div>
        ${sig}
        ${qr}
      </div>
    `;
  }

  // --- Canva Sage Green Banner Template (Matching Sara Mohammed layout) ---
  if (tpl.layout === 'canva_sage_banner') {
    const p = data.personal || {};
    const nr = resolveName(p);
    const tr = resolveTitle(p);
    const v = mkPick(lang);

    const name = v(nr, 'ar', 'en') || (lang === 'en' ? 'Full Name' : 'الاسم الكامل');
    const jobTitle = v(tr, 'ar', 'en') || '';
    const city = v(p, 'cityAr', 'cityEn') || '';
    const contactRow = buildContactStripItems(p, lang, {
      showIcons: true,
      linkColor: '#ffffff',
      textColor: '#ffffff',
      iconColor: '#ffffff',
      iconSize: '11.5px',
      cityOverride: city,
      neutralLinks: true
    });

    const sectionsHtml = sections.map(s => {
      const title = secTitleText(s, lang);
      const isText = s.type === 'summary' || s.type === 'objective' || s.type === 'custom';
      const isExp = s.type === 'experience' || s.type === 'timeline' || s.type === 'internship';
      const isEdu = s.type === 'education';
      const isSkills = s.type === 'skills' || s.type === 'techskills' || s.type === 'softskills';
      const isLangs = s.type === 'languages';
      const items = s.items || [];

      let contentHtml = '';
      if (isText) {
        const txt = v(s, 'textAr', 'textEn') || (items[0] && v(items[0], 'textAr', 'textEn')) || '';
        contentHtml = `<div style="text-align:justify;line-height:var(--cv-lh, 1.55);font-size:var(--cv-fs, 12px);color:#1e293b;padding:2px 4px;">${tplEsc(txt).replace(/\n/g, '<br>')}</div>`;
      } else if (isExp) {
        contentHtml = items.map(it => {
          const role = v(it, 'roleAr', 'roleEn') || '';
          const org = v(it, 'orgAr', 'orgEn') || '';
          const dTxt = dateRangeText(it, lang);
          const desc = v(it, 'descAr', 'descEn');
          return `
            <div style="margin-bottom:var(--cv-item-gap, 8px);padding:2px 4px;text-align:${dir === 'rtl' ? 'right' : 'left'};">
              <div style="display:flex;justify-content:flex-start;align-items:baseline;gap:6px;flex-wrap:wrap;">
                <span style="font-weight:800;font-size:calc(var(--cv-fs, 12px) * 1.05);color:#1e293b;">${tplEsc(role)}</span>
                ${org ? `<span style="font-weight:700;font-size:calc(var(--cv-fs, 12px) * 0.95);color:#475569;">— ${tplEsc(org)}</span>` : ''}
                ${dTxt ? `<span class="cv-item-date" style="font-weight:700;font-size:calc(var(--cv-fs, 12px) * 0.9);color:#64748b;unicode-bidi:isolate;">(<bdi>${tplEsc(dTxt)}</bdi>)</span>` : ''}
              </div>
              ${desc ? `<div style="margin-top:2px;font-size:var(--cv-fs, 12px);line-height:var(--cv-lh, 1.5);color:#1e293b;font-weight:500;">${renderBulletList(desc)}</div>` : ''}
            </div>
          `;
        }).join('');
      } else if (isEdu) {
        contentHtml = items.map(it => {
          const deg = v(it, 'degreeAr', 'degreeEn') || '';
          const sch = v(it, 'schoolAr', 'schoolEn') || v(it, 'detailsAr', 'detailsEn') || '';
          const yr = formatItemYear(it, lang);
          const eduGpa = v(it, 'gpaAr', 'gpaEn');
          if (!deg && !sch && !yr) return '';
          return `
            <div style="margin-bottom:var(--cv-item-gap, 6px);padding:2px 4px;text-align:${dir === 'rtl' ? 'right' : 'left'};">
              <div style="display:flex;justify-content:flex-start;align-items:baseline;gap:6px;flex-wrap:wrap;">
                <span style="font-weight:800;font-size:calc(var(--cv-fs, 12px) * 1.05);color:#1e293b;">${tplEsc(deg)}</span>
                ${yr ? `<span class="cv-item-date" style="font-size:calc(var(--cv-fs, 12px) * 0.95);font-weight:700;color:#64748b;unicode-bidi:isolate;">(<bdi>${tplEsc(yr)}</bdi>)</span>` : ''}
              </div>
              ${(sch || eduGpa) ? `<div style="font-weight:600;font-size:calc(var(--cv-fs, 12px) * 0.95);color:#475569;margin-top:1px;">${tplEsc(sch)}${eduGpa ? (sch ? ' · ' : '') + tplEsc(eduGpa) : ''}</div>` : ''}
            </div>
          `;
        }).join('');
      } else if (isSkills) {
        const subGroups = extractSkillSubGroups(items, lang, v);
        contentHtml = subGroups
          ? `<div style="display:flex;flex-direction:column;gap:8px;padding:2px 4px;">
              ${subGroups.map(grp => `
                <div>
                  <div style="font-weight:800;font-size:var(--cv-fs, 12px);color:#4d5b53;margin-bottom:3px;">${tplEsc(grp.category)}:</div>
                  <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px 20px;">
                    ${grp.items.map(it => `
                      <div class="cv-bullet-item" style="display:flex;align-items:center;gap:8px;line-height:1.5;margin:2px 0;">
                        <span class="cv-bullet-dot" style="display:inline-block;width:5px;height:5px;min-width:5px;min-height:5px;border-radius:50%!important;background-color:#4d5b53!important;flex-shrink:0;margin:0;"></span>
                        <span style="font-weight:700;font-size:var(--cv-fs, 12px);color:#1e293b;">${tplEsc(v(it, 'nameAr', 'nameEn'))}.</span>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>`
          : `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px 20px;padding:2px 4px;">
              ${items.map(it => `
                <div class="cv-bullet-item" style="display:flex;align-items:center;gap:8px;line-height:1.5;margin:2px 0;">
                  <span class="cv-bullet-dot" style="display:inline-block;width:5px;height:5px;min-width:5px;min-height:5px;border-radius:50%!important;background-color:#4d5b53!important;flex-shrink:0;margin:0;"></span>
                  <span style="font-weight:700;font-size:var(--cv-fs, 12px);color:#1e293b;">${tplEsc(v(it, 'nameAr', 'nameEn'))}.</span>
                </div>
              `).join('')}
            </div>`;
      } else if (isLangs) {
        contentHtml = `
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px 30px;padding:2px 4px;">
            ${items.map(it => {
              const name = v(it, 'nameAr', 'nameEn');
              const lv = it.level || 5;
              const fullBlocks = Math.min(5, Math.max(1, lv));
              const emptyBlocks = 5 - fullBlocks;
              const blocksStr = '▮'.repeat(fullBlocks) + '▯'.repeat(emptyBlocks);
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:var(--cv-fs, 12px);font-weight:700;color:#1e293b;">
                  <span style="color:#4d5b53;letter-spacing:2px;font-size:calc(var(--cv-fs, 12px) * 1.05);">${blocksStr}</span>
                  <span>${tplEsc(name)}: ${tplEsc(v(it, 'levelAr', 'levelEn'))}</span>
                </div>
              `;
            }).join('')}
          </div>
        `;
      } else {
        contentHtml = renderSectionBody(s, lang, tpl, cust);
      }

      return `
        <div class="cv-sage-section-block" style="margin-bottom:var(--cv-sec-gap, 10px);">
          <!-- Solid Full-Width Sage Ribbon Banner -->
          <div style="background:#4d5b53;color:#ffffff;padding:6px 14px;font-weight:800;font-size:calc(var(--cv-fs, 12px) * 1.15);letter-spacing:0.5px;margin-bottom:6px;text-align:${dir === 'rtl' ? 'right' : 'left'};">
            ${tplEsc(title)}
          </div>
          ${contentHtml}
        </div>
      `;
    }).join('');

    return `
      <div class="${cls} cv-canva-sage-page" data-pdf-root="true" dir="${dir}" style="${vars.join(';')};background:#ffffff!important;color:#0f172a;padding:0 0 20px 0;">
        <!-- Top Solid Header Banner -->
        <div style="background:#4d5b53;color:#ffffff;padding:18px 24px 14px;margin-bottom:12px;">
          <div style="text-align:${dir === 'rtl' ? 'right' : 'left'};margin-bottom:8px;">
            <h1 class="cv-name" style="font-size:calc(var(--cv-fs, 12px) * 2.3);font-weight:900;color:#ffffff;margin:0 0 2px;letter-spacing:0.5px;">${tplEsc(name)}</h1>
            ${jobTitle ? `<div class="cv-jobtitle" style="font-size:calc(var(--cv-fs, 12px) * 1.2);font-weight:700;color:#e2e8f0;opacity:0.95;">${tplEsc(jobTitle)}</div>` : ''}
          </div>
          ${contactRow.length > 0 ? `<div class="cv-contact" style="display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:8px 12px;font-size:calc(var(--cv-fs, 12px) * 0.92);font-weight:600;color:#ffffff;border-top:1px solid rgba(255,255,255,0.25);padding-top:8px;">
            ${joinContactItemsWithPipe(contactRow, 'rgba(255,255,255,0.55)')}
          </div>` : ''}
        </div>

        <div class="cv-inner" style="padding:0 30px;">
          ${sectionsHtml}
          ${sig}
        </div>
        ${qr}
      </div>
    `;
  }

  // Canva Modern Circular Header Templates (canva_emerald, canva_coral, canva_dark_gold)
  if (tpl.layout === 'canva_card' || tpl.header === 'canva_circle') {
    const p = data.personal || {};
    const nr = resolveName(p);
    const tr = resolveTitle(p);
    const name = lang === 'en' ? nr.en : nr.ar;
    const jt = lang === 'en' ? tr.en : tr.ar;

    const photoUrl = (cust.showPhoto !== false && p.photo) ? p.photo : '';
    const avatarHtml = photoUrl
      ? `<div class="cv-canva-avatar-wrap"><img src="${photoUrl}" class="cv-canva-avatar-img" alt="Photo"></div>`
      : `<div class="cv-canva-avatar-wrap"><div class="cv-canva-avatar-placeholder"><i class="fas fa-user"></i></div></div>`;

    const hasTitle = Boolean(jt);
    const jtHtml = hasTitle ? `<div class="cv-jobtitle" style="color:rgba(255,255,255,0.92);font-size:1.02em;font-weight:600;margin-top:2px;">${tplEsc(jt || '')}</div>` : '';
    const subNameHtml = (lang === 'bilingual' && nr.en && nr.ar && nr.ar !== nr.en)
      ? `<div style="font-size:0.9em;opacity:0.9;margin-top:2px;" dir="ltr">${tplEsc(nr.en)}</div>`
      : '';

    const headerHtml = `
      <div class="cv-canva-header" style="background:${tpl.bandBg};">
        <div class="cv-canva-header-info">
          <h1 class="cv-name" style="margin:0 0 2px;font-size:1.8em;color:#ffffff;line-height:1.2;">${tplEsc(name)}</h1>
          ${subNameHtml}
          ${jtHtml}
          <div class="cv-canva-contact-wrap" style="margin-top:6px;">
            ${renderContact(p, lang, cust.showIcons !== false)}
          </div>
        </div>
        <div class="cv-canva-header-avatar">
          ${avatarHtml}
        </div>
      </div>
    `;

    const secCards = sections.map(s => `
      <section class="cv-canva-card">
        ${secTitle(s, lang, showIcons)}
        ${renderSectionBody(s, lang, tpl, cust)}
      </section>
    `).join('');

    return `
      <div class="${cls} cv-canva-page" data-pdf-root="true" dir="${dir}" ${styleAttr}>
        ${headerHtml}
        <div class="cv-inner" style="padding:0 24px 20px">
          ${secCards}
          ${sig}
        </div>
        ${qr}
      </div>
    `;
  }

  if (tpl.layout === 'sidebar') {
    const side = sections.filter(s => SIDE_SECTION_KINDS.includes((SECTION_TYPES[s.type] || {}).kind || ''));
    const main = sections.filter(s => !SIDE_SECTION_KINDS.includes((SECTION_TYPES[s.type] || {}).kind || ''));

    // In sidebar layout, ensure skills is placed right below experience in the white main column
    const getOrderWeight = (s) => {
      const t = s.type;
      const kind = (SECTION_TYPES[t] || {}).kind || '';
      if (t === 'summary' || t === 'objective' || kind === 'text') return 10;
      if (t === 'education' || kind === 'education') return 20;
      if (t === 'experience' || t === 'internship' || t === 'volunteer' || kind === 'timeline' || t === 'projects') return 30;
      if (t === 'skills' || t === 'techskills' || t === 'softskills' || kind === 'skills') return 40;
      return 50;
    };
    main.sort((a, b) => getOrderWeight(a) - getOrderWeight(b));

    const p = data.personal || {};
    const photo = (cust.showPhoto !== false && p.photo) ? `<div style="text-align:center;margin-bottom:14px"><img class="cv-photo" src="${p.photo}" alt=""></div>` : '';
    const nr = resolveName(p);
    const tr = resolveTitle(p);
    const name = lang === 'en' ? nr.en : nr.ar;
    const jt = lang === 'en' ? tr.en : tr.ar;
    const hasTitle = Boolean(jt);
    const jtHtml = hasTitle ? `<div class="cv-jobtitle" style="margin-top:2px;font-size:0.95em;opacity:0.92;">${tplEsc(jt || '')}</div>` : '';
    const sideText = tpl.sideText || '#ffffff';

    return `<div class="${cls}" data-pdf-root="true" dir="${dir}" ${styleAttr}>
      <div class="cv-sidebar-wrap">
        <aside class="cv-side">
          ${photo}
          <h1 class="cv-name" style="font-size:1.55em;margin:0 0 2px;">${tplEsc(name || '')}</h1>
          ${jtHtml}
          ${renderSideContact(p, lang, sideText)}
          ${side.map(secHtml).join('')}
        </aside>
        <div class="cv-main-col">${main.map(secHtml).join('')}${sig}</div>
      </div>${qr}</div>`;
  }

  if (tpl.header === 'band') {
    return `<div class="${cls}" data-pdf-root="true" dir="${dir}" ${styleAttr}>${renderHeader(tpl, data, cust, lang)}<div class="cv-inner" style="padding-top:24px">${sections.map(secHtml).join('')}${sig}</div>${qr}</div>`;
  }

  return `<div class="${cls}" data-pdf-root="true" dir="${dir}" ${styleAttr}><div class="cv-inner">${renderHeader(tpl, data, cust, lang)}${sections.map(secHtml).join('')}${sig}</div>${qr}</div>`;
}

function defaultResumeData() {
  return {
    personal: { nameAr: '', nameEn: '', fullName: '', fullNameEn: '', titleAr: '', titleEn: '', jobTitle: '', jobTitleEn: '', email: '', phone: '', cityAr: '', cityEn: '', city: '', linkedin: '', website: '', nationality: '', photo: '', logo: '', signature: '' },
    sections: [
      { id: 's1', type: 'summary', visible: true, textAr: '', textEn: '' },
      { id: 's2', type: 'experience', visible: true, items: [] },
      { id: 's3', type: 'education', visible: true, items: [] },
      { id: 's4', type: 'skills', visible: true, items: [], showBars: false },
      { id: 's5', type: 'languages', visible: true, items: [] },
      { id: 's6', type: 'certifications', visible: true, items: [] }
    ]
  };
}

if (typeof window !== 'undefined') {
  window.TEMPLATE_DEFS = TEMPLATE_DEFS;
  window.resolveTemplateId = resolveTemplateId;
  window.buildCvFontStack = buildCvFontStack;
  window.SECTION_TYPES = SECTION_TYPES;
  window.renderTemplate = renderTemplate;
  window.renderSectionBody = renderSectionBody;
  window.secTitle = secTitle;
  window.ensureEnglishData = ensureEnglishData;
  window.defaultResumeData = defaultResumeData;
  window.renderArabicColumn = renderArabicColumn;
  window.renderEnglishColumn = renderEnglishColumn;
  window.renderBilingualTemplate = renderBilingualTemplate;
}
if (typeof globalThis !== 'undefined') {
  globalThis.TEMPLATE_DEFS = TEMPLATE_DEFS;
  globalThis.resolveTemplateId = resolveTemplateId;
  globalThis.buildCvFontStack = buildCvFontStack;
  globalThis.SECTION_TYPES = SECTION_TYPES;
  globalThis.renderTemplate = renderTemplate;
  globalThis.renderSectionBody = renderSectionBody;
  globalThis.secTitle = secTitle;
  globalThis.ensureEnglishData = ensureEnglishData;
  globalThis.defaultResumeData = defaultResumeData;
  globalThis.renderArabicColumn = renderArabicColumn;
  globalThis.renderEnglishColumn = renderEnglishColumn;
  globalThis.renderBilingualTemplate = renderBilingualTemplate;
}
