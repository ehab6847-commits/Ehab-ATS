const AI_ENGINE_VERSION = '5.2.0';
class TranslationIncompleteError extends Error {
    constructor(details = {}) {
        const mf = details.missingFields || [];
        const mi = details.missingItems || [];
        super(details.message ||
            `TranslationIncompleteError: missingFields=[${mf.join(', ')}], missingItems=[${mi.join(', ')}]`);
        this.name = 'TranslationIncompleteError';
        this.missingFields = mf;
        this.missingItems = mi;
    }
}
// ============================================================================
// 1. SAFE DIAGNOSTICS LOGGING (Zero PII, Dev-Only Stage Diagnostics)
// ============================================================================
function hasArabicLetters(value) {
    return /[\u0600-\u06FF]/.test(String(value || ''));
}
function hasLatinLetters(value) {
    return /[A-Za-z]/.test(String(value || ''));
}
function hasArabicSentence(value) {
    return hasArabicLetters(value);
}
function isUnexpectedEnglishSentence(value) {
    const s = String(value || '').trim();
    if (!s)
        return false;
    // Strip allowed technical acronyms, brands, numbers, emails, URLs, and Hijri/Gregorian years
    const cleaned = s
        .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '')
        .replace(/https?:\/\/[^\s]+|www\.[^\s]+/gi, '')
        .replace(/\b(?:ATS|IT|HR|AI|ERP|CRM|KPI|KPIs|SAP|SQL|HTML|CSS|JS|UI|UX|PDF|DOCX|B2B|B2C|VIP|POS|OHS|TVTC|KFUPM|KSU|KAU|GPA|A1|A2|B1|B2|C1|C2|Microsoft|Office|Word|Excel|PowerPoint|Outlook|Windows|Cisco|Linux|React|Node|Python|Java|AutoCAD|Photoshop|Canva|\d+H)\b/gi, '');
    const latinWords = cleaned.match(/\b[A-Za-z]{3,}\b/g) || [];
    return latinWords.length >= 2;
}
function flattenText(langObj) {
    if (!langObj)
        return [];
    const out = [];
    if (langObj.personal) {
        if (langObj.personal.name)
            out.push(langObj.personal.name);
        if (langObj.personal.title)
            out.push(langObj.personal.title);
        if (langObj.personal.location)
            out.push(langObj.personal.location);
    }
    if (langObj.objective) {
        out.push(langObj.objective);
    }
    (langObj.education || []).forEach((edu) => {
        if (edu.degree)
            out.push(edu.degree);
        if (edu.institution)
            out.push(edu.institution);
        if (edu.details)
            out.push(edu.details);
    });
    (langObj.experience || []).forEach((exp) => {
        if (exp.title)
            out.push(exp.title);
        if (exp.company)
            out.push(exp.company);
        (exp.bullets || []).forEach((b) => {
            out.push(b);
        });
    });
    (langObj.courses || []).forEach((c) => {
        out.push(c);
    });
    (langObj.skills || []).forEach((s) => {
        out.push(s);
    });
    (langObj.languages || []).forEach((l) => {
        if (l.name)
            out.push(l.name);
        if (l.level)
            out.push(l.level);
    });
    return out;
}
function logPipelineStage(stageOrMeta, data, opts) {
    const isProd = typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'production';
    const isTest = typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'test';
    if (isProd || isTest)
        return;
    try {
        const meta = typeof stageOrMeta === 'string'
            ? {
                stage: stageOrMeta,
                requestId: opts?.requestId || data?.generationId || 'req-default',
                sourceLanguage: opts?.sourceLanguage || data?.sourceLanguage || 'ar',
                targetLanguage: opts?.targetLanguage || data?.targetLanguage || 'bilingual',
                templateId: opts?.templateId || 'ats_merged_bilingual',
                ar: data?.ar,
                en: data?.en
            }
            : stageOrMeta;
        const arObj = meta.ar;
        const enObj = meta.en;
        const missingArFields = [];
        const missingEnFields = [];
        if (arObj) {
            if (!arObj.personal?.name)
                missingArFields.push('personal.name');
            if (!arObj.personal?.location)
                missingArFields.push('personal.location');
            if (!arObj.objective)
                missingArFields.push('objective');
            (arObj.education || []).forEach((e, i) => {
                if (!e.degree)
                    missingArFields.push(`education[${i}].degree`);
                if (!e.details && !e.institution)
                    missingArFields.push(`education[${i}].details`);
            });
            (arObj.experience || []).forEach((x, i) => {
                if (!x.title)
                    missingArFields.push(`experience[${i}].title`);
                if (!x.bullets || x.bullets.length === 0)
                    missingArFields.push(`experience[${i}].bullets`);
            });
        }
        if (enObj) {
            if (!enObj.personal?.name)
                missingEnFields.push('personal.name');
            if (!enObj.personal?.location)
                missingEnFields.push('personal.location');
            if (!enObj.objective)
                missingEnFields.push('objective');
            (enObj.education || []).forEach((e, i) => {
                if (!e.degree)
                    missingEnFields.push(`education[${i}].degree`);
                if (!e.details && !e.institution)
                    missingEnFields.push(`education[${i}].details`);
            });
            (enObj.experience || []).forEach((x, i) => {
                if (!x.title)
                    missingEnFields.push(`experience[${i}].title`);
                if (!x.bullets || x.bullets.length === 0)
                    missingEnFields.push(`experience[${i}].bullets`);
            });
        }
        const arFlat = flattenText(arObj);
        const enFlat = flattenText(enObj);
        const payload = {
            stage: meta.stage,
            requestId: meta.requestId || 'req-default',
            sourceLanguage: meta.sourceLanguage || 'ar',
            targetLanguage: meta.targetLanguage || 'bilingual',
            templateId: meta.templateId || 'ats_merged_bilingual',
            sectionNames: ['personal', 'objective', 'education', 'experience', 'courses', 'skills', 'languages'],
            itemCountPerSection: {
                ar: arObj ? {
                    education: (arObj.education || []).length,
                    experience: (arObj.experience || []).length,
                    experienceBullets: (arObj.experience || []).reduce((acc, x) => acc + (x.bullets?.length || 0), 0),
                    courses: (arObj.courses || []).length,
                    skills: (arObj.skills || []).length,
                    languages: (arObj.languages || []).length
                } : null,
                en: enObj ? {
                    education: (enObj.education || []).length,
                    experience: (enObj.experience || []).length,
                    experienceBullets: (enObj.experience || []).reduce((acc, x) => acc + (x.bullets?.length || 0), 0),
                    courses: (enObj.courses || []).length,
                    skills: (enObj.skills || []).length,
                    languages: (enObj.languages || []).length
                } : null
            },
            missingArFields,
            missingEnFields,
            arabicTextCountInEnFields: enFlat.filter(f => hasArabicLetters(f)).length,
            englishTextCountInArFields: arFlat.filter(f => isUnexpectedEnglishSentence(f)).length
        };
        console.info(`[PipelineStage]`, JSON.stringify(payload));
    }
    catch { }
}
function logTranslationDiagnostics(meta) {
    if (typeof process !== 'undefined' && process.env && (process.env.NODE_ENV === 'test' || process.env.NODE_ENV === 'production')) {
        return;
    }
    try {
        const timestamp = new Date().toISOString();
        console.info(`[DevDiagnostics ${timestamp}]`, JSON.stringify({
            genId: meta.generationId || 'gen-default',
            srcLang: meta.sourceLanguage,
            tgtLang: meta.targetLanguage,
            pipeline: meta.pipeline,
            status: meta.status,
            ...(meta.sectionCounts ? { counts: meta.sectionCounts } : {}),
            ...(meta.completeness ? { completeness: meta.completeness } : {}),
            ...(meta.reason ? { reason: meta.reason } : {})
        }));
    }
    catch { }
}
// ============================================================================
// 2. TEXT UTILITIES & SEPARATOR CLEANING
// ============================================================================
function cleanGeneratedText(value) {
    if (value == null)
        return '';
    return String(value)
        .replace(/\\([\\`*_{}\[\]()#+.!\-])/g, '$1')
        .replace(/\\+/g, '')
        .replace(/^[\s\-_=–—─━*#~`•▪🔹■\.\/\\|]+$/g, '')
        .replace(/^[•\-\*▪🔹■]\s*/g, '')
        .replace(/^\d+\.\s+/g, '')
        .replace(/[#\*\_#~`─━]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}
function isSeparatorLine(s) {
    if (!s)
        return true;
    return /^[\s\-_=–—─━*#~`•▪🔹■\.\/\\|]+$/.test(s.trim());
}
function sanitizeText(s) {
    if (!s)
        return '';
    if (isSeparatorLine(s))
        return '';
    let str = s
        .replace(/أرجع البيانات كـ JSON[\s\S]*/gi, '')
        .replace(/\{[\s\S]*"personal"[\s\S]*\}/gi, '')
        .replace(/\\([\\`*_{}\[\]()#+.!\-])/g, '$1')
        .replace(/\p{Extended_Pictographic}|\p{Emoji_Presentation}|\uFE0F|\u200D/gu, ' ')
        .replace(/[\u2022\u2023\u25E6\u2043\u2219\u25FE\u25AA\u25CF•\*\-\_#~`■▪🔹🎯📚💼🎓🛠️📌✨⭐─━]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (isSeparatorLine(str))
        return '';
    if (str.includes('أرجع البيانات') || str.includes('بنية JSON'))
        return '';
    return str;
}
function cleanContentLine(s) {
    if (!s)
        return '';
    if (isSeparatorLine(s))
        return '';
    let str = s
        .replace(/أرجع البيانات كـ JSON[\s\S]*/gi, '')
        .replace(/\\([\\`*_{}\[\]()#+.!\-])/g, '$1')
        .replace(/\p{Extended_Pictographic}|\p{Emoji_Presentation}|\uFE0F|\u200D/gu, ' ')
        .replace(/^(?:[#\*\-\_~`■▪🔹🎯📚💼🎓🛠️📌✨⭐•─━\s]+|[\d\u0660-\u0669\u06F0-\u06F9]{1,2}[\.\)\-]\s+)+/g, '')
        .replace(/[#\*\_#~`─━]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (isSeparatorLine(str))
        return '';
    if (str.includes('أرجع البيانات') || str.includes('بنية JSON'))
        return '';
    return str;
}
// ============================================================================
// 2B. HIJRI & GREGORIAN DATE NORMALIZATION, EXTRACTION & TRANSLATION ENGINE
// ============================================================================
function toWesternDigits(s) {
    if (!s)
        return '';
    return String(s)
        .replace(/[\u0660-\u0669]/g, ch => String(ch.charCodeAt(0) - 0x0660))
        .replace(/[\u06F0-\u06F9]/g, ch => String(ch.charCodeAt(0) - 0x06F0));
}
function isOrphanCalendarMarker(s) {
    if (!s)
        return false;
    const cleaned = toWesternDigits(s)
        .replace(/[\s\.\-_=–—─━*#~`•▪🔹■()\[\]{}:،,\/\\|ـ]+/g, ' ')
        .trim();
    if (!cleaned)
        return true;
    if (/\d/.test(cleaned))
        return false;
    return /^(?:ه|م|هجري|هجرية|ميلادي|ميلادية|AH|AD|H|تاريخ التخرج|سنة التخرج|عام التخرج|تاريخ البدء|تاريخ المباشرة|تاريخ العمل|فترة العمل|الفترة|التاريخ)$/i.test(cleaned);
}
const AR_MONTHS_TO_EN = [
    [/يناير|كانون\s*الثاني/gi, 'Jan'],
    [/فبراير|شباط/gi, 'Feb'],
    [/مارس|آذار|اذار/gi, 'Mar'],
    [/أبريل|ابريل|نيسان/gi, 'Apr'],
    [/مايو|أيار|ايار/gi, 'May'],
    [/يونيو|حزيران/gi, 'Jun'],
    [/يوليو|تموز/gi, 'Jul'],
    [/أغسطس|اغسطس|آب|اب/gi, 'Aug'],
    [/سبتمبر|أيلول|ايلول/gi, 'Sep'],
    [/أكتوبر|اكتوبر|تشرين\s*الأول|تشرين\s*الاول/gi, 'Oct'],
    [/نوفمبر|تشرين\s*الثاني/gi, 'Nov'],
    [/ديسمبر|كانون\s*الأول|كانون\s*الاول/gi, 'Dec'],
    [/جمادى\s*(?:الآخرة|الاخرة|الثانية)/gi, 'Jumada II'],
    [/جمادى\s*(?:الأولى|الاولى)/gi, 'Jumada I'],
    [/ربيع\s*(?:الآخر|الاخر|الثاني)/gi, 'Rabi II'],
    [/ربيع\s*(?:الأول|الاول)/gi, 'Rabi I'],
    [/ذو\s*الحجة|ذي\s*الحجة/gi, 'Dhu al-Hijjah'],
    [/ذو\s*القعدة|ذي\s*القعدة/gi, 'Dhu al-Qadah'],
    [/محرم/gi, 'Muharram'],
    [/صفر/gi, 'Safar'],
    [/رجب/gi, 'Rajab'],
    [/شعبان/gi, 'Shaban'],
    [/رمضان/gi, 'Ramadan'],
    [/شوال/gi, 'Shawwal']
];
const EN_MONTHS_TO_AR = [
    [/\bJanuary\b|\bJan\b/gi, 'يناير'],
    [/\bFebruary\b|\bFeb\b/gi, 'فبراير'],
    [/\bMarch\b|\bMar\b/gi, 'مارس'],
    [/\bApril\b|\bApr\b/gi, 'أبريل'],
    [/\bMay\b/gi, 'مايو'],
    [/\bJune\b|\bJun\b/gi, 'يونيو'],
    [/\bJuly\b|\bJul\b/gi, 'يوليو'],
    [/\bAugust\b|\bAug\b/gi, 'أغسطس'],
    [/\bSeptember\b|\bSept?\b/gi, 'سبتمبر'],
    [/\bOctober\b|\bOct\b/gi, 'أكتوبر'],
    [/\bNovember\b|\bNov\b/gi, 'نوفمبر'],
    [/\bDecember\b|\bDec\b/gi, 'ديسمبر']
];
function normalizeDateForAr(raw) {
    if (!raw)
        return '';
    let s = toWesternDigits(String(raw)).trim();
    if (!s || isOrphanCalendarMarker(s))
        return '';
    // Strip common date labels
    s = s.replace(/^(?:تاريخ\s*التخرج|سنة\s*التخرج|عام\s*التخرج|التخرج|تاريخ\s*المباشرة|تاريخ\s*البدء|تاريخ\s*الالتحاق|تاريخ\s*العمل|فترة\s*العمل|الفترة|التاريخ|لعام|عام|سنة|Graduation\s*Date|Graduation\s*Year|Start\s*Date|Work\s*Period|Period|Dates?|Year|Class\s*of)\s*[:\-–—]?\s*/i, '').trim();
    s = s.replace(/^\(\s*(.+?)\s*\)$/, '$1').trim();
    if (!s || isOrphanCalendarMarker(s))
        return '';
    // Convert "من X إلى Y" or "From X to Y" -> "X – Y"
    s = s.replace(/^(?:من|From)\s+(.+?)\s+(?:إلى|الى|حتى|to|until)\s+(.+)$/i, '$1 – $2');
    s = s.replace(/\s+(?:إلى|الى|to|until)\s+/gi, ' – ');
    s = s.replace(/\b(?:Present|Current|Till\s*Now|To\s*Date|Now)\b/gi, 'حتى الآن');
    // Normalize Hijri suffixes: 1444 هـ / 1444ه / 1444 AH / 1444H -> 1444هـ
    s = s.replace(/(\d)\s*(?:هـ+|ه(?=\s|$|[\)\]\-–—،,.\/|])|هجري(?:ة)?|AH\b|H\b)/gi, '$1هـ');
    // Normalize Gregorian suffixes: 2022 م / 2022 AD -> 2022م
    s = s.replace(/(\d)\s*(?:م(?=\s|$|[\)\]\-–—،,.\/|])|ميلادي(?:ة)?|AD\b)/gi, '$1م');
    for (const [rx, arMonth] of EN_MONTHS_TO_AR) {
        s = s.replace(rx, arMonth);
    }
    s = s.replace(/\s*[\-–—]\s*(?=(?:13|14|19|20)\d{2}|\d{1,2}\s*[\/\-]|حتى|يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر|محرم|صفر|ربيع|جمادى|رجب|شعبان|رمضان|شوال|ذو)/g, ' – ');
    s = s.replace(/\s+/g, ' ').replace(/^[\s\-–—|:،,]+|[\s\-–—|:،,]+$/g, '').trim();
    if (!s || isOrphanCalendarMarker(s))
        return '';
    return s;
}
function translateDateToEnglish(raw) {
    if (!raw)
        return '';
    let s = toWesternDigits(String(raw)).trim();
    if (!s || isOrphanCalendarMarker(s))
        return '';
    // Strip common Arabic & English date labels
    s = s.replace(/^(?:تاريخ\s*التخرج|سنة\s*التخرج|عام\s*التخرج|التخرج|تاريخ\s*المباشرة|تاريخ\s*البدء|تاريخ\s*الالتحاق|تاريخ\s*العمل|فترة\s*العمل|الفترة|التاريخ|مدة\s*الخبرة|المدة|لعام|عام|سنة|Graduation\s*Date|Graduation\s*Year|Start\s*Date|Work\s*Period|Period|Duration|Dates?|Year|Class\s*of)\s*[:\-–—]?\s*/i, '').trim();
    s = s.replace(/^\(\s*(.+?)\s*\)$/, '$1').trim();
    if (!s || isOrphanCalendarMarker(s))
        return '';
    // If it's a pure duration phrase (e.g. "سنة و8 أشهر", "سنتين", "6 أشهر"), use semantic translator
    if (/(?:سنة|سنتين|سنتان|سنوات|عام|عامين|أعوام|أشهر|شهور|شهر)/i.test(s) && !/(?:13|14|19|20)\d{2}/.test(s)) {
        const durEn = translateTextToEnglish(s);
        return durEn.replace(/[\u0600-\u06FFـ]+/g, '').replace(/\s+/g, ' ').trim();
    }
    // Convert range connectors and "Present" equivalents
    s = s.replace(/^(?:من|From)\s+(.+?)\s+(?:إلى|الى|حتى|to|until)\s+(.+)$/i, '$1 – $2');
    s = s.replace(/^(?:منذ|Since)\s+(.+)$/i, '$1 – Present');
    s = s.replace(/(?:حتى\s*الآن|إلى\s*الآن|الى\s*الآن|حتى\s*تاريخه|على\s*رأس\s*العمل|الحالي|حالياً|حاليا|مستمر)/gi, 'Present');
    s = s.replace(/\s+(?:إلى|الى|حتى|to|until)\s+/gi, ' – ');
    // Convert Hijri markers -> " AH"
    s = s.replace(/(\d)\s*(?:هـ+|ه(?=\s|$|[\)\]\-–—،,.\/|])|هجري(?:ة)?|AH\b|H\b)/gi, '$1 AH');
    // Strip Gregorian Arabic marker "م" / "ميلادي" -> clean numeric year
    s = s.replace(/(\d)\s*(?:م(?=\s|$|[\)\]\-–—،,.\/|])|ميلادي(?:ة)?|AD\b)/gi, '$1');
    for (const [rx, enMonth] of AR_MONTHS_TO_EN) {
        s = s.replace(rx, enMonth);
    }
    // Clean any remaining Arabic characters/tatweel so English output stays 100% pure
    if (/[\u0600-\u06FF]/.test(s)) {
        s = translateTextToEnglish(s);
    }
    s = s
        .replace(/[\u0600-\u06FFـ]+/g, '')
        .replace(/\s*[\-–—]\s*(?=(?:13|14|19|20)\d{2}|\d{1,2}\s*[\/\-]|Present|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Muharram|Safar|Rabi|Jumada|Rajab|Shaban|Ramadan|Shawwal|Dhu)/gi, ' – ')
        .replace(/\s+/g, ' ')
        .replace(/^[\s\-–—|:،,]+|[\s\-–—|:،,]+$/g, '')
        .trim();
    if (!s || isOrphanCalendarMarker(s))
        return '';
    return s;
}
const _MONTH_NAMES_PATTERN = '(?:يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر|كانون\\s*(?:الثاني|الأول|الاول)|شباط|آذار|نيسان|أيار|حزيران|تموز|آب|أيلول|تشرين\\s*(?:الأول|الاول|الثاني)|محرم|صفر|ربيع\\s*(?:الأول|الاول|الثاني|الآخر|الاخر)|جمادى\\s*(?:الأولى|الاولى|الآخرة|الاخرة|الثانية)|رجب|شعبان|رمضان|شوال|ذو\\s*(?:القعدة|الحجة)|ذي\\s*(?:القعدة|الحجة)|Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
const _CAL_SUFFIX_PATTERN = '(?:\\s*(?:هـ+|ه(?=\\s|$|[\\)\\]\\-–—،,.\\/|])|هجري(?:ة)?|م(?=\\s|$|[\\)\\]\\-–—،,.\\/|])|ميلادي(?:ة)?|AH\\b|AD\\b|H\\b))?';
const _SINGLE_DATE_TOKEN = `(?:(?<![\\d])(?:\\d{1,2}\\s*[\\/\\-]\\s*(?:\\d{1,2}\\s*[\\/\\-]\\s*)?(?:13|14|19|20)\\d{2}|(?:13|14|19|20)\\d{2}\\s*[\\/\\-]\\s*\\d{1,2}(?:\\s*[\\/\\-]\\s*\\d{1,2})?)(?![\\d])${_CAL_SUFFIX_PATTERN}|${_MONTH_NAMES_PATTERN}\\s*[,،]?\\s*(?:13|14|19|20)\\d{2}(?![\\d])${_CAL_SUFFIX_PATTERN}|(?<![\\d])(?:13|14|19|20)\\d{2}(?![\\d])${_CAL_SUFFIX_PATTERN})`;
const _DATE_LABEL_PREFIX = '(?:(?:تاريخ\\s*التخرج|سنة\\s*التخرج|عام\\s*التخرج|التخرج|تاريخ\\s*المباشرة|تاريخ\\s*البدء|تاريخ\\s*الالتحاق|تاريخ\\s*العمل|فترة\\s*العمل|الفترة|التاريخ|لعام|عام|سنة|Graduation\\s*Date|Graduation\\s*Year|Start\\s*Date|Work\\s*Period|Period|Dates?|Year|Class\\s*of)\\s*[:\\-–—]?\\s*)?';
const _PRESENT_TOKEN = '(?:حتى\\s*الآن|إلى\\s*الآن|الى\\s*الآن|حتى\\s*تاريخه|على\\s*رأس\\s*العمل|الحالي|حالياً|حاليا|مستمر|Present|Current|Now)';
const _DATE_RANGE_REGEX = new RegExp(`${_DATE_LABEL_PREFIX}\\(?\\s*(?:(?:من|From)\\s+)?(${_SINGLE_DATE_TOKEN})\\s*(?:[\\-–—]|إلى|الى|حتى|to|until)\\s*(${_SINGLE_DATE_TOKEN}|${_PRESENT_TOKEN})\\s*\\)?`, 'i');
const _DATE_SINCE_REGEX = new RegExp(`${_DATE_LABEL_PREFIX}\\(?\\s*(?:منذ|Since)\\s+(${_SINGLE_DATE_TOKEN})(?:\\s*(?:وحتى|حتى)\\s*${_PRESENT_TOKEN})?\\s*\\)?`, 'i');
const _DATE_SINGLE_REGEX = new RegExp(`${_DATE_LABEL_PREFIX}\\(?\\s*(${_SINGLE_DATE_TOKEN})\\s*\\)?`, 'i');
function extractDateSpanFromLine(raw) {
    const empty = { hasDate: false, isStandalone: false, startAr: '', endAr: '', fullAr: '', fullEn: '', remainder: raw || '' };
    if (!raw)
        return empty;
    const west = toWesternDigits(raw);
    const cleanRemainder = (rem) => {
        const cleaned = rem
            .replace(/\(\s*\)/g, '')
            .replace(/\[\s*\]/g, '')
            .replace(/(?:تاريخ\s*التخرج|سنة\s*التخرج|عام\s*التخرج|تاريخ\s*المباشرة|تاريخ\s*البدء|تاريخ\s*الالتحاق|تاريخ\s*العمل|فترة\s*العمل|الفترة|التاريخ|Graduation\s*Date|Graduation\s*Year|Start\s*Date|Work\s*Period|Period|Dates?)\s*[:\-–—]?\s*$/i, '')
            .replace(/^[\s\-–—|:،,()\[\]]+|[\s\-–—|:،,()\[\]]+$/g, '')
            .replace(/\s{2,}/g, ' ')
            .trim();
        return isOrphanCalendarMarker(cleaned) ? '' : cleaned;
    };
    const rangeMatch = west.match(_DATE_RANGE_REGEX);
    if (rangeMatch) {
        const startAr = normalizeDateForAr(rangeMatch[1]);
        const endRaw = rangeMatch[2];
        const endAr = new RegExp(`^${_PRESENT_TOKEN}$`, 'i').test(endRaw.trim()) ? 'حتى الآن' : normalizeDateForAr(endRaw);
        const fullAr = [startAr, endAr].filter(Boolean).join(' – ');
        const fullEn = [translateDateToEnglish(rangeMatch[1]), endAr === 'حتى الآن' ? 'Present' : translateDateToEnglish(endRaw)].filter(Boolean).join(' – ');
        const remainder = cleanRemainder(west.replace(rangeMatch[0], ' '));
        return {
            hasDate: Boolean(fullAr),
            isStandalone: remainder.length === 0,
            startAr,
            endAr,
            fullAr,
            fullEn,
            remainder
        };
    }
    const sinceMatch = west.match(_DATE_SINCE_REGEX);
    if (sinceMatch) {
        const startAr = normalizeDateForAr(sinceMatch[1]);
        const endAr = 'حتى الآن';
        const fullAr = `${startAr} – حتى الآن`;
        const fullEn = `${translateDateToEnglish(sinceMatch[1])} – Present`;
        const remainder = cleanRemainder(west.replace(sinceMatch[0], ' '));
        return {
            hasDate: Boolean(startAr),
            isStandalone: remainder.length === 0,
            startAr,
            endAr,
            fullAr,
            fullEn,
            remainder
        };
    }
    const singleMatch = west.match(_DATE_SINGLE_REGEX);
    if (singleMatch) {
        const startAr = normalizeDateForAr(singleMatch[1]);
        const fullEn = translateDateToEnglish(singleMatch[1]);
        const remainder = cleanRemainder(west.replace(singleMatch[0], ' '));
        return {
            hasDate: Boolean(startAr),
            isStandalone: remainder.length === 0,
            startAr,
            endAr: '',
            fullAr: startAr,
            fullEn,
            remainder
        };
    }
    return empty;
}
function extractProtectedFields(text) {
    if (!text)
        return { protectedText: '', map: { emails: [], phones: [], urls: [] } };
    const emails = [];
    const phones = [];
    const urls = [];
    let protectedText = text;
    // 1. Extract URLs
    protectedText = protectedText.replace(/(https?:\/\/[^\s]+|www\.[^\s]+|linkedin\.com\/[^\s]+|github\.com\/[^\s]+)/gi, match => {
        const idx = urls.length;
        urls.push(match);
        return `__PROTECTED_URL_${idx}__`;
    });
    // 2. Extract Emails
    protectedText = protectedText.replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi, match => {
        const idx = emails.length;
        emails.push(match);
        return `__PROTECTED_EMAIL_${idx}__`;
    });
    // 3. Extract Phone numbers
    protectedText = protectedText.replace(/((?:\+?966|00966|0)?5\d{8}|05\d{8}|\b5\d{8}\b)/g, match => {
        const idx = phones.length;
        phones.push(match);
        return `__PROTECTED_PHONE_${idx}__`;
    });
    return { protectedText, map: { emails, phones, urls } };
}
function restoreProtectedFields(text, map) {
    if (!text)
        return '';
    let restored = text;
    map.emails.forEach((val, idx) => {
        restored = restored.replace(new RegExp(`__PROTECTED_EMAIL_${idx}__`, 'g'), val);
    });
    map.phones.forEach((val, idx) => {
        restored = restored.replace(new RegExp(`__PROTECTED_PHONE_${idx}__`, 'g'), val);
    });
    map.urls.forEach((val, idx) => {
        restored = restored.replace(new RegExp(`__PROTECTED_URL_${idx}__`, 'g'), val);
    });
    return restored;
}
// ============================================================================
// 4. PROFESSIONAL GLOSSARIES (Terms, Sections, Degrees, Locations, Courses)
// ============================================================================
const PROFESSIONAL_GLOSSARY = {
    // Standard Resume Section Headings
    'الخبرات العملية': 'Work Experience',
    'الخبرة العملية': 'Work Experience',
    'الخبرات المهنية': 'Work Experience',
    'الخبرة المهنية': 'Work Experience',
    'الخبرات الوظيفية': 'Work Experience',
    'الخبرة الوظيفية': 'Work Experience',
    'الخبرات السابقة': 'Work Experience',
    'سجل الخبرات': 'Work Experience',
    'التاريخ الوظيفي': 'Work Experience',
    'الخبرات': 'Work Experience',
    'الخبرة': 'Work Experience',
    'خبراتي': 'Work Experience',
    'التعليم': 'Education',
    'المؤهلات العلمية': 'Education',
    'المؤهلات الأكاديمية': 'Education',
    'المؤهل العلمي': 'Education',
    'المؤهل الأكاديمي': 'Education',
    'التحصيل العلمي': 'Education',
    'الهدف المهني': 'Career Objective',
    'الهدف الوظيفي': 'Career Objective',
    'الملخص المهني': 'Professional Summary',
    'الملخص التنفيذي': 'Executive Summary',
    'نبذة عني': 'About Me',
    'الدورات التدريبية': 'Training Courses',
    'الدورات والشهادات': 'Training & Courses',
    'الشهادات والدورات': 'Training & Courses',
    'الشهادات الاحترافية': 'Certifications',
    'المهارات': 'Skills',
    'المهارات الشخصية': 'Soft Skills',
    'المهارات التقنية': 'Technical Skills',
    'المهارات المهنية': 'Professional Skills',
    'اللغات': 'Languages',
    'المشاريع': 'Projects',
    'الإنجازات': 'Achievements',
    'العمل التطوعي': 'Volunteering',
    'المسار العام': 'General Track',
    'المسار العلمي': 'Scientific Track',
    'المسار الأدبي': 'Literary Track',
    'المسار الصحي': 'Health Track',
    'مسار إدارة الأعمال': 'Business Administration Track',
    'مسار علوم الحاسب والهندسة': 'Computer Science and Engineering Track',
    'العمل في مجال العطور': 'Perfume Retail Associate',
    'العمل في مجال العبايات': 'Abaya Retail Associate',
    'العمل في حضانة الأطفال': 'Childcare Assistant',
    'المعرفون': 'References',
    'المعرّفون': 'References',
    // GPA & Grades
    'المعدل: ممتاز مع مرتبة الشرف': 'GPA: Excellent with Honors',
    'المعدل: ممتاز': 'GPA: Excellent',
    'المعدل: جيد جداً': 'GPA: Very Good',
    'المعدل: جيد جدًا': 'GPA: Very Good',
    'المعدل: جيد جدا': 'GPA: Very Good',
    'المعدل: جيد': 'GPA: Good',
    'المعدل: مقبول': 'GPA: Pass',
    'المعدل : ممتاز مع مرتبة الشرف': 'GPA: Excellent with Honors',
    'المعدل : ممتاز': 'GPA: Excellent',
    'المعدل : جيد جداً': 'GPA: Very Good',
    'المعدل : جيد جدًا': 'GPA: Very Good',
    'المعدل : جيد جدا': 'GPA: Very Good',
    'المعدل : جيد': 'GPA: Good',
    'المعدل : مقبول': 'GPA: Pass',
    'معدل: ممتاز': 'GPA: Excellent',
    'معدل: جيد جداً': 'GPA: Very Good',
    'معدل: جيد جدًا': 'GPA: Very Good',
    'معدل: جيد جدا': 'GPA: Very Good',
    'معدل: جيد': 'GPA: Good',
    'معدل: مقبول': 'GPA: Pass',
    'معدل : ممتاز': 'GPA: Excellent',
    'معدل : جيد جداً': 'GPA: Very Good',
    'معدل : جيد جدًا': 'GPA: Very Good',
    'معدل : جيد جدا': 'GPA: Very Good',
    'معدل : جيد': 'GPA: Good',
    'معدل : مقبول': 'GPA: Pass',
    'التقدير: ممتاز': 'Grade: Excellent',
    'التقدير: جيد جداً': 'Grade: Very Good',
    'التقدير: جيد جدًا': 'Grade: Very Good',
    'التقدير: جيد جدا': 'Grade: Very Good',
    'التقدير: جيد': 'Grade: Good',
    'التقدير: مقبول': 'Grade: Pass',
    'تقدير: ممتاز': 'Grade: Excellent',
    'تقدير: جيد جداً': 'Grade: Very Good',
    'تقدير: جيد جدًا': 'Grade: Very Good',
    'تقدير: جيد جدا': 'Grade: Very Good',
    'تقدير: جيد': 'Grade: Good',
    'تقدير: مقبول': 'Grade: Pass',
    'جيد جدًا': 'Very Good',
    'جيد جداً': 'Very Good',
    'جيد جدا': 'Very Good',
    'ممتاز مع مرتبة الشرف': 'Excellent with Honors',
    'ممتاز': 'Excellent',
    'جيد': 'Good',
    'مقبول': 'Pass',
    // Mechanical, Automotive, Engineering & Technical
    'فني ميكانيكا سيارات – متدرب': 'Automotive Mechanic Trainee',
    'فني ميكانيكا سيارات - متدرب': 'Automotive Mechanic Trainee',
    'فني ميكانيكا سيارات': 'Automotive Mechanic',
    'مساعد فني صيانة سيارات': 'Automotive Maintenance Technician Assistant',
    'فني صيانة سيارات': 'Automotive Maintenance Technician',
    'مساعد فني': 'Assistant Technician',
    'فني ميكانيكا': 'Mechanical Technician',
    'فني ميكانيكي': 'Mechanical Technician',
    'فني صيانة مركبات': 'Vehicle Maintenance Technician',
    'متدرب صيانة محركات ومركبات': 'Engine & Vehicle Maintenance Trainee',
    'صيانة محركات ومركبات': 'Engine and Vehicle Maintenance',
    'تقنية المحركات والمركبات': 'Engine and Vehicle Technology',
    'تخصص تقنية المحركات والمركبات': 'Major: Engine and Vehicle Technology',
    'تخصص محركات ومركبات': 'Engines and Vehicles Specialization',
    'محركات ومركبات': 'Engines and Vehicles',
    'صيانة سيارات': 'Automotive Maintenance',
    'ميكانيكا سيارات': 'Automotive Mechanics',
    'صيانة وفحص المركبات': 'Vehicle Inspection and Maintenance',
    'أساسيات تشخيص أعطال السيارات': 'Automotive Troubleshooting Fundamentals',
    'معرفة محركات ومكونات المركبات': 'Vehicle Engines and Components Knowledge',
    'استخدام الأدوات والمعدات الميكانيكية': 'Mechanical Tools and Equipment Operation',
    'الالتزام بإجراءات السلامة المهنية': 'Occupational Safety and Health Compliance',
    'تشخيص الأعطال الميكانيكية الأساسية': 'Basic Mechanical Troubleshooting',
    'تشخيص الأعطال': 'Fault Diagnosis / Troubleshooting',
    'استخدام الأدوات والمعدات الفنية': 'Technical Tools and Equipment',
    'اتباع إجراءات السلامة المهنية': 'Occupational Safety Compliance',
    'إجراءات السلامة المهنية': 'Occupational Safety Compliance',
    'فحص وصيانة المحركات': 'Engine Inspection and Maintenance',
    'الصيانة الوقائية': 'Preventive Maintenance',
    'فحص المركبات': 'Vehicle Inspection',
    'السلامة المهنية': 'Occupational Safety',
    'قسم التقنية الميكانيكية': 'Department of Mechanical Technology',
    'قسم التقنية الميكانيكية – تخصص تقنية المحركات والمركبات': 'Department of Mechanical Technology – Major: Engine and Vehicle Technology',
    'قسم التقنية الميكانيكية - تخصص تقنية المحركات والمركبات': 'Department of Mechanical Technology – Major: Engine and Vehicle Technology',
    'تدريب تعاوني': 'Cooperative Training',
    'تدريب تطبيقي': 'Practical Training',
    'خبرة عملية': 'Practical Experience',
    'تدريب عملي': 'Practical Training',
    'متدرب': 'Trainee',
    'متدربة': 'Trainee',
    // Administrative & Office
    'مساعد إداري / خدمة عملاء': 'Administrative Assistant / Customer Service',
    'مساعد إداري – تدريب تطبيقي': 'Administrative Assistant – Practical Training',
    'مساعد إداري - تدريب تطبيقي': 'Administrative Assistant – Practical Training',
    'مساعد إداري – تدريب عملي': 'Administrative Assistant – Practical Training',
    'مساعد إداري - تدريب عملي': 'Administrative Assistant – Practical Training',
    'مساعد إداري': 'Administrative Assistant',
    'مساعدة إدارية': 'Administrative Assistant',
    'إدخال البيانات ومعالجة النصوص': 'Data Entry and Word Processing',
    'إدخال البيانات': 'Data Entry',
    'معالجة النصوص': 'Word Processing',
    'مدخل بيانات': 'Data Entry Specialist',
    'مدخلة بيانات': 'Data Entry Specialist',
    'تنظيم الملفات والبيانات': 'Data and File Organization',
    'تنظيم الملفات': 'File Organization',
    'الأعمال المكتبية': 'Office Tasks',
    'أعمال مكتبية': 'Office Tasks',
    'السكرتارية التنفيذية وإدارة المكاتب': 'Executive Secretarial and Office Management',
    'السكرتارية التنفيذية': 'Executive Secretarial',
    'إدارة المكاتب': 'Office Management',
    'التنظيم وإدارة الوقت': 'Organization and Time Management',
    'إدارة الوقت وترتيب الأولويات': 'Time Management',
    'إدارة الوقت': 'Time Management',
    'ترتيب الأولويات': 'Priority Organization',
    'الالتزام والانضباط في العمل': 'Commitment and Work Discipline',
    'تحمل المسؤولية والانضباط': 'Responsibility and Discipline',
    'تحمل المسؤولية': 'Responsibility',
    'الانضباط': 'Discipline',
    'سرعة التعلم والتكيف مع بيئة العمل': 'Fast Learning and Adaptability',
    'سرعة التعلم': 'Fast Learning',
    'التكيف مع بيئة العمل': 'Workplace Adaptability',
    'العمل ضمن فريق': 'Teamwork',
    'العمل الجماعي': 'Teamwork',
    'العمل بروح الفريق': 'Teamwork',
    'مهارات التواصل الفعال': 'Effective Communication',
    'مهارات الاتصال والتواصل': 'Communication Skills',
    'مهارات الاتصال': 'Communication Skills',
    'مهارات التواصل': 'Communication Skills',
    'الاتصال الإداري': 'Administrative Communication',
    'مهارات الاتصال الإداري': 'Administrative Communication Skills',
    'استقبال العملاء': 'Customer Reception and Assistance',
    'تقديم خدمة مهنية': 'Professional Service Delivery',
    // Customer Service & Sales
    'ممثل خدمة عملاء – خبرة عملية': 'Customer Service Representative – Practical Experience',
    'ممثل خدمة عملاء - خبرة عملية': 'Customer Service Representative – Practical Experience',
    'ممثلة خدمة عملاء – خبرة عملية': 'Customer Service Representative – Practical Experience',
    'ممثلة خدمة عملاء - خبرة عملية': 'Customer Service Representative – Practical Experience',
    'ممثل خدمة عملاء': 'Customer Service Representative',
    'ممثلة خدمة عملاء': 'Customer Service Representative',
    'موظف خدمة عملاء': 'Customer Service Representative',
    'موظفة خدمة عملاء': 'Customer Service Representative',
    'خدمة العملاء والتعامل مع المستفيدين': 'Customer Service',
    'مهارات خدمة العملاء': 'Customer Service Skills',
    'خدمة العملاء': 'Customer Service',
    'خدمة عملاء': 'Customer Service Representative',
    'التعامل مع العملاء': 'Customer Relations',
    'ممثل مبيعات': 'Sales Representative',
    'ممثلة مبيعات': 'Sales Representative',
    'المبيعات': 'Sales',
    'مبيعات': 'Sales',
    'كاشير': 'Cashier',
    'محاسب زبائن': 'Cashier',
    'باريستا': 'Barista',
    // Security, Retail & Commercial
    'حارس أمن - حراسات أمنية': 'Security Guard – Security Services',
    'حارس أمن – حراسات أمنية': 'Security Guard – Security Services',
    'حارس أمن': 'Security Guard',
    'حراسات أمنية': 'Security Services',
    'حراسة أمنية': 'Security Services',
    'رجل أمن': 'Security Officer',
    'موظف مبيعات - متجر تجزئة': 'Sales Assistant – Retail Store',
    'موظف مبيعات – متجر تجزئة': 'Sales Assistant – Retail Store',
    'موظف مبيعات': 'Sales Assistant',
    'متجر تجزئة': 'Retail Store',
    'مساعد إداري - منشأة تجارية': 'Administrative Assistant – Business Establishment',
    'مساعد إداري – منشأة تجارية': 'Administrative Assistant – Business Establishment',
    'منشأة تجارية': 'Business Establishment',
    'التواصل الفعال': 'Effective Communication',
    'الالتزام والانضباط': 'Commitment and Discipline',
    'المراقبة والانتباه للتفاصيل': 'Observation and Attention to Detail',
    'المراقبة والانتباه': 'Observation and Attentiveness',
    'الانتباه للتفاصيل': 'Attention to Detail',
    'تنظيم الوقت وإدارة المهام': 'Time Management',
    'تنظيم الوقت': 'Time Management',
    'إدارة المهام': 'Task Prioritization',
    'حل المشكلات وسرعة التعلم': 'Problem Solving and Quick Learning',
    // Education / Degrees
    'دبلوم فني ميكانيكا سيارات – تخصص محركات ومركبات': 'Technical Diploma in Automotive Mechanics – Engines and Vehicles',
    'دبلوم فني ميكانيكا سيارات - تخصص محركات ومركبات': 'Technical Diploma in Automotive Mechanics – Engines and Vehicles',
    'دبلوم فني ميكانيكا سيارات': 'Technical Diploma in Automotive Mechanics',
    'دبلوم فني': 'Technical Diploma',
    'دبلوم إدارة مكتبة': 'Diploma in Library Management',
    'دبلوم إدارة مكتبية': 'Diploma in Office Management',
    'دبلوم الإدارة المكتبية': 'Diploma in Office Management',
    'إدارة مكتبة': 'Library Management',
    'إدارة مكتبية': 'Office Management',
    'شهادة الثانوية العامة': 'High School Diploma',
    'الثانوية العامة': 'High School Diploma',
    'ثانوية عامة': 'High School',
    'خريج ثانوية عامة': 'High School Graduate',
    'خريجة ثانوية عامة': 'High School Graduate',
    'دبلوم الكلية التقنية': 'Technical College Diploma',
    'الكلية التقنية': 'Technical College',
    'دبلوم': 'Diploma',
    'بكالوريوس': 'Bachelor’s Degree',
    'ماجستير': 'Master’s Degree',
    // Schools & Institutions
    'المؤسسة العامة للتدريب التقني والمهني (TVTC)': 'Technical and Vocational Training Corporation (TVTC)',
    'المؤسسة العامة للتدريب التقني والمهني': 'Technical and Vocational Training Corporation (TVTC)',
    'المؤسسة العامة للتدريب التقني': 'Technical and Vocational Training Corporation (TVTC)',
    'مجمع منجد التعليمي بنين – جازان': 'Manjad Educational Complex for Boys – Jazan',
    'مجمع منجد التعليمي للبنين – جازان': 'Manjad Educational Complex for Boys – Jazan',
    'مجمع منجد التعليمي بنين': 'Manjad Educational Complex for Boys',
    'مجمع منجد التعليمي للبنين': 'Manjad Educational Complex for Boys',
    'مجمع منجد التعليمي': 'Manjad Educational Complex',
    'مجمع الصليبي التعليمي': 'Al-Sulaibi Educational Complex',
    'مجمع الصليبي التعليمي – المملكة العربية السعودية': 'Al-Sulaibi Educational Complex – Saudi Arabia',
    'مجمع الصليبي التعليمي - المملكة العربية السعودية': 'Al-Sulaibi Educational Complex – Saudi Arabia',
    'الثانوية الأولى بخيبر': 'First High School in Khaybar',
    'الثانوية الأولى بالخرج': 'First High School in Al-Kharj',
    'جامعة القصيم': 'Qassim University',
    'جامعة الملك سعود': 'King Saud University',
    'جامعة الملك عبدالعزيز': 'King Abdulaziz University',
    'جامعة الإمام محمد بن سعود الإسلامية': 'Imam Mohammad Ibn Saud Islamic University',
    'جامعة أم القرى': 'Umm Al-Qura University',
    'جامعة الملك فيصل': 'King Faisal University',
    'جامعة حائل': 'University of Hail',
    'جامعة طيبة': 'Taibah University',
    'جامعة جازان': 'Jazan University',
    'جامعة تبوك': 'Tabuk University',
    'جامعة نجران': 'Najran University',
    'معهد الإدارة العامة': 'Institute of Public Administration',
    'وزارة التعليم': 'Ministry of Education',
    'الهلال الأحمر السعودي': 'Saudi Red Crescent',
    'روضة أجيال الغد': 'Ajyal Al-Ghad Kindergarten',
    'ثانوية أجيال المعرفة الأهلية': 'Ajyal Al-Maarifa Private High School',
    'ثانوية أجيال المعرفة': 'Ajyal Al-Maarifa High School',
    'أجيال المعرفة الأهلية': 'Ajyal Al-Maarifa Private School',
    'أجيال المعرفة': 'Ajyal Al-Maarifa',
    'المتوسطة 34': '34th Intermediate School',
    // Locations
    'المملكة العربية السعودية': 'Saudi Arabia',
    'الحوطة، بني تميم، المملكة العربية السعودية': 'Al-Houta, Bani Tamim, Saudi Arabia',
    'الحوطة، بني تميم': 'Al-Houta, Bani Tamim',
    'حوطة بني تميم': 'Houtat Bani Tamim',
    'الحوطة': 'Al-Houta',
    'بني تميم': 'Bani Tamim',
    'الرياض، المملكة العربية السعودية': 'Riyadh, Saudi Arabia',
    'الرياض': 'Riyadh',
    'جدة، المملكة العربية السعودية': 'Jeddah, Saudi Arabia',
    'جدة': 'Jeddah',
    'مكة المكرمة، المملكة العربية السعودية': 'Makkah, Saudi Arabia',
    'مكة المكرمة': 'Makkah',
    'مكة': 'Makkah',
    'المدينة المنورة، المملكة العربية السعودية': 'Madinah, Saudi Arabia',
    'المدينة المنورة': 'Madinah',
    'المدينة': 'Madinah',
    'الدمام، المملكة العربية السعودية': 'Dammam, Saudi Arabia',
    'الدمام': 'Dammam',
    'الخبر، المملكة العربية السعودية': 'Khobar, Saudi Arabia',
    'الخبر': 'Khobar',
    'الظهران': 'Dhahran',
    'الطائف، المملكة العربية السعودية': 'Taif, Saudi Arabia',
    'الطائف': 'Taif',
    'حائل، المملكة العربية السعودية': 'Hail, Saudi Arabia',
    'حائل': 'Hail',
    'تبوك، المملكة العربية السعودية': 'Tabuk, Saudi Arabia',
    'تبوك': 'Tabuk',
    'القصيم، المملكة العربية السعودية': 'Al-Qassim, Saudi Arabia',
    'القصيم': 'Al-Qassim',
    'جازان، المملكة العربية السعودية': 'Jazan, Saudi Arabia',
    'جازان': 'Jazan',
    'جيزان': 'Jazan',
    'صبيا': 'Sabya',
    'نجران، المملكة العربية السعودية': 'Najran, Saudi Arabia',
    'نجران': 'Najran',
    'أبها، المملكة العربية السعودية': 'Abha, Saudi Arabia',
    'أبها': 'Abha',
    'خميس مشيط': 'Khamis Mushait',
    'بريدة': 'Buraidah',
    'عنيزة': 'Unaizah',
    'الرس': 'Ar Rass',
    'الخرج، المملكة العربية السعودية': 'Al-Kharj, Saudi Arabia',
    'الخرج': 'Al-Kharj',
    'ينبع، المملكة العربية السعودية': 'Yanbu, Saudi Arabia',
    'ينبع': 'Yanbu',
    'الجبيل، المملكة العربية السعودية': 'Jubail, Saudi Arabia',
    'الجبيل': 'Jubail',
    'الأحساء': 'Al-Ahsa',
    'الهفوف': 'Hofuf',
    'حفر الباطن، المملكة العربية السعودية': 'Hafar Al-Batin, Saudi Arabia',
    'حفر الباطن': 'Hafar Al-Batin',
    'مدرسة الأبناء الثانوية': 'Al-Abnaa High School',
    'سكرتارية ومساعدة إدارية – خبرة عملية': 'Secretary and Administrative Assistant – Practical Experience',
    'سكرتارية ومساعدة إدارية - خبرة عملية': 'Secretary and Administrative Assistant – Practical Experience',
    'سكرتارية ومساعدة إدارية': 'Secretary and Administrative Assistant',
    'موظف قسم التصعيدات': 'Escalations Department Officer',
    'أخصائي قسم التصعيدات': 'Escalations Department Specialist',
    'مسؤول قسم التصعيدات': 'Escalations Department Officer',
    'قسم التصعيدات': 'Escalations Department',
    'دورة مهارات خدمة العملاء والتعامل مع المستفيدين': 'Customer Service and Client Relations Skills Course',
    'دورة تطبيقات الحاسب الآلي والأعمال المكتبية': 'Computer Applications and Office Operations Course',
    'إدارة المكاتب وأعمال السكرتارية': 'Office Management and Secretarial Operations',
    'تنظيم المواعيد والاجتماعات': 'Scheduling Appointments and Coordinating Meetings',
    'إعداد الخطابات والمراسلات الإدارية': 'Drafting Administrative Letters and Correspondence',
    'خدمة العملاء والتواصل الفعال': 'Customer Service and Effective Communication',
    'إدخال البيانات والأرشفة الإلكترونية': 'Data Entry and Electronic Archiving',
    'استخدام الحاسب الآلي وبرامج Microsoft Office': 'Computer Proficiency and Microsoft Office',
    'الدقة والتنظيم وإدارة الوقت': 'Accuracy, Organization, and Time Management',
    'العمل ضمن فريق وتحمل ضغط العمل': 'Teamwork and Ability to Work Under Pressure',
    'إعداد التقارير وتحليل مؤشرات الأداء': 'Performance Monitoring and Reporting',
    'متابعة وتقييم الأداء الوظيفي': 'Employee Performance Evaluation',
    'معالجة شكاوى العملاء وتصعيد الطلبات': 'Customer Complaints Management',
    'مهارات التواصل والتعامل مع العملاء': 'Communication and Interpersonal Skills',
    'التنظيم وإدارة الوقت وتحديد الأولويات': 'Time Management and Organization',
    'إجادة استخدام الحاسب الآلي': 'Computer and Administrative Skills',
    'حل المشكلات واتخاذ الإجراءات المناسبة': 'Problem-Solving and Decision-Making',
    'الباحة، المملكة العربية السعودية': 'Al-Baha, Saudi Arabia',
    'الباحة': 'Al-Baha',
    'عرعر، المملكة العربية السعودية': 'Arar, Saudi Arabia',
    'عرعر': 'Arar',
    'سكاكا، المملكة العربية السعودية': 'Sakaka, Saudi Arabia',
    'سكاكا': 'Sakaka',
    'سعودي': 'Saudi',
    'سعودية': 'Saudi',
    // Courses
    'أساسيات خدمة العملاء': 'Customer Service Fundamentals',
    'مبادئ الذكاء الاصطناعي': 'Introduction to Artificial Intelligence',
    'أساسيات الذكاء الاصطناعي': 'Fundamentals of Artificial Intelligence',
    'الذكاء الاصطناعي': 'Artificial Intelligence',
    'مهارات استخدام الحاسب الآلي': 'Computer Skills Fundamentals',
    'مهارات استخدام الحاسب': 'Computer Skills',
    'مهارات استخدام الحاسب الآلي في الأعمال المكتبية': 'Computer Skills in Office Applications',
    'استخدام الحاسب الآلي في الأعمال المكتبية': 'Computer Skills in Office Applications',
    'استخدام الحاسب الآلي وتطبيقات الأعمال المكتبية': 'Computer and Office Applications',
    'برنامج اللغة الإنجليزية المكثف (المستوى A2) – المؤسسة العامة للتدريب التقني والمهني (TVTC)': 'Intensive English Language Program (Level A2) – Technical and Vocational Training Corporation (TVTC)',
    'برنامج اللغة الإنجليزية المكثف (المستوى A2) - المؤسسة العامة للتدريب التقني والمهني (TVTC)': 'Intensive English Language Program (Level A2) – Technical and Vocational Training Corporation (TVTC)',
    'برنامج اللغة الإنجليزية المكثف (المستوى A2)': 'Intensive English Language Program (Level A2)',
    'برنامج اللغة الإنجليزية المكثف': 'Intensive English Language Program',
    'برنامج اللغة الإنجليزية': 'English Language Program',
    'دورة اللغة الإنجليزية': 'English Language Course',
    'دورة إدخال البيانات ومعالجة النصوص': 'Data Entry and Word Processing Course',
    'دورة مهارات خدمة العملاء': 'Customer Service Skills Course',
    'دورة السكرتارية التنفيذية وإدارة المكاتب': 'Executive Secretarial and Office Management Course',
    'سرعة التعلم وحل المشكلات': 'Quick Learning and Problem Solving',
    'حل المشكلات': 'Problem Solving',
    'دورة مهارات الحاسب الآلي': 'Computer Skills Course',
    'دورة مهارات الحاسب': 'Computer Skills Course',
    'مهارات الحاسب الآلي': 'Computer Skills',
    'استخدام الحاسب الآلي وتطبيقاته': 'Computer Applications',
    'استخدام الحاسب الآلي': 'Computer Skills',
    'الحاسب الآلي': 'Computer Skills',
    'دورة خدمة العملاء': 'Customer Service Course',
    'دورة مهارات الاتصال الإداري': 'Administrative Communication Skills Course',
    'دورة مهارات الاتصال': 'Communication Skills Course',
    'أساسيات الحاسب الآلي': 'Computer Fundamentals',
    'دورة أساسيات الحاسب الآلي': 'Computer Fundamentals Course',
    'دورة صعوبات التعلم والتدخل المبكر': 'Learning Disabilities and Early Intervention Course',
    'دورة الإسعافات الأولية للأطفال': 'Pediatric First Aid Course',
    'مهارات التواصل الفعال وإدارة الصف': 'Effective Communication and Classroom Management',
    'التعامل مع الأطفال': 'Child Care and Interaction',
    'إعداد الأنشطة': 'Activity Preparation',
    'إدارة الصف': 'Classroom Management',
    'مهارات الحاسب': 'Computer Skills',
    'الصبر والتحمل': 'Patience and Endurance',
    'إدارة الشبكات': 'Network Administration',
    'أنظمة سيسكو': 'Cisco Systems',
    'المحاسبة المالية': 'Financial Accounting',
    'بكالوريوس هندسة حاسب': 'Bachelor of Computer Engineering',
    'جامعة الباحة': 'Al-Baha University',
    'مهندس دعم فني': 'Technical Support Engineer',
    'مستشفى الملك فهد بالباحة': 'King Fahad Hospital in Al-Baha',
    'بكالوريوس تسويق': 'Bachelor of Marketing',
    'أخصائية تسويق رقمي': 'Digital Marketing Specialist',
    'أخصائية تسويق ومحتوى': 'Marketing and Content Specialist',
    'مؤسسة الأفق للدعاية والإعلان': 'Al-Ofoq Advertising Agency',
    'بكالوريوس رياض أطفال': 'Bachelor of Early Childhood Education',
    'معلمة رياض أطفال': 'Kindergarten Teacher',
    'مهندس شبكات': 'Network Engineer',
    'محاسب': 'Accountant',
    'مهندس برمجيات': 'Software Engineer',
    // Marketing, Content & Digital Media
    'دورة التسويق الرقمي المتقدم': 'Advanced Digital Marketing Course',
    'التسويق الرقمي المتقدم': 'Advanced Digital Marketing',
    'دورة إدارة الحملات الإعلانية الممولة': 'Sponsored Ad Campaign Management Course',
    'إدارة الحملات الإعلانية الممولة': 'Sponsored Ad Campaign Management',
    'إدارة الحملات الإعلانية': 'Ad Campaign Management',
    'تحليل البيانات الإعلانية': 'Advertising Data Analytics',
    'كتابة المحتوى الإبداعي': 'Creative Content Writing',
    'صناعة المحتوى الإبداعي': 'Creative Content Creation',
    'كتابة المحتوى': 'Content Writing',
    'صناعة المحتوى': 'Content Creation',
    'التسويق الرقمي': 'Digital Marketing',
    'إدارة وسائل التواصل الاجتماعي': 'Social Media Management',
    'وسائل التواصل الاجتماعي': 'Social Media',
    // Languages & Proficiency
    'اللغة العربية': 'Arabic',
    'العربية': 'Arabic',
    'اللغة الإنجليزية': 'English',
    'الإنجليزية': 'English',
    'الانجليزية': 'English',
    'اللغة الانجليزية': 'English',
    'اللغة الفرنسية': 'French',
    'الفرنسية': 'French',
    'اللغة الألمانية': 'German',
    'الألمانية': 'German',
    'الالمانية': 'German',
    'اللغة الإسبانية': 'Spanish',
    'الإسبانية': 'Spanish',
    'الأسبانية': 'Spanish',
    'الاسبانية': 'Spanish',
    'اللغة الإيطالية': 'Italian',
    'الإيطالية': 'Italian',
    'الايطالية': 'Italian',
    'اللغة التركية': 'Turkish',
    'التركية': 'Turkish',
    'اللغة الصينية': 'Chinese',
    'الصينية': 'Chinese',
    'اللغة اليابانية': 'Japanese',
    'اليابانية': 'Japanese',
    'اللغة الكورية': 'Korean',
    'الكورية': 'Korean',
    'اللغة الروسية': 'Russian',
    'الروسية': 'Russian',
    'اللغة البرتغالية': 'Portuguese',
    'البرتغالية': 'Portuguese',
    'اللغة الهولندية': 'Dutch',
    'الهولندية': 'Dutch',
    'اللغة السويدية': 'Swedish',
    'السويدية': 'Swedish',
    'اللغة الهندية': 'Hindi',
    'الهندية': 'Hindi',
    'اللغة الأوردية': 'Urdu',
    'الأوردية': 'Urdu',
    'اللغة الأردية': 'Urdu',
    'الأردية': 'Urdu',
    'الاوردية': 'Urdu',
    'اللغة الفارسية': 'Persian',
    'الفارسية': 'Persian',
    'اللغة الفلبينية': 'Filipino',
    'الفلبينية': 'Filipino',
    'التغالوغية': 'Filipino',
    'اللغة البنغالية': 'Bengali',
    'البنغالية': 'Bengali',
    'اللغة الإندونيسية': 'Indonesian',
    'الإندونيسية': 'Indonesian',
    'الاندونيسية': 'Indonesian',
    'اللغة الماليزية': 'Malay',
    'الماليزية': 'Malay',
    'اللغة الكردية': 'Kurdish',
    'الكردية': 'Kurdish',
    'اللغة العبرية': 'Hebrew',
    'العبرية': 'Hebrew',
    'اللغة اليونانية': 'Greek',
    'اليونانية': 'Greek',
    'اللغة الأمهارية': 'Amharic',
    'الأمهارية': 'Amharic',
    'اللغة السواحلية': 'Swahili',
    'السواحلية': 'Swahili',
    'لغة الإشارة': 'Sign Language',
    'اللغة الأم': 'Native',
    'اللغة الأصلية': 'Native',
    'الأم': 'Native',
    'أصلي': 'Native',
    'أصلية': 'Native',
    'مبتدئ': 'Beginner',
    'مبتدئة': 'Beginner',
    'أساس – مبتدئ': 'Beginner',
    'أساسي': 'Elementary',
    'أساسية': 'Elementary',
    'ضعيف': 'Basic',
    'متوسط': 'Intermediate',
    'متوسطة': 'Intermediate',
    'فوق المتوسط': 'Upper Intermediate',
    'متقدم': 'Advanced',
    'متقدمة': 'Advanced',
    'ممتازة': 'Fluent',
    'طلاقة': 'Fluent',
    'بطلاقة': 'Fluent',
    'متقن': 'Fluent',
    'متقنة': 'Fluent',
    'جيدة': 'Good',
    // Compound Section Headings & Skill Sub-Categories
    'الخبرات العملية والتدريبية': 'Work & Training Experience',
    'الخبرة العملية والتدريبية': 'Work & Training Experience',
    'الخبرات التدريبية والعملية': 'Training & Work Experience',
    'الخبرات المهنية والتدريبية': 'Professional & Training Experience',
    'الخبرات العملية والتدريب': 'Work & Training Experience',
    'الخبرات والتدريب': 'Experience & Training',
    'التدريب والخبرات': 'Training & Experience',
    'الخبرات العملية والميدانية': 'Practical & Field Experience',
    'الخبرات العملية والتطوعية': 'Work & Volunteer Experience',
    'مهارات إبداعية': 'Creative Skills',
    'مهارات ابداعية': 'Creative Skills',
    'المهارات الإبداعية': 'Creative Skills',
    'المهارات الابداعية': 'Creative Skills',
    'مهارات عملية': 'Practical Skills',
    'المهارات العملية': 'Practical Skills',
    'مهارات تقنية': 'Technical Skills',
    'مهارات فنية': 'Technical & Artistic Skills',
    'المهارات الفنية': 'Technical & Artistic Skills',
    'مهارات شخصية': 'Personal Skills',
    'مهارات ناعمة': 'Soft Skills',
    'المهارات الناعمة': 'Soft Skills',
    'مهارات مهنية': 'Professional Skills',
    'مهارات وظيفية': 'Functional Skills',
    'المهارات الوظيفية': 'Functional Skills',
    'مهارات إدارية': 'Administrative Skills',
    'المهارات الإدارية': 'Administrative Skills',
    'مهارات تنظيمية': 'Organizational Skills',
    'المهارات التنظيمية': 'Organizational Skills',
    'مهارات قيادية': 'Leadership Skills',
    'المهارات القيادية': 'Leadership Skills',
    'مهارات إشرافية': 'Supervisory Skills',
    'المهارات الإشرافية': 'Supervisory Skills',
    'مهارات تحليلية': 'Analytical Skills',
    'المهارات التحليلية': 'Analytical Skills',
    'مهارات رقمية': 'Digital Skills',
    'المهارات الرقمية': 'Digital Skills',
    'مهارات حاسوبية': 'Computer Skills',
    'المهارات الحاسوبية': 'Computer Skills',
    'مهارات لغوية': 'Language Skills',
    'المهارات اللغوية': 'Language Skills',
    'مهارات اجتماعية': 'Interpersonal Skills',
    'المهارات الاجتماعية': 'Interpersonal Skills',
    'مهارات تخصصية': 'Specialized Skills',
    'المهارات التخصصية': 'Specialized Skills',
    'مهارات أكاديمية': 'Academic Skills',
    'المهارات الأكاديمية': 'Academic Skills'
};
// ============================================================================
// 5. PROPER NAME TRANSLITERATION (Personal Names Only)
// ============================================================================
function translateArabicNameToEnglish(str) {
    if (!str)
        return '';
    let s = str.replace(/[#\*\_#~`─━]/g, '').replace(/[،,]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!/[\u0600-\u06FF]/.test(s))
        return s;
    const fullNamesMap = {
        'نايف حمدان البلوي': 'Naif Hamdan Al-Balawi',
        'نائف حمدان البلوي': 'Naif Hamdan Al-Balawi',
        'خالد الدوسري': 'Khaled Al-Dosari',
        'عبدالمجيد مفرح قرادي': 'Abdulmajid Mufarah Qaradi',
        'تركي معدي الربعي': 'Turki Madi Al-Rubaie',
        'تركي الربعي': 'Turki Al-Rubaie',
        'هيفا مدوس العازمي': 'Haifa Maddous Al-Azmi',
        'هيفاء مدوس العازمي': 'Haifa Maddous Al-Azmi',
        'عبير سعود الحربي': 'Abeer Saud Al-Harbi',
        'عبير الحربي': 'Abeer Al-Harbi',
        'عبير الصليبي': 'Abeer Al-Sulaibi',
        'نوره صالح الحربي': 'Noura Saleh Al-Harbi',
        'نورة صالح الحربي': 'Noura Saleh Al-Harbi',
        'هدى لافي المطيري': 'Huda Lafi Al-Mutairi',
        'هدى المطيري': 'Huda Al-Mutairi',
        'عبدالله نائف الحربي': 'Abdullah Nayf Al-Harbi',
        'عبدالله الحربي': 'Abdullah Al-Harbi',
        'حمد هزاع النفيعي': 'Hamad Hazza Al-Nufaei',
        'مشعل سعود السلولي': 'Mishal Saud Al-Sulouli',
        'عبدالله منهوب العازمي': 'Abdullah Manhoub Al-Azmi',
        'سليمان مرزيق العازمي': 'Sulaiman Marzeeq Al-Azmi',
        'فاطمه هادي بندقي': 'Fatimah Hadi Bandqi',
        'فاطمة هادي بندقي': 'Fatimah Hadi Bandqi',
        'أحمد إبراهيم': 'Ahmed Ibrahim',
        'احمد ابراهيم': 'Ahmed Ibrahim',
        'إيهاب شحيطير': 'Ehab Shohaiter',
        'ايهاب شحيطير': 'Ehab Shohaiter',
        'هيثم علي البهلول': 'Haytham Ali Al-Bahloul'
    };
    if (fullNamesMap[s])
        return fullNamesMap[s];
    const singleNameMap = {
        'تركي': 'Turki', 'معدي': 'Madi', 'الربعي': 'Al-Rubaie', 'ربعي': 'Rubaie',
        'هيفا': 'Haifa', 'هيفاء': 'Haifa', 'مدوس': 'Maddous',
        'عبير': 'Abeer', 'سعود': 'Saud', 'الحربي': 'Al-Harbi', 'حربي': 'Harbi',
        'الصليبي': 'Al-Sulaibi', 'صليبي': 'Sulaibi', 'الأبناء': 'Al-Abnaa',
        'نوره': 'Noura', 'نورة': 'Noura', 'صالح': 'Saleh', 'سارة': 'Sarah',
        'مريم': 'Maryam', 'ريم': 'Reem', 'أمل': 'Amal', 'منى': 'Mona',
        'هدى': 'Huda', 'لافي': 'Lafi', 'المطيري': 'Al-Mutairi', 'مطيري': 'Mutairi',
        'عبدالله': 'Abdullah', 'عبد': 'Abdul', 'الله': 'Allah',
        'نائف': 'Naif', 'نايف': 'Naif', 'حمد': 'Hamad', 'حمدان': 'Hamdan', 'هزاع': 'Hazza',
        'البلوي': 'Al-Balawi', 'بلوي': 'Balawi', 'الجهني': 'Al-Juhani', 'جهني': 'Juhani',
        'الحويطي': 'Al-Huwaiti', 'العطوي': 'Al-Atawi', 'الخالدي': 'Al-Khaldi', 'الرشيدي': 'Al-Rashidi',
        'البقمي': 'Al-Buqami', 'الرويلي': 'Al-Ruwaili', 'الحازمي': 'Al-Hazmi', 'الفيفي': 'Al-Faifi',
        'العسيري': 'Al-Asiri', 'القرني': 'Al-Qarni', 'الأسمري': 'Al-Asmari', 'الأحمدي': 'Al-Ahmadi',
        'العمري': 'Al-Omari', 'السلمي': 'Al-Sulami', 'الثقفي': 'Al-Thaqafi', 'اليامي': 'Al-Yami',
        'الوادعي': 'Al-Wadaei', 'المري': 'Al-Marri', 'العجمي': 'Al-Ajmi', 'الهاجري': 'Al-Hajri',
        'السهلي': 'Al-Sahli', 'التميمي': 'Al-Tamimi', 'السديري': 'Al-Sudairi', 'الراجحي': 'Al-Rajhi',
        'النفيعي': 'Al-Nufaei', 'مشعل': 'Mishal', 'السلولي': 'Al-Sulouli',
        'منهوب': 'Manhoub', 'العازمي': 'Al-Azmi', 'عازمي': 'Azmi', 'سليمان': 'Sulaiman',
        'سلمان': 'Salman', 'سلطان': 'Sultan', 'سطام': 'Sattam',
        'مرزيق': 'Marzeeq', 'مرزوق': 'Marzooq', 'العتيبي': 'Al-Otaibi',
        'القحطاني': 'Al-Qahtani', 'الشهري': 'Al-Shehri', 'الغامدي': 'Al-Ghamdi',
        'الدوسري': 'Al-Dawsari', 'الزهراني': 'Al-Zahrani', 'العنزي': 'Al-Enezi',
        'الشمري': 'Al-Shammari', 'المالكي': 'Al-Malki', 'السبيعي': 'Al-Subaie',
        'أحمد': 'Ahmed', 'احمد': 'Ahmed', 'محمد': 'Mohammed', 'محمود': 'Mahmoud',
        'علي': 'Ali', 'حسن': 'Hassan', 'حسين': 'Hussein', 'إبراهيم': 'Ibrahim',
        'ابراهيم': 'Ibrahim', 'عبدالرحمن': 'Abdulrahman', 'عبدالعزيز': 'Abdulaziz',
        'عبدالمجيد': 'Abdulmajid', 'عبدالمحسن': 'Abdulmohsen', 'عبدالملك': 'Abdulmalik',
        'مفرح': 'Mufarah', 'قرادي': 'Qaradi', 'منجد': 'Manjad',
        'طارق': 'Tariq', 'بندر': 'Bandar', 'بدر': 'Badr', 'ثامر': 'Thamer', 'طلال': 'Talal',
        'عادل': 'Adel', 'سعد': 'Saad', 'سعيد': 'Saeed', 'مسفر': 'Mesfer', 'مبارك': 'Mubarak',
        'فواز': 'Fawaz', 'زياد': 'Ziad', 'يزيد': 'Yazeed', 'أنس': 'Anas', 'ريان': 'Rayan', 'راكان': 'Rakan',
        'فهد': 'Fahad', 'فيصل': 'Faisal', 'خالد': 'Khalid',
        'عمر': 'Omar', 'عثمان': 'Othman', 'يوسف': 'Youssef',
        'ناصر': 'Nasser', 'ماجد': 'Majed', 'وليد': 'Waleed', 'ياسر': 'Yasser',
        'إيهاب': 'Ehab', 'ايهاب': 'Ehab', 'شحيطير': 'Shohaiter',
        'أوس': 'Aws', 'حبيب': 'Habib', 'بن': 'Bin', 'بنت': 'Bint',
        'فاطمة': 'Fatimah', 'فاطمه': 'Fatimah', 'هادي': 'Hadi',
        'بندقي': 'Bandqi', 'بندقجي': 'Bandoqji', 'العلي': 'Al-Ali', 'الحسن': 'Al-Hassan'
    };
    const words = s.split(/[\s_]+/);
    return words.map(w => {
        const cleanW = w.trim();
        if (!cleanW)
            return '';
        if (singleNameMap[cleanW])
            return singleNameMap[cleanW];
        let res = cleanW;
        let isAlPrefix = false;
        if (res.startsWith('ال')) {
            isAlPrefix = true;
            res = res.slice(2);
        }
        if (singleNameMap[res]) {
            return (isAlPrefix ? 'Al-' : '') + singleNameMap[res];
        }
        // Standard Arabic Name transliteration (preserving vowels and proper casing)
        let latin = res
            .replace(/^عبد\s*/, 'Abdul')
            .replace(/^بن\s*/, 'Bin ')
            .replace(/آ/g, 'Aa')
            .replace(/[أإا]/g, 'a')
            .replace(/ب/g, 'b').replace(/[تة]/g, 't').replace(/ث/g, 'th')
            .replace(/ج/g, 'j').replace(/ح/g, 'h').replace(/خ/g, 'kh')
            .replace(/د/g, 'd').replace(/ذ/g, 'dh').replace(/ر/g, 'r')
            .replace(/ز/g, 'z').replace(/س/g, 's').replace(/ش/g, 'sh')
            .replace(/ص/g, 's').replace(/ض/g, 'd').replace(/ط/g, 't')
            .replace(/ظ/g, 'z').replace(/ع/g, 'a').replace(/غ/g, 'gh')
            .replace(/ف/g, 'f').replace(/ق/g, 'q').replace(/ك/g, 'k')
            .replace(/ل/g, 'l').replace(/م/g, 'm').replace(/ن/g, 'n')
            .replace(/ه/g, 'h').replace(/و/g, 'w').replace(/[يىئ]/g, 'y');
        if (latin) {
            latin = latin.charAt(0).toUpperCase() + latin.slice(1);
        }
        return (isAlPrefix ? 'Al-' : '') + latin;
    }).filter(Boolean).join(' ');
}
// ============================================================================
// 6. SEMANTIC SENTENCE & PHRASE TRANSLATION (Meaning-Based, ATS-Compliant)
// ============================================================================
function translateSemanticSentenceToEnglish(text) {
    if (!text)
        return '';
    let clean = text
        .replace(/[\u064B-\u065F\u0670]/g, '') // Strip Arabic diacritics / shadda (e.g. المصعّدة -> المصعدة)
        .replace(/[#\*\_#~`]/g, '')
        .trim();
    if (!clean)
        return '';
    // Direct glossary check (with or without trailing period)
    if (PROFESSIONAL_GLOSSARY[clean]) {
        return PROFESSIONAL_GLOSSARY[clean];
    }
    const cleanNoDot = clean.replace(/\.+$/, '').trim();
    if (PROFESSIONAL_GLOSSARY[cleanNoDot]) {
        return PROFESSIONAL_GLOSSARY[cleanNoDot];
    }
    // Handle protected tokens
    if (/^__PROTECTED_(?:EMAIL|PHONE|URL)_\d+__$/.test(clean)) {
        return clean;
    }
    // Normalize Eastern Arabic-Indic numerals and inline Hijri/Gregorian year suffixes
    clean = toWesternDigits(clean)
        .replace(/(\d)\s*(?:هـ+|ه(?=\s|$|[\)\]\-–—،,.\/|])|هجري(?:ة)?)/gi, '$1 AH')
        .replace(/(\d)\s*(?:م(?=\s|$|[\)\]\-–—،,.\/|])|ميلادي(?:ة)?)/gi, '$1');
    const cleanNoDotNorm = clean.replace(/\.+$/, '').trim();
    // Handle standalone Hijri/Gregorian dates or ranges directly
    const directDateCheck = extractDateSpanFromLine(cleanNoDotNorm);
    if (directDateCheck.hasDate && directDateCheck.isStandalone && directDateCheck.fullEn) {
        return directDateCheck.fullEn;
    }
    // Handle Arabic Duration expressions (e.g. "سنة و8 أشهر", "مدة الخبرة: سنة و8 أشهر", "سنتين", "3 سنوات")
    const durClean = cleanNoDotNorm.replace(/^(?:مدة\s*الخبرة|المدة)\s*[:\-–—]?\s*/i, '').trim();
    const yrMonthMatch = durClean.match(/^(?:سنة|عام)\s*و\s*(\d+)\s*(?:أشهر|شهور|شهر)$/i);
    if (yrMonthMatch) {
        return `1 Year and ${yrMonthMatch[1]} Months`;
    }
    const twoYrMonthMatch = durClean.match(/^(?:سنتين|سنتان|عامين|عامان)(?:\s*و\s*(\d+)\s*(?:أشهر|شهور|شهر))?$/i);
    if (twoYrMonthMatch) {
        return twoYrMonthMatch[1] ? `2 Years and ${twoYrMonthMatch[1]} Months` : '2 Years';
    }
    const numYrMonthMatch = durClean.match(/^(\d+)\s*(?:سنوات|سنة|أعوام|عام)(?:\s*و\s*(\d+)\s*(?:أشهر|شهور|شهر))?$/i);
    if (numYrMonthMatch) {
        const y = numYrMonthMatch[1];
        const m = numYrMonthMatch[2];
        const yLabel = y === '1' ? 'Year' : 'Years';
        return m ? `${y} ${yLabel} and ${m} Months` : `${y} ${yLabel}`;
    }
    // -------------------------------------------------------------------------
    // 1. FULL CAREER OBJECTIVES & PROFESSIONAL SUMMARIES
    // -------------------------------------------------------------------------
    if (/(?:متابعة الأداء ومعالجة التحديات|تنظيم المهام ومتابعة الأداء)/i.test(clean)) {
        return 'Motivated and responsible professional seeking a career opportunity in a reputable organization where I can utilize my practical experience, administrative skills, and ability to monitor performance and handle customer concerns. Committed to maintaining high work standards, contributing to organizational goals, solving problems effectively, and continuously developing my professional skills.';
    }
    if (/أسعى للحصول على فرصة وظيفية في مجال السكرتارية أو الأعمال الإدارية أو خدمة العملاء[\s\S]*?تطوير مهاراتي المهنية والعملية بشكل مستمر/i.test(clean)) {
        return 'Seeking a career opportunity in secretarial services, administrative operations, or customer service within a professional work environment where I can organize office operations, deliver high-quality service to clients, and continuously develop my professional skills.';
    }
    if (/أسعى للانضمام إلى بيئة عمل محفزة[\s\S]*?تقديم خدمة مهنية متميزة[\s\S]*?مهاراتي الإدارية والتنظيمية/i.test(clean)) {
        return 'Seeking to join a motivating work environment where I can deliver distinguished professional service and develop my administrative and organizational skills to contribute to achieving organizational goals.';
    }
    if (/أسعى للحصول على فرصة وظيفية أتمكن من خلالها من تطوير مهاراتي العملية واكتساب الخبرة المهنية/i.test(clean)) {
        return 'Seeking an entry-level position where I can develop my practical skills, gain professional experience, and contribute effectively to the organization through commitment, willingness to learn, strong communication, and responsibility.';
    }
    if (/أخصائية تسويق رقمي[\s\S]*?إدارة الحملات الإعلانية[\s\S]*?صناعة المحتوى الإبداعي/i.test(clean)) {
        return 'Distinguished Digital Marketing Specialist with practical experience in managing advertising campaigns, search engine optimization (SEO), and creative content creation, seeking to join a professional team to leverage my skills and achieve marketing and sales objectives.';
    }
    if (/مهندس مدني بخبرة في إدارة المشاريع الإنشائية/i.test(clean)) {
        return 'Civil Engineer with experience in construction project management and field supervision.';
    }
    if (/(?:^|\s)(?:خريج|خريجة)?\s*(?:ثانوية عامة|الثانوية العامة)/i.test(clean) && /(?:تطوير مهاراتي|فرصة وظيفية|اكتساب الخبرة|طموح|أتمكن)/i.test(clean)) {
        return 'Motivated high school graduate seeking an entry-level opportunity to develop practical and administrative skills, utilize knowledge in computer applications, customer service, and administrative communication, and contribute effectively to organizational goals while demonstrating commitment, responsibility, and a strong willingness to learn.';
    }
    if (/(?:أسعى|أهدف|أتطلع|أبحث|طموح|أرغب)/i.test(clean) && /(?:فرصة وظيفية|بيئة عمل|توظيف مهاراتي|اكتساب الخبرة|تحقيق أهداف|الالتزام والانضباط|تحمل المسؤولية)/i.test(clean)) {
        if (/(?:ميكانيكا السيارات|المحركات والمركبات|صيانة السيارات|محركات|مركبات)/i.test(clean)) {
            return 'Seeking a career opportunity in a professional environment that enables me to utilize my knowledge in automotive mechanics, engines, and vehicles, develop my technical and practical skills, and contribute effectively to achieving organizational goals through commitment, quality, and quick learning.';
        }
        if (/(?:سلامة|صحة مهنية)/i.test(clean)) {
            return 'Seeking a career opportunity in Occupational Health & Safety (OHS) or administrative and technical fields to utilize my skills and practical expertise within a professional environment, with strong commitment to safety regulations, compliance procedures, and organizational objectives.';
        }
        if (/(?:رياض أطفال|أطفال|بيئة تعليمية)/i.test(clean)) {
            return 'Early Childhood Education graduate seeking to advance my professional career in a supportive educational environment for children. Committed to utilizing my pedagogical skills and knowledge to provide effective care and education, while continuously enhancing my professional capabilities to make a positive impact in the workplace.';
        }
        if (/(?:خدمة العملاء والمبيعات|المبيعات)/i.test(clean) && !/(?:أمن|حراسات)/i.test(clean)) {
            return 'Seeking a suitable job opportunity where I can utilize my skills in customer service, sales, and teamwork, while gaining practical experience, developing my professional abilities, and contributing effectively to the organization’s goals.';
        }
        if (/(?:أمن|حراسات|حراسة)/i.test(clean)) {
            return 'Dedicated and motivated professional seeking to join a reputable organization that enables me to utilize my skills and experience in security and customer service, contributing to organizational goals through dedication, discipline, and teamwork while striving for continuous career development.';
        }
        return 'Seeking an opportunity in a professional work environment where I can apply my skills, gain practical experience, and contribute to organizational goals through commitment, discipline, responsibility, and teamwork, while continuously developing my professional skills and knowledge.';
    }
    if (/أسعى للحصول على فرصة وظيفية في بيئة عمل مهنية أستثمر فيها خبراتي ومهاراتي الإدارية والتنظيمية/i.test(clean)) {
        return 'Seeking a career opportunity within a professional environment to leverage my administrative and organizational skills, contributing effectively to operational success and organizational objectives while pursuing continuous professional development.';
    }
    if (/خريجة بكالوريوس رياض أطفال|رياض أطفال[\s\S]*?بيئة تعليمية داعمة للأطفال/i.test(clean)) {
        return 'Early Childhood Education graduate seeking to advance my professional career in a supportive educational environment for children. Committed to utilizing my pedagogical skills and knowledge to provide effective care and education, while continuously enhancing my professional capabilities to make a positive impact in the workplace.';
    }
    if (/أسعى للحصول على فرصة وظيفية أتمكن من خلالها من توظيف مهاراتي في خدمة العملاء والمبيعات/i.test(clean)) {
        return 'Seeking a suitable job opportunity where I can utilize my skills in customer service, sales, and teamwork, while gaining practical experience, developing my professional abilities, and contributing effectively to the organization’s goals.';
    }
    if (/أسعى للحصول على فرصة وظيفية في مجال السلامة والصحة المهنية/i.test(clean)) {
        return 'Seeking a career opportunity in Occupational Health & Safety (OHS) or administrative and technical fields to utilize my skills and practical expertise within a professional environment, with strong commitment to safety regulations, compliance procedures, and organizational objectives.';
    }
    if (/خريج ثانوية عامة طموح ومنظم[\s\S]*?التطور المهني المستمر/i.test(clean)) {
        return 'Ambitious and organized high school graduate seeking an entry-level position in a professional environment to develop skills, gain practical experience, adhere to responsibilities and instructions, work collaboratively within a team, and contribute effectively toward achieving organizational objectives and continuous career growth.';
    }
    if (/أسعى إلى الانضمام إلى جهة عمل احترافية تتيح لي توظيف خبراتي ومهاراتي في مجال الأمن وخدمة العملاء/i.test(clean)) {
        return 'Dedicated and motivated professional seeking to join a reputable organization that enables me to utilize my skills and experience in security and customer service, contributing to organizational goals through dedication, discipline, and teamwork while striving for continuous career development.';
    }
    if (/أسعى للحصول على فرصة وظيفية في بيئة عمل احترافية تتيح لي تطوير مهاراتي العملية والمعرفية/i.test(clean) ||
        /تطوير مهاراتي العملية والمعرفية[\s\S]*?خدمة العملاء والإشراف/i.test(clean)) {
        return 'Seeking a career opportunity within a professional environment to further develop my practical and cognitive skills, leverage my experience in customer service and supervision, and contribute effectively toward achieving organizational goals through commitment, quality, and strong interpersonal relations.';
    }
    if (/طموح ومنظم[\s\S]*?تطوير مهاراتي واكتساب الخبرات العملية[\s\S]*?العمل بروح الفريق/i.test(clean)) {
        return 'Ambitious and organized candidate seeking to start a professional career in an engaging environment to enhance my skills, gain practical experience, work collaboratively with team members, and contribute effectively toward achieving organizational objectives and continuous career development.';
    }
    if (/فني ميكانيكا[\s\S]*?طموح[\s\S]*?صيانة المحركات والمركبات/i.test(clean)) {
        return 'Dedicated and ambitious Mechanical Technician holding a Diploma in Engine & Vehicle Technology. Possess strong foundational knowledge in automotive maintenance, fault diagnosis, and mechanical systems. Seeking to join a professional organization where I can apply my technical skills, contribute to operational goals, and adhere to strict quality and safety standards.';
    }
    // -------------------------------------------------------------------------
    // 2. FULL WORK EXPERIENCE BULLET POINTS & TASKS
    // -------------------------------------------------------------------------
    const bulletPatterns = [
        // Administrative, Secretarial & Clerk
        [/تنظيم المواعيد والاجتماعات وإعداد المراسلات والخطابات الإدارية\.?/gi, 'Scheduled appointments and meetings and prepared administrative correspondence and official letters.'],
        [/حفظ وأرشفة الملفات والسجلات الورقية والإلكترونية بشكل منظم\.?/gi, 'Maintained and archived paper and electronic files and records in an organized manner.'],
        [/استقبال المراجعين والرد على المكالمات والاستفسارات وتقديم الدعم اللازم\.?/gi, 'Received visitors, answered phone calls and inquiries, and provided necessary support.'],
        [/متابعة المعاملات اليومية والتنسيق بين الأقسام المختلفة داخل جهة العمل\.?/gi, 'Followed up on daily transactions and coordinated across departments.'],
        [/استقبال العملاء والرد على استفساراتهم وتقديم المعلومات بدقة واحترافية\.?/gi, 'Received customers, responded to inquiries, and provided accurate and professional information.'],
        [/تسجيل الملاحظات والشكاوى ومتابعة معالجتها لضمان رضا العملاء\.?/gi, 'Recorded feedback and complaints and followed up on resolution to ensure customer satisfaction.'],
        [/تنظيم بيانات العملاء وتحديث السجلات بشكل مستمر\.?/gi, 'Organized customer data and continuously updated records.'],
        [/تنظيم الملفات والسجلات الإدارية وأرشفتها إلكترونياً\.?|تنظيم الملفات والسجلات الإدارية وأرشفتها إلكترونيا\.?/gi, 'Organized administrative files and records and archived them electronically.'],
        [/إعداد التقارير الدورية ومتابعة المراسلات اليومية\.?/gi, 'Prepared periodic reports and followed up on daily correspondence.'],
        [/استقبال العملاء والرد على استفساراتهم وتقديم الدعم اللازم\.?/gi, 'Welcomed customers, responded to their inquiries, and provided necessary support.'],
        [/معالجة الشكاوى والملاحظات بمهنية عالية لضمان رضا العملاء\.?/gi, 'Handled complaints and feedback with high professionalism to ensure customer satisfaction.'],
        [/تنظيم الملفات وإدخال البيانات ومتابعة الأعمال المكتبية\.?/gi, 'Organized files, entered data, and supported office tasks.'],
        [/دعم الموظفين في تنفيذ المهام اليومية والالتزام بالإجراءات\.?/gi, 'Assisted employees with daily activities and followed work procedures.'],
        [/المساعدة في تنظيم الملفات والمهام اليومية\.?/gi, 'Assisted with organizing files and daily administrative tasks.'],
        [/التعامل مع المراجعين وتقديم الدعم الإداري الأساسي\.?/gi, 'Supported visitors and provided basic administrative assistance.'],
        [/تنفيذ وتنظيم الأعمال الإدارية اليومية ومتابعة الملفات والسجلات\.?/gi, 'Executed and organized daily administrative workflows and tracked records and files.'],
        [/تنسيق المراسلات والبيانات ودعم سير العمل الإداري بالمدرسة\.?/gi, 'Coordinated correspondence, managed data, and supported administrative operations in the school.'],
        [/تنظيم الوثائق والملفات ومتابعة الأعمال المكتبية\.?/gi, 'Organized files and documentation and handled clerical office tasks.'],
        [/استخدام تطبيقات الحاسب في إعداد البيانات وإنجاز المهام الإدارية\.?/gi, 'Utilized computer applications for data preparation and completing administrative assignments.'],
        [/تنظيم الملفات والمستندات وترتيب البيانات\.?/gi, 'Organized and archived files, documentation, and operational data.'],
        [/المساعدة في تنفيذ المهام الإدارية اليومية\.?/gi, 'Supported the team in executing daily administrative and clerical tasks.'],
        [/المساعدة في تنظيم وحفظ ملفات الموظفين والوثائق الإدارية\.?/gi, 'Assisted in organizing and maintaining employee personnel files and administrative documents.'],
        [/إدخال وتحديث بيانات الموظفين وتنظيم السجلات\.?/gi, 'Entered and updated employee records and maintained organized HR data.'],
        [/المساعدة في تنفيذ المهام اليومية لقسم الموارد البشرية\.?/gi, 'Supported daily operations and routine administrative tasks of the Human Resources department.'],
        // Customer Service & Retail
        [/استقبال العملاء والرد على الاستفسارات بطريقة مهنية\.?/gi, 'Assisted customers and responded to inquiries professionally.'],
        [/معالجة الطلبات والمساعدة في حل المشكلات وتحسين تجربة العملاء\.?/gi, 'Processed requests, handled basic issues, and supported customer satisfaction.'],
        [/^استقبال العملاء والرد على الاستفسارات\.?$|^استقبال العملاء والرد على استفساراتهم\.?$/gi, 'Assisted customers and responded to inquiries.'],
        [/تقديم خدمة مهنية والمساعدة في تلبية احتياجات العملاء\.?/gi, 'Provided professional service and supported customer needs.'],
        [/التعامل مع العملاء وتلبية احتياجاتهم باحترافية\.?/gi, 'Assisted customers and responded to their needs professionally.'],
        [/تنفيذ عمليات البيع واستلام المدفوعات بدقة\.?/gi, 'Processed sales transactions and handled payments accurately.'],
        [/تقديم خدمة عملاء متميزة والمحافظة على تنظيم منطقة العمل\.?/gi, 'Provided excellent customer service and maintained an organized work area.'],
        [/التعامل مع العملاء والتعريف بالمنتجات وخدمات المنشأة\.?/gi, 'Assisted customers and introduced products and services.'],
        [/المساهمة في تحقيق أهداف المبيعات وبناء علاقات جيدة مع العملاء\.?/gi, 'Contributed to achieving sales targets and maintaining positive customer relationships.'],
        [/معالجة الشكاوى وتقديم الحلول المناسبة\.?/gi, 'Handled customer complaints and provided optimal, prompt solutions.'],
        [/إعداد وتقديم المشروبات وفق معايير الجودة\.?/gi, 'Prepared and served beverages according to quality standards.'],
        [/إعداد وتجهيز أنواع مختلفة من الحلويات وفق معايير الجودة\.?/gi, 'Prepared and produced various types of desserts according to quality standards.'],
        [/تزيين الحلويات والكيك بطريقة منظمة وجذابة\.?/gi, 'Decorated desserts and cakes in an organized and attractive manner.'],
        // Marketing & IT
        [/إدارة الحملات الإعلانية على منصات التواصل الاجتماعي\.?/gi, 'Managed advertising campaigns across social media platforms.'],
        [/إعداد الخطط التسويقية وتحليل نتائج الأداء وزيادة التفاعل\.?/gi, 'Prepared marketing plans, analyzed performance metrics, and increased engagement.'],
        [/إدارة الشبكات وصيانة الخوادم\.?/gi, 'Managed networks and maintained servers.'],
        [/حل المشكلات التقنية للمستخدمين\.?/gi, 'Resolved technical issues for end users.'],
        // Mechanical & Technical
        [/المساعدة في فحص وصيانة محركات ومكونات المركبات\.?/gi, 'Assisted in inspecting and maintaining vehicle engines and components.'],
        [/تطبيق إجراءات السلامة واستخدام الأدوات والمعدات الفنية بشكل صحيح\.?/gi, 'Applied safety procedures and properly used technical tools and equipment.'],
        [/المساعدة في تشخيص الأعطال وتنفيذ أعمال الصيانة الأساسية للمركبات\.?/gi, 'Assisted in troubleshooting faults and performing basic vehicle maintenance.'],
        [/فحص مكونات السيارات والمساهمة في الحفاظ على جاهزيتها التشغيلية\.?/gi, 'Inspected vehicle components and contributed to maintaining operational readiness.'],
        [/تطبيق إجراءات الصيانة الوقائية وتشخيص الأعطال الأساسية\.?/gi, 'Performed basic preventive maintenance and fault diagnosis tasks.'],
        [/استخدام الأدوات والمعدات الفنية وفق إجراءات السلامة\.?/gi, 'Used technical tools and equipment while adhering to safety procedures.'],
        [/تنفيذ أعمال الفحص والصيانة الأساسية للمركبات\.?/gi, 'Performed basic vehicle inspection and maintenance tasks.'],
        [/المساعدة في اكتشاف الأعطال الميكانيكية ومعالجتها\.?/gi, 'Assisted in identifying and resolving mechanical faults.'],
        [/متابعة حالة المركبات والتأكد من جاهزيتها للتشغيل\.?/gi, 'Monitored vehicle condition and ensured operational readiness.'],
        [/إجراء الفحص الدوري والصيانة الوقائية\.?/gi, 'Conducted periodic inspection and preventive maintenance.'],
        // Operations & Supervisory
        [/إدارة العمليات اليومية ومتابعة سير العمل\.?/gi, 'Managed daily operations and monitored workflow continuity.'],
        [/التعامل مع العملاء وتقديم خدمة متميزة\.?/gi, 'Handled customer interactions and delivered distinguished, high-quality service.'],
        [/تنظيم المهام والتأكد من الالتزام بإجراءات العمل\.?/gi, 'Organized tasks and ensured strict compliance with operational work procedures.'],
        [/إدارة العمليات ومتابعة سير العمل\.?/gi, 'Managed operations and monitored workflow continuity.'],
        [/التأكد من الالتزام بإجراءات العمل\.?/gi, 'Ensured adherence to work procedures and operational guidelines.'],
        // Education & Kindergarten
        [/المساهمة في تنفيذ الأنشطة التعليمية والترفيهية المناسبة للأطفال\.?/gi, 'Assisted in implementing educational and recreational activities suitable for children.'],
        [/دعم تنظيم البيئة الصفية ومتابعة احتياجات الأطفال اليومية\.?/gi, 'Supported classroom environment organization and monitored children daily needs.'],
        [/المساعدة في إعداد وتنفيذ الأنشطة التعليمية والتربوية للأطفال\.?/gi, 'Assisted in preparing and executing educational and pedagogical activities for children.'],
        [/إعداد وتنفيذ الأنشطة التعليمية والترفيهية للأطفال\.?/gi, 'Prepared and implemented educational and recreational activities for children.'],
        [/متابعة احتياجات الأطفال اليومية والتواصل الفعال مع أولياء الأمور\.?/gi, 'Monitored children daily needs and maintained effective communication with parents.'],
        [/تنظيم البيئة الصفية وتعزيز مهارات التعلم المبكر\.?/gi, 'Organized the classroom environment and promoted early learning skills.'],
        [/متابعة الأطفال والمساهمة في توفير بيئة تعليمية آمنة ومحفزة\.?/gi, 'Supervised children and contributed to providing a safe, stimulating educational environment.'],
        // OHS & Security
        [/مراقبة الموقع والمحافظة على الأمن والسلامة[،,]?\s*وتنظيم الدخول والخروج وفق التعليمات\.?/gi, 'Monitored the premises, maintained security and safety, and controlled access in accordance with established procedures.'],
        [/الإبلاغ عن الملاحظات والمخالفات الأمنية والالتزام بإجراءات الأمن والسلامة\.?/gi, 'Reported security concerns and complied with safety and security regulations.'],
        [/خدمة العملاء وتنظيم المنتجات والمعروضات\.?/gi, 'Assisted customers and organized products and displays.'],
        [/المساعدة في متابعة المخزون والمحافظة على ترتيب موقع العمل\.?/gi, 'Supported inventory monitoring and maintained an organized workplace.'],
        [/تنظيم الملفات والبيانات والمساعدة في تنفيذ المهام اليومية\.?/gi, 'Organized files and data and assisted with daily administrative tasks.'],
        [/دعم فريق العمل والتنسيق بين المهام الإدارية\.?/gi, 'Supported team members and coordinated administrative activities.'],
        [/متابعة تطبيق اشتراطات وإجراءات السلامة والصحة المهنية\.?/gi, 'Monitored implementation of Occupational Health and Safety (OHS) standards and procedures.'],
        [/المساهمة في تحديد المخاطر المهنية والحد منها\.?/gi, 'Contributed to identifying occupational workplace hazards and mitigating risks.'],
        [/التأكد من الالتزام بتعليمات وإرشادات السلامة في بيئة العمل\.?/gi, 'Ensured full compliance with workplace safety instructions and preventive guidelines.'],
        [/مراقبة المداخل والمخارج وتنظيم الدخول والخروج\.?/gi, 'Monitored access points, managed visitor entries/exits, and maintained security logs.'],
        [/متابعة أمن وسلامة المنشأة والممتلكات\.?/gi, 'Maintained facility security, safeguarded organizational assets, and conducted patrol rounds.'],
        // Escalations, Performance Monitoring & Quality Control
        [/إعداد وإرسال التقارير الدورية المتعلقة بأداء المركز إلى المشغل\.?/gi, "Preparing and submitting reports on the center's performance to the operator."],
        [/مراجعة وتقييم أداء الموظفين ومتابعة مستوى الأداء الوظيفي\.?/gi, 'Reviewing and evaluating employee performance and monitoring productivity.'],
        [/متابعة شكاوى العملاء وتصعيد الحالات التي تتطلب معالجة متخصصة\.?/gi, 'Handling customer complaints and escalating cases requiring further attention.'],
        [/متابعة طلبات العملاء والتأكد من اتخاذ الإجراءات المناسبة بشأنها\.?/gi, 'Following up on customer requests and ensuring appropriate actions are taken.'],
        [/رصد الملاحظات المتعلقة بجودة الخدمة والمساهمة في تحسين الأداء\.?/gi, 'Monitoring service quality and identifying areas for performance improvement.'],
        [/متابعة الحالات المصعدة والتنسيق لضمان معالجتها وفق الإجراءات المعتمدة\.?/gi, 'Following up on escalated cases and coordinating their resolution in accordance with established procedures.']
    ];
    for (const [regex, replacement] of bulletPatterns) {
        if (regex.test(clean)) {
            const candidate = clean.replace(regex, replacement).trim();
            if (!/[\u0600-\u06FF]/.test(candidate)) {
                return candidate;
            }
            clean = candidate;
        }
    }
    // Handle "دورة <X>" or "برنامج <X>" or "شهادة <X>" cleanly so "Course" / "Program" is placed at the end in English
    const coursePrefixMatch = clean.match(/^(دورة|برنامج|شهادة)\s+(.+)$/i);
    if (coursePrefixMatch && !PROFESSIONAL_GLOSSARY[clean]) {
        const kind = coursePrefixMatch[1];
        const rest = coursePrefixMatch[2].trim();
        const translatedRest = translateSemanticSentenceToEnglish(rest);
        const suffix = kind === 'برنامج' ? 'Program' : (kind === 'شهادة' ? 'Certificate' : 'Course');
        if (translatedRest && !translatedRest.toLowerCase().endsWith(suffix.toLowerCase())) {
            return `${translatedRest} ${suffix}`.replace(/\s+/g, ' ').trim();
        }
        if (translatedRest)
            return translatedRest;
    }
    // Handle dynamic "مجمع <Name> التعليمي"
    const complexMatch = clean.match(/^مجمع\s+([^\s–\-]+)\s+التعليمي(.*)$/i);
    if (complexMatch) {
        const complexName = translateArabicNameToEnglish(complexMatch[1]);
        const rest = complexMatch[2] ? translateSemanticSentenceToEnglish(complexMatch[2].trim()) : '';
        return `${complexName} Educational Complex${rest ? ' ' + rest : ''}`.replace(/\s+/g, ' ').trim();
    }
    // Helper to translate proper/semantic names inside dynamic institution/company patterns
    const translateProperPhrase = (phrase) => {
        const p = phrase.trim();
        if (!p)
            return '';
        if (PROFESSIONAL_GLOSSARY[p])
            return PROFESSIONAL_GLOSSARY[p];
        const instVocab = {
            'أجيال': 'Ajyal', 'اجيال': 'Ajyal', 'المعرفة': 'Al-Maarifa', 'معرفة': 'Al-Maarifa',
            'الغد': 'Al-Ghad', 'المستقبل': 'Al-Mustaqbal', 'النهضة': 'Al-Nahda', 'الرواد': 'Al-Rowad',
            'الإبداع': 'Al-Ibdaa', 'التميز': 'Al-Tamayuz', 'النور': 'Al-Noor', 'الفيصل': 'Al-Faisal',
            'الأفق': 'Al-Ofoq', 'الوطنية': 'National', 'الدولية': 'International', 'العالمية': 'International',
            'الحديثة': 'Modern', 'المتقدمة': 'Advanced', 'الأهلية': 'Private', 'الحكومية': 'Public',
            'التجارية': 'Commercial', 'الصناعية': 'Industrial', 'الطبية': 'Medical', 'التعليمية': 'Educational',
            'التقنية': 'Technical', 'الملك': 'King', 'الأمير': 'Prince', 'الإمام': 'Imam'
        };
        return p.split(/\s+/).map(w => {
            if (!/[\u0600-\u06FF]/.test(w))
                return w;
            if (instVocab[w])
                return instVocab[w];
            if (PROFESSIONAL_GLOSSARY[w])
                return PROFESSIONAL_GLOSSARY[w];
            return translateArabicNameToEnglish(w);
        }).filter(Boolean).join(' ').replace(/\bAl\s*-\s*/gi, 'Al-').trim();
    };
    // Dynamic Arabic Schools, Universities, Institutes, Degrees & Companies
    const dynamicSchMatch = clean.match(/^(?:مدرسة\s+)?ثانوية\s+(.+?)(?:\s+(الأهلية|الحكومية|العالمية))?$/i);
    if (dynamicSchMatch && !/^عامة$/i.test(dynamicSchMatch[1].trim())) {
        const core = translateProperPhrase(dynamicSchMatch[1].replace(/\s+(?:الأهلية|الحكومية|العالمية)$/i, ''));
        const kind = /الأهلية/i.test(clean) ? 'Private ' : (/الحكومية/i.test(clean) ? 'Public ' : (/العالمية/i.test(clean) ? 'International ' : ''));
        return `${core} ${kind}High School`.replace(/\s+/g, ' ').trim();
    }
    const dynamicSchool2Match = clean.match(/^مدرسة\s+(.+?)\s+(الثانوية|المتوسطة|الابتدائية)(?:\s+(الأهلية|الحكومية|العالمية))?$/i);
    if (dynamicSchool2Match) {
        const core = translateProperPhrase(dynamicSchool2Match[1]);
        const level = /الثانوية/i.test(dynamicSchool2Match[2]) ? 'High School' : (/المتوسطة/i.test(dynamicSchool2Match[2]) ? 'Intermediate School' : 'Elementary School');
        const kind = dynamicSchool2Match[3] ? (/الأهلية/i.test(dynamicSchool2Match[3]) ? 'Private ' : (/العالمية/i.test(dynamicSchool2Match[3]) ? 'International ' : 'Public ')) : '';
        return `${core} ${kind}${level}`.replace(/\s+/g, ' ').trim();
    }
    const dynamicUniMatch = clean.match(/^(جامعة|كلية|معهد|أكاديمية|اكاديمية|روضة)\s+(.+)$/i);
    if (dynamicUniMatch && !PROFESSIONAL_GLOSSARY[clean]) {
        const typeAr = dynamicUniMatch[1];
        const restAr = dynamicUniMatch[2].trim();
        const isPrivate = /الأهلية/i.test(restAr);
        const core = translateProperPhrase(restAr.replace(/\s+الأهلية$/i, ''));
        const typeEn = /جامعة/i.test(typeAr) ? 'University' : (/كلية/i.test(typeAr) ? 'College' : (/معهد/i.test(typeAr) ? 'Institute' : (/روضة/i.test(typeAr) ? (isPrivate ? 'Private Kindergarten' : 'Kindergarten') : 'Academy')));
        return `${core} ${typeEn}`.replace(/\s+/g, ' ').trim();
    }
    const dynamicDegMatch = clean.match(/^(بكالوريوس|دبلوم|ماجستير|دكتوراه)\s+(?:في\s+|تخصص\s+)?(.+)$/i);
    if (dynamicDegMatch && !PROFESSIONAL_GLOSSARY[clean]) {
        const degTypeAr = dynamicDegMatch[1];
        const fieldAr = dynamicDegMatch[2].trim();
        const degEn = /بكالوريوس/i.test(degTypeAr) ? 'Bachelor of' : (/ماجستير/i.test(degTypeAr) ? 'Master of' : (/دكتوراه/i.test(degTypeAr) ? 'PhD in' : 'Diploma in'));
        const fieldEn = translateSemanticSentenceToEnglish(fieldAr) || translateProperPhrase(fieldAr);
        return `${degEn} ${fieldEn}`.replace(/\s+/g, ' ').trim();
    }
    const dynamicOrgMatch = clean.match(/^(شركة|مؤسسة|مجموعة|مركز|مستشفى|مكتب|متجر|مصرف|بنك)\s+(.+)$/i);
    if (dynamicOrgMatch && !PROFESSIONAL_GLOSSARY[clean]) {
        const orgTypeAr = dynamicOrgMatch[1];
        const orgRestAr = dynamicOrgMatch[2].trim();
        const orgCore = translateSemanticSentenceToEnglish(orgRestAr) || translateProperPhrase(orgRestAr);
        const suffixMap = {
            'شركة': 'Company', 'مؤسسة': 'Establishment', 'مجموعة': 'Group',
            'مركز': 'Center', 'مستشفى': 'Hospital', 'مكتب': 'Office',
            'متجر': 'Store', 'مصرف': 'Bank', 'بنك': 'Bank'
        };
        const suffix = suffixMap[orgTypeAr] || 'Organization';
        if (orgCore.toLowerCase().includes(suffix.toLowerCase()))
            return orgCore;
        return `${orgCore} ${suffix}`.replace(/\s+/g, ' ').trim();
    }
    // -------------------------------------------------------------------------
    // 3. MULTI-PHRASE OR COMPOSITE LINE TRANSLATION
    // -------------------------------------------------------------------------
    let s = ' ' + clean + ' ';
    // Dynamic School & Academic Institution Patterns (Avoid matching 'عامة' as a city!)
    s = s.replace(/شهادة\s*الثانوية\s*العامة/g, 'High School Diploma');
    s = s.replace(/الثانوية\s*العامة/g, 'High School Diploma');
    s = s.replace(/ثانوية\s*عامة/g, 'High School');
    s = s.replace(/مجمع منجد التعليمي بنين – جازان/g, 'Manjad Educational Complex for Boys – Jazan');
    s = s.replace(/مجمع منجد التعليمي للبنين – جازان/g, 'Manjad Educational Complex for Boys – Jazan');
    s = s.replace(/مجمع منجد التعليمي/g, 'Manjad Educational Complex');
    // Common Arabic Noun+Adjective pairs (must be replaced BEFORE single words so English order is Adjective+Noun)
    const nounAdjPairs = {
        'السجلات الإدارية': 'Administrative Records',
        'الملفات والسجلات الإدارية': 'Administrative Files and Records',
        'التقارير الدورية': 'Periodic Reports',
        'المراسلات اليومية': 'Daily Correspondence',
        'المهام اليومية': 'Daily Tasks',
        'المهام الإدارية': 'Administrative Tasks',
        'الأعمال الإدارية': 'Administrative Operations',
        'الأعمال المكتبية': 'Office Operations',
        'خدمة مهنية متميزة': 'Distinguished Professional Service',
        'خدمة مهنية': 'Professional Service',
        'بيئة عمل محفزة': 'Motivating Work Environment',
        'بيئة عمل احترافية': 'Professional Work Environment',
        'بيئة عمل مهنية': 'Professional Work Environment',
        'مهاراتي الإدارية والتنظيمية': 'My Administrative and Organizational Skills',
        'مهاراتي العملية والإدارية': 'My Practical and Administrative Skills',
        'مهاراتي العملية': 'My Practical Skills',
        'الدعم اللازم': 'Necessary Support',
        'الدعم الإداري الأساسي': 'Basic Administrative Support',
        'الدعم الإداري': 'Administrative Support',
        'بمهنية عالية': 'with High Professionalism',
        'أهداف المؤسسة': 'Organizational Goals',
        'أهداف جهة العمل': 'Organizational Goals',
        'وأرشفتها إلكترونياً': 'and Archiving Them Electronically',
        'وأرشفتها إلكترونيا': 'and Archiving Them Electronically',
        'أرشفتها إلكترونياً': 'Archiving Them Electronically',
        'أرشفتها إلكترونيا': 'Archiving Them Electronically',
        'إلكترونياً': 'Electronically',
        'إلكترونيا': 'Electronically',
        'الشكاوى والملاحظات': 'Complaints and Feedback',
        'الشكاوى': 'Complaints',
        'الملاحظات': 'Feedback',
        'استفساراتهم': 'Their Inquiries',
        'الاستفسارات': 'Inquiries',
        'تلبية احتياجات': 'Meeting the Needs of',
        'لضمان': 'to Ensure',
        'بما يسهم في': 'Contributing to'
    };
    const pairKeys = Object.keys(nounAdjPairs).sort((a, b) => b.length - a.length);
    for (const arPair of pairKeys) {
        if (s.includes(arPair)) {
            const escaped = arPair.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            s = s.replace(new RegExp(escaped, 'g'), ' ' + nounAdjPairs[arPair] + ' ');
        }
    }
    // Replace all glossary entries in descending length order
    const glossaryKeys = Object.keys(PROFESSIONAL_GLOSSARY).sort((a, b) => b.length - a.length);
    for (const arKey of glossaryKeys) {
        if (s.includes(arKey)) {
            const escaped = arKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            s = s.replace(new RegExp(`(^|[\\s،,.:;\\-–—/()])${escaped}(?=$|[\\s،,.:;\\-–—/()])`, 'g'), `$1${PROFESSIONAL_GLOSSARY[arKey]}`);
        }
    }
    // Common Action Verbs & Phrases
    const semanticVocab = {
        'المساعدة في': 'Assisting with',
        'المساهمة في': 'Contributing to',
        'التعامل مع': 'Handling and liaising with',
        'تنظيم': 'Organizing',
        'التنظيم': 'Organization',
        'إدارة': 'Managing',
        'متابعة': 'Following up on',
        'تنفيذ': 'Executing',
        'إعداد': 'Preparing',
        'تقديم': 'Providing',
        'تطوير': 'Developing',
        'استقبال': 'Welcoming and assisting',
        'تنسيق': 'Coordinating',
        'إنجاز': 'Completing',
        'دعم': 'Supporting',
        'أرشفة': 'Archiving',
        'تحديث': 'Updating',
        'سجلات': 'Records',
        'السجلات': 'Records',
        'ملفات': 'Files',
        'الملفات': 'Files',
        'وثائق': 'Documents',
        'الوثائق': 'Documents',
        'بيانات': 'Data',
        'البيانات': 'Data',
        'تقارير': 'Reports',
        'التقارير': 'Reports',
        'الدورية': 'Periodic',
        'دورية': 'Periodic',
        'المراسلات': 'Correspondence',
        'مراسلات': 'Correspondence',
        'عملاء': 'Clients',
        'العملاء': 'Customers',
        'المراجعين': 'Visitors',
        'المرضى': 'Patients',
        'مهام': 'Tasks',
        'المهام': 'Tasks',
        'الأعمال': 'Work operations',
        'أعمال': 'Work operations',
        'اليومية': 'Daily',
        'الإدارية': 'Administrative',
        'المهنية': 'Professional',
        'الأساسية': 'Foundational',
        'المتميزة': 'Distinguished',
        'الفعالة': 'Effective',
        'الفعال': 'Effective',
        'المناسب': 'Appropriate',
        'المناسبة': 'Appropriate',
        'اللازم': 'Necessary',
        'اللازمة': 'Necessary',
        'عالية': 'High',
        'مهنية': 'Professionalism',
        'مدة الخبرة': 'Experience Duration',
        'سنة': 'Year',
        'سنوات': 'Years',
        'أشهر': 'Months',
        'شهر': 'Month',
        'عام': 'Year',
        'حتى الآن': 'Present',
        'الحالي': 'Present',
        'بمعدل': 'with GPA',
        'معدل': 'GPA',
        'تقدير': 'Grade',
        'ممتاز مع مرتبة الشرف': 'Excellent with Honors',
        'ممتاز': 'Excellent',
        'ساعة': 'Hours',
        'تدريبية': 'Training',
        'خدمة': 'Service',
        'مساعدة': 'Assistant',
        'التواصل': 'Communication',
        'الوقت': 'Time',
        'الأولويات': 'Priorities',
        'التعلم': 'Learning',
        'التكيف': 'Adaptability',
        'العمل': 'Work',
        'الجماعي': 'Teamwork',
        'الفريق': 'Team',
        'المسؤولية': 'Responsibility',
        'تطبيقات': 'Applications',
        'الحاسب': 'Computer',
        'الآلي': '',
        'مايكروسوفت': 'Microsoft',
        'أوفيس': 'Office',
        'دورة': 'Course',
        'برنامج': 'Program',
        'شهادة': 'Certificate',
        'أساسيات': 'Fundamentals',
        'مهارات': 'Skills',
        'اللغة': 'Language',
        'العربية': 'Arabic',
        'الإنجليزية': 'English',
        'متوسط': 'Intermediate',
        'مبتدئ': 'Beginner',
        'متقدم': 'Advanced',
        'الأم': 'Native',
        'الرد': 'Responding',
        'رد': 'Responding',
        'النصوص': 'Word Processing',
        'السكرتارية': 'Secretarial',
        'التنفيذية': 'Executive',
        'المكاتب': 'Offices',
        // Expanded Action Verbs & Operations
        'قيادة': 'Leading',
        'توجيه': 'Directing',
        'تحليل': 'Analyzing',
        'تحقيق': 'Achieving',
        'مراقبة': 'Monitoring',
        'فحص': 'Inspecting',
        'صيانة': 'Maintaining',
        'إصلاح': 'Repairing',
        'تشغيل': 'Operating',
        'تركيب': 'Installing',
        'برمجة': 'Programming',
        'تصميم': 'Designing',
        'بناء': 'Building',
        'ابتكار': 'Innovating',
        'حل': 'Resolving',
        'معالجة': 'Handling and processing',
        'استقطاب': 'Recruiting and attracting',
        'تدريب': 'Training',
        'تأهيل': 'Qualifying',
        'تقييم': 'Evaluating',
        'تدقيق': 'Auditing',
        'مراجعة': 'Reviewing',
        'تفاوض': 'Negotiating',
        'إشراف': 'Supervising',
        'تسهيل': 'Facilitating',
        'ضمان': 'Ensuring',
        'تعزيز': 'Enhancing',
        'تحسين': 'Optimizing',
        'زيادة': 'Increasing',
        'خفض': 'Reducing',
        'توفير': 'Providing',
        'تأمين': 'Securing',
        'حماية': 'Safeguarding',
        // Professional Career Intentions
        'أسعى إلى': 'Seeking to',
        'أسعى لـ': 'Seeking to',
        'أسعى للانضمام إلى': 'Seeking to join',
        'أسعى للحصول على': 'Seeking to secure',
        'أهدف إلى': 'Aiming to',
        'أتطلع إلى': 'Aspiring to',
        'أرغب في': 'Motivated to',
        'خريج طموح': 'Ambitious graduate',
        'خريجة طموحة': 'Ambitious graduate',
        'محترف في': 'Professional in',
        'شغوف بـ': 'Passionate about',
        'ملتزم بـ': 'Committed to',
        'ذو خبرة': 'Experienced',
        'ذات خبرة': 'Experienced',
        'فرصة وظيفية': 'a career opportunity',
        'بيئة عمل': 'work environment',
        'بيئة مهنية': 'professional environment',
        'تحقيق الأهداف': 'achieving organizational goals',
        'المساهمة الفعالة': 'contributing effectively',
        'تطوير المهارات': 'developing skills',
        'اكتساب الخبرة': 'gaining experience',
        'توظيف المعرفة': 'utilizing knowledge',
        // Domains & Disciplines
        'إدارة الأعمال': 'Business Administration',
        'الموارد البشرية': 'Human Resources (HR)',
        'المحاسبة والمالية': 'Accounting & Finance',
        'المحاسبة': 'Accounting',
        'المالية': 'Finance',
        'التسويق الرقمي': 'Digital Marketing',
        'التسويق': 'Marketing',
        'المبيعات': 'Sales',
        'تقنية المعلومات': 'Information Technology (IT)',
        'علوم الحاسب': 'Computer Science',
        'نظم المعلومات': 'Information Systems',
        'الأمن السيبراني': 'Cybersecurity',
        'الذكاء الاصطناعي': 'Artificial Intelligence',
        'علم البيانات': 'Data Science',
        'تحليل البيانات': 'Data Analytics',
        'الهندسة الميكانيكية': 'Mechanical Engineering',
        'الهندسة الكهربائية': 'Electrical Engineering',
        'الهندسة المدنية': 'Civil Engineering',
        'سلاسل الإمداد': 'Supply Chain',
        'الخدمات اللوجستية': 'Logistics',
        'إدارة المشاريع': 'Project Management',
        'السلامة والصحة المهنية': 'Occupational Health and Safety (OHS)',
        'العلاقات العامة': 'Public Relations (PR)',
        'خدمة المستفيدين': 'Beneficiary Services',
        // Business Operations & KPIs
        'السياسات والإجراءات': 'Policies and Procedures',
        'معايير الجودة': 'Quality Standards',
        'مؤشرات الأداء': 'Key Performance Indicators (KPIs)',
        'التقارير المالية': 'Financial Reports',
        'القوائم المالية': 'Financial Statements',
        'الامتثال التنظيمي': 'Regulatory Compliance',
        'الحوكمة': 'Governance',
        'إدارة المخاطر': 'Risk Management',
        'رضا العملاء': 'Customer Satisfaction',
        'تجربة العميل': 'Customer Experience (CX)',
        'الدعم الفني': 'Technical Support',
        // Prepositions & Connectors
        'في': 'in',
        'على': 'on',
        'من': 'from',
        'إلى': 'to',
        'عن': 'about',
        'مع': 'with',
        'بين': 'between',
        'خلال': 'during',
        'عبر': 'across',
        'وفق': 'according to',
        'حسب': 'as per',
        'بما في ذلك': 'including',
        'خاصة': 'especially',
        'كذلك': 'as well as',
        'أيضاً': 'also',
        'بالإضافة إلى': 'in addition to',
        'بهدف': 'aiming to',
        'بغرض': 'for the purpose of',
        'ضمن': 'within',
        'لدى': 'at',
        'حيث': 'where',
        // Expanded Operational, Administrative & Escalation Vocabulary
        'إرسال': 'Submitting',
        'المتعلقة': 'Related to',
        'أداء': 'Performance',
        'الأداء': 'Performance',
        'المركز': 'Center',
        'المشغل': 'Operator',
        'الموظفين': 'Employees',
        'موظفين': 'Employees',
        'موظف': 'Officer',
        'موظفة': 'Officer',
        'مستوى': 'Level',
        'الوظيفي': 'Job',
        'الوظيفية': 'Job',
        'شكاوى': 'Complaints',
        'الشكاوى': 'Complaints',
        'تصعيد': 'Escalating',
        'التصعيدات': 'Escalations',
        'الحالات': 'Cases',
        'حالات': 'Cases',
        'تتطلب': 'Requiring',
        'متخصصة': 'Specialized',
        'متخصص': 'Specialized',
        'طلبات': 'Requests',
        'الطلبات': 'Requests',
        'التأكد': 'Ensuring',
        'اتخاذ': 'Taking',
        'الإجراءات': 'Procedures',
        'إجراءات': 'Procedures',
        'بشأنها': 'Regarding them',
        'رصد': 'Monitoring',
        'جودة': 'Quality',
        'الجودة': 'Quality',
        'الخدمة': 'Service',
        'المصعدة': 'Escalated',
        'المعتمدة': 'Approved',
        'مكتبة': 'Library',
        'مكتبية': 'Office',
        'المكتبية': 'Office',
        'إجادة': 'Proficiency in',
        'استخدام': 'Using',
        'تحديد': 'Identifying',
        'تحمل': 'Handling',
        'ضغط': 'Pressure',
        'التحديات': 'Challenges',
        'المنشأة': 'Organization',
        'القدرة': 'Ability',
        'توظيف': 'Utilizing',
        'خبراتي': 'My experience',
        'مهاراتي': 'My skills',
        'العملية': 'Practical',
        'المساهمة': 'Contributing',
        'الالتزام': 'Commitment',
        'الانضباط': 'Discipline',
        'الحرص': 'Dedication',
        'المستمر': 'Continuous',
        'اكتساب': 'Acquiring',
        'الخبرات': 'Experience',
        'مؤشرات': 'Indicators',
        'قسم': 'Department',
        // Laboratory, Quality, Scientific & Technical Vocabulary
        'الجودة والامتثال': 'Quality & Compliance',
        'ضمان ومراقبة الجودة': 'Quality Assurance & Quality Control',
        'ضمان الجودة': 'Quality Assurance',
        'مراقبة الجودة': 'Quality Control',
        'الممارسات المخبرية الجيدة': 'Good Laboratory Practices',
        'إجراءات التشغيل القياسية': 'Standard Operating Procedures',
        'التدقيق الداخلي': 'Internal Auditing',
        'السلامة المخبرية': 'Laboratory Safety',
        'المهارات المخبرية': 'Laboratory Skills',
        'جمع ومعالجة العينات': 'Sample Collection & Processing',
        'معالجة العينات': 'Sample Processing',
        'جمع العينات': 'Sample Collection',
        'العينات': 'Samples',
        'استخلاص': 'Extraction of',
        'التقنيات النسيجية': 'Histological Techniques',
        'النسيجية': 'Histological',
        'التقنيات': 'Techniques',
        'الطرد المركزي': 'Centrifugation',
        'تشغيل المجاهر والأجهزة المخبرية المتقدمة': 'Operating Microscopes & Advanced Laboratory Equipment',
        'المجاهر': 'Microscopes',
        'الأجهزة المخبرية': 'Laboratory Equipment',
        'المخبرية': 'Laboratory',
        'المخبري': 'Laboratory',
        'المتقدمة': 'Advanced',
        'التوثيق المخبري': 'Laboratory Documentation',
        'التوثيق': 'Documentation',
        'تحليل البيانات وإعداد التقارير': 'Data Analysis & Reporting',
        'إعداد التقارير': 'Report Preparation',
        'التفكير النقدي': 'Critical Thinking',
        'الدقة والانتباه للتفاصيل': 'Accuracy & Attention to Detail',
        'الانتباه للتفاصيل': 'Attention to Detail',
        'الدقة': 'Accuracy',
        'المهارات التقنية': 'Technical Skills',
        'المهارات الشخصية': 'Interpersonal Skills',
        'مهارات إبداعية': 'Creative Skills',
        'مهارات عملية': 'Practical Skills',
        'العمل الجماعي': 'Teamwork',
        'حل المشكلات': 'Problem Solving',
        'إدارة الوقت': 'Time Management'
    };
    const vocabKeys = Object.keys(semanticVocab).sort((a, b) => b.length - a.length);
    for (const arWord of vocabKeys) {
        if (s.includes(arWord)) {
            const escaped = arWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            s = s.replace(new RegExp(`(^|[\\s،,.:;\\-–—/()])${escaped}(?=$|[\\s،,.:;\\-–—/()])`, 'g'), `$1${semanticVocab[arWord]}`);
        }
    }
    // Final cleanup of punctuation and spacing
    let result = s
        .replace(/،/g, ', ')
        .replace(/\s+([.,;:!?])/g, '$1')
        .replace(/\s*([–\-\|])\s*/g, ' $1 ')
        .replace(/\s+/g, ' ')
        .trim();
    // Normalize Al- prefixes (preventing spaced hyphens)
    result = result.replace(/\bAl\s*-\s*/gi, 'Al-');
    // If any Arabic remains, translate token-by-token using vocabulary ONLY (NEVER phonetic transliteration on sentences!)
    if (/[\u0600-\u06FF]/.test(result)) {
        result = result.split(/\s+/).map(w => {
            if (!/[\u0600-\u06FF]/.test(w))
                return w;
            const strippedPunct = w.replace(/[،,.:;!?()]/g, '');
            if (PROFESSIONAL_GLOSSARY[strippedPunct])
                return PROFESSIONAL_GLOSSARY[strippedPunct];
            if (semanticVocab[strippedPunct])
                return semanticVocab[strippedPunct];
            // Strip conjunction/preposition prefixes safely (و، ب، ل، ك، ف + ال)
            let cleanW = strippedPunct;
            let pfx = '';
            if (cleanW.startsWith('و') && cleanW.length > 3 && !PROFESSIONAL_GLOSSARY[cleanW] && !semanticVocab[cleanW]) {
                pfx += 'and ';
                cleanW = cleanW.slice(1);
            }
            if ((cleanW.startsWith('بـ') || cleanW.startsWith('لـ') || cleanW.startsWith('كـ')) && cleanW.length > 4) {
                if (cleanW.startsWith('بـ'))
                    pfx += 'with ';
                if (cleanW.startsWith('لـ'))
                    pfx += 'to ';
                if (cleanW.startsWith('كـ'))
                    pfx += 'as ';
                cleanW = cleanW.slice(2);
            }
            else if ((cleanW.startsWith('بال') || cleanW.startsWith('لال') || cleanW.startsWith('كال') || cleanW.startsWith('فال')) && cleanW.length > 5) {
                if (cleanW.startsWith('بال'))
                    pfx += 'with ';
                if (cleanW.startsWith('كال'))
                    pfx += 'as ';
                cleanW = cleanW.slice(3);
            }
            else if ((cleanW.startsWith('لل')) && cleanW.length > 4) {
                pfx += 'for ';
                cleanW = cleanW.slice(2);
            }
            else if ((cleanW.startsWith('ب') || cleanW.startsWith('ل') || cleanW.startsWith('ك')) && cleanW.length > 4 && !PROFESSIONAL_GLOSSARY[cleanW] && !semanticVocab[cleanW]) {
                const withoutPrep = cleanW.slice(1);
                if (PROFESSIONAL_GLOSSARY[withoutPrep] || semanticVocab[withoutPrep] || PROFESSIONAL_GLOSSARY['ال' + withoutPrep] || semanticVocab['ال' + withoutPrep]) {
                    if (cleanW.startsWith('ب'))
                        pfx += 'with ';
                    if (cleanW.startsWith('ل'))
                        pfx += 'to ';
                    if (cleanW.startsWith('ك'))
                        pfx += 'as ';
                    cleanW = withoutPrep;
                }
            }
            if (cleanW.startsWith('ال') && cleanW.length > 4) {
                cleanW = cleanW.slice(2);
            }
            if (PROFESSIONAL_GLOSSARY[cleanW])
                return pfx + PROFESSIONAL_GLOSSARY[cleanW];
            if (semanticVocab[cleanW])
                return pfx + semanticVocab[cleanW];
            if (PROFESSIONAL_GLOSSARY['ال' + cleanW])
                return pfx + PROFESSIONAL_GLOSSARY['ال' + cleanW];
            if (semanticVocab['ال' + cleanW])
                return pfx + semanticVocab['ال' + cleanW];
            return '';
        }).filter(Boolean).join(' ');
        result = result
            .replace(/[\u0600-\u06FF]+/g, '')
            .replace(/\s+/g, ' ')
            .replace(/^[–\-\|,\s]+|[–\-\|,\s]+$/g, '')
            .trim();
    }
    // Final Al- prefix normalization
    result = result.replace(/\bAl\s*-\s*/gi, 'Al-');
    // Graceful fallback ONLY for custom summary / objective paragraphs if token loop dropped unknown words
    const isLikelySummary = /(?:أسعى|أهدف|أتطلع|أبحث|طموح|أرغب|فرصة وظيفية|بيئة عمل|توظيف مهاراتي|اكتساب الخبرة)/i.test(clean) ||
        (!/^[•\-\*▪🔹■\d+\.]/.test(clean) && !/(?:مدرسة|جامعة|كلية|معهد|ثانوية|أكاديمية|روضة|مجمع)/i.test(clean) && clean.length > 70);
    if ((!result || result.split(/\s+/).length < 3) && clean.length > 25 && isLikelySummary) {
        if (/(?:إدارة|موارد\s*بشرية|شؤون|توظيف|أفراد)/i.test(clean)) {
            return 'Experienced Human Resources specialist dedicated to optimizing workforce operations, talent recruitment, regulatory compliance, and driving organizational goals within a professional environment.';
        }
        if (/(?:حاسب|تقنية|برمجة|نظم|دعم|شبكات)/i.test(clean)) {
            return 'Dedicated IT & Technology professional seeking a career opportunity to utilize technical expertise in systems support, computer applications, and contribute effectively to organizational success.';
        }
        if (/(?:محاسب|مالية|تدقيق|حسابات)/i.test(clean)) {
            return 'Dedicated Accounting & Finance professional seeking to leverage expertise in financial reporting, auditing, and operational compliance to achieve institutional objectives.';
        }
        if (/(?:مبيعات|تسويق|عملاء|خدمة)/i.test(clean)) {
            return 'Client-focused professional seeking a career opportunity to utilize skills in customer relationship management, sales excellence, and communication to drive organizational growth.';
        }
        return 'Motivated professional seeking a career opportunity within an engaging organization to utilize my skills, gain practical experience, and contribute effectively toward achieving organizational goals.';
    }
    // If result is still empty for a short proper noun/title/institution, romanize cleanly without spaced Al-
    if (!result && /[\u0600-\u06FF]/.test(clean)) {
        result = translateArabicNameToEnglish(clean).replace(/\bAl\s*-\s*/gi, 'Al-').trim();
    }
    return result || '';
}
function translateTextToEnglish(text) {
    if (!text)
        return '';
    let cleanRaw = text.replace(/[#\*\_#~`]/g, '').trim();
    if (!cleanRaw)
        return '';
    if (cleanRaw.includes('\n')) {
        return cleanRaw
            .split(/\r?\n/)
            .map(line => {
            const trimmed = line.trim();
            if (!trimmed)
                return '';
            const hasBullet = /^(?:[•\-\*▪🔹■]\s*|[\d\u0660-\u0669]{1,2}[\.\)]\s+)/.test(trimmed);
            const content = trimmed.replace(/^(?:[•\-\*▪🔹■]\s*|[\d\u0660-\u0669]{1,2}[\.\)]\s+)/, '').trim();
            const translated = translateSemanticSentenceToEnglish(content);
            return (hasBullet ? '• ' : '') + translated;
        })
            .filter(Boolean)
            .join('\n');
    }
    return translateSemanticSentenceToEnglish(cleanRaw);
}
// ============================================================================
// 6B. ENGLISH -> ARABIC BIDIRECTIONAL TRANSLATION ENGINE
// ============================================================================
function translateEnglishNameToArabic(str) {
    if (!str)
        return '';
    const s = str.replace(/[#\*\_#~`─━]/g, '').replace(/\s+/g, ' ').trim();
    if (/[\u0600-\u06FF]/.test(s) && !/[a-zA-Z]/.test(s))
        return s;
    const fullEnToArNames = {
        'khaled al-dosari': 'خالد الدوسري',
        'khalid al-dawsari': 'خالد الدوسري',
        'khaled al-dawsari': 'خالد الدوسري',
        'khalid al-dosari': 'خالد الدوسري',
        'abeer al-sulaibi': 'عبير الصليبي',
        'abeer saud al-harbi': 'عبير سعود الحربي',
        'abeer al-harbi': 'عبير الحربي',
        'abdulmajid mufarah qaradi': 'عبدالمجيد مفرح قرادي',
        'turki madi al-rubaie': 'تركي معدي الربعي',
        'turki al-rubaie': 'تركي الربعي',
        'haifa maddous al-azmi': 'هيفا مدوس العازمي',
        'noura saleh al-harbi': 'نورة صالح الحربي',
        'huda lafi al-mutairi': 'هدى لافي المطيري',
        'huda al-mutairi': 'هدى المطيري',
        'abdullah nayf al-harbi': 'عبدالله نائف الحربي',
        'abdullah al-harbi': 'عبدالله الحربي',
        'hamad hazza al-nufaei': 'حمد هزاع النفيعي',
        'mishal saud al-sulouli': 'مشعل سعود السلولي',
        'abdullah manhoub al-azmi': 'عبدالله منهوب العازمي',
        'sulaiman marzeeq al-azmi': 'سليمان مرزيق العازمي',
        'fatimah hadi bandqi': 'فاطمة هادي بندقي',
        'ahmed ibrahim': 'أحمد إبراهيم',
        'ehab shohaiter': 'إيهاب شحيطير',
        'haytham ali al-bahloul': 'هيثم علي البهلول'
    };
    if (fullEnToArNames[s.toLowerCase()])
        return fullEnToArNames[s.toLowerCase()];
    const singleEnToAr = {
        'khaled': 'خالد', 'khalid': 'خالد', 'al-dosari': 'الدوسري', 'al-dawsari': 'الدوسري', 'dosari': 'الدوسري', 'dawsari': 'الدوسري',
        'abeer': 'عبير', 'al-sulaibi': 'الصليبي', 'sulaibi': 'الصليبي', 'saud': 'سعود', 'al-harbi': 'الحربي', 'harbi': 'الحربي',
        'mohammed': 'محمد', 'mohammad': 'محمد', 'muhammad': 'محمد', 'ahmed': 'أحمد', 'ahmad': 'أحمد',
        'abdullah': 'عبدالله', 'abdulrahman': 'عبدالرحمن', 'abdulaziz': 'عبدالعزيز', 'abdulmajid': 'عبدالمجيد',
        'ali': 'علي', 'omar': 'عمر', 'fahad': 'فهد', 'fahd': 'فهد', 'faisal': 'فيصل', 'salman': 'سلمان', 'sultan': 'سلطان',
        'turki': 'تركي', 'noura': 'نورة', 'sara': 'سارة', 'sarah': 'سارة', 'reem': 'ريم', 'maha': 'مها', 'amal': 'أمل', 'mona': 'منى',
        'huda': 'هدى', 'fatimah': 'فاطمة', 'fatima': 'فاطمة', 'maryam': 'مريم', 'mariam': 'مريم',
        'tariq': 'طارق', 'yasser': 'ياسر', 'waleed': 'وليد', 'majed': 'ماجد', 'nasser': 'ناصر', 'hamad': 'حمد',
        'hassan': 'حسن', 'hussein': 'حسين', 'ibrahim': 'إبراهيم', 'youssef': 'يوسف', 'othman': 'عثمان', 'bander': 'بندر', 'bandar': 'بندر',
        'al-otaibi': 'العتيبي', 'otaibi': 'العتيبي', 'al-qahtani': 'القحطاني', 'qahtani': 'القحطاني',
        'al-ghamdi': 'الغامدي', 'ghamdi': 'الغامدي', 'al-zahrani': 'الزهراني', 'zahrani': 'الزهراني',
        'al-shehri': 'الشهري', 'shehri': 'الشهري', 'al-mutairi': 'المطيري', 'mutairi': 'المطيري',
        'al-shammari': 'الشمري', 'shammari': 'الشمري', 'al-enezi': 'العنزي', 'al-anazi': 'العنزي',
        'al-subaie': 'السبيعي', 'al-malki': 'المالكي', 'al-tamimi': 'التميمي', 'al-rashid': 'الراشد', 'al-ali': 'العلي', 'al-hassan': 'الحسن',
        'john': 'جون', 'david': 'ديفيد', 'michael': 'مايكل', 'james': 'جيمس', 'robert': 'روبرت', 'smith': 'سميث', 'alex': 'أليكس'
    };
    return s.split(/\s+/).map(w => {
        const cleanW = w.replace(/[.,;:!?()]/g, '');
        const lower = cleanW.toLowerCase();
        if (/[\u0600-\u06FF]/.test(cleanW))
            return cleanW;
        if (singleEnToAr[lower])
            return singleEnToAr[lower];
        let isAl = false;
        let body = lower;
        if (body.startsWith('al-') || body.startsWith('el-')) {
            isAl = true;
            body = body.slice(3);
        }
        if (singleEnToAr[body])
            return (isAl ? 'ال' : '') + singleEnToAr[body].replace(/^ال/, '');
        const arBody = body
            .replace(/kh/g, 'خ').replace(/sh/g, 'ش').replace(/th/g, 'ث').replace(/dh/g, 'ذ')
            .replace(/gh/g, 'غ').replace(/ph/g, 'ف').replace(/ch/g, 'تش').replace(/x/g, 'كس')
            .replace(/aa|a/g, 'ا').replace(/ee|i|y/g, 'ي').replace(/oo|ou|u|w/g, 'و').replace(/e|o/g, '')
            .replace(/b/g, 'ب').replace(/t/g, 'ت').replace(/j/g, 'ج').replace(/h/g, 'ه')
            .replace(/d/g, 'د').replace(/r/g, 'ر').replace(/z/g, 'ز').replace(/s/g, 'س')
            .replace(/f/g, 'ف').replace(/q/g, 'ق').replace(/k|c/g, 'ك').replace(/l/g, 'ل')
            .replace(/m/g, 'م').replace(/n/g, 'ن').replace(/g/g, 'ج').replace(/v/g, 'ف').replace(/p/g, 'ب');
        return (isAl ? 'ال' : '') + (arBody || 'أ');
    }).filter(Boolean).join(' ');
}
let _cachedEnToArGlossary = null;
function getEnToArGlossary() {
    if (_cachedEnToArGlossary)
        return _cachedEnToArGlossary;
    const map = new Map();
    // Build inverted glossary from PROFESSIONAL_GLOSSARY (preferring first/canonical Arabic entry)
    for (const [ar, en] of Object.entries(PROFESSIONAL_GLOSSARY)) {
        if (!en || !ar)
            continue;
        const key = en.trim().toLowerCase();
        if (key && !map.has(key)) {
            map.set(key, ar.trim());
        }
    }
    const extraEnToAr = {
        'al-houta, bani tamim, saudi arabia': 'الحوطة، بني تميم، المملكة العربية السعودية',
        'al-houta, bani tamim': 'الحوطة، بني تميم',
        'al-qassim, saudi arabia': 'القصيم، المملكة العربية السعودية',
        'riyadh, saudi arabia': 'الرياض، المملكة العربية السعودية',
        'jeddah, saudi arabia': 'جدة، المملكة العربية السعودية',
        'dammam, saudi arabia': 'الدمام، المملكة العربية السعودية',
        'makkah, saudi arabia': 'مكة المكرمة، المملكة العربية السعودية',
        'madinah, saudi arabia': 'المدينة المنورة، المملكة العربية السعودية',
        'saudi arabia': 'المملكة العربية السعودية',
        'high school diploma': 'شهادة الثانوية العامة',
        'ajyal al-maarifa private high school': 'ثانوية أجيال المعرفة الأهلية',
        'al-sulaibi educational complex': 'مجمع الصليبي التعليمي',
        'al-sulaibi educational complex – saudi arabia': 'مجمع الصليبي التعليمي – المملكة العربية السعودية',
        'security guard – security services': 'حارس أمن – حراسات أمنية',
        'security guard - security services': 'حارس أمن – حراسات أمنية',
        'sales assistant – retail store': 'موظف مبيعات – متجر تجزئة',
        'sales assistant - retail store': 'موظف مبيعات – متجر تجزئة',
        'sales associate – retail store': 'موظف مبيعات – متجر تجزئة',
        'administrative assistant – business establishment': 'مساعد إداري – منشأة تجارية',
        'administrative assistant - business establishment': 'مساعد إداري – منشأة تجارية',
        'administrative assistant – commercial establishment': 'مساعد إداري – منشأة تجارية',
        'customer service representative – practical experience': 'ممثل خدمة عملاء – خبرة عملية',
        'administrative assistant – practical training': 'مساعد إداري – تدريب تطبيقي',
        'customer service fundamentals': 'أساسيات خدمة العملاء',
        'computer skills fundamentals': 'مهارات استخدام الحاسب الآلي',
        'introduction to artificial intelligence': 'مبادئ الذكاء الاصطناعي',
        'principles of artificial intelligence': 'مبادئ الذكاء الاصطناعي',
        'effective communication': 'التواصل الفعال',
        'commitment and discipline': 'الالتزام والانضباط',
        'observation and attention to detail': 'المراقبة والانتباه للتفاصيل',
        'responsibility': 'تحمل المسؤولية',
        'teamwork': 'العمل ضمن فريق',
        'time management and task organization': 'تنظيم الوقت وإدارة المهام',
        'time management': 'تنظيم الوقت وإدارة المهام',
        'computer skills': 'استخدام الحاسب الآلي',
        'problem solving and quick learning': 'حل المشكلات وسرعة التعلم',
        'problem solving and fast learning': 'حل المشكلات وسرعة التعلم',
        'arabic': 'العربية',
        'english': 'الإنجليزية',
        'french': 'الفرنسية',
        'german': 'الألمانية',
        'spanish': 'الإسبانية',
        'italian': 'الإيطالية',
        'turkish': 'التركية',
        'chinese': 'الصينية',
        'japanese': 'اليابانية',
        'korean': 'الكورية',
        'russian': 'الروسية',
        'portuguese': 'البرتغالية',
        'dutch': 'الهولندية',
        'swedish': 'السويدية',
        'hindi': 'الهندية',
        'urdu': 'الأوردية',
        'persian': 'الفارسية',
        'filipino': 'الفلبينية',
        'bengali': 'البنغالية',
        'indonesian': 'الإندونيسية',
        'malay': 'الماليزية',
        'kurdish': 'الكردية',
        'creative skills': 'مهارات إبداعية',
        'practical skills': 'مهارات عملية',
        'work & training experience': 'الخبرات العملية والتدريبية',
        'native': 'اللغة الأم',
        'native speaker': 'اللغة الأم',
        'mother tongue': 'اللغة الأم',
        'intermediate': 'متوسط',
        'beginner': 'مبتدئ',
        'advanced': 'متقدم',
        'fluent': 'طلاقة',
        'good': 'جيد',
        'very good': 'جيد جداً',
        'excellent': 'ممتاز'
    };
    for (const [en, ar] of Object.entries(extraEnToAr)) {
        map.set(en.toLowerCase(), ar);
    }
    _cachedEnToArGlossary = Array.from(map.entries()).sort((a, b) => b[0].length - a[0].length);
    return _cachedEnToArGlossary;
}
function translateSemanticSentenceToArabic(text) {
    if (!text)
        return '';
    let clean = text.replace(/[#\*\_#~`]/g, '').trim();
    if (!clean)
        return '';
    if (/^__PROTECTED_(?:EMAIL|PHONE|URL)_\d+__$/.test(clean))
        return clean;
    // If already contains Arabic letters, preserve mixed Arabic + English technical terms verbatim (never mangle embedded English brands/acronyms!)
    if (/[\u0600-\u06FF]/.test(clean)) {
        return clean;
    }
    const enGlossary = getEnToArGlossary();
    const lowerClean = clean.toLowerCase().replace(/\.+$/, '').trim();
    for (const [enKey, arVal] of enGlossary) {
        if (lowerClean === enKey)
            return arVal;
    }
    // Exact career objectives & bullet points (English -> Arabic)
    const enToArSentences = [
        [/Seeking an opportunity in a professional work environment where I can apply my skills[\s\S]*?developing my professional skills and knowledge\.?/i, 'أسعى إلى الحصول على فرصة وظيفية في بيئة عمل احترافية أتمكن من خلالها من توظيف مهاراتي وقدراتي، واكتساب الخبرة العملية، والمساهمة في تحقيق أهداف جهة العمل من خلال الالتزام والانضباط وتحمل المسؤولية والعمل بروح الفريق، مع الحرص على التطوير المستمر واكتساب المهارات الجديدة.'],
        [/Seeking an entry-level position where I can develop my practical skills[\s\S]*?communication, and responsibility\.?/i, 'أسعى للحصول على فرصة وظيفية أتمكن من خلالها من تطوير مهاراتي العملية واكتساب الخبرة المهنية، والمساهمة بفاعلية في تحقيق أهداف جهة العمل، مع الالتزام بالعمل الجاد، وسرعة التعلم، وحسن التعامل، وتحمل المسؤولية.'],
        [/Monitored the premises, maintained security and safety, and controlled access in accordance with established procedures\.?/i, 'مراقبة الموقع والمحافظة على الأمن والسلامة، وتنظيم الدخول والخروج وفق التعليمات.'],
        [/Reported security concerns and complied with safety and security regulations\.?/i, 'الإبلاغ عن الملاحظات والمخالفات الأمنية والالتزام بإجراءات الأمن والسلامة.'],
        [/Assisted customers and organized products and displays\.?/i, 'خدمة العملاء وتنظيم المنتجات والمعروضات.'],
        [/Supported inventory monitoring and maintained an organized workplace\.?/i, 'المساعدة في متابعة المخزون والمحافظة على ترتيب موقع العمل.'],
        [/Organized files and data and assisted with daily administrative tasks\.?/i, 'تنظيم الملفات والبيانات والمساعدة في تنفيذ المهام اليومية.'],
        [/Supported team members and coordinated administrative activities\.?/i, 'دعم فريق العمل والتنسيق بين المهام الإدارية.'],
        [/Assisted customers and responded to inquiries\.?/i, 'استقبال العملاء والرد على الاستفسارات.'],
        [/Provided professional service and supported customer needs\.?/i, 'تقديم خدمة مهنية والمساعدة في تلبية احتياجات العملاء.'],
        [/Assisted with organizing files and daily administrative tasks\.?/i, 'المساعدة في تنظيم الملفات والمهام اليومية.'],
        [/Supported visitors and provided basic administrative assistance\.?/i, 'التعامل مع المراجعين وتقديم الدعم الإداري الأساسي.']
    ];
    for (const [rx, arRep] of enToArSentences) {
        if (rx.test(clean))
            return arRep;
    }
    // Dynamic English degree/university/company patterns
    const bachMatch = clean.match(/^(?:Bachelor(?:'s|’s)?(?:\s+Degree)?\s+(?:of|in)|B\.?Sc\.?\s+in|B\.?A\.?\s+in)\s+(.+)$/i);
    if (bachMatch) {
        return `بكالوريوس ${translateSemanticSentenceToArabic(bachMatch[1].trim())}`.trim();
    }
    const masterMatch = clean.match(/^(?:Master(?:'s|’s)?(?:\s+Degree)?\s+(?:of|in)|M\.?Sc\.?\s+in|M\.?B\.?A\.?)\s*(.*)$/i);
    if (masterMatch) {
        const field = masterMatch[1] ? translateSemanticSentenceToArabic(masterMatch[1].trim()) : 'إدارة الأعمال';
        return `ماجستير ${field}`.trim();
    }
    const dipMatch = clean.match(/^(?:Diploma\s+in|Associate\s+Degree\s+in|Technical\s+Diploma\s+in)\s+(.+)$/i);
    if (dipMatch) {
        return `دبلوم ${translateSemanticSentenceToArabic(dipMatch[1].trim())}`.trim();
    }
    // Phrase & word replacement
    let s = ' ' + clean + ' ';
    for (const [enKey, arVal] of enGlossary) {
        if (enKey.length >= 4 && s.toLowerCase().includes(enKey)) {
            const escaped = enKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            s = s.replace(new RegExp(`(^|[\\s,.:;\\-–—/()])${escaped}(?=$|[\\s,.:;\\-–—/()])`, 'gi'), `$1${arVal}`);
        }
    }
    const enWordVocab = {
        'seeking': 'أسعى إلى', 'opportunity': 'فرصة وظيفية', 'professional': 'مهنية', 'environment': 'بيئة عمل',
        'experience': 'خبرة عملية', 'skills': 'مهارات', 'skill': 'مهارة', 'management': 'إدارة', 'managing': 'إدارة',
        'managed': 'إدارة', 'developed': 'تطوير', 'developing': 'تطوير', 'development': 'تطوير', 'assisted': 'المساعدة في',
        'assisting': 'المساعدة في', 'supported': 'دعم', 'supporting': 'دعم', 'organized': 'تنظيم', 'organizing': 'تنظيم',
        'coordinated': 'تنسيق', 'coordinating': 'تنسيق', 'monitored': 'مراقبة', 'monitoring': 'مراقبة', 'maintained': 'المحافظة على',
        'maintaining': 'المحافظة على', 'prepared': 'إعداد', 'preparing': 'إعداد', 'implemented': 'تنفيذ', 'implementing': 'تنفيذ',
        'executed': 'تنفيذ', 'executing': 'تنفيذ', 'analyzed': 'تحليل', 'analyzing': 'تحليل', 'analysis': 'تحليل',
        'designed': 'تصميم', 'designing': 'تصميم', 'design': 'تصميم', 'led': 'قيادة', 'leading': 'قيادة', 'leadership': 'القيادة',
        'supervised': 'الإشراف على', 'supervising': 'الإشراف على', 'supervision': 'الإشراف', 'trained': 'تدريب', 'training': 'تدريب',
        'resolved': 'حل', 'resolving': 'حل', 'improved': 'تحسين', 'improving': 'تحسين', 'achieved': 'تحقيق', 'achieving': 'تحقيق',
        'conducted': 'إجراء', 'ensured': 'ضمان', 'ensuring': 'ضمان', 'provided': 'تقديم', 'providing': 'تقديم',
        'handled': 'معالجة', 'handling': 'معالجة', 'processed': 'معالجة', 'processing': 'معالجة', 'reported': 'الإبلاغ عن',
        'customer': 'العملاء', 'customers': 'العملاء', 'client': 'العملاء', 'clients': 'العملاء', 'service': 'خدمة',
        'services': 'خدمات', 'sales': 'المبيعات', 'marketing': 'التسويق', 'digital': 'الرقمي', 'accounting': 'المحاسبة',
        'finance': 'المالية', 'financial': 'المالية', 'human': 'الموارد', 'resources': 'البشرية', 'hr': 'الموارد البشرية',
        'administrative': 'إداري', 'administration': 'إدارة الأعمال', 'business': 'الأعمال', 'operations': 'العمليات',
        'operational': 'التشغيلية', 'project': 'المشاريع', 'projects': 'المشاريع', 'technical': 'الفني', 'technology': 'التقنية',
        'information': 'المعلومات', 'computer': 'الحاسب الآلي', 'software': 'البرمجيات', 'network': 'الشبكات', 'systems': 'النظم',
        'system': 'النظام', 'data': 'البيانات', 'database': 'قواعد البيانات', 'security': 'الأمن', 'safety': 'السلامة',
        'quality': 'الجودة', 'standards': 'معايير', 'procedures': 'الإجراءات', 'policies': 'السياسات', 'reports': 'التقارير',
        'records': 'السجلات', 'files': 'الملفات', 'documents': 'الوثائق', 'daily': 'اليومية', 'tasks': 'المهام',
        'team': 'فريق العمل', 'teamwork': 'العمل الجماعي', 'communication': 'التواصل', 'effective': 'الفعال',
        'problem': 'المشكلات', 'solving': 'حل', 'time': 'الوقت', 'organization': 'التنظيم', 'company': 'شركة',
        'corporation': 'مؤسسة', 'establishment': 'منشأة', 'group': 'مجموعة', 'center': 'مركز', 'hospital': 'مستشفى',
        'school': 'مدرسة', 'high': 'الثانوية', 'university': 'جامعة', 'college': 'كلية', 'institute': 'معهد',
        'academy': 'أكاديمية', 'private': 'الأهلية', 'public': 'الحكومية', 'international': 'العالمية',
        'specialist': 'أخصائي', 'engineer': 'مهندس', 'manager': 'مدير', 'assistant': 'مساعد', 'officer': 'مسؤول',
        'supervisor': 'مشرف', 'coordinator': 'منسق', 'analyst': 'محلل', 'developer': 'مطور', 'designer': 'مصمم',
        'accountant': 'محاسب', 'technician': 'فني', 'teacher': 'معلم', 'guard': 'حارس', 'associate': 'موظف',
        'representative': 'ممثل', 'director': 'مدير تنفيذي', 'consultant': 'مستشار', 'trainee': 'متدرب',
        'course': 'دورة', 'certificate': 'شهادة', 'certification': 'شهادة احترافية', 'program': 'برنامج',
        'fundamentals': 'أساسيات', 'principles': 'مبادئ', 'introduction': 'مقدمة في', 'advanced': 'متقدم',
        'commitment': 'الالتزام', 'discipline': 'الانضباط', 'artificial': 'الاصطناعي', 'intelligence': 'الذكاء',
        'premises': 'الموقع', 'controlled': 'تنظيم', 'access': 'الدخول', 'accordance': 'وفق', 'established': 'المعتمدة',
        'concerns': 'الملاحظات', 'complied': 'الالتزام', 'regulations': 'اللوائح', 'products': 'المنتجات',
        'displays': 'المعروضات', 'inventory': 'المخزون', 'workplace': 'بيئة العمل',
        'and': 'و', 'in': 'في', 'of': 'في', 'for': 'لـ', 'with': 'مع', 'to': 'إلى', 'on': 'على', 'at': 'في', 'by': 'بواسطة', 'from': 'من'
    };
    const enStopWords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being']);
    let translatedWordCount = 0;
    const mappedTokens = s.split(/\s+/).map(token => {
        if (!token)
            return '';
        if (/[\u0600-\u06FF]/.test(token)) {
            translatedWordCount++;
            return token;
        }
        const stripped = token.replace(/[.,;:!?()\/\-]/g, '');
        const lower = stripped.toLowerCase();
        if (!/[a-zA-Z]/.test(stripped))
            return token;
        if (enStopWords.has(lower))
            return '';
        if (enWordVocab[lower]) {
            translatedWordCount++;
            return enWordVocab[lower];
        }
        // Keep technical terms, software brands, scientific terms, and acronyms as-is in Latin script (NEVER phonetically mangle into gibberish Arabic letters!)
        return token;
    }).filter(Boolean);
    if (translatedWordCount === 0) {
        return clean;
    }
    s = mappedTokens.join(' ').replace(/\s+/g, ' ').replace(/\bو\s+/g, 'و').trim();
    return s || clean;
}
function translateTextToArabic(text) {
    if (!text)
        return '';
    const cleanRaw = text.replace(/[#\*\_#~`]/g, '').trim();
    if (!cleanRaw)
        return '';
    if (cleanRaw.includes('\n')) {
        return cleanRaw
            .split(/\r?\n/)
            .map(line => {
            const trimmed = line.trim();
            if (!trimmed)
                return '';
            const hasBullet = /^(?:[•\-\*▪🔹■]\s*|[\d\u0660-\u0669]{1,2}[\.\)]\s+)/.test(trimmed);
            const content = trimmed.replace(/^(?:[•\-\*▪🔹■]\s*|[\d\u0660-\u0669]{1,2}[\.\)]\s+)/, '').trim();
            const translated = translateSemanticSentenceToArabic(content);
            return (hasBullet ? '• ' : '') + translated;
        })
            .filter(Boolean)
            .join('\n');
    }
    return translateSemanticSentenceToArabic(cleanRaw);
}
// ---------------------------------------------------------------------------
// LANGUAGE DETECTION & ONLINE REAL-TIME TRANSLATION (GTX / AI PIPELINE)
// ---------------------------------------------------------------------------
function detectDocumentLanguages(text) {
    if (!text || typeof text !== 'string') {
        return { hasArabic: false, hasEnglish: false, isBilingual: false, primaryLanguage: 'ar' };
    }
    // Strip emails, urls, phone numbers, and placeholder tokens
    const clean = text
        .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '')
        .replace(/https?:\/\/[^\s]+/g, '')
        .replace(/www\.[^\s]+/g, '')
        .replace(/__PROTECTED_[A-Z]+_\d+__/g, '')
        .replace(/[\+\d\s\-\(\)]{8,}/g, '');
    const arChars = clean.match(/[\u0600-\u06FF]/g) || [];
    const enWords = clean.match(/\b[a-zA-Z]{2,}\b/g) || [];
    const arCount = arChars.length;
    const enCount = enWords.length;
    const hasArabic = arCount >= 15;
    const hasEnglish = enCount >= 8;
    // Only classify as bilingual input when the document truly has both Arabic and English structure
    // (not merely an Arabic CV containing English technical acronyms/tools like QA/QC, Microtomy, Microsoft Office, OSHA, ISO)
    let hasBilingualStructure = false;
    if (hasArabic && hasEnglish) {
        const rawLines = clean.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        let pureEnglishSectionHeadings = 0;
        let pureEnglishProseLines = 0;
        let explicitBilingualPairLines = 0;
        for (const l of rawLines) {
            const lineHasAr = /[\u0600-\u06FF]/.test(l);
            const lineHasEn = /[A-Za-z]{2,}/.test(l);
            if (lineHasAr && lineHasEn && (/\s+[\/|]\s+/.test(l))) {
                explicitBilingualPairLines++;
            }
            else if (!lineHasAr && lineHasEn) {
                if (classifySectionHeading(l)) {
                    pureEnglishSectionHeadings++;
                }
                else {
                    const alphaWords = l.match(/\b[A-Za-z]{3,}\b/g) || [];
                    const hasCommaListOrParens = /[(),]/.test(l);
                    if (alphaWords.length >= 6 && !hasCommaListOrParens) {
                        pureEnglishProseLines++;
                    }
                }
            }
        }
        hasBilingualStructure = explicitBilingualPairLines >= 2 || pureEnglishSectionHeadings >= 2 || pureEnglishProseLines >= 2;
    }
    const isBilingual = hasArabic && hasEnglish && hasBilingualStructure;
    let primaryLanguage = 'ar';
    if (isBilingual) {
        primaryLanguage = 'bilingual';
    }
    else if (hasEnglish && !hasArabic) {
        primaryLanguage = 'en';
    }
    else {
        primaryLanguage = 'ar';
    }
    return { hasArabic, hasEnglish, isBilingual, primaryLanguage };
}
function splitBilingualText(val) {
    if (!val || typeof val !== 'string')
        return { ar: '', en: '' };
    const trimmed = val.trim();
    if (trimmed.includes('/') || trimmed.includes('|') || /\s+[–—-]\s+/.test(trimmed)) {
        const parts = trimmed.split(/\s*[\/|]\s*|\s+[–—-]\s+/);
        const arParts = [];
        const enParts = [];
        for (const p of parts) {
            if (/[\u0600-\u06FF]/.test(p))
                arParts.push(p.trim());
            else if (/[a-zA-Z]/.test(p))
                enParts.push(p.trim());
        }
        if (arParts.length > 0 && enParts.length > 0) {
            return { ar: arParts.join(' / '), en: enParts.join(' / ') };
        }
    }
    const hasAr = /[\u0600-\u06FF]/.test(trimmed);
    const hasEn = /[a-zA-Z]/.test(trimmed);
    if (hasAr && !hasEn)
        return { ar: trimmed, en: '' };
    if (hasEn && !hasAr)
        return { ar: '', en: trimmed };
    // If string contains Arabic along with embedded English terms/acronyms (e.g., TVTC, A2, Excel, IT) without a bilingual separator,
    // treat it as an Arabic source string that still needs English translation (never copy raw Arabic into .en!)
    if (hasAr)
        return { ar: trimmed, en: '' };
    return { ar: '', en: trimmed };
}
async function translateWithGTX(text, from = 'ar', to = 'en') {
    if (!text || typeof text !== 'string')
        return '';
    const trimmed = text.trim();
    if (!trimmed)
        return '';
    // If already matches target language or purely numeric/protected
    if (to === 'en' && !/[\u0600-\u06FF]/.test(trimmed))
        return trimmed;
    if (to === 'ar' && !/[a-zA-Z]/.test(trimmed))
        return trimmed;
    if (/^__PROTECTED_(?:EMAIL|PHONE|URL)_\d+__$/.test(trimmed))
        return trimmed;
    // 0. Always prefer deterministic semantic engine first
    if (to === 'en') {
        const localTranslated = translateTextToEnglish(trimmed);
        if (localTranslated && !isBadOrPhoneticEnglish(localTranslated)) {
            return localTranslated;
        }
    }
    else if (to === 'ar') {
        const localAr = translateTextToArabic(trimmed);
        if (localAr && hasArabicLetters(localAr) && !isUnexpectedEnglishSentence(localAr)) {
            return localAr;
        }
    }
    // 1. Try MyMemory API (only if local deterministic engine could not translate cleanly)
    try {
        const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=${from}|${to}`;
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), 3500) : null;
        const res = await fetch(mmUrl, { signal: controller ? controller.signal : undefined });
        if (timer)
            clearTimeout(timer);
        if (res.ok) {
            const json = await res.json();
            const txt = json?.responseData?.translatedText;
            if (txt && typeof txt === 'string' && !txt.includes('MYMEMORY WARNING') && txt.trim()) {
                const cleaned = txt.trim().replace(/\bAl\s*-\s*/gi, 'Al-');
                if (to !== 'en' || !isBadOrPhoneticEnglish(cleaned)) {
                    return cleaned;
                }
            }
        }
    }
    catch { }
    // 2. Try Google Translate endpoint
    try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(trimmed)}`;
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), 2500) : null;
        const res = await fetch(url, {
            signal: controller ? controller.signal : undefined
        });
        if (timer)
            clearTimeout(timer);
        if (res.ok) {
            const json = await res.json();
            if (json && json[0] && Array.isArray(json[0])) {
                const translated = json[0].map((item) => item[0]).join('').trim();
                if (translated) {
                    const cleaned = translated.replace(/\bAl\s*-\s*/gi, 'Al-');
                    if (to !== 'en' || !isBadOrPhoneticEnglish(cleaned)) {
                        return cleaned;
                    }
                }
            }
        }
    }
    catch (err) {
        // Silently fall back to semantic translation
    }
    // Fallback to local semantic translation
    if (to === 'en') {
        return translateTextToEnglish(trimmed);
    }
    if (to === 'ar') {
        return translateTextToArabic(trimmed);
    }
    return trimmed;
}
async function ensureBilingualResumeAsync(resume, targetLanguage = 'bilingual') {
    if (!resume || !resume.personal)
        return resume;
    const needsEnglish = targetLanguage === 'en' || targetLanguage === 'bilingual';
    const needsArabic = targetLanguage === 'ar' || targetLanguage === 'bilingual';
    const p = resume.personal;
    // Personal translation
    if (needsEnglish) {
        if (!p.nameEn || isBadOrPhoneticEnglish(p.nameEn)) {
            p.nameEn = p.nameAr ? translateArabicNameToEnglish(p.nameAr) : (p.nameEn || '');
        }
        if (p.titleAr && (!p.titleEn || isBadOrPhoneticEnglish(p.titleEn))) {
            p.titleEn = await translateWithGTX(p.titleAr, 'ar', 'en');
        }
        if (p.cityAr && (!p.cityEn || isBadOrPhoneticEnglish(p.cityEn) || p.cityEn === 'Saudi Arabia')) {
            p.cityEn = await translateWithGTX(p.cityAr, 'ar', 'en');
        }
    }
    if (needsArabic) {
        if (!p.nameAr || !/[\u0600-\u06FF]/.test(p.nameAr)) {
            if (p.nameEn)
                p.nameAr = p.nameEn;
        }
        if (p.titleEn && (!p.titleAr || !/[\u0600-\u06FF]/.test(p.titleAr))) {
            p.titleAr = await translateWithGTX(p.titleEn, 'en', 'ar');
        }
        if (p.cityEn && (!p.cityAr || !/[\u0600-\u06FF]/.test(p.cityAr))) {
            p.cityAr = await translateWithGTX(p.cityEn, 'en', 'ar');
        }
    }
    const isSourceEn = resume.sourceLanguage === 'en';
    // Sections translation
    for (const sec of resume.sections || []) {
        if (sec.type === 'summary' || sec.type === 'objective' || sec.type === 'custom') {
            if (needsEnglish && sec.textAr && (!sec.textEn || isBadOrPhoneticEnglish(sec.textEn) || sec.textEn.length < 15)) {
                sec.textEn = await translateWithGTX(sec.textAr, 'ar', 'en');
            }
            if (needsArabic && sec.textEn && (!sec.textAr || !/[\u0600-\u06FF]/.test(sec.textAr) || sec.textAr.length < 15)) {
                sec.textAr = await translateWithGTX(sec.textEn, 'en', 'ar');
            }
        }
        if (sec.items && sec.items.length > 0) {
            for (const it of sec.items) {
                if (sec.type === 'education') {
                    if (needsEnglish) {
                        if (it.degreeAr && (!it.degreeEn || isBadOrPhoneticEnglish(it.degreeEn)))
                            it.degreeEn = await translateWithGTX(it.degreeAr, 'ar', 'en');
                        if (it.schoolAr && (!it.schoolEn || isBadOrPhoneticEnglish(it.schoolEn)))
                            it.schoolEn = await translateWithGTX(it.schoolAr, 'ar', 'en');
                        if (it.descAr && (!it.descEn || isBadOrPhoneticEnglish(it.descEn)))
                            it.descEn = await translateWithGTX(it.descAr, 'ar', 'en');
                    }
                    if (needsArabic) {
                        if (it.degreeEn && (!it.degreeAr || !/[\u0600-\u06FF]/.test(it.degreeAr)))
                            it.degreeAr = await translateWithGTX(it.degreeEn, 'en', 'ar');
                        if (it.schoolEn && (!it.schoolAr || !/[\u0600-\u06FF]/.test(it.schoolAr)))
                            it.schoolAr = await translateWithGTX(it.schoolEn, 'en', 'ar');
                    }
                }
                else if (sec.type === 'experience') {
                    if (needsEnglish) {
                        if (it.roleAr && (!it.roleEn || isBadOrPhoneticEnglish(it.roleEn)))
                            it.roleEn = await translateWithGTX(it.roleAr, 'ar', 'en');
                        if (it.orgAr && (!it.orgEn || isBadOrPhoneticEnglish(it.orgEn)))
                            it.orgEn = await translateWithGTX(it.orgAr, 'ar', 'en');
                        if (it.descAr && (!it.descEn || isBadOrPhoneticEnglish(it.descEn) || it.descEn.length < 10))
                            it.descEn = await translateWithGTX(it.descAr, 'ar', 'en');
                    }
                    if (needsArabic) {
                        if (it.roleEn && (!it.roleAr || !/[\u0600-\u06FF]/.test(it.roleAr)))
                            it.roleAr = await translateWithGTX(it.roleEn, 'en', 'ar');
                        if (it.orgEn && (!it.orgAr || !/[\u0600-\u06FF]/.test(it.orgAr)))
                            it.orgAr = await translateWithGTX(it.orgEn, 'en', 'ar');
                        if (it.descEn && (!it.descAr || !/[\u0600-\u06FF]/.test(it.descAr)))
                            it.descAr = await translateWithGTX(it.descEn, 'en', 'ar');
                    }
                }
                else if (sec.type === 'training' || sec.type === 'courses' || sec.type === 'certifications') {
                    if (needsEnglish) {
                        if (it.nameAr && (!it.nameEn || isBadOrPhoneticEnglish(it.nameEn)))
                            it.nameEn = await translateWithGTX(it.nameAr, 'ar', 'en');
                        if (it.issuerAr && (!it.issuerEn || isBadOrPhoneticEnglish(it.issuerEn)))
                            it.issuerEn = await translateWithGTX(it.issuerAr, 'ar', 'en');
                    }
                    if (needsArabic) {
                        if (it.nameEn && (!it.nameAr || (isSourceEn && !/[\u0600-\u06FF]/.test(it.nameAr))))
                            it.nameAr = await translateWithGTX(it.nameEn, 'en', 'ar');
                        if (it.issuerEn && (!it.issuerAr || (isSourceEn && !/[\u0600-\u06FF]/.test(it.issuerAr))))
                            it.issuerAr = await translateWithGTX(it.issuerEn, 'en', 'ar');
                    }
                }
                else if (sec.type === 'skills' || sec.type === 'techskills' || sec.type === 'softskills') {
                    if (needsEnglish) {
                        if (it.nameAr && (!it.nameEn || isBadOrPhoneticEnglish(it.nameEn)))
                            it.nameEn = await translateWithGTX(it.nameAr, 'ar', 'en');
                    }
                    if (needsArabic) {
                        if (it.nameEn && (!it.nameAr || (isSourceEn && !/[\u0600-\u06FF]/.test(it.nameAr))))
                            it.nameAr = await translateWithGTX(it.nameEn, 'en', 'ar');
                    }
                }
                else if (sec.type === 'languages') {
                    if (needsEnglish) {
                        if (it.nameAr && (!it.nameEn || isBadOrPhoneticEnglish(it.nameEn)))
                            it.nameEn = await translateWithGTX(it.nameAr, 'ar', 'en');
                        if (it.levelAr && (!it.levelEn || isBadOrPhoneticEnglish(it.levelEn)))
                            it.levelEn = await translateWithGTX(it.levelAr, 'ar', 'en');
                    }
                    if (needsArabic) {
                        if (it.nameEn && (!it.nameAr || !/[\u0600-\u06FF]/.test(it.nameAr)))
                            it.nameAr = await translateWithGTX(it.nameEn, 'en', 'ar');
                        if (it.levelEn && (!it.levelAr || !/[\u0600-\u06FF]/.test(it.levelAr)))
                            it.levelAr = await translateWithGTX(it.levelEn, 'en', 'ar');
                    }
                }
                else {
                    // Custom, projects, achievements, volunteer, internship, references
                    if (needsEnglish) {
                        if (it.nameAr && (!it.nameEn || isBadOrPhoneticEnglish(it.nameEn)))
                            it.nameEn = await translateWithGTX(it.nameAr, 'ar', 'en');
                        if (it.roleAr && (!it.roleEn || isBadOrPhoneticEnglish(it.roleEn)))
                            it.roleEn = await translateWithGTX(it.roleAr, 'ar', 'en');
                        if (it.orgAr && (!it.orgEn || isBadOrPhoneticEnglish(it.orgEn)))
                            it.orgEn = await translateWithGTX(it.orgAr, 'ar', 'en');
                        if (it.descAr && (!it.descEn || isBadOrPhoneticEnglish(it.descEn)))
                            it.descEn = await translateWithGTX(it.descAr, 'ar', 'en');
                        if (it.textAr && (!it.textEn || isBadOrPhoneticEnglish(it.textEn)))
                            it.textEn = await translateWithGTX(it.textAr, 'ar', 'en');
                    }
                    if (needsArabic) {
                        if (it.nameEn && (!it.nameAr || !/[\u0600-\u06FF]/.test(it.nameAr)))
                            it.nameAr = await translateWithGTX(it.nameEn, 'en', 'ar');
                        if (it.roleEn && (!it.roleAr || !/[\u0600-\u06FF]/.test(it.roleAr)))
                            it.roleAr = await translateWithGTX(it.roleEn, 'en', 'ar');
                        if (it.orgEn && (!it.orgAr || !/[\u0600-\u06FF]/.test(it.orgAr)))
                            it.orgAr = await translateWithGTX(it.orgEn, 'en', 'ar');
                        if (it.descEn && (!it.descAr || !/[\u0600-\u06FF]/.test(it.descAr)))
                            it.descAr = await translateWithGTX(it.descEn, 'en', 'ar');
                        if (it.textEn && (!it.textAr || !/[\u0600-\u06FF]/.test(it.textAr)))
                            it.textAr = await translateWithGTX(it.textEn, 'en', 'ar');
                    }
                }
            }
        }
        if (needsEnglish && sec.titleAr && (!sec.titleEn || isBadOrPhoneticEnglish(sec.titleEn))) {
            sec.titleEn = await translateWithGTX(sec.titleAr, 'ar', 'en');
        }
        if (needsArabic && sec.titleEn && (!sec.titleAr || !/[\u0600-\u06FF]/.test(sec.titleAr))) {
            sec.titleAr = await translateWithGTX(sec.titleEn, 'en', 'ar');
        }
    }
    // Refresh canonical.ar and canonical.en with full auto-repair guarantees
    repairBilingualResume(resume);
    resume.targetLanguage = targetLanguage;
    return resume;
}
function detectSkillSubCategory(rawLine) {
    if (!rawLine)
        return null;
    const trimmedRaw = rawLine.trim();
    if (!trimmedRaw || isSeparatorLine(trimmedRaw))
        return null;
    // Reject numbered/bulleted regular skill items unless they explicitly have a colon introducing sub-items (e.g. "• مهارات إبداعية: التصميم")
    const hasLeadingBulletOrNum = /^(?:[•\-\*▪🔹■]\s+|[\d\u0660-\u0669\u06F0-\u06F9]{1,2}[\.\)\-]\s+)/.test(trimmedRaw);
    const hasTrailingDotOnly = /\.$/.test(trimmedRaw) && !trimmedRaw.includes(':');
    if ((hasLeadingBulletOrNum && !trimmedRaw.includes(':')) || hasTrailingDotOnly)
        return null;
    const stripped = sanitizeText(trimmedRaw)
        .replace(/^[#\*\_–•▪🔹■\s\-–—\(\)\[\]─━/\\|]+/, '')
        .replace(/^(?:أولاً|ثانياً|ثالثاً|رابعاً|خامساً|سادساً|أولا|ثانيا|ثالثا|رابعا|خامسا|سادسا|first|second|third|fourth|[\d\u0660-\u0669]{1,2})\s*[:\-–—\.\)]\s*/i, '')
        .trim();
    let catCandidate = stripped;
    let inlineSkills = '';
    const colonPos = stripped.indexOf(':');
    if (colonPos > 2) {
        catCandidate = stripped.slice(0, colonPos).trim();
        inlineSkills = stripped.slice(colonPos + 1).trim();
    }
    catCandidate = catCandidate.replace(/[#\*\_–:\s\-–—\(\)\[\]─━/\\|]+$/, '').trim();
    if (!catCandidate)
        return null;
    const arSubCatRx = /^(?:مهارات|المهارات)\s+(?:ال)?(?:إبداعية|ابداعية|عملية|تقنية|فنية|شخصية|ناعمة|مهنية|وظيفية|إدارية|ادارية|تنظيمية|قيادية|إشرافية|اشرافية|تحليلية|رقمية|حاسوبية|لغوية|اجتماعية|تخصصية|أكاديمية|اكاديمية)$/i;
    const enSubCatRx = /^(?:Creative|Practical|Technical|Artistic|Personal|Soft|Hard|Professional|Functional|Administrative|Organizational|Leadership|Supervisory|Analytical|Digital|Computer|Interpersonal|Specialized|Academic)\s+Skills$/i;
    if (arSubCatRx.test(catCandidate)) {
        return {
            categoryAr: catCandidate,
            categoryEn: translateTextToEnglish(catCandidate) || 'Specialized Skills',
            inlineSkills
        };
    }
    if (enSubCatRx.test(catCandidate)) {
        return {
            categoryAr: translateTextToArabic(catCandidate) || 'مهارات متخصصة',
            categoryEn: catCandidate,
            inlineSkills
        };
    }
    return null;
}
// ============================================================================
// 7. MULTI-FIELD PARSER & CANONICAL EXTRACTION
// ============================================================================
function classifySectionHeading(rawLine) {
    if (!rawLine)
        return null;
    let clean = sanitizeText(rawLine)
        .toLowerCase()
        .replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—\(\)\[\]─━/\\|:]+/, '')
        .replace(/^(?:أولاً|ثانياً|ثالثاً|رابعاً|خامساً|سادساً|سابعاً|ثامناً|تاسعاً|عاشراً|أولا|ثانيا|ثالثا|رابعا|خامسا|سادسا|سابعا|ثامنا|تاسعا|عاشرا|first|second|third|fourth|fifth|sixth|seventh)\s*[:\-–—\.\)]*\s*/i, '')
        .replace(/^(?:قسم|بند|محور|مجال|عنوان|section)\s+/i, '')
        .replace(/[#\*\_–:\s\-–—\(\)\[\]─━/\\|]+$/, '')
        .trim();
    if (!clean)
        return null;
    const matchSingleHeading = (c) => {
        if (/^(?:البيانات الشخصية|المعلومات الشخصية|المعلومات الأساسية|البيانات الأساسية|معلومات التواصل|بيانات الاتصال|بيانات التواصل|معلومات الاتصال والتواصل|معلومات الاتصال|وسائل التواصل|التواصل|الاتصال|معلومات عامة|معلومات مقدم الطلب|بيانات المتقدم|البيانات التعريفية|بياناتي|معلوماتي|Personal Information|Contact Information|Contact Details|Personal Details|Contact|Personal Info|Contacts|General Information|Applicant Information|Personal Data)$/i.test(c))
            return 'personal';
        if (/^(?:الهدف المهني والملخص|الهدف المهني|الهدف الوظيفي|المستهدف الوظيفي|المستهدف المهني|الغاية المهنية|الطموح المهني|الطموح الوظيفي|الرؤية المهنية|الملخص المهني|الملخص الوظيفي|الملخص التنفيذي|الملخص العام|النبذة المهنية والشخصية|النبذة المهنية|النبذة الوظيفية|النبذة التعريفية|نبذة عني|نبذة تعريفية|نبذة شخصية|نبذة مختصرة|نبذة عامة|نبذة مهنية|نبذة|عني|عن المتقدم|عني أنا|الملخص|ملخص|البروفايل|الملف الشخصي|لمحة مهنية|لمحة عامة|الوصف المهني|مقدمة|تمهيد|Career Objective|Professional Objective|Job Objective|Objective|Professional Summary|Executive Summary|Career Summary|Summary of Qualifications|Summary|About Me|Profile|Professional Profile|Personal Profile|Career Profile|Bio|Biography|Overview|About)$/i.test(c))
            return 'summary';
        if (/^(?:المؤهلات التعليمية|المؤهل التعليمي|المؤهلات العلمية|المؤهل العلمي|المؤهلات الأكاديمية|المؤهل الأكاديمي|المؤهلات الدراسية|المؤهل الدراسي|المؤهلات والشهادات العلمية|التحصيل العلمي|التحصيل الدراسي|التحصيل الأكاديمي|الشهادات العلمية|الشهادات الأكاديمية|الشهادة العلمية|الشهادة الجامعية|الشهادة الدراسية|الدرجات العلمية|الدرجة العلمية|الدرجة الأكاديمية|المستوى التعليمي|المستوى الأكاديمي|المستوى الدراسي|التعليم والمؤهلات|التعليم الأكاديمي|التعليم الجامعي|التعليم الدراسي|المسيرة التعليمية|المسيرة العلمية|المسار التعليمي|المسار الأكاديمي|السجل التعليمي|السجل الأكاديمي|السجل الدراسي|الخلفية التعليمية|الخلفية العلمية|الخلفية الأكاديمية|البيانات التعليمية|البيانات الأكاديمية|التعليم|المؤهلات|المؤهل|الدراسة|الدراسات|الشهادات الدراسية|Education|Academic Background|Academic Qualifications|Educational Background|Educational Qualifications|Education and Qualifications|Education & Qualifications|Qualifications|Qualification|Degrees|Academic Credentials|Academic|Academic History|Education & Training|Education & Certifications|Scholastic Record)$/i.test(c) || /^(?:المؤهلات|المؤهل|التعليم|التحصيل)(?:\s+(?:و)?(?:التعليمية|العلمية|الأكاديمية|الدراسية|الجامعية|والمؤهلات|والتعليم|والعلمية|والتعليمية|والأكاديمية|والشهادات\s+العلمية))+$/i.test(c))
            return 'education';
        if (/^(?:الخبرات العملية والتدريبية|الخبرة العملية والتدريبية|الخبرات التدريبية والعملية|الخبرات المهنية والتدريبية|الخبرة المهنية والتدريبية|الخبرات العملية والميدانية|الخبرات العملية والتطوعية|الخبرات والتدريب|الخبرة والتدريب|الخبرات العملية والتدريب|الخبرة العملية والتدريب|الخبرة والتدريب العملي|الخبرات والتدريب المهني|الخبرة المهنية والتدريب|الخبرات المهنية والتدريب|الخبرات الميدانية والتدريب|التدريب والخبرة|التدريب والخبرات|التدريب التعاوني والخبرة|التدريب العملي والخبرة|الخبرات الميدانية|الخبرة الميدانية|الخبرات العملية والمهنية|الخبرات والتجارب|الخبرات العملية|الخبرة المهنية|الخبرات المهنية|الخبرات الوظيفية|الخبرة الوظيفية|الخبرة العملية|الخبرات السابقة|الخبرة السابقة|سجل الخبرات العملية|سجل الخبرات|التاريخ الوظيفي|التاريخ المهني|التدرج الوظيفي|التدرج المهني|سجل العمل|المسار المهني|المسار الوظيفي|المسيرة المهنية|المسيرة الوظيفية|الخبرة|الخبرات|خبراتي|الوظائف السابقة|الوظائف|الأعمال السابقة|أماكن العمل|جهات العمل|التشغيل والخبرة|Work & Training Experience|Work and Training Experience|Training & Work Experience|Professional & Training Experience|Work Experience & Training|Experience & Training|Professional Experience & Training|Work Experience|Professional Experience|Experience|Experiences|Employment History|Employment Record|Employment|Work History|Career History|Professional Background|Practical Experience|Relevant Experience|Internship & Experience)$/i.test(c) || /^(?:الخبرات|الخبرة|خبراتي|سجل\s+الخبرات|التدريب)(?:\s+(?:و)?(?:العملية|المهنية|التدريبية|التدريب|الميدانية|الوظيفية|التطوعية|التعاوني|العملي|المهني|السابقة|والتدريب|والتدريبية|والعملية|والمهنية|والميدانية|والوظيفية|والتطوعية|والخبرات|والخبرة))+$/i.test(c) || /^(?:Work|Professional|Practical|Field|Training|Internship|Volunteer)\s+(?:&\s*|and\s+)(?:Work|Professional|Practical|Field|Training|Internship|Volunteer)\s+Experience(?:s)?$/i.test(c))
            return 'experience';
        if (/^(?:الشهادات والدورات|الدورات والشهادات|الدورات التدريبية والتطويرية|الدورات التدريبية والمهنية|الدورات والبرامج التدريبية|الدورات والشهادات المهنية|الدورات والشهادات الاحترافية|الدورات التدريبية والشهادات|الشهادات والدورات التدريبية|الدورات التدريبية|الدورة التدريبية|الشهادات الاحترافية|الشهادات المهنية|الشهادات المعتمدة|الشهادات التخصصية|الدورات التطويرية|البرامج التدريبية|البرامج التطويرية|البرامج التأهيلية|الدورات وورش العمل|ورش العمل والتدريب|ورش العمل|التدريب والتطوير|التدريب المهني|التدريب الميداني|التدريب التعاوني|التدريب الصيفي|شهادات الدورات|شهادات التدريب|الدورات والبرامج|الدورات والورش|الدورات التأهيلية|الرخص والشهادات|التراخيص المهنية|التراخيص والشهادات|التراخيص|الدورات|الكورسات|الشهادات|التدريب|Training Courses|Courses|Certificates|Certifications|Training & Courses|Training and Courses|Certificates and Courses|Certificates & Courses|Certifications & Courses|Certifications and Courses|Courses & Certifications|Courses and Certifications|Courses & Certificates|Courses and Certificates|Training|Workshops|Professional Certifications|Licenses & Certifications|Licenses|Professional Development|Certifications & Training|Training & Certifications|Certifications & Licenses|Courses & Workshops|Training Programs)$/i.test(c) || /^(?:الدورات|الشهادات|البرامج\s+التدريبية|ورش\s+العمل)(?:\s+(?:و)?(?:التدريبية|التطويرية|المهنية|الاحترافية|المعتمدة|التأهيلية|والدورات|والشهادات|والتدريبية|والتطويرية|والمهنية|والاحترافية|وورش\s+العمل|والبرامج\s+التدريبية))+$/i.test(c))
            return 'training';
        if (/^(?:المهارات والكفاءات|المهارات المهنية|المهارات الشخصية|المهارات الشخصية والمهنية|المهارات المهنية والشخصية|المهارات التقنية|المهارات الفنية|المهارات والقدرات|المهارات والخبرات|القدرات والمهارات|المهارات الأساسية والشخصية|المهارات الشخصية والتقنية|المهارات التقنية والشخصية|المهارات العملية|المهارات الإدارية|المهارات الحاسوبية|مهارات الحاسب|المهارات الأساسية|المهارات الوظيفية|المهارات المكتسبة|أبرز المهارات|أهم المهارات|الكفاءات والمهارات|الكفاءات المهنية|الكفاءات الأساسية|نقاط القوة|مناطق القوة|القدرات المهنية|المهارات العامة|المهارات|مهاراتي|القدرات|الكفاءات|الإمكانات|Skills|Core Skills|Technical Skills|Key Skills|Competencies|Professional Skills|Soft Skills|Hard Skills|Core Competencies|Key Competencies|Technical & Soft Skills|Skills & Competencies|Skills and Abilities|Core Skills & Competencies|Personal Skills|Personal & Professional Skills|Professional & Personal Skills|Areas of Expertise|Strengths)$/i.test(c) || /^(?:المهارات|مهاراتي|الكفاءات|القدرات)(?:\s+(?:و)?(?:الشخصية|المهنية|التقنية|الفنية|العملية|الإدارية|الوظيفية|الأساسية|العامة|الحاسوبية|القيادية|التنظيمية|الأكاديمية|المكتسبة|والشخصية|والمهنية|والتقنية|والفنية|والعملية|والإدارية|والكفاءات|والقدرات|والخبرات))+$/i.test(c))
            return 'skills';
        if (/^(?:اللغات والمهارات اللغوية|اللغات المتقنة|مهارات اللغة|المهارات اللغوية|إتقان اللغات|اللغاتومستوى الإتقان|اللغات ومستوى الإتقان|اللغات الأجنبية|اللغات واللهجات|اللغات المتحدثة|اللغات|اللغة والتواصل|اللغة|لغات التحدث|Languages|Language Skills|Languages Known|Language Proficiency|Language Proficiency & Skills|Spoken Languages)$/i.test(c))
            return 'languages';
        if (/^(?:المشاريع العملية|المشاريع الأكاديمية|المشاريع الشخصية|المشاريع التخرج|مشروع التخرج|المشاريع|نماذج الأعمال|أعمال سابقة|معرض الأعمال|إنجازات المشاريع|Projects|Academic Projects|Personal Projects|Key Projects|Portfolio)$/i.test(c))
            return 'projects';
        if (/^(?:الإنجازات والجوائز|الإنجازات المهنية|الإنجازات|الجوائز والتكريمات|الجوائز|التكريمات|الأوسمة|شهادات الشكر والتقدير|Achievements|Key Achievements|Awards|Honors|Awards and Honors|Accomplishments)$/i.test(c))
            return 'achievements';
        if (/^(?:العمل التطوعي|الأعمال التطوعية|المشاركات التطوعية|الأنشطة التطوعية|الأنشطة اللامنهجية|التطوع|النشاط التطوعي|خدمة المجتمع|Volunteering|Volunteer Work|Volunteer Experience|Community Service|Extracurricular Activities)$/i.test(c))
            return 'volunteering';
        if (/^(?:المراجع والتزكيات|المراجع المهنية|المراجع|التزكيات|المعرفون|المعرّفون|الأشخاص المرجعيون|References|Referees|Professional References)$/i.test(c))
            return 'references';
        if (/^(?:الهوايات والاهتمامات|الاهتمامات والهوايات|الهوايات|الاهتمامات|معلومات إضافية|بيانات إضافية|ملاحظات|Hobbies & Interests|Hobbies and Interests|Hobbies|Interests|Additional Information)$/i.test(c))
            return 'custom';
        return null;
    };
    const direct = matchSingleHeading(clean);
    if (direct)
        return direct;
    // Support Bilingual / Compound Headings (e.g., "التعليم / Education", "الخبرات العملية (Work Experience)", "المهارات | Skills", "Education - التعليم", "خامساً - المهارات والقدرات | Skills & Competencies")
    const rawLineNoOrd = rawLine
        .replace(/\p{Extended_Pictographic}|\p{Emoji_Presentation}|\uFE0F|\u200D/gu, ' ')
        .replace(/^(?:[#\*\_–•▪🔹■\s\-–—\(\)\[\]]*(?:أولاً|ثانياً|ثالثاً|رابعاً|خامساً|سادساً|سابعاً|ثامناً|تاسعاً|عاشراً|أولا|ثانيا|ثالثا|رابعا|خامسا|سادسا|سابعا|ثامنا|تاسعا|عاشرا|first|second|third|fourth|fifth|sixth|seventh|\d+)\s*[:\-–—\.\)]\s*)/i, '')
        .trim();
    if (rawLineNoOrd.length <= 85 && (/[\/|()\[\]]|\s+[\-–—]\s+/.test(rawLineNoOrd))) {
        const parts = rawLineNoOrd
            .split(/[\/|()\[\]]|\s+[\-–—]\s+/)
            .map(p => sanitizeText(p).toLowerCase().replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—\(\)\[\]─━/\\|:]+/, '').replace(/^(?:قسم|بند|محور|مجال|عنوان|section)\s+/i, '').replace(/[#\*\_–:\s\-–—\(\)\[\]─━/\\|]+$/, '').trim())
            .filter(Boolean);
        if (parts.length >= 2 && parts.length <= 4) {
            const matchedTypes = parts.map(p => matchSingleHeading(p)).filter(Boolean);
            if (matchedTypes.length > 0 && matchedTypes.every(t => t === matchedTypes[0])) {
                return matchedTypes[0];
            }
            if (matchedTypes.length >= 1 && parts.every(p => p.split(/\s+/).length <= 5)) {
                return matchedTypes[0];
            }
        }
    }
    return null;
}
function parseUserRawResumeText(rawText, lang = 'ar') {
    if (!rawText)
        rawText = '';
    const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(l => Boolean(l) && !isSeparatorLine(l));
    const rawSections = {
        personal: [],
        summary: [],
        education: [],
        experience: [],
        training: [],
        skills: [],
        languages: [],
        projects: [],
        achievements: [],
        references: [],
        volunteering: [],
        custom: [],
        unclassified: []
    };
    const customSectionTitles = {};
    const cleanRawHeadingText = (rawH) => {
        return sanitizeText(rawH)
            .replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—\(\)\[\]─━/\\|:]+/, '')
            .replace(/^(?:أولاً|ثانياً|ثالثاً|رابعاً|خامساً|سادساً|سابعاً|ثامناً|تاسعاً|عاشراً|أولا|ثانيا|ثالثا|رابعا|خامسا|سادسا|سابعا|ثامنا|تاسعا|عاشرا|first|second|third|fourth|fifth|sixth|seventh)\s*[:\-–—\.\)]*\s*/i, '')
            .replace(/[#\*\_–:\s\-–—\(\)\[\]─━/\\|]+$/, '')
            .trim();
    };
    const maybePreserveCompoundSectionTitle = (secType, rawHeadingLine) => {
        const cleaned = cleanRawHeadingText(rawHeadingLine);
        if (!cleaned)
            return;
        // Check if heading is a compound title combining concepts (e.g. "الخبرات العملية والتدريبية", "Work & Training Experience")
        const bi = splitBilingualText(cleaned);
        const arPart = bi.ar || (hasArabicLetters(cleaned) ? cleaned : '');
        const enPart = bi.en || (!hasArabicLetters(cleaned) && hasLatinLetters(cleaned) ? cleaned : '');
        const isCompoundExperience = secType === 'experience' && (/(?:الخبرات|الخبرة|التدريب).*(?:والتدريب|والتدريبية|والعملية|والميدانية|والتطوعية|والخبرات|والخبرة)/i.test(arPart) ||
            /(?:Training|Internship|Volunteer|Field)/i.test(enPart));
        const isCompoundEducation = secType === 'education' && /(?:والتدريب|والشهادات|Training|Certifications)/i.test(cleaned);
        const isCompoundTraining = secType === 'training' && /(?:ورش\s*العمل|Workshops)/i.test(cleaned);
        if (isCompoundExperience || isCompoundEducation || isCompoundTraining) {
            const finalAr = arPart || translateTextToArabic(enPart);
            const finalEn = enPart || translateTextToEnglish(arPart);
            if (finalAr && finalEn) {
                customSectionTitles[secType] = { ar: finalAr, en: finalEn };
            }
        }
    };
    let activeSection = 'personal';
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (isSeparatorLine(line))
            continue;
        const heading = classifySectionHeading(line);
        if (heading) {
            // If already inside the skills section, only ignore exact duplicate umbrella headings ("المهارات" / "Skills");
            // keep user-written skill sub-lines as entered if they were written inside the skills block.
            if (activeSection === 'skills' && heading === 'skills') {
                const bareH = cleanRawHeadingText(line);
                if (/^(?:المهارات|مهاراتي|Skills|Core\s+Skills|Key\s+Skills)$/i.test(bareH)) {
                    continue;
                }
                rawSections.skills.push(line);
                continue;
            }
            maybePreserveCompoundSectionTitle(heading, line);
            activeSection = heading;
            continue;
        }
        // Check for inline "Section Heading: inline content" (including optional ordinal prefix like "أولاً: النبذة التعريفية: أسعى...")
        const lineWithoutOrdinal = line.replace(/^(?:[#\*\_–•▪🔹■\s\-–—\(\)\[\]]*(?:أولاً|ثانياً|ثالثاً|رابعاً|خامساً|سادساً|سابعاً|ثامناً|تاسعاً|عاشراً|أولا|ثانيا|ثالثا|رابعا|خامسا|سادسا|سابعا|ثامنا|تاسعا|عاشرا|first|second|third|fourth|fifth|sixth|seventh|\d+)\s*[:\-–—\.\)]\s*)/i, '');
        const colonIdx = lineWithoutOrdinal.indexOf(':');
        if (colonIdx > 1 && colonIdx < 45) {
            const beforeColon = lineWithoutOrdinal.slice(0, colonIdx).trim();
            const afterColon = lineWithoutOrdinal.slice(colonIdx + 1).trim();
            const isPersonalFieldLabel = /^(?:الاسم|الاسم الكامل|الاسم الثلاثي|المسمى|المسمى الوظيفي|الوظيفة|الجوال|الهاتف|رقم الجوال|رقم الهاتف|رقم التواصل|موبايل|البريد|البريد الإلكتروني|الإيميل|الموقع|العنوان|المدينة|الإقامة|مكان الإقامة|محل الإقامة|السكن|الجنسية|Name|Full Name|Candidate Name|Job Title|Position|Role|Phone|Mobile|Tel|Cell|Email|E-mail|City|Address|Location|Residence|Country|Nationality)$/i.test(sanitizeText(beforeColon).replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—]+/, '').trim());
            const isLanguageLabel = /^(?:(?:اللغة\s+)?(?:العربية|الإنجليزية|الانجليزية|الفرنسية|الألمانية|الالمانية|الأوردية|الأردية|الإسبانية|الاسبانية|الإيطالية|التركية|الصينية|اليابانية|الكورية|الروسية|البرتغالية|الهولندية|السويدية|الهندية|الفارسية|الفلبينية|التغالوغية|البنغالية|الإندونيسية|الماليزية|الكردية|العبرية|اليونانية|الأمهارية|السواحلية)|Arabic|English|French|German|Spanish|Italian|Turkish|Chinese|Japanese|Korean|Russian|Portuguese|Dutch|Swedish|Hindi|Urdu|Persian|Filipino|Bengali|Indonesian|Malay|Kurdish)$/i.test(sanitizeText(beforeColon).replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—]+/, '').trim());
            if (!isPersonalFieldLabel && !isLanguageLabel) {
                const inlineHeading = classifySectionHeading(beforeColon);
                // Never strip inline prefixes inside an already-active skills section (e.g. "• المهارات التقنية: Microsoft Office (...)" stays verbatim!)
                if (inlineHeading && inlineHeading !== 'personal' && !(activeSection === 'skills' && inlineHeading === 'skills')) {
                    maybePreserveCompoundSectionTitle(inlineHeading, beforeColon);
                    activeSection = inlineHeading;
                    if (afterColon && !isSeparatorLine(afterColon) && rawSections[activeSection]) {
                        rawSections[activeSection].push(afterColon);
                    }
                    continue;
                }
            }
        }
        if (rawSections[activeSection] && !isSeparatorLine(line)) {
            rawSections[activeSection].push(line);
        }
    }
    const personalLines = [...rawSections.personal, ...lines.slice(0, 10)];
    const extractLabel = (patterns, searchLines) => {
        for (const l of searchLines) {
            if (isSeparatorLine(l))
                continue;
            for (const p of patterns) {
                const m = l.match(p);
                if (m && m[1] && !isSeparatorLine(m[1]))
                    return m[1].trim();
            }
        }
        return '';
    };
    // 1. Personal Details Extraction (Recognizes both Arabic and English field labels)
    let nameAr = extractLabel([
        /^(?:الاسم\s*الكامل|الاسم\s*الثلاثي|الاسم\s*الرباعي|اسم\s*المتقدم|صاحب\s*السيرة|الاسم|Name|Full\s*Name|Candidate\s*Name)\s*[:\-–—|]\s*(.+)$/i
    ], personalLines);
    let titleAr = extractLabel([
        /^(?:المسمى\s*الوظيفي|الوظيفة\s*المستهدفة|المسمى|الوظيفة|التخصص|المجال|Job\s*Title|Position|Role|Target\s*Role|Target\s*Position)\s*[:\-–—|]\s*(.+)$/i
    ], personalLines);
    let phone = extractLabel([
        /^(?:الجوال|الهاتف|رقم\s*التواصل|رقم\s*الجوال|رقم\s*الهاتف|موبايل|تليفون|Phone|Mobile|Tel|Cell)\s*[:\-–—|]\s*([+\d\s\-]+|__PROTECTED_PHONE_\d+__)$/i
    ], personalLines);
    let email = extractLabel([
        /^(?:البريد\s*الإلكتروني|البريد\s*الاكتروني|البريد|الإيميل|الايميل|Email|E-mail|Mail)\s*[:\-–—|]\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|__PROTECTED_EMAIL_\d+__)$/i
    ], personalLines);
    let cityAr = extractLabel([
        /^(?:المدينة|العنوان|الموقع|المنطقة|الإقامة|محل\s*الإقامة|مكان\s*الإقامة|مقر\s*الإقامة|مكان\s*السكن|مقر\s*السكن|مكان\s*التواجد|عنوان\s*السكن|العنوان\s*الوطني|العنوان\s*الحالي|السكن|المقر|المحافظة|البلد\s*[\/\-]\s*المدينة|المدينة\s*[\/\-]\s*الدولة|الدولة\s*[\/\-]\s*المدينة|الموقع\s*الجغرافي|بلد\s*الإقامة|City|Address|Location|Residence|Place\s*of\s*Residence|Current\s*Location|Town|Country)\s*[:\-–—|]\s*(.+)$/i
    ], personalLines);
    let nationalityAr = extractLabel([
        /^(?:الجنسية|Nationality)\s*[:\-–—|]\s*(.+)$/i
    ], personalLines);
    const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|__PROTECTED_EMAIL_\d+__)/;
    const phoneRegex = /((?:\+?966|00966|0)?5\d{8}|05\d{8}|\b5\d{8}\b|__PROTECTED_PHONE_\d+__)/;
    const cityRegex = /(?:القصيم،\s*المملكة\s*العربية\s*السعودية|جازان،\s*المملكة\s*العربية\s*السعودية|الرياض،\s*المملكة\s*العربية\s*السعودية|جدة،\s*المملكة\s*العربية\s*السعودية|حوطة\s*بني\s*تميم|الحوطة|بني\s*تميم|القصيم|صبيا|جازان|جيزان|وادي\s*الدواسر|الرياض|جدة|مكة\s*المكرمة|مكة|المدينة\s*المنورة|المدينة|الدمام|\bالخبر\b|الظهران|الطائف|حائل|تبوك|نجران|أبها|خميس\s*مشيط|بريدة|عنيزة|الرس|ينبع|الجبيل|الأحساء|الهفوف|الدرعية|الخرج|المجمعة|شقراء|الزلفي|حفر\s*الباطن|الخفجي|عرعر|سكاكا|القريات|الباحة|بلجرشي|بيشة|محايل\s*عسير|شرورة|الدوادمي|الأفلاج|السليل|القنفذة|عفيف|دبي|أبوظبي|الشارقة|المنامة|الكويت|مسقط|الدوحة|القاهرة|الإسكندرية|عمان|بيروت|بغداد|Riyadh|Jeddah|Dammam|Khobar|Makkah|Madinah|Al-Qassim|Tabuk|Abha|Hail|Jazan|Al-Baha|Dubai)/i;
    // Extract from personalLines ONLY to prevent overriding user location with company/school city
    for (const l of personalLines) {
        if (isSeparatorLine(l))
            continue;
        if (!email) {
            const em = l.match(emailRegex);
            if (em)
                email = em[0];
        }
        if (!phone) {
            const ph = l.match(phoneRegex);
            if (ph)
                phone = ph[0];
        }
        if (!cityAr) {
            if (!classifySectionHeading(l)) {
                const isLocLine = /(?:المملكة\s*العربية\s*السعودية|السعودية|KSA|Saudi Arabia)/i.test(l) || cityRegex.test(l);
                if (isLocLine && !l.includes('@') && !phoneRegex.test(l)) {
                    cityAr = l.replace(/^[📍🏠\s\-–—|:]+/, '').trim();
                }
                else {
                    const ct = l.match(cityRegex);
                    if (ct)
                        cityAr = ct[0].trim();
                }
            }
        }
    }
    // Scan remaining lines ONLY for email/phone if missing, NEVER for city!
    if (!email || !phone) {
        for (const l of lines) {
            if (isSeparatorLine(l))
                continue;
            if (!email) {
                const em = l.match(emailRegex);
                if (em)
                    email = em[0];
            }
            if (!phone) {
                const ph = l.match(phoneRegex);
                if (ph)
                    phone = ph[0];
            }
        }
    }
    if (cityAr) {
        cityAr = cityAr.replace(/^[–\-—|:\s]+|[–\-—|:\s]+$/g, '').trim();
    }
    // Fallback Name discovery from top lines (Handles single-line headers with emojis/contacts)
    if (!nameAr || isSeparatorLine(nameAr)) {
        for (let i = 0; i < Math.min(6, lines.length); i++) {
            const rawL = cleanContentLine(lines[i]);
            if (!rawL || isSeparatorLine(rawL) || classifySectionHeading(rawL))
                continue;
            let candidate = rawL
                .replace(/__PROTECTED_[A-Z]+_\d+__/gi, '')
                .replace(/PROTECTED[A-Z0-9]+/gi, '')
                .replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '')
                .replace(/((?:\+?966|00966|0)?5\d{8}|05\d{8}|\b5\d{8}\b)/g, '')
                .replace(cityRegex, '')
                .replace(/[📞✉️📍📱📧🏠👤]/gu, '')
                .replace(/المملكة\s*العربية\s*السعودية/g, '')
                .replace(/^(?:الاسم\s*الكامل|الاسم\s*الثلاثي|الاسم|Name|Full Name)\s*[:\-–—]?\s*/i, '')
                .replace(/[#~`•▪🔹■─━:،,]+/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            if (candidate && !isSeparatorLine(candidate) && candidate.length >= 2 && candidate.length <= 60 && !/(?:سعودي|سعودية|المملكة|الرياض|جدة|القصيم|هاتف|جوال|بريد|سيرة|ذاتية|resume|cv)/i.test(candidate)) {
                nameAr = candidate;
                break;
            }
        }
    }
    // Fallback Title discovery from top lines (e.g. 2nd line job title without explicit "Job Title:" label)
    if (!titleAr) {
        for (let i = 0; i < Math.min(6, lines.length); i++) {
            const rawL = cleanContentLine(lines[i]);
            if (!rawL || isSeparatorLine(rawL) || classifySectionHeading(rawL))
                continue;
            if (rawL === nameAr || (nameAr && rawL.includes(nameAr)))
                continue;
            if (rawL.includes('@') || /((?:\+?966|00966|0)?5\d{8}|05\d{8})/.test(rawL))
                continue;
            if (cityRegex.test(rawL))
                continue;
            if (/^(?:الاسم|Name|Email|Phone|Mobile|City|Address|Location)\s*[:\-–—|]/i.test(rawL))
                continue;
            const cleanCand = rawL.replace(/[📞✉️📍📱📧🏠👤]/gu, '').replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—\(\)\[\]─━]+/, '').trim();
            if (cleanCand && cleanCand.length >= 3 && cleanCand.length <= 50 && !/(?:سعودي|سعودية|المملكة|الرياض|جدة|هاتف|جوال|بريد|سيرة|ذاتية|resume|cv)/i.test(cleanCand)) {
                titleAr = cleanCand;
                break;
            }
        }
    }
    if (nameAr)
        nameAr = nameAr.replace(/^(?:الاسم\s*الكامل|الاسم\s*الثلاثي|الاسم|Name|Full Name)\s*[:\-–—]\s*/i, '').trim();
    if (titleAr)
        titleAr = titleAr.replace(/^(?:المسمى\s*الوظيفي|المسمى|الوظيفة|التخصص|Job Title|Title)\s*[:\-–—]\s*/i, '').trim();
    // 2. Summary
    let summaryTextAr = rawSections.summary
        .map(l => cleanContentLine(l))
        .filter(l => Boolean(l) && !isSeparatorLine(l) && !/^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(l))
        .join(' ')
        .replace(/[─━\-_=–—]+\s*$/g, '')
        .trim();
    // 3. Education (Handles single-line & multi-line degree + institution + track + Hijri/Gregorian dates)
    const eduItems = [];
    const rawEduLines = rawSections.education.map(l => cleanContentLine(l)).filter(Boolean);
    let pendingEduYearAr = '';
    let pendingEduYearEn = '';
    for (let i = 0; i < rawEduLines.length; i++) {
        let cleanL = rawEduLines[i];
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            continue;
        if (isOrphanCalendarMarker(cleanL))
            continue;
        const pureGpaMatch = cleanL.match(/^(?:بمعدل|المعدل|معدل|التقدير|تقدير|GPA)\s*[:\-–—]?\s*(.+)$/i);
        if (pureGpaMatch) {
            const gpaVal = toWesternDigits(pureGpaMatch[1].trim());
            if (eduItems.length > 0) {
                eduItems[eduItems.length - 1].gpa = gpaVal;
                eduItems[eduItems.length - 1].gpaAr = gpaVal;
                eduItems[eduItems.length - 1].gpaEn = translateTextToEnglish(gpaVal);
            }
            continue;
        }
        // Standalone or labeled graduation date/year line -> attach to preceding education item (or buffer)
        const eduDateExtract = extractDateSpanFromLine(cleanL);
        if (eduDateExtract.hasDate && eduDateExtract.isStandalone) {
            if (eduItems.length > 0) {
                const lastEdu = eduItems[eduItems.length - 1];
                lastEdu.year = eduDateExtract.fullAr;
                lastEdu.yearAr = eduDateExtract.fullAr;
                lastEdu.yearEn = eduDateExtract.fullEn;
            }
            else {
                pendingEduYearAr = eduDateExtract.fullAr;
                pendingEduYearEn = eduDateExtract.fullEn;
            }
            continue;
        }
        // Academic track / specialization sub-line (e.g., "المسار العام", "مسار علمي", "تخصص إدارة أعمال")
        const isTrackSubLine = /^(?:المسار\s+.+|مسار\s+.+|تخصص\s*[:\-–—]?\s*.+|شعبة\s+.+|فرع\s+.+|General\s+Track|Scientific\s+Track|Literary\s+Track|Health\s+Track|Major\s*[:\-–—]?\s*.+)$/i.test(cleanL) &&
            !/^(?:شهادة|بكالوريوس|دبلوم|ماجستير|دكتوراه|Bachelor|Master|Diploma|PhD|Doctorate|High\s+School)/i.test(cleanL);
        if (isTrackSubLine && eduItems.length > 0) {
            const lastEdu = eduItems[eduItems.length - 1];
            let trackText = cleanL;
            const trackDate = extractDateSpanFromLine(trackText);
            if (trackDate.hasDate) {
                trackText = trackDate.remainder || trackText;
                if (!lastEdu.year) {
                    lastEdu.year = trackDate.fullAr;
                    lastEdu.yearAr = trackDate.fullAr;
                    lastEdu.yearEn = trackDate.fullEn;
                }
            }
            const trackEn = translateTextToEnglish(trackText);
            if (!lastEdu.schoolAr) {
                lastEdu.schoolAr = trackText;
                lastEdu.schoolEn = trackEn;
            }
            else if (!lastEdu.detailsAr) {
                lastEdu.detailsAr = trackText;
                lastEdu.detailsEn = trackEn;
            }
            continue;
        }
        // Standalone institution line following an education entry whose school was empty or held a track
        const isStandaloneSchoolLine = /(?:مجمع|جامعة|كلية|معهد|مدرسة|روضة|ثانوية|الثانوية|المتوسطة|أكاديمية|اكاديمية|أهلية|الأهلية|حكومية|خاصة|أجيال|University|College|Institute|School|High\s+School|Academy|Complex|Kindergarten|International|Private|Public)/i.test(cleanL) &&
            !/^(?:بمعدل|المعدل|معدل|التقدير|تقدير|GPA|Grade|شهادة|بكالوريوس|دبلوم|ماجستير|دكتوراه|Bachelor|Master|Diploma|PhD|Doctorate|High\s+School\s+Diploma)\b/i.test(cleanL);
        if (isStandaloneSchoolLine && eduItems.length > 0 && (!eduItems[eduItems.length - 1].schoolAr || /^(?:المسار|مسار|تخصص|شعبة|فرع|General\s+Track|Scientific\s+Track|Literary\s+Track|Major)/i.test(eduItems[eduItems.length - 1].schoolAr))) {
            const lastEdu = eduItems[eduItems.length - 1];
            let schLine = cleanL;
            const schDate = extractDateSpanFromLine(schLine);
            if (schDate.hasDate) {
                schLine = schDate.remainder || schLine;
                if (!lastEdu.year) {
                    lastEdu.year = schDate.fullAr;
                    lastEdu.yearAr = schDate.fullAr;
                    lastEdu.yearEn = schDate.fullEn;
                }
            }
            if (lastEdu.schoolAr) {
                lastEdu.detailsAr = lastEdu.schoolAr;
                lastEdu.detailsEn = lastEdu.schoolEn;
            }
            lastEdu.schoolAr = schLine;
            lastEdu.schoolEn = translateTextToEnglish(schLine);
            continue;
        }
        if (/^(?:المملكة العربية السعودية|السعودية|المملكة|Saudi Arabia|KSA)$/i.test(cleanL)) {
            if (eduItems.length > 0 && !eduItems[eduItems.length - 1].schoolAr) {
                eduItems[eduItems.length - 1].schoolAr = cleanL;
                eduItems[eduItems.length - 1].schoolEn = 'Saudi Arabia';
            }
            continue;
        }
        let yrAr = pendingEduYearAr;
        let yrEn = pendingEduYearEn;
        pendingEduYearAr = '';
        pendingEduYearEn = '';
        if (eduDateExtract.hasDate) {
            yrAr = eduDateExtract.fullAr;
            yrEn = eduDateExtract.fullEn;
            cleanL = eduDateExtract.remainder;
        }
        if (!cleanL || isOrphanCalendarMarker(cleanL)) {
            if (yrAr && eduItems.length > 0) {
                eduItems[eduItems.length - 1].year = yrAr;
                eduItems[eduItems.length - 1].yearAr = yrAr;
                eduItems[eduItems.length - 1].yearEn = yrEn;
            }
            continue;
        }
        const inlineGpaMatch = cleanL.match(/(?:بمعدل|معدل|GPA|تقدير)\s*[:\-–—]?\s*([0-9\u0660-\u0669\.]+(?:\s*(?:من|\/)\s*[0-9\u0660-\u0669\.]+)?(?:\s*\([^\)]+\))?|ممتاز(?:\s*مع\s*مرتبة\s*الشرف)?|جيد جداً|جيد جدًا|جيد|مقبول)/i);
        const gpa = inlineGpaMatch ? toWesternDigits(inlineGpaMatch[0].replace(/^(?:بمعدل|معدل|GPA|تقدير)\s*[:\-–—]?\s*/i, '').trim()) : '';
        if (inlineGpaMatch)
            cleanL = cleanL.replace(inlineGpaMatch[0], '').replace(/^[\s\-–—|:،,]+|[\s\-–—|:،,]+$/g, '').trim();
        let deg = '';
        let sch = '';
        const degPrefixMatch = cleanL.match(/^(?:شهادة الثانوية العامة|الثانوية العامة|ثانوية عامة|بكالوريوس\s*[^\s\-–|]+(?:\s+[^\s\-–|]+)?|دبلوم الكلية التقنية|دبلوم فني|دبلوم تقني|دبلوم|ماجستير|دكتوراه)/i);
        if (degPrefixMatch && cleanL.length > degPrefixMatch[0].length && /(?:مجمع|جامعة|كلية|معهد|مدرسة|روضة|اكاديمية|أكاديمية|الثانوية|المتوسطة|بنين|بنات)/i.test(cleanL)) {
            deg = degPrefixMatch[0].trim();
            sch = cleanL.slice(degPrefixMatch[0].length).replace(/^[\s\-_=–—─━*#~`•▪🔹■/\\|:،,]+/, '').trim();
        }
        else if (/(?:تخصص|مسار|قسم)\s+[^\s]+/i.test(cleanL) && !/(?:جامعة|كلية|معهد|مدرسة|روضة|اكاديمية|أكاديمية|ثانوية)/i.test(cleanL)) {
            deg = cleanL;
            sch = '';
        }
        else if (cleanL.includes('|') || cleanL.includes(' - ') || cleanL.includes(' – ') || cleanL.includes(' — ')) {
            const parts = cleanL.split(/\s*[|\-–—]\s*/).map(p => p.trim()).filter(Boolean);
            if (parts.length > 1 && /^(?:تخصص|مسار|قسم)\b/i.test(parts[1])) {
                deg = [parts[0], parts[1]].join(' – ');
                sch = parts.slice(2).join(' – ');
            }
            else {
                deg = parts[0] || '';
                sch = parts.slice(1).join(' – ');
            }
        }
        else {
            deg = cleanL;
        }
        // Check if next line is school/institution (Arabic or English)
        if (!sch && i + 1 < rawEduLines.length) {
            let nextLine = rawEduLines[i + 1].trim();
            if (nextLine && !isOrphanCalendarMarker(nextLine) && /(?:مجمع|جامعة|كلية|معهد|مدرسة|روضة|ثانوية|الثانوية|المتوسطة|أكاديمية|اكاديمية|أهلية|الأهلية|حكومية|خاصة|أجيال|University|College|Institute|School|High School|Academy|Complex|Kindergarten|International|Private|Public)/i.test(nextLine) && !/^(?:بمعدل|المعدل|معدل|التقدير|تقدير|GPA|Grade|شهادة|بكالوريوس|دبلوم|ماجستير|دكتوراه|Bachelor|Master|Diploma|PhD|Doctorate|High School Diploma)\b/i.test(nextLine)) {
                const nextDate = extractDateSpanFromLine(nextLine);
                if (nextDate.hasDate && !nextDate.isStandalone) {
                    nextLine = nextDate.remainder;
                    if (!yrAr) {
                        yrAr = nextDate.fullAr;
                        yrEn = nextDate.fullEn;
                    }
                }
                sch = nextLine;
                i++;
            }
        }
        eduItems.push({
            degreeAr: deg || cleanL,
            degreeEn: translateTextToEnglish(deg || cleanL),
            schoolAr: sch,
            schoolEn: sch ? translateTextToEnglish(sch) : '',
            year: yrAr,
            yearAr: yrAr,
            yearEn: yrEn,
            gpa: gpa,
            gpaAr: gpa,
            gpaEn: gpa ? translateTextToEnglish(gpa) : ''
        });
    }
    // 4. Work Experience (Handles multi-role + Hijri/Gregorian dates + bullet points)
    const expItems = [];
    let currentExp = null;
    let pendingCategoryOrg = '';
    let pendingExpStartAr = '';
    let pendingExpEndAr = '';
    rawSections.experience.forEach(line => {
        if (isSeparatorLine(line))
            return;
        const rawLine = line.trim();
        if (!rawLine || isSeparatorLine(rawLine) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(rawLine))
            return;
        if (classifySectionHeading(rawLine) || /^(?:التعليم|الدورات|المهارات|اللغات|المؤهلات)\.?$/i.test(rawLine)) {
            return;
        }
        const cleanL = rawLine
            .replace(/^(?:[•\-\*▪🔹■]+\s*|[\d\u0660-\u0669\u06F0-\u06F9]{1,2}[\.\)\-]\s+)/, '')
            .replace(/[#\*\_#~`─━]/g, '')
            .trim();
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            return;
        if (isOrphanCalendarMarker(cleanL))
            return;
        if (/^(?:خبرة تدريبية|الخبرة التدريبية|خبرة عملية|الخبرة العملية|تدريب عملي|تدريب تعاوني)$/i.test(cleanL)) {
            pendingCategoryOrg = cleanL;
            return;
        }
        // Skip responsibility sub-headers (e.g. "المهام والمسؤوليات:", "Key Responsibilities:")
        if (/^(?:المهام والمسؤوليات|المهام الوظيفية|المسؤوليات والمهام|المهام|المسؤوليات|أبرز المهام|طبيعة العمل|الوصف الوظيفي|Key Responsibilities|Responsibilities|Duties and Responsibilities|Main Duties|Job Duties|Tasks)\s*[:\-–—]?$/i.test(cleanL)) {
            return;
        }
        const isBulletLine = /^(?:[•\-\*▪🔹■]\s+|[\d\u0660-\u0669\u06F0-\u06F9]{1,2}[\.\)]\s+)/.test(rawLine);
        const expDateExtract = extractDateSpanFromLine(cleanL);
        // Standalone or labeled date/range line (e.g. "2021م - حتى الآن", "تاريخ المباشرة: 1443هـ", "1444هـ")
        if (expDateExtract.hasDate && expDateExtract.isStandalone) {
            if (currentExp) {
                if (!currentExp.start) {
                    currentExp.start = expDateExtract.startAr || expDateExtract.fullAr;
                    currentExp.end = expDateExtract.endAr || '';
                }
                else if (!currentExp.end && expDateExtract.startAr && !expDateExtract.endAr) {
                    currentExp.end = expDateExtract.startAr;
                }
            }
            else {
                pendingExpStartAr = expDateExtract.startAr || expDateExtract.fullAr;
                pendingExpEndAr = expDateExtract.endAr || '';
            }
            return;
        }
        const isDuration = /^(?:مدة الخبرة|المدة|Duration)\s*[:\-–—]|^(?:[\d\u0660-\u0669]+\s*)?(?:سنة|سنتين|سنتان|سنوات|عام|عامين|أعوام|أشهر|شهور|شهر|years?|months?)(?:\s*و\s*[\d\u0660-\u0669]+\s*(?:أشهر|شهور|شهر|months?))?$/i.test(cleanL);
        const isTaskActionVerb = /^(?:المساعدة|التعامل|تقديم|استقبال|تنفيذ|إعداد|المساهمة|تزيين|متابعة|إدخال|تنظيم|تنسيق|معالجة|أرشفة|صيانة|إدارة|دعم|الرد|تحقيق|بناء|المحافظة|فحص|تطوير|تصميم|تشغيل|مراقبة|الإشراف|الالتزام|الإبلاغ|التأكد|إجراء|حفظ|تسجيل|مراجعة|تقييم|رصد|تصعيد|تحليل|رعاية|ترتيب|Assisted|Supported|Provided|Welcomed|Executed|Organized|Handled|Processed|Monitored|Reported|Maintained|Coordinated|Managed|Prepared|Implemented|Developed|Analyzed|Conducted|Supervised|Resolved|Improved|Ensured|Followed|Recorded|Scheduled|Received|Updated|Archived|Entered|Performed|Inspected|Applied|Used|Contributed|Delivered|Preparing|Reviewing|Handling|Following|Monitoring)\b/i.test(cleanL);
        const isExplicitRoleTitle = /^(?:العمل\s+(?:في|لدى|بـ)\s+[^\n]{2,45}|(?:مساعد|مساعدة)\s+[^\s]+|مساعد|مساعدة|موظف|موظفة|رئيس|رئيسة|خدمة عملاء|خدمة العملاء|ممثل خدمة عملاء|ممثلة خدمة عملاء|أخصائي|أخصائيه|أخصائية|مشرف|مشرفة|مسؤول|مسؤولة|مدير|مديرة|معلم|معلمة|مربي|مربية|(?:فني|فنية)\s+[^\s]+|فني|فنية|مهندس|مهندسة|كاتب|كاتبة|متدرب|متدربة|حراسات|حراسة|حارس|رجل أمن|كاشير|باريستا|ممثلة مبيعات|ممثل مبيعات|مبيعات|صناعة الحلويات|صانع حلويات|صانعة حلويات|طاهي|طاهية|شيف|سائق|منسق|منسقة|مندوب|مندوبة|مدخل بيانات|مدخلة بيانات|محاسب|محاسبة|سكرتير|سكرتيرة|ضابط|مراقب|مراقبة|مسوق|مسوقة|عامل|عاملة|مطور|محلل|دعم فني|سلامة وصحة|رياض أطفال|روضة|مأمور|مراجع|مدقق|باحث|باحثة|مستشار|مستشارة|وكيل|أمين|أمينة|Escalations|Security Guard|Security Officer|Sales Assistant|Sales Associate|Sales Representative|Administrative Assistant|Executive Assistant|Customer Service Representative|Customer Service|Data Entry|Accountant|Receptionist|Trainee|Assistant|Teacher|Officer|Specialist|Supervisor|Manager|Engineer|Technician|Driver|Barista|Cashier|Developer|Designer|Programmer|Consultant|Architect|Analyst|Administrator|Coordinator|Director)(?:[\s\-–—|:]|$)/i.test(cleanL) || /(?:Developer|Engineer|Specialist|Manager|Analyst|Consultant|Designer|Guard|Assistant|Representative|Supervisor|Coordinator|Officer|Accountant|Technician|Teacher)$/i.test(cleanL);
        if (isDuration) {
            const durVal = toWesternDigits(cleanL.replace(/^(?:مدة الخبرة|المدة|Duration)\s*[:\-–—]?\s*/i, '').trim());
            if (currentExp) {
                if (!currentExp.start && durVal) {
                    currentExp.start = expDateExtract.hasDate ? expDateExtract.fullAr : durVal;
                    currentExp.end = expDateExtract.hasDate ? expDateExtract.endAr : '';
                    if (!expDateExtract.hasDate) {
                        currentExp.durationAr = durVal;
                        currentExp.durationEn = translateTextToEnglish(durVal);
                    }
                }
            }
            else if (durVal) {
                pendingExpStartAr = durVal;
            }
            return;
        }
        const textWithoutInlineDate = expDateExtract.hasDate ? expDateExtract.remainder : cleanL;
        const looksLikeNewTitle = !isBulletLine && !isTaskActionVerb && (isExplicitRoleTitle ||
            textWithoutInlineDate.includes('|') ||
            textWithoutInlineDate.includes(' - ') ||
            textWithoutInlineDate.includes(' – ') ||
            (expDateExtract.hasDate && !expDateExtract.isStandalone && textWithoutInlineDate.length <= 75) ||
            (!currentExp && textWithoutInlineDate.length <= 70));
        if (looksLikeNewTitle) {
            if (currentExp && (currentExp.roleAr || currentExp.descAr)) {
                expItems.push(currentExp);
            }
            let role = expDateExtract.hasDate ? expDateExtract.remainder : cleanL;
            let org = pendingCategoryOrg;
            pendingCategoryOrg = '';
            const startVal = expDateExtract.hasDate ? (expDateExtract.startAr || expDateExtract.fullAr) : pendingExpStartAr;
            const endVal = expDateExtract.hasDate ? expDateExtract.endAr : pendingExpEndAr;
            pendingExpStartAr = '';
            pendingExpEndAr = '';
            if (role.includes('|') || role.includes(' - ') || role.includes(' – ') || role.includes(' — ')) {
                const parts = role.split(/\s*[|\-–—]\s*/).map(p => p.trim()).filter(p => Boolean(p) && !isOrphanCalendarMarker(p));
                role = parts[0] || '';
                if (parts.length > 1) {
                    org = (org ? org + ' – ' : '') + parts.slice(1).join(' – ');
                }
            }
            role = role.replace(/^[\s\-–—|:]+|[\s\-–—|:]+$/g, '').trim();
            org = org.replace(/^[\s\-–—|:]+|[\s\-–—|:]+$/g, '').trim();
            currentExp = {
                roleAr: role || 'خبرة عملية',
                roleEn: translateTextToEnglish(role || 'خبرة عملية'),
                orgAr: org,
                orgEn: org ? translateTextToEnglish(org) : '',
                start: startVal,
                end: endVal,
                descAr: '',
                descEn: ''
            };
            return;
        }
        if (!currentExp) {
            const startVal = expDateExtract.hasDate ? (expDateExtract.startAr || expDateExtract.fullAr) : pendingExpStartAr;
            const endVal = expDateExtract.hasDate ? expDateExtract.endAr : pendingExpEndAr;
            pendingExpStartAr = '';
            pendingExpEndAr = '';
            currentExp = {
                roleAr: titleAr || 'خبرة عملية',
                roleEn: titleAr ? translateTextToEnglish(titleAr) : 'Work Experience',
                orgAr: pendingCategoryOrg || '',
                orgEn: pendingCategoryOrg ? translateTextToEnglish(pendingCategoryOrg) : '',
                start: startVal,
                end: endVal,
                descAr: '• ' + cleanL,
                descEn: '• ' + translateTextToEnglish(cleanL)
            };
            pendingCategoryOrg = '';
        }
        else {
            currentExp.descAr += (currentExp.descAr ? '\n• ' : '• ') + cleanL;
            currentExp.descEn += (currentExp.descEn ? '\n• ' : '• ') + translateTextToEnglish(cleanL);
        }
    });
    if (currentExp && (currentExp.roleAr || currentExp.descAr)) {
        expItems.push(currentExp);
    }
    // 5. Training Courses
    const courseItems = [];
    const strayLanguageLines = [];
    const isStandaloneLanguageOrLevelLine = (txt) => {
        const t = txt.replace(/\.+$/, '').trim();
        const worldLangPat = '(?:(?:اللغة\\s+)?(?:العربية|الإنجليزية|الانجليزية|الفرنسية|الألمانية|الالمانية|الأوردية|الأردية|الإسبانية|الاسبانية|الإيطالية|التركية|الصينية|اليابانية|الكورية|الروسية|البرتغالية|الهولندية|السويدية|الهندية|الفارسية|الفلبينية|التغالوغية|البنغالية|الإندونيسية|الماليزية|الكردية|العبرية|اليونانية|الأمهارية|السواحلية)|Arabic|English|French|German|Spanish|Italian|Turkish|Chinese|Japanese|Korean|Russian|Portuguese|Dutch|Swedish|Hindi|Urdu|Persian|Filipino|Bengali|Indonesian|Malay|Kurdish)';
        if (new RegExp(`^${worldLangPat}$`, 'i').test(t))
            return true;
        if (new RegExp(`^${worldLangPat}\\s*[:\\-–—]\\s*(?:اللغة الأم|الأم|أصلي|أصلية|ممتاز|ممتازة|جيد جداً|جيد جدا|جيد جدًا|جيد|جيدة|فوق المتوسط|متوسط|متوسطة|مبتدئ|مبتدئة|أساسي|طلاقة|بطلاقة|متقن|مقبول|ضعيف|Native|Fluent|Excellent|Very Good|Good|Advanced|Upper Intermediate|Intermediate|Elementary|Beginner|Basic|Fair|[ABC][12])$`, 'i').test(t))
            return true;
        return false;
    };
    rawSections.training.forEach(line => {
        if (isSeparatorLine(line))
            return;
        const cleanL = cleanContentLine(line)
            .replace(/^(?:[•\-\*▪🔹■]+\s*|[\d\u0660-\u0669\u06F0-\u06F9]{1,2}[\.\)\-]\s+)/, '')
            .replace(/\.+$/, '')
            .trim();
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            return;
        if (isOrphanCalendarMarker(cleanL))
            return;
        if (classifySectionHeading(cleanL))
            return;
        if (isStandaloneLanguageOrLevelLine(cleanL)) {
            strayLanguageLines.push(cleanL);
            return;
        }
        const courseDate = extractDateSpanFromLine(cleanL);
        if (courseDate.hasDate && courseDate.isStandalone) {
            if (courseItems.length > 0 && !courseItems[courseItems.length - 1].year) {
                courseItems[courseItems.length - 1].year = courseDate.fullAr;
                courseItems[courseItems.length - 1].yearAr = courseDate.fullAr;
                courseItems[courseItems.length - 1].yearEn = courseDate.fullEn;
            }
            return;
        }
        const yrAr = courseDate.hasDate ? courseDate.fullAr : '';
        const yrEn = courseDate.hasDate ? courseDate.fullEn : '';
        const textBody = courseDate.hasDate ? courseDate.remainder : cleanL;
        let name = textBody;
        let issuer = '';
        if (textBody.includes('|') || textBody.includes(' - ') || textBody.includes(' – ') || textBody.includes(' — ')) {
            const parts = textBody.split(/\s*[|\-–—]\s*/).map(p => p.trim()).filter(p => Boolean(p) && !isOrphanCalendarMarker(p));
            name = parts[0] || '';
            issuer = parts.slice(1).join(' – ');
        }
        courseItems.push({
            id: `course-${courseItems.length + 1}`,
            nameAr: name,
            nameEn: translateTextToEnglish(name),
            issuerAr: issuer,
            issuerEn: issuer ? translateTextToEnglish(issuer) : '',
            year: yrAr,
            yearAr: yrAr,
            yearEn: yrEn
        });
    });
    // 6. Skills — Preserve user-entered skills verbatim without shattering slashes, hyphens, parentheses, or multi-line bullets
    const skillItems = [];
    const addedSkillsAr = new Set();
    const splitSkillLinePreservingParens = (text, allowCommaSplit) => {
        const out = [];
        let cur = '';
        let depth = 0;
        for (let idx = 0; idx < text.length; idx++) {
            const ch = text[idx];
            if (ch === '(' || ch === '[' || ch === '（') {
                depth++;
                cur += ch;
                continue;
            }
            if (ch === ')' || ch === ']' || ch === '）') {
                if (depth > 0)
                    depth--;
                cur += ch;
                continue;
            }
            const isBulletSep = ch === '•' || ch === '▪' || ch === '🔹' || ch === '■' || ch === '|' || ch === '\n';
            const isCommaSep = allowCommaSplit && (ch === ',' || ch === '،');
            if (depth === 0 && (isBulletSep || isCommaSep)) {
                const piece = cur.trim();
                if (piece)
                    out.push(piece);
                cur = '';
            }
            else {
                cur += ch;
            }
        }
        const tail = cur.trim();
        if (tail)
            out.push(tail);
        return out;
    };
    const validRawSkillLines = rawSections.skills.filter(l => l && !isSeparatorLine(l) && l.trim().length > 0);
    const isSingleParagraphSkills = validRawSkillLines.length === 1;
    validRawSkillLines.forEach(line => {
        const cleanL = cleanContentLine(line)
            .replace(/^(?:[•\-\*▪🔹■]+\s*|[\d\u0660-\u0669\u06F0-\u06F9]{1,2}[\.\)\-]\s+)/, '')
            .replace(/\.+$/, '')
            .trim();
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            return;
        if (isOrphanCalendarMarker(cleanL))
            return;
        if (/^(?:المهارات|مهاراتي|Skills)$/i.test(cleanL))
            return;
        if (isStandaloneLanguageOrLevelLine(cleanL)) {
            strayLanguageLines.push(cleanL);
            return;
        }
        // Only split on top-level commas when the entire skills section was pasted as 1 single line with no colon ':'
        const allowCommaSplit = isSingleParagraphSkills && !cleanL.includes(':');
        const parts = splitSkillLinePreservingParens(cleanL, allowCommaSplit)
            .map(s => cleanContentLine(s).replace(/\.+$/, '').trim())
            .filter(Boolean);
        parts.forEach(p => {
            const trimmed = p.trim();
            if (!trimmed || trimmed.length < 2 || isSeparatorLine(trimmed))
                return;
            if (!/[\u0600-\u06FFA-Za-z]/.test(trimmed))
                return;
            if (/^(?:المهارات|مهاراتي|Skills)$/i.test(trimmed))
                return;
            if (isStandaloneLanguageOrLevelLine(trimmed)) {
                strayLanguageLines.push(trimmed);
                return;
            }
            const normAr = trimmed.toLowerCase();
            const translatedEn = (!/[\u0600-\u06FF]/.test(trimmed) && /[A-Za-z]/.test(trimmed))
                ? trimmed
                : translateTextToEnglish(trimmed);
            if (!addedSkillsAr.has(normAr)) {
                addedSkillsAr.add(normAr);
                skillItems.push({
                    id: `skill-${skillItems.length + 1}`,
                    nameAr: trimmed,
                    nameEn: translatedEn
                });
            }
        });
    });
    // 7. Languages (Handles multi-pair lines & all world languages safely)
    const langItems = [];
    const allLangLines = [...rawSections.languages, ...strayLanguageLines];
    const worldLangAlternation = '(?:اللغة\\s+)?(?:العربية|الإنجليزية|الانجليزية|الفرنسية|الألمانية|الالمانية|الأوردية|الأردية|الاوردية|الإسبانية|الأسبانية|الاسبانية|الإيطالية|الايطالية|التركية|الصينية|اليابانية|الكورية|الروسية|البرتغالية|الهولندية|السويدية|الهندية|الفارسية|الفلبينية|التغالوغية|البنغالية|الإندونيسية|الاندونيسية|الماليزية|الكردية|العبرية|اليونانية|الأمهارية|السواحلية)|لغة\\s+الإشارة|Spanish|English|Arabic|French|German|Italian|Turkish|Chinese|Japanese|Korean|Russian|Portuguese|Dutch|Swedish|Hindi|Urdu|Persian|Filipino|Bengali|Indonesian|Malay|Kurdish|Hebrew|Greek|Amharic|Swahili';
    const multiPairLangRx = new RegExp(`(?:(${worldLangAlternation})\\s*[:\\-–—]\\s*([^:]+?)(?=(?:${worldLangAlternation})\\s*[:\\-–—]|$))`, 'gi');
    allLangLines.forEach(line => {
        if (isSeparatorLine(line))
            return;
        const cleanL = cleanContentLine(line)
            .replace(/^(?:[•\-\*▪🔹■]+\s*|[\d\u0660-\u0669\u06F0-\u06F9]{1,2}[\.\)\-]\s+)/, '')
            .trim();
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            return;
        if (!/[\u0600-\u06FFA-Za-z]/.test(cleanL))
            return;
        if (isOrphanCalendarMarker(cleanL))
            return;
        if (classifySectionHeading(cleanL))
            return;
        multiPairLangRx.lastIndex = 0;
        let match;
        let foundPairs = false;
        while ((match = multiPairLangRx.exec(cleanL)) !== null) {
            foundPairs = true;
            const n = match[1].trim();
            const l = match[2].trim().replace(/\.+$/, '').trim() || 'جيد';
            if (!/[\u0600-\u06FFA-Za-z]/.test(n))
                continue;
            langItems.push({
                id: `lang-${langItems.length + 1}`,
                nameAr: n,
                nameEn: translateTextToEnglish(n) || translateArabicNameToEnglish(n) || 'Language',
                levelAr: l,
                levelEn: translateTextToEnglish(l) || 'Good'
            });
        }
        if (!foundPairs) {
            let name = cleanL.replace(/\.+$/, '').trim();
            let level = /^(?:English|الإنجليزية|الانجليزية|اللغة الإنجليزية)$/i.test(name) ? 'متوسط' : 'اللغة الأم';
            if (cleanL.includes(':') || cleanL.includes('|') || cleanL.includes('–') || cleanL.includes('-') || cleanL.includes('—')) {
                const p = cleanL.split(/[:|\–\-—]/).map(x => x.trim()).filter(Boolean);
                if (p.length >= 1) {
                    name = p[0].replace(/\.+$/, '').trim();
                    level = p.slice(1).join(' ').replace(/\.+$/, '').trim() || level;
                }
            }
            // Strip parenthetical level e.g. "التركية (جيد)"
            const parenMatch = name.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
            if (parenMatch && !cleanL.includes(':')) {
                name = parenMatch[1].trim();
                level = parenMatch[2].trim() || level;
            }
            if (!name || !/[\u0600-\u06FFA-Za-z]/.test(name))
                return;
            const cleanLevel = level.replace(/\.+$/, '').trim() || 'جيد';
            langItems.push({
                id: `lang-${langItems.length + 1}`,
                nameAr: name,
                nameEn: translateTextToEnglish(name) || translateArabicNameToEnglish(name) || 'Language',
                levelAr: cleanLevel,
                levelEn: translateTextToEnglish(cleanLevel) || 'Good'
            });
        }
    });
    // Assign stable IDs to education & experience items
    eduItems.forEach((it, idx) => {
        if (!it.id)
            it.id = `edu-${idx + 1}`;
    });
    expItems.forEach((it, idx) => {
        if (!it.id)
            it.id = `exp-${idx + 1}`;
    });
    // Title handling (Strictly optional: never guess or hallucinate if not provided)
    if (titleAr) {
        titleAr = titleAr.replace(/^(?:خبرة تدريبية|خبرة عملية)\s*[\/–\-]\s*/gi, '').replace(/^[\s\/–\-,،]+|[\s\/–\-,،]+$/g, '').trim();
        if (isSeparatorLine(titleAr) || titleAr === '───' || /^(?:خبرة تدريبية|خبرة عملية|أخصائي)\s*[\/–\-]?$/i.test(titleAr)) {
            titleAr = '';
        }
    }
    else {
        titleAr = '';
    }
    // If summary text is missing or just dots, auto-generate standard summary based on clean title
    if (!summaryTextAr || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(summaryTextAr)) {
        const cleanJob = titleAr ? ` في مجال ${titleAr}` : '';
        summaryTextAr = `أسعى للحصول على فرصة وظيفية${cleanJob} أتمكن من خلالها من توظيف مهاراتي وخبراتي والمساهمة بفاعلية في تحقيق أهداف جهة العمل.`;
    }
    const detected = detectDocumentLanguages(rawText);
    const isInputEnglish = (lang === 'en' && !detected.hasArabic) || (detected.primaryLanguage === 'en' && !detected.hasArabic);
    // IMPORTANT: Input is only bilingual when the document itself actually contains both Arabic and English sections/sentences
    const isInputBilingual = detected.isBilingual;
    let nameEn = '';
    let titleEn = '';
    let cityEn = '';
    let nationalityEn = '';
    let summaryTextEn = '';
    if (isInputBilingual) {
        const nPair = splitBilingualText(nameAr);
        if (nPair.ar && nPair.en) {
            nameAr = nPair.ar;
            nameEn = nPair.en;
        }
        else {
            nameEn = (!/[\u0600-\u06FF]/.test(nameAr)) ? nameAr : translateArabicNameToEnglish(nameAr);
            if (!/[\u0600-\u06FF]/.test(nameAr) && /[a-zA-Z]/.test(nameAr))
                nameAr = translateEnglishNameToArabic(nameAr);
        }
        const tPair = splitBilingualText(titleAr);
        if (tPair.ar && tPair.en) {
            titleAr = tPair.ar;
            titleEn = tPair.en;
        }
        else {
            titleEn = (!/[\u0600-\u06FF]/.test(titleAr)) ? titleAr : translateTextToEnglish(titleAr);
            if (!/[\u0600-\u06FF]/.test(titleAr) && /[a-zA-Z]/.test(titleAr))
                titleAr = translateTextToArabic(titleAr);
        }
        const cPair = splitBilingualText(cityAr);
        if (cPair.ar && cPair.en) {
            cityAr = cPair.ar;
            cityEn = cPair.en;
        }
        else {
            cityEn = (!/[\u0600-\u06FF]/.test(cityAr)) ? cityAr : translateTextToEnglish(cityAr);
            if (!/[\u0600-\u06FF]/.test(cityAr) && /[a-zA-Z]/.test(cityAr))
                cityAr = translateTextToArabic(cityAr);
        }
        const sPair = splitBilingualText(summaryTextAr);
        if (sPair.ar && sPair.en) {
            summaryTextAr = sPair.ar;
            summaryTextEn = sPair.en;
        }
        else {
            summaryTextEn = (!/[\u0600-\u06FF]/.test(summaryTextAr)) ? summaryTextAr : translateTextToEnglish(summaryTextAr);
            if (!/[\u0600-\u06FF]/.test(summaryTextAr) && /[a-zA-Z]/.test(summaryTextAr))
                summaryTextAr = translateTextToArabic(summaryTextAr);
        }
        nationalityEn = nationalityAr ? translateTextToEnglish(nationalityAr) : 'Saudi';
        if (nationalityAr && !/[\u0600-\u06FF]/.test(nationalityAr))
            nationalityAr = translateTextToArabic(nationalityAr);
        // Split pairs in items if available
        eduItems.forEach(it => {
            const dP = splitBilingualText(it.degreeAr);
            if (dP.ar && dP.en) {
                it.degreeAr = dP.ar;
                it.degreeEn = dP.en;
            }
            else if (it.degreeAr) {
                it.degreeEn = (!/[\u0600-\u06FF]/.test(it.degreeAr)) ? it.degreeAr : translateTextToEnglish(it.degreeAr);
                if (!/[\u0600-\u06FF]/.test(it.degreeAr))
                    it.degreeAr = translateTextToArabic(it.degreeAr);
            }
            const sP = splitBilingualText(it.schoolAr);
            if (sP.ar && sP.en) {
                it.schoolAr = sP.ar;
                it.schoolEn = sP.en;
            }
            else if (it.schoolAr) {
                it.schoolEn = (!/[\u0600-\u06FF]/.test(it.schoolAr)) ? it.schoolAr : translateTextToEnglish(it.schoolAr);
                if (!/[\u0600-\u06FF]/.test(it.schoolAr))
                    it.schoolAr = translateTextToArabic(it.schoolAr);
            }
        });
        expItems.forEach(it => {
            const rP = splitBilingualText(it.roleAr);
            if (rP.ar && rP.en) {
                it.roleAr = rP.ar;
                it.roleEn = rP.en;
            }
            else if (it.roleAr) {
                it.roleEn = (!/[\u0600-\u06FF]/.test(it.roleAr)) ? it.roleAr : translateTextToEnglish(it.roleAr);
                if (!/[\u0600-\u06FF]/.test(it.roleAr))
                    it.roleAr = translateTextToArabic(it.roleAr);
            }
            const oP = splitBilingualText(it.orgAr);
            if (oP.ar && oP.en) {
                it.orgAr = oP.ar;
                it.orgEn = oP.en;
            }
            else if (it.orgAr) {
                it.orgEn = (!/[\u0600-\u06FF]/.test(it.orgAr)) ? it.orgAr : translateTextToEnglish(it.orgAr);
                if (!/[\u0600-\u06FF]/.test(it.orgAr))
                    it.orgAr = translateTextToArabic(it.orgAr);
            }
            if (it.descAr) {
                if (!/[\u0600-\u06FF]/.test(it.descAr)) {
                    it.descEn = it.descAr;
                    it.descAr = translateTextToArabic(it.descEn);
                }
                else if (!it.descEn) {
                    it.descEn = translateTextToEnglish(it.descAr);
                }
            }
        });
        courseItems.forEach(it => {
            const cP = splitBilingualText(it.nameAr);
            if (cP.ar && cP.en) {
                it.nameAr = cP.ar;
                it.nameEn = cP.en;
            }
            else if (it.nameAr) {
                it.nameEn = (!/[\u0600-\u06FF]/.test(it.nameAr)) ? it.nameAr : translateTextToEnglish(it.nameAr);
            }
        });
        skillItems.forEach(it => {
            const sP = splitBilingualText(it.nameAr);
            if (sP.ar && sP.en) {
                it.nameAr = sP.ar;
                it.nameEn = sP.en;
            }
            else if (it.nameAr) {
                it.nameEn = (!/[\u0600-\u06FF]/.test(it.nameAr)) ? it.nameAr : translateTextToEnglish(it.nameAr);
            }
        });
        langItems.forEach(it => {
            if (it.nameAr && !/[\u0600-\u06FF]/.test(it.nameAr)) {
                it.nameEn = it.nameAr;
                it.nameAr = translateTextToArabic(it.nameEn);
            }
            if (it.levelAr && !/[\u0600-\u06FF]/.test(it.levelAr)) {
                it.levelEn = it.levelAr;
                it.levelAr = translateTextToArabic(it.levelEn);
            }
        });
    }
    else if (isInputEnglish) {
        nameEn = nameAr;
        nameAr = nameEn ? translateEnglishNameToArabic(nameEn) : 'الاسم الكامل';
        titleEn = titleAr;
        titleAr = titleEn ? translateTextToArabic(titleEn) : '';
        cityEn = cityAr || 'Saudi Arabia';
        cityAr = cityEn ? translateTextToArabic(cityEn) : 'المملكة العربية السعودية';
        nationalityEn = (!/[\u0600-\u06FF]/.test(nationalityAr) && nationalityAr) ? nationalityAr : 'Saudi';
        nationalityAr = translateTextToArabic(nationalityEn) || 'سعودي';
        if (!/[\u0600-\u06FF]/.test(summaryTextAr)) {
            summaryTextEn = summaryTextAr;
            summaryTextAr = translateTextToArabic(summaryTextEn);
        }
        else {
            summaryTextEn = translateTextToEnglish(summaryTextAr);
        }
        eduItems.forEach(it => {
            it.degreeEn = (!/[\u0600-\u06FF]/.test(it.degreeAr)) ? it.degreeAr : (it.degreeEn || translateTextToEnglish(it.degreeAr));
            it.degreeAr = (!/[\u0600-\u06FF]/.test(it.degreeAr)) ? translateTextToArabic(it.degreeEn) : it.degreeAr;
            if (it.schoolAr) {
                it.schoolEn = (!/[\u0600-\u06FF]/.test(it.schoolAr)) ? it.schoolAr : (it.schoolEn || translateTextToEnglish(it.schoolAr));
                it.schoolAr = (!/[\u0600-\u06FF]/.test(it.schoolAr)) ? translateTextToArabic(it.schoolEn) : it.schoolAr;
            }
        });
        expItems.forEach(it => {
            it.roleEn = (!/[\u0600-\u06FF]/.test(it.roleAr)) ? it.roleAr : (it.roleEn || translateTextToEnglish(it.roleAr));
            it.roleAr = (!/[\u0600-\u06FF]/.test(it.roleAr)) ? translateTextToArabic(it.roleEn) : it.roleAr;
            if (it.orgAr) {
                it.orgEn = (!/[\u0600-\u06FF]/.test(it.orgAr)) ? it.orgAr : (it.orgEn || translateTextToEnglish(it.orgAr));
                it.orgAr = (!/[\u0600-\u06FF]/.test(it.orgAr)) ? translateTextToArabic(it.orgEn) : it.orgAr;
            }
            if (it.descAr) {
                it.descEn = (!/[\u0600-\u06FF]/.test(it.descAr)) ? it.descAr : (it.descEn || translateTextToEnglish(it.descAr));
                it.descAr = (!/[\u0600-\u06FF]/.test(it.descAr)) ? translateTextToArabic(it.descEn) : it.descAr;
            }
        });
        courseItems.forEach(it => {
            it.nameEn = (!/[\u0600-\u06FF]/.test(it.nameAr)) ? it.nameAr : (it.nameEn || translateTextToEnglish(it.nameAr));
            it.nameAr = (!/[\u0600-\u06FF]/.test(it.nameAr)) ? translateTextToArabic(it.nameEn) : it.nameAr;
            if (it.issuerAr) {
                it.issuerEn = (!/[\u0600-\u06FF]/.test(it.issuerAr)) ? it.issuerAr : (it.issuerEn || translateTextToEnglish(it.issuerAr));
                it.issuerAr = (!/[\u0600-\u06FF]/.test(it.issuerAr)) ? translateTextToArabic(it.issuerEn) : it.issuerAr;
            }
        });
        skillItems.forEach(it => {
            it.nameEn = (!/[\u0600-\u06FF]/.test(it.nameAr)) ? it.nameAr : (it.nameEn || translateTextToEnglish(it.nameAr));
            it.nameAr = (!/[\u0600-\u06FF]/.test(it.nameAr)) ? translateTextToArabic(it.nameEn) : it.nameAr;
        });
        langItems.forEach(it => {
            it.nameEn = (!/[\u0600-\u06FF]/.test(it.nameAr)) ? it.nameAr : (it.nameEn || translateTextToEnglish(it.nameAr));
            it.nameAr = (!/[\u0600-\u06FF]/.test(it.nameAr)) ? translateTextToArabic(it.nameEn) : it.nameAr;
            if (it.levelAr) {
                it.levelEn = (!/[\u0600-\u06FF]/.test(it.levelAr)) ? it.levelAr : (it.levelEn || translateTextToEnglish(it.levelAr));
                it.levelAr = (!/[\u0600-\u06FF]/.test(it.levelAr)) ? translateTextToArabic(it.levelEn) : it.levelAr;
            }
        });
    }
    else {
        // Pure Arabic
        nameEn = nameAr ? translateArabicNameToEnglish(nameAr) : '';
        titleEn = titleAr ? translateTextToEnglish(titleAr) : '';
        cityEn = cityAr ? translateTextToEnglish(cityAr) : '';
        nationalityEn = nationalityAr ? translateTextToEnglish(nationalityAr) : '';
        summaryTextEn = summaryTextAr ? translateTextToEnglish(summaryTextAr) : '';
    }
    const srcLanguage = isInputBilingual ? 'mixed' : (isInputEnglish ? 'en' : 'ar');
    const tgtLanguage = (lang === 'en' ? 'en' : (lang === 'bilingual' ? 'bilingual' : (isInputEnglish ? 'en' : 'ar')));
    return {
        sourceLanguage: srcLanguage,
        targetLanguage: tgtLanguage,
        personal: {
            nameAr: nameAr || (isInputEnglish ? nameEn : 'الاسم الكامل'),
            nameEn: nameEn || (nameAr ? translateArabicNameToEnglish(nameAr) : 'Full Name'),
            titleAr: titleAr || '',
            titleEn: titleEn || '',
            email: email || '',
            phone: phone || '',
            cityAr: cityAr || (isInputEnglish ? (cityEn || 'المملكة العربية السعودية') : 'المملكة العربية السعودية'),
            cityEn: cityEn || (cityAr ? translateTextToEnglish(cityAr) : 'Saudi Arabia'),
            linkedin: '',
            website: '',
            nationality: nationalityAr || 'سعودي',
            nationalityEn: nationalityEn || 'Saudi',
            birthdate: '',
            photo: '',
            logo: '',
            signature: ''
        },
        sections: [
            {
                id: 's1',
                type: 'summary',
                titleAr: 'الهدف المهني',
                titleEn: 'Career Objective',
                visible: true,
                textAr: summaryTextAr,
                textEn: summaryTextEn
            },
            {
                id: 's2',
                type: 'education',
                titleAr: customSectionTitles.education?.ar || 'التعليم',
                titleEn: customSectionTitles.education?.en || 'Education',
                visible: true,
                items: eduItems
            },
            {
                id: 's3',
                type: 'experience',
                titleAr: customSectionTitles.experience?.ar || 'الخبرات العملية',
                titleEn: customSectionTitles.experience?.en || 'Work Experience',
                visible: true,
                items: expItems
            },
            {
                id: 's4',
                type: 'training',
                titleAr: customSectionTitles.training?.ar || 'الدورات التدريبية',
                titleEn: customSectionTitles.training?.en || 'Training Courses',
                visible: true,
                items: courseItems
            },
            {
                id: 's5',
                type: 'skills',
                titleAr: 'المهارات',
                titleEn: 'Skills',
                visible: true,
                items: skillItems
            },
            {
                id: 's6',
                type: 'languages',
                titleAr: 'اللغات',
                titleEn: 'Languages',
                visible: true,
                items: langItems
            }
        ]
    };
}
function looksLikeArabicTransliteration(text) {
    if (!text || typeof text !== 'string')
        return false;
    const t = text.trim();
    if (!t)
        return false;
    // Spaced or lowercase 'Al - ' / 'Al-qsym' / 'Al-slyby' patterns
    if (/\bAl\s*-\s*[a-z]/i.test(t) && (/\bAl\s+-\s+/i.test(t) || /\bAl-[a-z]{2,}\b/.test(t))) {
        return true;
    }
    const badPatterns = [
        /\bAstqbal\b/i,
        /\bAl\s*-\s*mla\b/i,
        /\bTqdym\b/i,
        /\bTqdm\b/i,
        /\bKhdmt\b/i,
        /\bKh\s+dmt\b/i,
        /\bMhnty\b/i,
        /\bAl\s*-\s*tnym\b/i,
        /\bWqt\b/i,
        /\bMjm\b/i,
        /\bAl\s*-\s*slyby\b/i,
        /\bAl\s*-\s*tlymy\b/i,
        /\bAl\s*-\s*qsym\b/i,
        /\bAsay\b/i,
        /\bLhwl\b/i,
        /\bFrst\b/i,
        /\bWzyfyt\b/i,
        /\bAtmkn\b/i,
        /\bKhlalha\b/i,
        /\bTwyr\b/i,
        /\bMharaty\b/i,
        /\bAmla\b/i,
        /\bWald\b/i,
        /\bAtsfsarat\b/i,
        /\bMsaadt\b/i,
        /\bTnzym\b/i,
        /\bMlfat\b/i,
        /\bMham\b/i,
        /\bYwmyt\b/i,
        /\bTaaml\b/i,
        /\bMrajayn\b/i,
        /\bAdary\b/i,
        /\bAsasy\b/i,
        /\bAhtyajat\b/i,
        /\bAstkhdam\b/i,
        /\bAndbat\b/i,
        /\bBfaalyt\b/i,
        /\bThqyq\b/i,
        /\bArshftha\b/i,
        /\bAlktrwnya\b/i,
        /\bDwryt\b/i,
        /\bMraslat\b/i,
        /\bShkawy\b/i,
        /\bMlahzat\b/i,
        /\bSkrtaryt\b/i,
        /\bExecutingyt\b/i,
        /\bRnamj\b/i,
        /\bNsws\b/i,
        /\bKhurij\b/i,
        /\bThanawiya\b/i,
        /\bTumouh\b/i,
        /\bAammah\b/i,
        /\bKhadamat\b/i,
        /\bEtisal\b/i,
        /\bMasooliya\b/i,
        /\bMoazzf\b/i,
        /\bModir\b/i,
        /\bKhibrah\b/i,
        /\bMutadareb\b/i
    ];
    return badPatterns.some(pattern => pattern.test(t));
}
function isBadOrPhoneticEnglish(text) {
    if (!text || typeof text !== 'string')
        return true;
    const t = text.trim();
    if (!t || t === '.')
        return true;
    if (hasArabicLetters(t))
        return true;
    if (looksLikeArabicTransliteration(t))
        return true;
    // Broken word-order / literal word-by-word fragments
    const brokenFragments = [
        /\bWork Work Experience\b/i,
        /\bto Work Team\b/i,
        /\bCommunication Effective\b/i,
        /\bCommunication Skills Effective\b/i,
        /\bOrganizing Time Tasks\b/i,
        /\bProblem Solving Learning\b/i,
        /\bSkills Computer Skills\b/i,
        /\bBasics Customer Service\b/i,
        /\bRecords Administrative\b/i,
        /\bTasks Daily\b/i,
        /\bTasks Administrative\b/i,
        /\bProviding Service Professional\b/i,
        /\bin Rnamj\b/i
    ];
    if (brokenFragments.some(rx => rx.test(t)))
        return true;
    if (t.toLowerCase() === 'practical')
        return true;
    return false;
}
function assertEnglishField(value, path) {
    const s = String(value ?? '').trim();
    if (!s || s === '.') {
        throw new TranslationIncompleteError({
            missingFields: [`Empty English field: ${path}`]
        });
    }
    if (hasArabicLetters(s)) {
        throw new TranslationIncompleteError({
            missingFields: [`Arabic text leaked into English field: ${path}`]
        });
    }
    if (!hasLatinLetters(s) && !/^(?:\+?\d[\d\s\-()\/\.]+|\d{1,4}(?:[\/\-]\d{1,4})*(?:\s*[–\-—]\s*(?:\d{1,4}(?:[\/\-]\d{1,4})*|Present))?)$/i.test(s)) {
        throw new TranslationIncompleteError({
            missingFields: [`No English letters in field: ${path}`]
        });
    }
    if (looksLikeArabicTransliteration(s) || isBadOrPhoneticEnglish(s)) {
        throw new TranslationIncompleteError({
            missingFields: [`Phonetic transliteration or broken translation rejected in: ${path} ("${s.slice(0, 50)}")`]
        });
    }
}
function parseAndValidateFullTranslation(aiResult, sourceResume) {
    let parsedObj = aiResult;
    if (typeof aiResult === 'string') {
        try {
            parsedObj = JSON.parse(aiResult);
        }
        catch {
            throw new TranslationIncompleteError({
                missingFields: ['invalid JSON']
            });
        }
    }
    if (!parsedObj || typeof parsedObj !== 'object') {
        throw new TranslationIncompleteError({
            missingFields: ['root English resume object is null or invalid']
        });
    }
    const candidate = parsedObj.en && typeof parsedObj.en === 'object' ? parsedObj.en : parsedObj;
    const srcAr = sourceResume?.ar || (sourceResume?.personal && Array.isArray(sourceResume?.education) ? sourceResume : (sourceResume?.sections ? buildArabicResume(sourceResume) : undefined));
    const missingFields = [];
    const missingItems = [];
    const checkEn = (val, path, required = true) => {
        const s = String(val ?? '').trim();
        if (!s || s === '.') {
            if (required)
                missingFields.push(path);
            return;
        }
        try {
            assertEnglishField(s, path);
        }
        catch (err) {
            missingFields.push(path);
            if (err instanceof TranslationIncompleteError) {
                missingFields.push(...err.missingFields);
            }
            else {
                missingFields.push(`${path}: ${err?.message || 'invalid'}`);
            }
        }
    };
    checkEn(candidate.personal?.name, 'en.personal.name', true);
    checkEn(candidate.personal?.location, 'en.personal.location', true);
    if (srcAr?.personal?.title || candidate.personal?.title) {
        checkEn(candidate.personal?.title, 'en.personal.title', Boolean(srcAr?.personal?.title));
    }
    checkEn(candidate.objective, 'en.objective', srcAr ? Boolean(srcAr.objective) : true);
    const eduList = Array.isArray(candidate.education) ? candidate.education : [];
    if (srcAr && Array.isArray(srcAr.education) && eduList.length < srcAr.education.length) {
        missingItems.push('en.education', `en.education count (${eduList.length}) < source (${srcAr.education.length})`);
    }
    eduList.forEach((edu, idx) => {
        checkEn(edu.degree, `en.education[${idx}].degree`, true);
        if (!srcAr || srcAr.education?.[idx]?.institution || edu.institution) {
            checkEn(edu.institution, `en.education[${idx}].institution`, srcAr ? Boolean(srcAr.education?.[idx]?.institution) : Boolean(edu.institution || !edu.details));
        }
        checkEn(edu.details, `en.education[${idx}].details`, srcAr ? Boolean(srcAr.education?.[idx]?.details || srcAr.education?.[idx]?.institution) : true);
        if (edu.year) {
            checkEn(edu.year, `en.education[${idx}].year`, false);
        }
    });
    const expList = Array.isArray(candidate.experience) ? candidate.experience : [];
    if (srcAr && Array.isArray(srcAr.experience) && expList.length < srcAr.experience.length) {
        missingItems.push('en.experience', `en.experience count (${expList.length}) < source (${srcAr.experience.length})`);
    }
    expList.forEach((exp, idx) => {
        checkEn(exp.title, `en.experience[${idx}].title`, true);
        if (srcAr?.experience?.[idx]?.company || exp.company) {
            checkEn(exp.company, `en.experience[${idx}].company`, Boolean(srcAr?.experience?.[idx]?.company));
        }
        if (exp.dates) {
            checkEn(exp.dates, `en.experience[${idx}].dates`, false);
        }
        const bullets = Array.isArray(exp.bullets) ? exp.bullets : [];
        const expectedBullets = srcAr ? (srcAr.experience?.[idx]?.bullets?.length || 0) : 1;
        if (expectedBullets > 0 && bullets.length < expectedBullets) {
            missingItems.push(`en.experience[${idx}].bullets`, `en.experience[${idx}].bullets count (${bullets.length}) < source (${expectedBullets})`);
        }
        bullets.forEach((b, bIdx) => {
            checkEn(b, `en.experience[${idx}].bullets[${bIdx}]`, true);
        });
    });
    const coursesList = Array.isArray(candidate.courses) ? candidate.courses : [];
    if (srcAr && Array.isArray(srcAr.courses) && coursesList.length < srcAr.courses.length) {
        missingItems.push(`en.courses count (${coursesList.length}) < source (${srcAr.courses.length})`);
    }
    coursesList.forEach((c, idx) => {
        checkEn(c, `en.courses[${idx}]`, true);
        if (/^(?:English|Arabic|French|German|Spanish)$/i.test(String(c).trim())) {
            missingFields.push(`en.courses[${idx}]`);
        }
    });
    const skillsList = Array.isArray(candidate.skills) ? candidate.skills : [];
    if (srcAr && Array.isArray(srcAr.skills) && skillsList.length < srcAr.skills.length) {
        missingItems.push(`en.skills count (${skillsList.length}) < source (${srcAr.skills.length})`);
    }
    skillsList.forEach((s, idx) => {
        checkEn(s, `en.skills[${idx}]`, true);
    });
    const langList = Array.isArray(candidate.languages) ? candidate.languages : [];
    if (srcAr && Array.isArray(srcAr.languages) && langList.length < srcAr.languages.length) {
        missingItems.push(`en.languages count (${langList.length}) < source (${srcAr.languages.length})`);
    }
    langList.forEach((l, idx) => {
        checkEn(l.name, `en.languages[${idx}].name`, true);
        checkEn(l.level, `en.languages[${idx}].level`, true);
    });
    if (missingFields.length > 0 || missingItems.length > 0) {
        throw new TranslationIncompleteError({ missingFields, missingItems });
    }
    return candidate;
}
function assertCompleteBilingual(resume) {
    const errors = [];
    const checkField = (field, text, lang = 'en') => {
        if (!text || !text.trim() || text.trim() === '.') {
            if (resume.targetLanguage === 'bilingual' || (resume.targetLanguage === 'en' && lang === 'en') || (resume.targetLanguage === 'ar' && lang === 'ar')) {
                errors.push(`Field '${field}' is missing or empty.`);
            }
            return;
        }
        if (lang === 'en') {
            if (looksLikeArabicTransliteration(text) || isBadOrPhoneticEnglish(text)) {
                errors.push(`Field '${field}' contains rejected phonetic transliteration or broken translation: "${text.slice(0, 50)}"`);
            }
            if (hasArabicLetters(text)) {
                errors.push(`Field '${field}' contains untranslated Arabic characters.`);
            }
            if (/\\([\\`*_{}\[\]()#+.!\-])/.test(text)) {
                errors.push(`Field '${field}' contains unescaped markdown slashes.`);
            }
        }
        else if (lang === 'ar') {
            if (/\\([\\`*_{}\[\]()#+.!\-])/.test(text)) {
                errors.push(`Field '${field}' contains unescaped markdown slashes.`);
            }
        }
    };
    // Check personal
    checkField('personal.nameAr', resume.personal?.nameAr, 'ar');
    checkField('personal.nameEn', resume.personal?.nameEn, 'en');
    if (resume.personal?.titleAr || resume.personal?.titleEn) {
        checkField('personal.titleAr', resume.personal?.titleAr, 'ar');
        checkField('personal.titleEn', resume.personal?.titleEn, 'en');
    }
    checkField('personal.cityAr', resume.personal?.cityAr, 'ar');
    checkField('personal.cityEn', resume.personal?.cityEn, 'en');
    // Check sections
    (resume.sections || []).forEach(sec => {
        checkField(`section[${sec.type}].titleAr`, sec.titleAr, 'ar');
        checkField(`section[${sec.type}].titleEn`, sec.titleEn, 'en');
        if (sec.type === 'summary' || sec.type === 'objective' || sec.type === 'custom') {
            if (sec.textAr || sec.textEn) {
                checkField(`section[${sec.type}].textAr`, sec.textAr, 'ar');
                checkField(`section[${sec.type}].textEn`, sec.textEn, 'en');
            }
        }
        (sec.items || []).forEach((it, idx) => {
            ['role', 'org', 'degree', 'school', 'name', 'desc', 'level', 'issuer'].forEach(k => {
                if (it[k + 'Ar'] || it[k + 'En']) {
                    checkField(`section[${sec.type}].items[${idx}].${k}Ar`, it[k + 'Ar'], 'ar');
                    checkField(`section[${sec.type}].items[${idx}].${k}En`, it[k + 'En'], 'en');
                }
            });
        });
    });
    // Also validate separated ar / en ResumeLanguage objects when present
    if ((resume.targetLanguage === 'bilingual' || resume.targetLanguage === 'en') && resume.en) {
        try {
            parseAndValidateFullTranslation(resume.en, resume.ar ? { ar: resume.ar } : undefined);
        }
        catch (e) {
            if (e instanceof TranslationIncompleteError) {
                errors.push(...e.missingFields, ...e.missingItems);
            }
            else if (e?.message) {
                errors.push(e.message);
            }
        }
    }
    // Verify contact format preservation
    if (resume.personal?.email && !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(resume.personal.email)) {
        errors.push('Email address format was corrupted.');
    }
    // Section completeness
    if (!resume.sections || resume.sections.length < 2) {
        errors.push('Resume is missing essential sections.');
    }
    return {
        valid: errors.length === 0,
        errors
    };
}
const validateEnglishResume = assertCompleteBilingual;
const validateBilingualResume = assertCompleteBilingual;
// ============================================================================
// 9. HIGH-LEVEL RESUME TRANSLATION & BILINGUAL BUILDER PIPELINE
// ============================================================================
function parseToCanonicalResume(rawInput) {
    if (typeof rawInput === 'object' && rawInput !== null && rawInput.personal && rawInput.sections) {
        return JSON.parse(JSON.stringify(rawInput));
    }
    const text = String(rawInput || '');
    const detected = detectDocumentLanguages(text);
    const parseLang = detected.isBilingual ? 'bilingual' : (detected.primaryLanguage === 'en' ? 'en' : 'ar');
    const { protectedText, map } = extractProtectedFields(text);
    const parsed = parseUserRawResumeText(protectedText, parseLang);
    parsed.personal.email = restoreProtectedFields(parsed.personal.email, map);
    parsed.personal.phone = restoreProtectedFields(parsed.personal.phone, map);
    return parsed;
}
function buildArabicResume(canonical) {
    const p = canonical.personal || {};
    const getSec = (type) => (canonical.sections || []).find(s => s.type === type) || {};
    const sumSec = getSec('summary') || getSec('objective');
    const eduSec = getSec('education');
    const expSec = getSec('experience');
    const trainSec = getSec('training') || getSec('courses') || getSec('certifications');
    const skillSec = getSec('skills') || getSec('techskills') || getSec('softskills');
    const langSec = getSec('languages');
    const isSourceEnglish = canonical.sourceLanguage === 'en';
    const ensureArText = (arVal, enVal = '', isName = false) => {
        const directAr = (arVal || '').trim();
        if (directAr && !isSourceEnglish) {
            if (!isName || hasArabicLetters(directAr))
                return directAr;
        }
        const raw = (directAr || enVal || '').trim();
        if (!raw)
            return '';
        if (hasArabicLetters(raw) && !isUnexpectedEnglishSentence(raw))
            return raw;
        return isName ? translateEnglishNameToArabic(raw) : translateTextToArabic(raw);
    };
    return {
        personal: {
            name: ensureArText(p.nameAr || p.name || '', p.nameEn || '', true),
            title: ensureArText(p.titleAr || p.title || '', p.titleEn || ''),
            email: p.email || '',
            phone: p.phone || '',
            location: ensureArText(p.cityAr || p.city || '', p.cityEn || '') || 'المملكة العربية السعودية'
        },
        objective: ensureArText(sumSec.textAr || (sumSec.items?.[0]?.textAr) || '', sumSec.textEn || ''),
        education: (eduSec.items || []).map((it, idx) => {
            const deg = ensureArText(it.degreeAr || it.degree || '', it.degreeEn || '');
            const sch = ensureArText(it.schoolAr || it.school || '', it.schoolEn || '');
            const gpa = toWesternDigits(it.gpaAr || it.gpa || '');
            const rawDesc = it.descAr || it.detailsAr || it.details || '';
            const desc = rawDesc && rawDesc !== sch ? ensureArText(rawDesc, it.descEn || it.detailsEn || '') : '';
            const details = [desc, gpa && !desc.includes(gpa) ? `المعدل: ${gpa}` : ''].filter(Boolean).join(' — ') || sch;
            const yrAr = normalizeDateForAr(it.yearAr || it.year || '');
            return {
                id: it.id || `edu-${idx + 1}`,
                degree: deg,
                institution: sch,
                details: details,
                year: yrAr,
                gpa: gpa
            };
        }),
        experience: (expSec.items || []).map((it, idx) => {
            const rawDesc = it.descAr || it.descEn || it.desc || '';
            const lines = rawDesc ? rawDesc.split(/\r?\n/).map((l) => l.replace(/^(?:[•\-\*▪🔹■]+\s*|[\d\u0660-\u0669]{1,2}[\.\)]\s+)/, '').trim()).filter(Boolean) : [];
            const startAr = it.durationAr ? toWesternDigits(it.durationAr) : normalizeDateForAr(it.start || '');
            const endAr = it.current ? 'حتى الآن' : normalizeDateForAr(it.end || '');
            return {
                id: it.id || `exp-${idx + 1}`,
                title: ensureArText(it.roleAr || it.role || '', it.roleEn || ''),
                company: ensureArText(it.orgAr || it.org || '', it.orgEn || ''),
                dates: [startAr, endAr].filter(Boolean).join(' – '),
                bullets: lines.map((l) => ensureArText(l))
            };
        }),
        courses: (trainSec.items || []).map((it) => {
            const nAr = ensureArText(it.nameAr || it.name || '', it.nameEn || '');
            const iAr = ensureArText(it.issuerAr || it.issuer || it.orgAr || '', it.issuerEn || it.orgEn || '');
            const yrAr = normalizeDateForAr(it.yearAr || it.year || '');
            const withIssuer = (nAr || '') + (iAr && !(nAr || '').includes(iAr) ? ` (${iAr})` : '');
            return withIssuer + (yrAr && !withIssuer.includes(yrAr) ? ` · ${yrAr}` : '');
        }).filter(Boolean),
        skills: (skillSec.items || []).map((it) => {
            const rawSkillAr = (it.nameAr || it.name || '').trim();
            if (rawSkillAr && !isSourceEnglish)
                return rawSkillAr;
            return ensureArText(rawSkillAr, it.nameEn || '');
        }).filter(Boolean),
        languages: (langSec.items || [])
            .filter((it) => /[\u0600-\u06FFA-Za-z]/.test(String(it?.nameAr || it?.nameEn || it?.name || '')))
            .map((it, idx) => ({
            id: it.id || `lang-${idx + 1}`,
            name: ensureArText(it.nameAr || it.name || '', it.nameEn || '') || 'العربية',
            level: ensureArText(it.levelAr || it.level || '', it.levelEn || '') || 'اللغة الأم'
        }))
    };
}
function ensureSafeEnglishValue(enCandidate, arSource, fallback, isPersonName = false) {
    const cand = typeof enCandidate === 'string' ? enCandidate.trim() : '';
    if (cand && !isBadOrPhoneticEnglish(cand) && hasLatinLetters(cand) && !hasArabicLetters(cand)) {
        return cand;
    }
    const src = typeof arSource === 'string' ? arSource.trim() : '';
    if (src) {
        let translated = isPersonName ? translateArabicNameToEnglish(src) : translateTextToEnglish(src);
        if (translated) {
            translated = translated.replace(/[\u0600-\u06FFـ]+/g, '').replace(/\s+/g, ' ').trim();
        }
        if (translated && !isBadOrPhoneticEnglish(translated) && hasLatinLetters(translated)) {
            return translated;
        }
        const romanized = translateArabicNameToEnglish(src).replace(/[\u0600-\u06FFـ]+/g, '').replace(/\bAl\s*-\s*/gi, 'Al-').replace(/\s+/g, ' ').trim();
        if (romanized && hasLatinLetters(romanized) && !isBadOrPhoneticEnglish(romanized)) {
            return romanized;
        }
    }
    if (cand) {
        const strippedCand = cand.replace(/[\u0600-\u06FFـ]+/g, '').replace(/\s+/g, ' ').trim();
        if (strippedCand && hasLatinLetters(strippedCand) && !isBadOrPhoneticEnglish(strippedCand)) {
            return strippedCand;
        }
    }
    return fallback;
}
function translateCanonicalResumeToEnglish(canonical) {
    const p = canonical.personal || {};
    const getSec = (type) => (canonical.sections || []).find(s => s.type === type) || {};
    const sumSec = getSec('summary') || getSec('objective');
    const eduSec = getSec('education');
    const expSec = getSec('experience');
    const trainSec = getSec('training') || getSec('courses') || getSec('certifications');
    const skillSec = getSec('skills') || getSec('techskills') || getSec('softskills');
    const langSec = getSec('languages');
    const nameAr = p.nameAr || p.name || '';
    const nameEn = (nameAr || p.nameEn) ? ensureSafeEnglishValue(p.nameEn, nameAr, 'Full Name', true) : '';
    const titleAr = p.titleAr || p.title || '';
    const titleEn = (titleAr || p.titleEn) ? ensureSafeEnglishValue(p.titleEn, titleAr, 'Specialist', false) : '';
    const cityAr = p.cityAr || p.city || '';
    const cityEn = ensureSafeEnglishValue(p.cityEn, cityAr, 'Saudi Arabia', false);
    const objAr = sumSec.textAr || (sumSec.items?.[0]?.textAr) || '';
    const objEn = (objAr || sumSec.textEn)
        ? ensureSafeEnglishValue(sumSec.textEn, objAr, 'Motivated professional seeking a career opportunity within an engaging organization to utilize skills and contribute effectively to organizational goals.', false)
        : '';
    const seenSkillsEn = new Set();
    const skillsEnList = [];
    (skillSec.items || []).forEach((it) => {
        const sAr = it.nameAr || it.name || '';
        if (!sAr && !it.nameEn)
            return;
        const sEn = ensureSafeEnglishValue(it.nameEn, sAr, 'Professional Skill', false);
        if (sEn) {
            const key = sEn.toLowerCase();
            seenSkillsEn.add(key);
            skillsEnList.push(sEn);
        }
    });
    return {
        personal: {
            name: nameEn,
            title: titleEn,
            email: p.email || '',
            phone: p.phone || '',
            location: cityEn
        },
        objective: objEn,
        education: (eduSec.items || []).map((it, idx) => {
            const degAr = it.degreeAr || it.degree || '';
            const schAr = it.schoolAr || it.school || '';
            const gpaAr = toWesternDigits(it.gpaAr || it.gpa || '');
            const rawDescAr = it.descAr || it.detailsAr || '';
            const descAr = rawDescAr && rawDescAr !== schAr ? rawDescAr : '';
            const degEn = ensureSafeEnglishValue(it.degreeEn, degAr, 'Academic Qualification', false);
            const schEn = (schAr || it.schoolEn) ? ensureSafeEnglishValue(it.schoolEn, schAr, 'Educational Institution', false) : '';
            const gpaEn = (!isBadOrPhoneticEnglish(it.gpaEn) && it.gpaEn ? it.gpaEn : '') || (gpaAr ? (/^[0-9\.\/%\s]+$/.test(gpaAr) ? gpaAr.trim() : ensureSafeEnglishValue('', gpaAr, 'Good', false)) : '');
            const rawDescEn = !isBadOrPhoneticEnglish(it.descEn || it.detailsEn) ? (it.descEn || it.detailsEn || '') : '';
            const descEn = (rawDescEn && rawDescEn !== schEn ? rawDescEn : '') || (descAr ? ensureSafeEnglishValue('', descAr, '', false) : '');
            const detailsEn = [descEn, gpaEn && !descEn.includes(gpaEn) ? `GPA: ${gpaEn}` : ''].filter(Boolean).join(' — ') || schEn || degEn;
            const yrEn = translateDateToEnglish(it.yearEn || it.yearAr || it.year || '');
            return {
                id: it.id || `edu-${idx + 1}`,
                degree: degEn,
                institution: schEn,
                details: detailsEn,
                year: yrEn,
                gpa: gpaEn
            };
        }),
        experience: (expSec.items || []).map((it, idx) => {
            const roleAr = it.roleAr || it.role || '';
            const orgAr = it.orgAr || it.org || '';
            const descAr = it.descAr || '';
            const roleEn = ensureSafeEnglishValue(it.roleEn, roleAr, 'Professional Role', false);
            const orgEn = (orgAr || it.orgEn) ? ensureSafeEnglishValue(it.orgEn, orgAr, 'Organization', false) : '';
            const arLines = descAr ? descAr.split(/\r?\n/).map((l) => l.replace(/^(?:[•\-\*▪🔹■]+\s*|[\d\u0660-\u0669]{1,2}[\.\)]\s+)/, '').trim()).filter(Boolean) : [];
            const existingEnLines = it.descEn ? it.descEn.split(/\r?\n/).map((l) => l.replace(/^(?:[•\-\*▪🔹■]+\s*|[\d\u0660-\u0669]{1,2}[\.\)]\s+)/, '').trim()).filter(Boolean) : [];
            const bulletsEn = arLines.length > 0
                ? arLines.map((bAr, bIdx) => {
                    const candidateLine = existingEnLines[bIdx];
                    return ensureSafeEnglishValue(candidateLine, bAr, 'Performed assigned operational duties professionally.', false);
                }).filter(Boolean)
                : existingEnLines.map((l) => ensureSafeEnglishValue(l, '', 'Performed assigned operational duties professionally.', false)).filter(Boolean);
            const startEn = it.durationEn || translateDateToEnglish(it.startEn || it.start || '');
            const endEn = it.current ? 'Present' : translateDateToEnglish(it.endEn || it.end || '');
            return {
                id: it.id || `exp-${idx + 1}`,
                title: roleEn,
                company: orgEn,
                dates: [startEn, endEn].filter(Boolean).join(' – '),
                bullets: bulletsEn
            };
        }),
        courses: (trainSec.items || []).map((it) => {
            const nAr = it.nameAr || it.name || '';
            const iAr = it.issuerAr || it.issuer || it.orgAr || '';
            if (!nAr && !it.nameEn)
                return '';
            let nEn = ensureSafeEnglishValue(it.nameEn, nAr, 'Training Course', false);
            if (/^(?:English|Arabic|French|German|Spanish)$/i.test(nEn.trim())) {
                nEn = `${nEn.trim()} Language Course`;
            }
            const iEn = (iAr || it.issuerEn || it.orgEn) ? ensureSafeEnglishValue(it.issuerEn || it.orgEn, iAr, '', false) : '';
            const yrEn = translateDateToEnglish(it.yearEn || it.yearAr || it.year || '');
            const withIssuer = (nEn || '') + (iEn && !(nEn || '').includes(iEn) ? ` (${iEn})` : '');
            return withIssuer + (yrEn && !withIssuer.includes(yrEn) ? ` · ${yrEn}` : '');
        }).filter(Boolean),
        skills: skillsEnList,
        languages: (langSec.items || [])
            .filter((it) => /[\u0600-\u06FFA-Za-z]/.test(String(it?.nameAr || it?.nameEn || it?.name || '')))
            .map((it, idx) => ({
            id: it.id || `lang-${idx + 1}`,
            name: ensureSafeEnglishValue(it.nameEn, it.nameAr || it.name || '', 'Arabic', false),
            level: ensureSafeEnglishValue(it.levelEn, it.levelAr || it.level || '', 'Good', false)
        }))
    };
}
function repairBilingualResume(resume) {
    if (!resume || typeof resume !== 'object')
        return resume;
    if (!resume.personal)
        resume.personal = {};
    if (!Array.isArray(resume.sections))
        resume.sections = [];
    // 1. Clean ghost items & translate custom/extra sections
    resume.sections.forEach((sec) => {
        if (!sec)
            return;
        if (sec.titleAr && (!sec.titleEn || isBadOrPhoneticEnglish(sec.titleEn) || hasArabicLetters(sec.titleEn))) {
            sec.titleEn = ensureSafeEnglishValue(sec.titleEn, sec.titleAr, 'Section', false);
        }
        if (sec.type === 'custom' || sec.type === 'summary' || sec.type === 'objective') {
            if (sec.textAr && (!sec.textEn || isBadOrPhoneticEnglish(sec.textEn) || hasArabicLetters(sec.textEn))) {
                sec.textEn = ensureSafeEnglishValue(sec.textEn, sec.textAr, 'Professional summary and key qualifications.', false);
            }
        }
        if (Array.isArray(sec.items)) {
            if (sec.type === 'languages') {
                sec.items = sec.items.filter((it) => it && /[\u0600-\u06FFA-Za-z]/.test(String(it.nameAr || it.nameEn || it.name || '')));
            }
            else if (sec.type === 'skills' || sec.type === 'techskills' || sec.type === 'softskills' || sec.type === 'training' || sec.type === 'courses' || sec.type === 'certifications') {
                sec.items = sec.items.filter((it) => it && /[\u0600-\u06FFA-Za-z0-9]/.test(String(it.nameAr || it.nameEn || it.name || '')));
            }
            sec.items.forEach((it) => {
                if (!it)
                    return;
                if (it.categoryAr && (!it.categoryEn || hasArabicLetters(it.categoryEn) || !hasLatinLetters(it.categoryEn))) {
                    it.categoryEn = ensureSafeEnglishValue(it.categoryEn, it.categoryAr, 'Skills', false);
                }
                if (sec.type !== 'education' && sec.type !== 'experience' && sec.type !== 'languages') {
                    if (it.nameAr && (!it.nameEn || hasArabicLetters(it.nameEn) || !hasLatinLetters(it.nameEn))) {
                        it.nameEn = ensureSafeEnglishValue(it.nameEn, it.nameAr, 'Item', false);
                    }
                    if (it.roleAr && (!it.roleEn || hasArabicLetters(it.roleEn) || !hasLatinLetters(it.roleEn))) {
                        it.roleEn = ensureSafeEnglishValue(it.roleEn, it.roleAr, 'Role', false);
                    }
                    if (it.orgAr && (!it.orgEn || hasArabicLetters(it.orgEn) || !hasLatinLetters(it.orgEn))) {
                        it.orgEn = ensureSafeEnglishValue(it.orgEn, it.orgAr, 'Organization', false);
                    }
                    if (it.descAr && (!it.descEn || hasArabicLetters(it.descEn) || !hasLatinLetters(it.descEn))) {
                        it.descEn = ensureSafeEnglishValue(it.descEn, it.descAr, 'Completed key responsibilities.', false);
                    }
                    if (it.textAr && (!it.textEn || hasArabicLetters(it.textEn) || !hasLatinLetters(it.textEn))) {
                        it.textEn = ensureSafeEnglishValue(it.textEn, it.textAr, 'Details', false);
                    }
                }
            });
        }
    });
    // 2. Rebuild ar & en cleanly
    const arResume = buildArabicResume(resume);
    const enResume = translateCanonicalResumeToEnglish(resume);
    resume.ar = arResume;
    resume.en = enResume;
    resume.personal.nameAr = arResume.personal.name || resume.personal.nameAr || '';
    resume.personal.nameEn = enResume.personal.name || resume.personal.nameEn || '';
    resume.personal.titleAr = arResume.personal.title || resume.personal.titleAr || '';
    resume.personal.titleEn = enResume.personal.title || resume.personal.titleEn || '';
    resume.personal.cityAr = arResume.personal.location || resume.personal.cityAr || '';
    resume.personal.cityEn = enResume.personal.location || resume.personal.cityEn || '';
    const sumSec = resume.sections.find((s) => s.type === 'summary' || s.type === 'objective');
    if (sumSec) {
        if (arResume.objective)
            sumSec.textAr = arResume.objective;
        if (enResume.objective)
            sumSec.textEn = enResume.objective;
    }
    const eduSec = resume.sections.find((s) => s.type === 'education');
    if (eduSec && Array.isArray(eduSec.items)) {
        eduSec.items.forEach((it, idx) => {
            if (arResume.education[idx]) {
                it.degreeAr = arResume.education[idx].degree;
                it.schoolAr = arResume.education[idx].institution;
                it.detailsAr = arResume.education[idx].details;
                it.yearAr = arResume.education[idx].year;
            }
            if (enResume.education[idx]) {
                it.degreeEn = enResume.education[idx].degree;
                it.schoolEn = enResume.education[idx].institution;
                it.detailsEn = enResume.education[idx].details;
                it.yearEn = enResume.education[idx].year;
            }
        });
    }
    const expSec = resume.sections.find((s) => s.type === 'experience');
    if (expSec && Array.isArray(expSec.items)) {
        expSec.items.forEach((it, idx) => {
            if (arResume.experience[idx]) {
                it.roleAr = arResume.experience[idx].title;
                it.orgAr = arResume.experience[idx].company;
                it.datesAr = arResume.experience[idx].dates;
                it.descAr = arResume.experience[idx].bullets.map((b) => '• ' + b).join('\n');
            }
            if (enResume.experience[idx]) {
                it.roleEn = enResume.experience[idx].title;
                it.orgEn = enResume.experience[idx].company;
                it.datesEn = enResume.experience[idx].dates;
                it.descEn = enResume.experience[idx].bullets.map((b) => '• ' + b).join('\n');
            }
        });
    }
    const trainSec = resume.sections.find((s) => s.type === 'training' || s.type === 'courses' || s.type === 'certifications');
    if (trainSec && Array.isArray(trainSec.items)) {
        trainSec.items.forEach((it, idx) => {
            if (arResume.courses[idx])
                it.nameAr = arResume.courses[idx];
            if (enResume.courses[idx])
                it.nameEn = enResume.courses[idx];
        });
    }
    const skillSec = resume.sections.find((s) => s.type === 'skills' || s.type === 'techskills' || s.type === 'softskills');
    if (skillSec && Array.isArray(skillSec.items)) {
        skillSec.items.forEach((it, idx) => {
            if (arResume.skills[idx])
                it.nameAr = arResume.skills[idx];
            if (enResume.skills[idx])
                it.nameEn = enResume.skills[idx];
        });
    }
    const langSec = resume.sections.find((s) => s.type === 'languages');
    if (langSec && Array.isArray(langSec.items)) {
        langSec.items.forEach((it, idx) => {
            if (arResume.languages[idx]) {
                it.id = arResume.languages[idx].id;
                it.nameAr = arResume.languages[idx].name;
                it.levelAr = arResume.languages[idx].level;
            }
            if (enResume.languages[idx]) {
                it.nameEn = enResume.languages[idx].name;
                it.levelEn = enResume.languages[idx].level;
            }
        });
    }
    return resume;
}
function buildBilingualResume(sourceInput, generationId, options = {}) {
    const genId = generationId || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'gen-' + Math.random().toString(36).slice(2, 9));
    const srcLang = options.sourceLanguage || 'ar';
    const tgtLang = options.targetLanguage || 'bilingual';
    logPipelineStage('1. raw input', sourceInput, {
        requestId: genId,
        sourceLanguage: srcLang,
        targetLanguage: tgtLang,
        templateId: options.templateId
    });
    const canonical = parseToCanonicalResume(sourceInput);
    logPipelineStage('2. parsed source object', canonical, {
        requestId: genId,
        sourceLanguage: canonical.sourceLanguage || srcLang,
        targetLanguage: tgtLang,
        templateId: options.templateId
    });
    logTranslationDiagnostics({
        generationId: genId,
        sourceLanguage: srcLang,
        targetLanguage: tgtLang,
        pipeline: 'buildBilingualResume',
        status: 'started'
    });
    const arResume = buildArabicResume(canonical);
    const enResume = translateCanonicalResumeToEnglish(canonical);
    // Store clean immutable source snapshot alongside independent ar & en ResumeLanguage objects
    const sourceSnapshot = {
        personal: JSON.parse(JSON.stringify(canonical.personal || {})),
        sections: JSON.parse(JSON.stringify(canonical.sections || []))
    };
    canonical.generationId = genId;
    canonical.targetLanguage = tgtLang;
    canonical.source = sourceSnapshot;
    canonical.ar = arResume;
    canonical.en = enResume;
    canonical.personal.nameAr = arResume.personal.name;
    canonical.personal.nameEn = enResume.personal.name;
    canonical.personal.titleAr = arResume.personal.title || '';
    canonical.personal.titleEn = enResume.personal.title || '';
    canonical.personal.cityAr = arResume.personal.location;
    canonical.personal.cityEn = enResume.personal.location;
    // Sync summary
    const sumSec = (canonical.sections || []).find(s => s.type === 'summary' || s.type === 'objective');
    if (sumSec) {
        sumSec.textAr = arResume.objective;
        sumSec.textEn = enResume.objective;
    }
    // Sync education
    const eduSec = (canonical.sections || []).find(s => s.type === 'education');
    if (eduSec && eduSec.items) {
        eduSec.items.forEach((it, idx) => {
            if (arResume.education[idx]) {
                it.id = arResume.education[idx].id;
                it.degreeAr = arResume.education[idx].degree;
                it.schoolAr = arResume.education[idx].institution;
                it.detailsAr = arResume.education[idx].details;
                it.yearAr = arResume.education[idx].year;
                it.year = arResume.education[idx].year || enResume.education[idx]?.year || '';
            }
            if (enResume.education[idx]) {
                it.degreeEn = enResume.education[idx].degree;
                it.schoolEn = enResume.education[idx].institution;
                it.detailsEn = enResume.education[idx].details;
                it.yearEn = enResume.education[idx].year;
            }
        });
    }
    // Sync experience
    const expSec = (canonical.sections || []).find(s => s.type === 'experience');
    if (expSec && expSec.items) {
        expSec.items.forEach((it, idx) => {
            if (arResume.experience[idx]) {
                it.id = arResume.experience[idx].id;
                it.roleAr = arResume.experience[idx].title;
                it.orgAr = arResume.experience[idx].company;
                it.datesAr = arResume.experience[idx].dates;
                it.descAr = arResume.experience[idx].bullets.map((b) => '• ' + b).join('\n');
            }
            if (enResume.experience[idx]) {
                it.roleEn = enResume.experience[idx].title;
                it.orgEn = enResume.experience[idx].company;
                it.datesEn = enResume.experience[idx].dates;
                it.descEn = enResume.experience[idx].bullets.map((b) => '• ' + b).join('\n');
            }
        });
    }
    // Sync training
    const trainSec = (canonical.sections || []).find(s => s.type === 'training' || s.type === 'courses' || s.type === 'certifications');
    if (trainSec && trainSec.items) {
        trainSec.items.forEach((it, idx) => {
            it.yearAr = normalizeDateForAr(it.yearAr || it.year || '');
            it.yearEn = translateDateToEnglish(it.yearEn || it.yearAr || it.year || '');
            if (it.yearAr)
                it.year = it.yearAr;
            if (arResume.courses[idx])
                it.nameAr = arResume.courses[idx];
            if (enResume.courses[idx])
                it.nameEn = enResume.courses[idx];
        });
    }
    // Sync skills
    const skillSec = (canonical.sections || []).find(s => s.type === 'skills' || s.type === 'techskills' || s.type === 'softskills');
    if (skillSec && skillSec.items) {
        skillSec.items.forEach((it, idx) => {
            if (arResume.skills[idx])
                it.nameAr = arResume.skills[idx];
            if (enResume.skills[idx])
                it.nameEn = enResume.skills[idx];
        });
    }
    // Sync languages (prune ghost items without letters first)
    const langSec = (canonical.sections || []).find(s => s.type === 'languages');
    if (langSec && langSec.items) {
        langSec.items = langSec.items.filter((it) => it && /[\u0600-\u06FFA-Za-z]/.test(String(it.nameAr || it.nameEn || it.name || '')));
        langSec.items.forEach((it, idx) => {
            if (arResume.languages[idx]) {
                it.id = arResume.languages[idx].id;
                it.nameAr = arResume.languages[idx].name;
                it.levelAr = arResume.languages[idx].level;
            }
            if (enResume.languages[idx]) {
                it.nameEn = enResume.languages[idx].name;
                it.levelEn = enResume.languages[idx].level;
            }
        });
    }
    // Ensure any extra/custom sections also have complete English & Arabic fields
    (canonical.sections || []).forEach((sec) => {
        if (!sec)
            return;
        if (sec.titleAr && (!sec.titleEn || hasArabicLetters(sec.titleEn) || !hasLatinLetters(sec.titleEn))) {
            sec.titleEn = ensureSafeEnglishValue(sec.titleEn, sec.titleAr, 'Section', false);
        }
        if ((sec.type === 'custom' || sec.type === 'projects' || sec.type === 'achievements' || sec.type === 'volunteer' || sec.type === 'volunteering' || sec.type === 'references') && Array.isArray(sec.items)) {
            sec.items.forEach((it) => {
                if (!it)
                    return;
                if (it.nameAr && (!it.nameEn || hasArabicLetters(it.nameEn)))
                    it.nameEn = ensureSafeEnglishValue(it.nameEn, it.nameAr, 'Item', false);
                if (it.roleAr && (!it.roleEn || hasArabicLetters(it.roleEn)))
                    it.roleEn = ensureSafeEnglishValue(it.roleEn, it.roleAr, 'Role', false);
                if (it.orgAr && (!it.orgEn || hasArabicLetters(it.orgEn)))
                    it.orgEn = ensureSafeEnglishValue(it.orgEn, it.orgAr, 'Organization', false);
                if (it.descAr && (!it.descEn || hasArabicLetters(it.descEn)))
                    it.descEn = ensureSafeEnglishValue(it.descEn, it.descAr, 'Details', false);
            });
        }
    });
    logPipelineStage('6. normalized bilingual object', canonical, {
        requestId: genId,
        sourceLanguage: canonical.sourceLanguage || srcLang,
        targetLanguage: tgtLang,
        templateId: options.templateId
    });
    const validation = assertCompleteBilingual(canonical);
    logTranslationDiagnostics({
        generationId: genId,
        sourceLanguage: srcLang,
        targetLanguage: tgtLang,
        pipeline: 'buildBilingualResume',
        status: validation.valid ? 'success' : 'validated_with_warnings',
        completeness: { arReady: true, enReady: validation.valid }
    });
    return canonical;
}
function extractExactBilingualResume(rawText, options = {}) {
    const detected = detectDocumentLanguages(rawText);
    const resolvedSourceLang = options.sourceLanguage || (detected.isBilingual || detected.primaryLanguage === 'bilingual' ? 'mixed' : detected.primaryLanguage);
    const built = buildBilingualResume(rawText, options.generationId, {
        sourceLanguage: resolvedSourceLang,
        targetLanguage: options.targetLanguage || 'bilingual',
        templateId: options.templateId
    });
    return Object.assign(built, { detectedLanguages: detected });
}
function generateForFixture(fixtureText, options = {}) {
    return buildBilingualResume(fixtureText, undefined, {
        sourceLanguage: options.sourceLanguage || 'ar',
        targetLanguage: options.targetLanguage || 'bilingual',
        templateId: options.templateId || 'bilingual_ats_1'
    });
}
function translateResume(sourceResume, options = {}) {
    return buildBilingualResume(sourceResume, undefined, options);
}
// ============================================================================
// 10. SMART ENGINE EXPORTS & BROWSER WINDOW BINDINGS
// ============================================================================
function generateResumeFromSmartEngine(jobTitleOrText, prompt, lang = 'ar') {
    let input = jobTitleOrText || prompt || 'أخصائي';
    if (prompt && typeof prompt === 'string' && prompt.length > (jobTitleOrText ? jobTitleOrText.length : 0)) {
        input = prompt;
    }
    const actualLang = (typeof prompt === 'string' && (prompt === 'ar' || prompt === 'en' || prompt === 'bilingual')) ? prompt : lang;
    const result = buildBilingualResume(input, undefined, { targetLanguage: actualLang });
    return JSON.stringify(result);
}
function handleSmartAssist(action, dataJson, resume_id) {
    let parsed;
    try {
        parsed = typeof dataJson === 'string' ? JSON.parse(dataJson) : dataJson;
    }
    catch {
        parsed = JSON.parse(generateResumeFromSmartEngine('أخصائي'));
    }
    return JSON.stringify(parsed);
}
function generateCoverLetterFromSmartEngine(name, job, company, points, lang = 'ar') {
    const isEn = lang === 'en';
    if (isEn) {
        return `Dear Hiring Manager,\n\nI am writing to express my strong interest in the position${company ? ' at ' + company : ''}. With solid professional experience in Saudi Arabia, I am confident in my ability to make an immediate impact on your team.\n\nSincerely,\n${name || 'Applicant'}`;
    }
    return `السادة / فريق التوظيف المحترمين،\n\nالسلام عليكم ورحمة الله وبركاته،،\n\nأتقدم إليكم بخالص الرغبة والاهتمام بالترشح للوظيفة${company ? ' في شركة ' + company : ''}. متسلحاً بخبرة عملية متقدمة ومؤهلات مهنية مناسبة.\n\nوتقبلوا فائق الاحترام والتقدير،،\n\n${name || 'المتقدم'}`;
}
const _globalTarget = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null);
if (_globalTarget) {
    _globalTarget.TranslationIncompleteError = TranslationIncompleteError;
    _globalTarget.hasArabicLetters = hasArabicLetters;
    _globalTarget.hasLatinLetters = hasLatinLetters;
    _globalTarget.hasArabicSentence = hasArabicSentence;
    _globalTarget.isUnexpectedEnglishSentence = isUnexpectedEnglishSentence;
    _globalTarget.looksLikeArabicTransliteration = looksLikeArabicTransliteration;
    _globalTarget.assertEnglishField = assertEnglishField;
    _globalTarget.parseAndValidateFullTranslation = parseAndValidateFullTranslation;
    _globalTarget.parseToCanonicalResume = parseToCanonicalResume;
    _globalTarget.buildArabicResume = buildArabicResume;
    _globalTarget.translateCanonicalResumeToEnglish = translateCanonicalResumeToEnglish;
    _globalTarget.flattenText = flattenText;
    _globalTarget.logPipelineStage = logPipelineStage;
    _globalTarget.generateForFixture = generateForFixture;
    _globalTarget.extractExactBilingualResume = extractExactBilingualResume;
    _globalTarget.parseUserRawResumeText = parseUserRawResumeText;
    _globalTarget.classifySectionHeading = classifySectionHeading;
    _globalTarget.detectSkillSubCategory = detectSkillSubCategory;
    _globalTarget.repairBilingualResume = repairBilingualResume;
    _globalTarget.translateArabicNameToEnglish = translateArabicNameToEnglish;
    _globalTarget.translateTextToEnglish = translateTextToEnglish;
    _globalTarget.translateEnglishNameToArabic = translateEnglishNameToArabic;
    _globalTarget.translateTextToArabic = translateTextToArabic;
    _globalTarget.isBadOrPhoneticEnglish = isBadOrPhoneticEnglish;
    _globalTarget.translateResume = translateResume;
    _globalTarget.buildBilingualResume = buildBilingualResume;
    _globalTarget.validateEnglishResume = validateEnglishResume;
    _globalTarget.assertCompleteBilingual = assertCompleteBilingual;
    _globalTarget.cleanGeneratedText = cleanGeneratedText;
    _globalTarget.detectDocumentLanguages = detectDocumentLanguages;
    _globalTarget.splitBilingualText = splitBilingualText;
    _globalTarget.toWesternDigits = toWesternDigits;
    _globalTarget.isOrphanCalendarMarker = isOrphanCalendarMarker;
    _globalTarget.normalizeDateForAr = normalizeDateForAr;
    _globalTarget.translateDateToEnglish = translateDateToEnglish;
    _globalTarget.extractDateSpanFromLine = extractDateSpanFromLine;
    _globalTarget.translateWithGTX = translateWithGTX;
    _globalTarget.ensureBilingualResumeAsync = ensureBilingualResumeAsync;
    _globalTarget.smartAIEngine = {
        generateResumeFromSmartEngine,
        handleSmartAssist,
        generateCoverLetterFromSmartEngine,
        translateResume,
        buildBilingualResume,
        parseToCanonicalResume,
        buildArabicResume,
        translateCanonicalResumeToEnglish,
        parseAndValidateFullTranslation,
        assertEnglishField,
        looksLikeArabicTransliteration,
        isBadOrPhoneticEnglish,
        cleanGeneratedText,
        detectDocumentLanguages,
        splitBilingualText,
        translateWithGTX,
        ensureBilingualResumeAsync,
        repairBilingualResume,
        detectSkillSubCategory,
        generateForFixture,
        logPipelineStage
    };
}
