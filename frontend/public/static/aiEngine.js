/* ============================================================================
   Ehab ATS - Professional Arabic-to-English Resume Semantic Engine (v5.1.0)
   ============================================================================ */

const AI_ENGINE_VERSION = '5.2.0';
// ============================================================================
// 1. SAFE DIAGNOSTICS LOGGING (Zero PII)
// ============================================================================
function logTranslationDiagnostics(meta) {
    if (typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'test') {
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
        .replace(/^[#\*\-\_~`■▪🔹🎯📚💼🎓🛠️📌✨⭐•─━\d+\.\s]+/g, '')
        .replace(/[#\*\_#~`─━]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (isSeparatorLine(str))
        return '';
    if (str.includes('أرجع البيانات') || str.includes('بنية JSON'))
        return '';
    return str;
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
    'مساعد إداري – تدريب تطبيقي': 'Administrative Assistant – Practical Training',
    'مساعد إداري - تدريب تطبيقي': 'Administrative Assistant – Practical Training',
    'مساعد إداري – تدريب عملي': 'Administrative Assistant – Practical Training',
    'مساعد إداري - تدريب عملي': 'Administrative Assistant – Practical Training',
    'مساعد إداري': 'Administrative Assistant',
    'مساعدة إدارية': 'Administrative Assistant',
    'إدخال البيانات': 'Data Entry',
    'مدخل بيانات': 'Data Entry Specialist',
    'مدخلة بيانات': 'Data Entry Specialist',
    'تنظيم الملفات والبيانات': 'Data and File Organization',
    'تنظيم الملفات': 'File Organization',
    'الأعمال المكتبية': 'Office Tasks',
    'أعمال مكتبية': 'Office Tasks',
    'إدارة المكاتب': 'Office Management',
    'إدارة الوقت وترتيب الأولويات': 'Time Management',
    'إدارة الوقت': 'Time Management',
    'ترتيب الأولويات': 'Priority Organization',
    'تحمل المسؤولية والانضباط': 'Responsibility and Discipline',
    'تحمل المسؤولية': 'Responsibility',
    'الانضباط': 'Discipline',
    'سرعة التعلم والتكيف مع بيئة العمل': 'Fast Learning and Adaptability',
    'سرعة التعلم': 'Fast Learning',
    'التكيف مع بيئة العمل': 'Workplace Adaptability',
    'العمل ضمن فريق': 'Teamwork',
    'العمل الجماعي': 'Teamwork',
    'مهارات الاتصال والتواصل': 'Communication Skills',
    'مهارات الاتصال': 'Communication Skills',
    'مهارات التواصل': 'Communication Skills',
    'الاتصال الإداري': 'Administrative Communication',
    'مهارات الاتصال الإداري': 'Administrative Communication Skills',
    // Customer Service & Sales
    'ممثل خدمة عملاء – خبرة عملية': 'Customer Service Representative – Practical Experience',
    'ممثل خدمة عملاء - خبرة عملية': 'Customer Service Representative – Practical Experience',
    'ممثلة خدمة عملاء – خبرة عملية': 'Customer Service Representative – Practical Experience',
    'ممثلة خدمة عملاء - خبرة عملية': 'Customer Service Representative – Practical Experience',
    'ممثل خدمة عملاء': 'Customer Service Representative',
    'ممثلة خدمة عملاء': 'Customer Service Representative',
    'خدمة العملاء والتعامل مع المستفيدين': 'Customer Service',
    'خدمة العملاء': 'Customer Service',
    'خدمة عملاء': 'Customer Service',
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
    'موظف مبيعات - متجر تجزئة': 'Sales Associate – Retail Store',
    'موظف مبيعات – متجر تجزئة': 'Sales Associate – Retail Store',
    'موظف مبيعات': 'Sales Associate',
    'متجر تجزئة': 'Retail Store',
    'مساعد إداري - منشأة تجارية': 'Administrative Assistant – Commercial Enterprise',
    'مساعد إداري – منشأة تجارية': 'Administrative Assistant – Commercial Enterprise',
    'منشأة تجارية': 'Commercial Enterprise',
    'التواصل الفعال': 'Effective Communication',
    'الالتزام والانضباط': 'Commitment and Discipline',
    'المراقبة والانتباه للتفاصيل': 'Observation and Attention to Detail',
    'المراقبة والانتباه': 'Observation and Attentiveness',
    'الانتباه للتفاصيل': 'Attention to Detail',
    'تنظيم الوقت وإدارة المهام': 'Time Management and Task Prioritization',
    'تنظيم الوقت': 'Time Management',
    'إدارة المهام': 'Task Prioritization',
    'حل المشكلات وسرعة التعلم': 'Problem Solving and Fast Learning',
    // Education / Degrees
    'دبلوم فني ميكانيكا سيارات – تخصص محركات ومركبات': 'Technical Diploma in Automotive Mechanics – Engines and Vehicles',
    'دبلوم فني ميكانيكا سيارات - تخصص محركات ومركبات': 'Technical Diploma in Automotive Mechanics – Engines and Vehicles',
    'دبلوم فني ميكانيكا سيارات': 'Technical Diploma in Automotive Mechanics',
    'دبلوم فني': 'Technical Diploma',
    'شهادة الثانوية العامة': 'General Secondary School Certificate',
    'الثانوية العامة': 'General Secondary School Certificate',
    'ثانوية عامة': 'General Secondary Education',
    'خريج ثانوية عامة': 'High School Graduate',
    'خريجة ثانوية عامة': 'High School Graduate',
    'دبلوم الكلية التقنية': 'Technical College Diploma',
    'الكلية التقنية': 'College of Technology',
    'دبلوم': 'Associate Degree / Diploma',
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
    'ثانوية أجيال المعرفة الأهلية': 'Ajyal Al-Ma\'refah Private Secondary School',
    'ثانوية أجيال المعرفة': 'Ajyal Al-Ma\'refah Secondary School',
    'أجيال المعرفة الأهلية': 'Ajyal Al-Ma\'refah Private School',
    'أجيال المعرفة': 'Ajyal Al-Ma\'refah',
    'المتوسطة 34': '34th Intermediate School',
    // Locations
    'المملكة العربية السعودية': 'Saudi Arabia',
    'الحوطة، بني تميم، المملكة العربية السعودية': 'Al-Hawtah, Bani Tamim, Saudi Arabia',
    'الحوطة، بني تميم': 'Al-Hawtah, Bani Tamim',
    'حوطة بني تميم': 'Hawtat Bani Tamim',
    'الحوطة': 'Al-Hawtah',
    'بني تميم': 'Bani Tamim',
    'الرياض': 'Riyadh',
    'جدة': 'Jeddah',
    'مكة المكرمة': 'Makkah',
    'مكة': 'Makkah',
    'المدينة المنورة': 'Madinah',
    'المدينة': 'Madinah',
    'الدمام': 'Dammam',
    'الخبر': 'Khobar',
    'الظهران': 'Dhahran',
    'الطائف': 'Taif',
    'حائل': 'Hail',
    'تبوك': 'Tabuk',
    'القصيم، المملكة العربية السعودية': 'Al-Qassim, Saudi Arabia',
    'القصيم': 'Al-Qassim',
    'جازان، المملكة العربية السعودية': 'Jazan, Saudi Arabia',
    'جازان': 'Jazan',
    'جيزان': 'Jazan',
    'صبيا': 'Sabya',
    'نجران': 'Najran',
    'أبها': 'Abha',
    'خميس مشيط': 'Khamis Mushait',
    'بريدة': 'Buraidah',
    'عنيزة': 'Unaizah',
    'الرس': 'Ar Rass',
    'الخرج': 'Al-Kharj',
    'ينبع': 'Yanbu',
    'الجبيل': 'Jubail',
    'الأحساء': 'Al-Ahsa',
    'الهفوف': 'Hofuf',
    'حفر الباطن': 'Hafar Al-Batin',
    'الباحة': 'Al-Baha',
    'عرعر': 'Arar',
    'سكاكا': 'Sakaka',
    'سعودي': 'Saudi',
    'سعودية': 'Saudi',
    // Courses
    'أساسيات خدمة العملاء': 'Customer Service Fundamentals',
    'مبادئ الذكاء الاصطناعي': 'Principles of Artificial Intelligence (AI)',
    'أساسيات الذكاء الاصطناعي': 'Fundamentals of Artificial Intelligence (AI)',
    'الذكاء الاصطناعي': 'Artificial Intelligence (AI)',
    'مهارات استخدام الحاسب الآلي': 'Computer Skills and Literacy',
    'مهارات استخدام الحاسب': 'Computer Skills',
    'مهارات استخدام الحاسب الآلي في الأعمال المكتبية': 'Computer Skills in Office Applications',
    'استخدام الحاسب الآلي في الأعمال المكتبية': 'Computer Skills in Office Applications',
    'استخدام الحاسب الآلي وتطبيقات الأعمال المكتبية': 'Computer and Office Applications',
    'برنامج اللغة الإنجليزية المكثف (المستوى A2) – المؤسسة العامة للتدريب التقني والمهني (TVTC)': 'Intensive English Language Program (Level A2) – Technical and Vocational Training Corporation (TVTC)',
    'برنامج اللغة الإنجليزية المكثف (المستوى A2) - المؤسسة العامة للتدريب التقني والمهني (TVTC)': 'Intensive English Language Program (Level A2) – Technical and Vocational Training Corporation (TVTC)',
    'برنامج اللغة الإنجليزية المكثف (المستوى A2)': 'Intensive English Language Program (Level A2)',
    'برنامج اللغة الإنجليزية المكثف': 'Intensive English Language Program',
    'سرعة التعلم وحل المشكلات': 'Quick Learning and Problem Solving',
    'حل المشكلات': 'Problem Solving',
    'دورة مهارات الحاسب الآلي': 'Computer Skills',
    'دورة مهارات الحاسب': 'Computer Skills',
    'مهارات الحاسب الآلي': 'Computer Skills',
    'استخدام الحاسب الآلي وتطبيقاته': 'Computer Applications',
    'استخدام الحاسب الآلي': 'Computer Skills',
    'الحاسب الآلي': 'Computer Skills',
    'دورة خدمة العملاء': 'Customer Service',
    'دورة مهارات الاتصال الإداري': 'Administrative Communication Skills',
    'دورة مهارات الاتصال': 'Communication Skills Course',
    'أساسيات الحاسب الآلي': 'Computer Fundamentals',
    'دورة أساسيات الحاسب الآلي': 'Computer Fundamentals',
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
    'اللغة الأم': 'Native',
    'الأم': 'Native',
    'مبتدئ': 'Beginner',
    'مبتدئة': 'Beginner',
    'أساس – مبتدئ': 'Beginner',
    'متوسط': 'Intermediate',
    'متوسطة': 'Intermediate',
    'متقدم': 'Advanced',
    'متقدمة': 'Advanced',
    'ممتازة': 'Fluent',
    'جيدة': 'Good'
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
        'عبدالمجيد مفرح قرادي': 'Abdulmajid Mufarah Qaradi',
        'تركي معدي الربعي': 'Turki Madi Al-Rubaie',
        'تركي الربعي': 'Turki Al-Rubaie',
        'هيفا مدوس العازمي': 'Haifa Maddous Al-Azmi',
        'هيفاء مدوس العازمي': 'Haifa Maddous Al-Azmi',
        'عبير سعود الحربي': 'Abeer Saud Al-Harbi',
        'عبير الحربي': 'Abeer Al-Harbi',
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
        'نوره': 'Noura', 'نورة': 'Noura', 'صالح': 'Saleh', 'سارة': 'Sarah',
        'مريم': 'Maryam', 'ريم': 'Reem', 'أمل': 'Amal', 'منى': 'Mona',
        'هدى': 'Huda', 'لافي': 'Lafi', 'المطيري': 'Al-Mutairi', 'مطيري': 'Mutairi',
        'عبدالله': 'Abdullah', 'عبد': 'Abdul', 'الله': 'Allah',
        'نائف': 'Nayf', 'نايف': 'Nayef', 'حمد': 'Hamad', 'هزاع': 'Hazza',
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
        'طارق': 'Tariq',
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
    let clean = text.replace(/[#\*\_#~`]/g, '').trim();
    if (!clean)
        return '';
    // Direct glossary check
    if (PROFESSIONAL_GLOSSARY[clean]) {
        return PROFESSIONAL_GLOSSARY[clean];
    }
    // Handle protected tokens
    if (/^__PROTECTED_(?:EMAIL|PHONE|URL)_\d+__$/.test(clean)) {
        return clean;
    }
    // -------------------------------------------------------------------------
    // 1. FULL CAREER OBJECTIVES & PROFESSIONAL SUMMARIES
    // -------------------------------------------------------------------------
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
        return 'Seeking a challenging career opportunity within a professional work environment where I can utilize my skills and capabilities, gain practical experience, and actively contribute to achieving organizational goals through commitment, discipline, accountability, and teamwork, while pursuing continuous learning and development.';
    }
    if (/أسعى للحصول على فرصة وظيفية أتمكن من خلالها من تطوير مهاراتي العملية واكتساب الخبرة المهنية/i.test(clean)) {
        return 'Seeking an entry-level position where I can develop my practical skills, gain professional experience, and contribute effectively to the organization through commitment, willingness to learn, strong communication, and responsibility.';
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
        // Administrative & Clerk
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
        [/استقبال العملاء والرد على الاستفسارات\.?|استقبال العملاء والرد على استفساراتهم\.?/gi, 'Assisted customers and responded to inquiries.'],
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
        [/متابعة الأطفال والمساهمة في توفير بيئة تعليمية آمنة ومحفزة\.?/gi, 'Supervised children and contributed to providing a safe, stimulating educational environment.'],
        // OHS & Security
        [/مراقبة الموقع والمحافظة على الأمن والسلامة[،,]?\s*وتنظيم الدخول والخروج وفق التعليمات\.?/gi, 'Monitored the site, maintained security and safety, and managed access control according to instructions.'],
        [/الإبلاغ عن الملاحظات والمخالفات الأمنية والالتزام بإجراءات الأمن والسلامة\.?/gi, 'Reported security observations and violations, strictly adhering to safety and security procedures.'],
        [/خدمة العملاء وتنظيم المنتجات والمعروضات\.?/gi, 'Delivered customer service and organized merchandise and product displays.'],
        [/المساعدة في متابعة المخزون والمحافظة على ترتيب موقع العمل\.?/gi, 'Assisted in inventory tracking and maintaining workspace organization.'],
        [/تنظيم الملفات والبيانات والمساعدة في تنفيذ المهام اليومية\.?/gi, 'Organized files and data, assisting in the execution of daily operational tasks.'],
        [/دعم فريق العمل والتنسيق بين المهام الإدارية\.?/gi, 'Supported the team and coordinated administrative workflows.'],
        [/متابعة تطبيق اشتراطات وإجراءات السلامة والصحة المهنية\.?/gi, 'Monitored implementation of Occupational Health and Safety (OHS) standards and procedures.'],
        [/المساهمة في تحديد المخاطر المهنية والحد منها\.?/gi, 'Contributed to identifying occupational workplace hazards and mitigating risks.'],
        [/التأكد من الالتزام بتعليمات وإرشادات السلامة في بيئة العمل\.?/gi, 'Ensured full compliance with workplace safety instructions and preventive guidelines.'],
        [/مراقبة المداخل والمخارج وتنظيم الدخول والخروج\.?/gi, 'Monitored access points, managed visitor entries/exits, and maintained security logs.'],
        [/متابعة أمن وسلامة المنشأة والممتلكات\.?/gi, 'Maintained facility security, safeguarded organizational assets, and conducted patrol rounds.']
    ];
    for (const [regex, replacement] of bulletPatterns) {
        if (regex.test(clean)) {
            return clean.replace(regex, replacement).trim();
        }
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
    // Replace all glossary entries in descending length order
    const glossaryKeys = Object.keys(PROFESSIONAL_GLOSSARY).sort((a, b) => b.length - a.length);
    for (const arKey of glossaryKeys) {
        if (s.includes(arKey)) {
            const escaped = arKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            s = s.replace(new RegExp(escaped, 'g'), PROFESSIONAL_GLOSSARY[arKey]);
        }
    }
    // Common Action Verbs & Phrases
    const semanticVocab = {
        'المساعدة في': 'Assisting with',
        'المساهمة في': 'Contributing to',
        'التعامل مع': 'Handling and liaising with',
        'تنظيم': 'Organizing',
        'إدارة': 'Managing',
        'متابعة': 'Following up on',
        'تنفيذ': 'Executing',
        'إعداد': 'Preparing',
        'تقديم': 'Providing',
        'تطوير': 'Developing',
        'استقبال': 'Assisting and welcoming',
        'تنسيق': 'Coordinating',
        'إنجاز': 'Completing',
        'دعم': 'Supporting',
        'أرشفة': 'Archiving',
        'تحديث': 'Updating',
        'سجلات': 'Records',
        'ملفات': 'Files',
        'الملفات': 'Files',
        'وثائق': 'Documents',
        'بيانات': 'Data',
        'تقارير': 'Reports',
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
        'أساسيات': 'Basics',
        'اللغة': 'Language',
        'العربية': 'Arabic',
        'الإنجليزية': 'English',
        'متوسط': 'Intermediate',
        'مبتدئ': 'Beginner',
        'متقدم': 'Advanced',
        'الأم': 'Native',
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
        'حيث': 'where'
    };
    const vocabKeys = Object.keys(semanticVocab).sort((a, b) => b.length - a.length);
    for (const arWord of vocabKeys) {
        if (s.includes(arWord)) {
            const escaped = arWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            s = s.replace(new RegExp(escaped, 'g'), semanticVocab[arWord]);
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
    // If any Arabic remains, translate token-by-token or retain meaning gracefully (NO phonetic transliteration on sentences!)
    if (/[\u0600-\u06FF]/.test(result)) {
        result = result.split(/\s+/).map(w => {
            if (!/[\u0600-\u06FF]/.test(w))
                return w;
            if (PROFESSIONAL_GLOSSARY[w])
                return PROFESSIONAL_GLOSSARY[w];
            if (semanticVocab[w])
                return semanticVocab[w];
            // Strip prefixes
            let cleanW = w;
            let pfx = '';
            if (cleanW.startsWith('و')) {
                pfx += 'and ';
                cleanW = cleanW.slice(1);
            }
            if (cleanW.startsWith('ال')) {
                cleanW = cleanW.slice(2);
            }
            if (cleanW.startsWith('بـ') || cleanW.startsWith('ب')) {
                pfx += 'in ';
                cleanW = cleanW.slice(cleanW.startsWith('بـ') ? 2 : 1);
            }
            if (cleanW.startsWith('لـ') || cleanW.startsWith('ل')) {
                pfx += 'for ';
                cleanW = cleanW.slice(cleanW.startsWith('لـ') ? 2 : 1);
            }
            if (cleanW.startsWith('كـ') || cleanW.startsWith('ك')) {
                pfx += 'as ';
                cleanW = cleanW.slice(cleanW.startsWith('كـ') ? 2 : 1);
            }
            if (PROFESSIONAL_GLOSSARY[cleanW])
                return pfx + PROFESSIONAL_GLOSSARY[cleanW];
            if (semanticVocab[cleanW])
                return pfx + semanticVocab[cleanW];
            if (PROFESSIONAL_GLOSSARY['ال' + cleanW])
                return pfx + PROFESSIONAL_GLOSSARY['ال' + cleanW];
            if (semanticVocab['ال' + cleanW])
                return pfx + semanticVocab['ال' + cleanW];
            // Transliterate unknown proper nouns or names gracefully rather than deleting them
            return pfx + translateArabicNameToEnglish(cleanW);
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
            const hasBullet = /^[•\-\*\d+\.]\s*/.test(trimmed);
            const content = trimmed.replace(/^[•\-\*\d+\.]\s*/, '').trim();
            const translated = translateSemanticSentenceToEnglish(content);
            return (hasBullet ? '• ' : '') + translated;
        })
            .filter(Boolean)
            .join('\n');
    }
    return translateSemanticSentenceToEnglish(cleanRaw);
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
    const isBilingual = hasArabic && hasEnglish;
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
    return { ar: trimmed, en: trimmed };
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
    // 1. Try MyMemory API (Fast, Free, Highly Accurate)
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
                return txt.trim().replace(/\bAl\s*-\s*/gi, 'Al-');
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
                    return translated.replace(/\bAl\s*-\s*/gi, 'Al-');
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
                        if (it.nameEn && (!it.nameAr || !/[\u0600-\u06FF]/.test(it.nameAr)))
                            it.nameAr = await translateWithGTX(it.nameEn, 'en', 'ar');
                        if (it.issuerEn && (!it.issuerAr || !/[\u0600-\u06FF]/.test(it.issuerAr)))
                            it.issuerAr = await translateWithGTX(it.issuerEn, 'en', 'ar');
                    }
                }
                else if (sec.type === 'skills' || sec.type === 'techskills' || sec.type === 'softskills') {
                    if (needsEnglish) {
                        if (it.nameAr && (!it.nameEn || isBadOrPhoneticEnglish(it.nameEn)))
                            it.nameEn = await translateWithGTX(it.nameAr, 'ar', 'en');
                    }
                    if (needsArabic) {
                        if (it.nameEn && (!it.nameAr || !/[\u0600-\u06FF]/.test(it.nameAr)))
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
            }
        }
    }
    // Refresh canonical.ar and canonical.en
    resume.ar = buildArabicResume(resume);
    resume.en = translateCanonicalResumeToEnglish(resume);
    resume.targetLanguage = targetLanguage;
    return resume;
}
// ============================================================================
// 7. MULTI-FIELD PARSER & CANONICAL EXTRACTION
// ============================================================================
function classifySectionHeading(rawLine) {
    if (!rawLine)
        return null;
    const clean = sanitizeText(rawLine)
        .toLowerCase()
        .replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—\(\)\[\]─━]+/, '')
        .replace(/[#\*\_–:\s\-–—\(\)\[\]─━]+$/, '')
        .trim();
    if (/^(?:البيانات الشخصية|المعلومات الشخصية|المعلومات الأساسية|البيانات الأساسية|معلومات التواصل|بيانات الاتصال|بيانات التواصل|معلومات الاتصال والتواصل|معلومات الاتصال|وسائل التواصل|التواصل|الاتصال|معلومات عامة|معلومات مقدم الطلب|بيانات المتقدم|البيانات التعريفية|Personal Information|Contact Information|Contact Details|Personal Details|Contact|Personal Info|Contacts|General Information|Applicant Information)$/i.test(clean))
        return 'personal';
    if (/^(?:الهدف المهني والملخص|الهدف المهني|الهدف الوظيفي|المستهدف الوظيفي|المستهدف المهني|الغاية المهنية|الطموح المهني|الملخص المهني|الملخص التنفيذي|النبذة المهنية والشخصية|النبذة المهنية|النبذة التعريفية|نبذة عني|نبذة تعريفية|نبذة شخصية|نبذة مختصرة|نبذة عامة|نبذة|عني|عن المتقدم|عني أنا|الملخص|ملخص|البروفايل|الملف الشخصي|لمحة مهنية|لمحة عامة|الوصف المهني|Career Objective|Professional Objective|Objective|Professional Summary|Executive Summary|Summary|About Me|Profile|Professional Profile|Personal Profile|Career Summary|Bio|Overview|About)$/i.test(clean))
        return 'summary';
    if (/^(?:المؤهلات التعليمية|المؤهل التعليمي|المؤهلات العلمية|المؤهل العلمي|المؤهلات الأكاديمية|المؤهل الأكاديمي|المؤهلات الدراسية|المؤهل الدراسي|التحصيل العلمي|التحصيل الدراسي|الشهادات العلمية|الشهادات الأكاديمية|الشهادة الجامعية|الدرجات العلمية|الدرجة العلمية|المستوى التعليمي|المستوى الأكاديمي|التعليم والمؤهلات|التعليم الأكاديمي|المسيرة التعليمية|المسار التعليمي|المسار الأكاديمي|السجل التعليمي|السجل الأكاديمي|الخلفية التعليمية|الخلفية الأكاديمية|التعليم|المؤهلات|الدراسة|Education|Academic Background|Academic Qualifications|Educational Background|Education and Qualifications|Education & Qualifications|Qualifications|Degrees|Academic|Academic History|Education & Certifications)$/i.test(clean))
        return 'education';
    if (/^(?:الخبرات والتدريب|الخبرة والتدريب|الخبرات العملية والتدريب|الخبرة العملية والتدريب|الخبرة والتدريب العملي|الخبرات والتدريب المهني|الخبرة المهنية والتدريب|الخبرات المهنية والتدريب|الخبرات الميدانية والتدريب|الخبرات الميدانية|الخبرة الميدانية|الخبرات العملية والمهنية|الخبرات والتجارب|الخبرات العملية|الخبرة المهنية|الخبرات المهنية|الخبرات الوظيفية|الخبرة الوظيفية|الخبرة العملية|الخبرات السابقة|الخبرة السابقة|سجل الخبرات العملية|سجل الخبرات|التاريخ الوظيفي|التاريخ المهني|سجل العمل|المسار المهني|المسيرة المهنية|الخبرة|الخبرات|خبراتي|الوظائف السابقة|الوظائف|الأعمال السابقة|Work Experience & Training|Experience & Training|Professional Experience & Training|Work Experience|Professional Experience|Experience|Employment History|Employment|Work History|Career History|Professional Background|Practical Experience)$/i.test(clean))
        return 'experience';
    if (/^(?:الشهادات والدورات|الدورات والشهادات|الدورات التدريبية والتطويرية|الدورات التدريبية والمهنية|الدورات والبرامج التدريبية|الدورات والشهادات المهنية|الدورات والشهادات الاحترافية|الدورات التدريبية|الشهادات الاحترافية|الشهادات المهنية|الشهادات المعتمدة|الدورات التطويرية|البرامج التدريبية|البرامج التطويرية|الدورات وورش العمل|ورش العمل والتدريب|ورش العمل|التدريب والتطوير|التدريب المهني|التدريب الميداني|شهادات الدورات|الدورات والبرامج|الدورات والورش|الدورات التأهيلية|الرخص والشهادات|التراخيص المهنية|التراخيص|الدورات|الكورسات|الشهادات|التدريب|Training Courses|Courses|Certificates|Certifications|Training & Courses|Certificates and Courses|Certificates & Courses|Courses & Certificates|Training|Workshops|Professional Certifications|Licenses|Professional Development|Certifications & Training|Training & Certifications|Certifications & Licenses|Courses & Workshops)$/i.test(clean))
        return 'training';
    if (/^(?:المهارات والكفاءات|المهارات المهنية|المهارات الشخصية|المهارات التقنية|المهارات الفنية|المهارات والقدرات|المهارات والخبرات|القدرات والمهارات|المهارات الأساسية والشخصية|المهارات الأساسية|المهارات الوظيفية|المهارات المكتسبة|أبرز المهارات|الكفاءات والمهارات|الكفاءات المهنية|المهارات العامة|المهارات|مهاراتي|القدرات|الكفاءات|Skills|Core Skills|Technical Skills|Key Skills|Competencies|Professional Skills|Soft Skills|Hard Skills|Core Competencies|Key Competencies|Technical & Soft Skills|Core Skills & Competencies|Personal Skills)$/i.test(clean))
        return 'skills';
    if (/^(?:اللغات والمهارات اللغوية|اللغات المتقنة|مهارات اللغة|إتقان اللغات|اللغات الأجنبية|اللغات واللهجات|اللغات|اللغة والتواصل|اللغة|Languages|Language Skills|Languages Known|Language Proficiency|Language Proficiency & Skills)$/i.test(clean))
        return 'languages';
    if (/^(?:المشاريع العملية|المشاريع الأكاديمية|المشاريع الشخصية|المشاريع|نماذج الأعمال|أعمال سابقة|معرض الأعمال|Projects|Academic Projects|Personal Projects|Key Projects|Portfolio)$/i.test(clean))
        return 'projects';
    if (/^(?:الإنجازات والجوائز|الإنجازات المهنية|الإنجازات|الجوائز والتكريمات|الجوائز|التكريمات|الأوسمة|Achievements|Key Achievements|Awards|Honors|Awards and Honors)$/i.test(clean))
        return 'achievements';
    if (/^(?:العمل التطوعي|المشاركات التطوعية|الأنشطة التطوعية|التطوع|النشاط التطوعي|Volunteering|Volunteer Work|Community Service)$/i.test(clean))
        return 'volunteering';
    if (/^(?:المراجع والتزكيات|المراجع|التزكيات|المعرفون|المعرّفون|References|Referees)$/i.test(clean))
        return 'references';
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
        unclassified: []
    };
    let activeSection = 'personal';
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (isSeparatorLine(line))
            continue;
        const heading = classifySectionHeading(line);
        if (heading) {
            activeSection = heading;
            // Only extract inline content if the line contains a separator (e.g. "التعليم: بكالوريوس...")
            const sepMatch = line.match(/[:\-–—─━|]\s*(.+)$/);
            if (sepMatch && sepMatch[1]) {
                const cleanInline = sepMatch[1]
                    .replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—\(\)\[\]─━]+/, '')
                    .replace(/[#\*\_–:\s\-–—\(\)\[\]─━]+$/, '')
                    .trim();
                if (cleanInline && !isSeparatorLine(cleanInline) && !classifySectionHeading(cleanInline) && rawSections[activeSection]) {
                    rawSections[activeSection].push(cleanInline);
                }
            }
            continue;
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
    // 3. Education (Handles single-line & multi-line degree + institution pairs)
    const eduItems = [];
    const rawEduLines = rawSections.education.map(l => cleanContentLine(l)).filter(Boolean);
    for (let i = 0; i < rawEduLines.length; i++) {
        let cleanL = rawEduLines[i];
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            continue;
        const pureGpaMatch = cleanL.match(/^(?:بمعدل|المعدل|معدل|التقدير|تقدير|GPA)\s*[:\-–—]?\s*(.+)$/i);
        if (pureGpaMatch) {
            const gpaVal = pureGpaMatch[1].trim();
            if (eduItems.length > 0) {
                eduItems[eduItems.length - 1].gpa = gpaVal;
                eduItems[eduItems.length - 1].gpaAr = gpaVal;
                eduItems[eduItems.length - 1].gpaEn = translateTextToEnglish(gpaVal);
            }
            continue;
        }
        if (/^(?:المملكة العربية السعودية|السعودية|المملكة|Saudi Arabia|KSA)$/i.test(cleanL)) {
            if (eduItems.length > 0 && !eduItems[eduItems.length - 1].schoolAr) {
                eduItems[eduItems.length - 1].schoolAr = cleanL;
                eduItems[eduItems.length - 1].schoolEn = 'Saudi Arabia';
            }
            continue;
        }
        const yearMatch = cleanL.match(/(?:14\d{2}هـ?|20\d{2}|19\d{2})/);
        let yr = yearMatch ? yearMatch[0].replace(/هـ?/g, 'H') : '';
        cleanL = cleanL.replace(/(?:14\d{2}هـ?|20\d{2}|19\d{2})/, '').trim();
        const inlineGpaMatch = cleanL.match(/(?:بمعدل|معدل|GPA|تقدير)\s*[:\-–—]?\s*([0-9\.]+(?:\s*(?:من|\/)\s*[0-9\.]+)?(?:\s*\([^\)]+\))?|ممتاز(?:\s*مع\s*مرتبة\s*الشرف)?|جيد جداً|جيد جدًا|جيد|مقبول)/i);
        const gpa = inlineGpaMatch ? inlineGpaMatch[0].replace(/^(?:بمعدل|معدل|GPA|تقدير)\s*[:\-–—]?\s*/i, '').trim() : '';
        if (inlineGpaMatch)
            cleanL = cleanL.replace(inlineGpaMatch[0], '').trim();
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
                deg = cleanL;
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
        // Check if next line is school/institution
        if (!sch && i + 1 < rawEduLines.length) {
            const nextLine = rawEduLines[i + 1].trim();
            if (nextLine && /(?:مجمع|جامعة|كلية|معهد|مدرسة|روضة|ثانوية|الثانوية|المتوسطة|أكاديمية|اكاديمية|أهلية|الأهلية|حكومية|خاصة|أجيال)/i.test(nextLine) && !/^(?:بمعدل|المعدل|معدل|التقدير|تقدير|GPA|شهادة|بكالوريوس|دبلوم|ماجستير)\b/i.test(nextLine)) {
                sch = nextLine;
                i++;
            }
        }
        eduItems.push({
            degreeAr: deg || cleanL,
            degreeEn: translateTextToEnglish(deg || cleanL),
            schoolAr: sch,
            schoolEn: sch ? translateTextToEnglish(sch) : '',
            year: yr,
            gpa: gpa,
            gpaAr: gpa,
            gpaEn: gpa ? translateTextToEnglish(gpa) : ''
        });
    }
    // 4. Work Experience (Handles multi-role + bullet points)
    const expItems = [];
    let currentExp = null;
    let pendingCategoryOrg = '';
    rawSections.experience.forEach(line => {
        if (isSeparatorLine(line))
            return;
        const rawLine = line.trim();
        if (!rawLine || isSeparatorLine(rawLine) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(rawLine))
            return;
        if (classifySectionHeading(rawLine) || /^(?:التعليم|الدورات|المهارات|اللغات|المؤهلات)\.?$/i.test(rawLine)) {
            return;
        }
        const cleanL = rawLine.replace(/^[•\-\*▪🔹■\d+\.]+\s*/, '').replace(/[#\*\_#~`─━]/g, '').trim();
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            return;
        if (/^(?:خبرة تدريبية|الخبرة التدريبية|خبرة عملية|الخبرة العملية|تدريب عملي|تدريب تعاوني)$/i.test(cleanL)) {
            pendingCategoryOrg = cleanL;
            return;
        }
        const isBulletLine = /^[•\-\*▪🔹■\d+\.]\s+/.test(rawLine);
        const dates = cleanL.match(/(?:14\d{2}هـ?|20\d{2}|19\d{2})/g);
        const isDuration = /(?:مدة الخبرة|سنة|سنتين|أشهر|شهر|years?|months?)/i.test(cleanL);
        const isTaskActionVerb = /^(?:المساعدة|التعامل|تقديم|استقبال|تنفيذ|إعداد|المساهمة|تزيين|متابعة|إدخال|تنظيم|تنسيق|معالجة|أرشفة|صيانة|إدارة|دعم|الرد|تحقيق|بناء|المحافظة|فحص|تطوير|تصميم|تشغيل|مراقبة|الإشراف|الالتزام|Assisted|Supported|Provided|Welcomed|Executed|Organized|Handled|Processed)/i.test(cleanL);
        const isExplicitRoleTitle = /^(?:(?:مساعد|مساعدة)\s+[^\s]+|مساعد|مساعدة|خدمة عملاء|خدمة العملاء|ممثل خدمة عملاء|ممثلة خدمة عملاء|أخصائي|أخصائيه|مشرف|مشرفة|مسؤول|مسؤولة|مدير|مديرة|معلم|معلمة|مربي|مربية|(?:فني|فنية)\s+[^\s]+|فني|فنية|مهندس|مهندسة|كاتب|كاتبة|متدرب|متدربة|حراسات|حراسة|حارس|رجل أمن|كاشير|باريستا|ممثلة مبيعات|ممثل مبيعات|مبيعات|صناعة الحلويات|صانع حلويات|صانعة حلويات|طاهي|طاهية|شيف|سائق|منسق|منسقة|مندوب|مندوبة|مدخل بيانات|مدخلة بيانات|محاسب|محاسبة|سكرتير|سكرتيرة|ضابط|مراقب|مراقبة|مسوق|مسوقة|عامل|عاملة|مطور|محلل|دعم فني|سلامة وصحة|رياض أطفال|روضة|Trainee|Assistant|Teacher|Officer|Specialist|Manager|Engineer|Technician|Driver|Barista|Cashier|Sales Representative|Developer|Designer|Programmer|Consultant|Architect|Analyst|Administrator|Coordinator|Director)(?:[\s\-–—|:]|$)/i.test(cleanL) || /(?:Developer|Engineer|Specialist|Manager|Analyst|Consultant|Designer)$/i.test(cleanL);
        const looksLikeNewTitle = !isBulletLine && !isTaskActionVerb && (isExplicitRoleTitle ||
            cleanL.includes('|') ||
            cleanL.includes(' - ') ||
            cleanL.includes(' – ') ||
            (dates && dates.length > 0 && !isDuration));
        if (looksLikeNewTitle) {
            if (currentExp && (currentExp.roleAr || currentExp.descAr)) {
                expItems.push(currentExp);
            }
            let role = cleanL;
            let org = pendingCategoryOrg;
            pendingCategoryOrg = '';
            if (dates && dates.length > 0) {
                dates.forEach(d => { role = role.replace(d, '').trim(); });
            }
            if (role.includes('|') || role.includes(' - ') || role.includes(' – ') || role.includes(' — ')) {
                const parts = role.split(/\s*[|\-–—]\s*/).map(p => p.trim()).filter(Boolean);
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
                start: dates && dates[0] ? dates[0].replace(/هـ?/, 'H') : '',
                end: dates && dates[1] ? dates[1].replace(/هـ?/, 'H') : '',
                descAr: '',
                descEn: ''
            };
            return;
        }
        if (isDuration) {
            if (currentExp && dates && !currentExp.start)
                currentExp.start = dates[0].replace(/هـ?/, 'H');
            return;
        }
        if (!currentExp) {
            currentExp = {
                roleAr: titleAr || 'خبرة عملية',
                roleEn: titleAr ? translateTextToEnglish(titleAr) : 'Work Experience',
                orgAr: pendingCategoryOrg || '',
                orgEn: pendingCategoryOrg ? translateTextToEnglish(pendingCategoryOrg) : '',
                start: dates && dates[0] ? dates[0].replace(/هـ?/, 'H') : '',
                end: dates && dates[1] ? dates[1].replace(/هـ?/, 'H') : '',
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
    rawSections.training.forEach(line => {
        if (isSeparatorLine(line))
            return;
        const cleanL = cleanContentLine(line).replace(/^[•\-\*▪🔹■\d+\.]+\s*/, '').replace(/\.+$/, '').trim();
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            return;
        const yearMatch = cleanL.match(/(?:14\d{2}هـ?|20\d{2}|19\d{2})/);
        const yr = yearMatch ? yearMatch[0].replace(/هـ?/g, 'H') : '';
        let name = cleanL;
        let issuer = '';
        if (cleanL.includes('|') || cleanL.includes(' - ') || cleanL.includes(' – ') || cleanL.includes(' — ')) {
            const parts = cleanL.split(/\s*[|\-–—]\s*/).map(p => p.trim()).filter(Boolean);
            name = parts[0] || '';
            issuer = parts.slice(1).filter(p => !p.match(/(?:14\d{2}|20\d{2}|19\d{2})/)).join(' – ');
        }
        courseItems.push({
            nameAr: name,
            nameEn: translateTextToEnglish(name),
            issuerAr: issuer,
            issuerEn: issuer ? translateTextToEnglish(issuer) : '',
            year: yr
        });
    });
    // 6. Skills
    const skillItems = [];
    const addedSkills = new Set();
    rawSections.skills.forEach(line => {
        if (isSeparatorLine(line))
            return;
        const cleanL = cleanContentLine(line).replace(/^[•\-\*▪🔹■\d+\.]+\s*/, '').replace(/\.+$/, '').trim();
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            return;
        const parts = cleanL.split(/[,،•\n\|\/\–\-]/).map(s => cleanContentLine(s).replace(/\.+$/, '').trim()).filter(Boolean);
        parts.forEach(p => {
            const trimmed = p.trim();
            if (trimmed && trimmed.length >= 2 && !isSeparatorLine(trimmed) && !addedSkills.has(trimmed.toLowerCase())) {
                addedSkills.add(trimmed.toLowerCase());
                skillItems.push({
                    nameAr: trimmed,
                    nameEn: translateTextToEnglish(trimmed)
                });
            }
        });
    });
    // 7. Languages (Handles multi-pair lines like: "العربية: اللغة الأم الإنجليزية: متوسط")
    const langItems = [];
    rawSections.languages.forEach(line => {
        if (isSeparatorLine(line))
            return;
        const cleanL = cleanContentLine(line);
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            return;
        const langRegex = /(?:(اللغة العربية|العربية|اللغة الإنجليزية|الإنجليزية|الانجليزية|الفرنسية|الأوردية|الألمانية|Spanish|English|Arabic|French|German)\s*[:\-–]\s*([^:]+?)(?=(?:اللغة العربية|العربية|اللغة الإنجليزية|الإنجليزية|الانجليزية|الفرنسية|الأوردية|الألمانية|Spanish|English|Arabic|French|German)\s*[:\-–]|$))/gi;
        let match;
        let foundPairs = false;
        while ((match = langRegex.exec(cleanL)) !== null) {
            foundPairs = true;
            const n = match[1].trim();
            const l = match[2].trim().replace(/\.+$/, '');
            langItems.push({
                nameAr: n,
                nameEn: translateTextToEnglish(n),
                levelAr: l,
                levelEn: translateTextToEnglish(l)
            });
        }
        if (!foundPairs) {
            let name = cleanL;
            let level = 'اللغة الأم';
            if (cleanL.includes(':') || cleanL.includes('|') || cleanL.includes('–') || cleanL.includes('-')) {
                const p = cleanL.split(/[:|\–\-]/).map(x => x.trim());
                name = p[0];
                level = p.slice(1).join(' ').trim() || level;
            }
            const cleanLevel = level.replace(/\.+$/, '').trim();
            langItems.push({
                nameAr: name,
                nameEn: translateTextToEnglish(name),
                levelAr: cleanLevel,
                levelEn: translateTextToEnglish(cleanLevel)
            });
        }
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
    const isInputEnglish = (lang === 'en') || (detected.primaryLanguage === 'en' && lang !== 'ar');
    const isInputBilingual = (lang === 'bilingual') || detected.isBilingual;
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
        }
        const tPair = splitBilingualText(titleAr);
        if (tPair.ar && tPair.en) {
            titleAr = tPair.ar;
            titleEn = tPair.en;
        }
        else {
            titleEn = (!/[\u0600-\u06FF]/.test(titleAr)) ? titleAr : translateTextToEnglish(titleAr);
        }
        const cPair = splitBilingualText(cityAr);
        if (cPair.ar && cPair.en) {
            cityAr = cPair.ar;
            cityEn = cPair.en;
        }
        else {
            cityEn = (!/[\u0600-\u06FF]/.test(cityAr)) ? cityAr : translateTextToEnglish(cityAr);
        }
        const sPair = splitBilingualText(summaryTextAr);
        if (sPair.ar && sPair.en) {
            summaryTextAr = sPair.ar;
            summaryTextEn = sPair.en;
        }
        else {
            summaryTextEn = (!/[\u0600-\u06FF]/.test(summaryTextAr)) ? summaryTextAr : translateTextToEnglish(summaryTextAr);
        }
        nationalityEn = nationalityAr ? translateTextToEnglish(nationalityAr) : 'Saudi';
        // Split pairs in items if available
        eduItems.forEach(it => {
            const dP = splitBilingualText(it.degreeAr);
            if (dP.ar && dP.en) {
                it.degreeAr = dP.ar;
                it.degreeEn = dP.en;
            }
            else if (!it.degreeEn && it.degreeAr) {
                it.degreeEn = (!/[\u0600-\u06FF]/.test(it.degreeAr)) ? it.degreeAr : translateTextToEnglish(it.degreeAr);
            }
            const sP = splitBilingualText(it.schoolAr);
            if (sP.ar && sP.en) {
                it.schoolAr = sP.ar;
                it.schoolEn = sP.en;
            }
            else if (!it.schoolEn && it.schoolAr) {
                it.schoolEn = (!/[\u0600-\u06FF]/.test(it.schoolAr)) ? it.schoolAr : translateTextToEnglish(it.schoolAr);
            }
        });
        expItems.forEach(it => {
            const rP = splitBilingualText(it.roleAr);
            if (rP.ar && rP.en) {
                it.roleAr = rP.ar;
                it.roleEn = rP.en;
            }
            else if (!it.roleEn && it.roleAr) {
                it.roleEn = (!/[\u0600-\u06FF]/.test(it.roleAr)) ? it.roleAr : translateTextToEnglish(it.roleAr);
            }
            const oP = splitBilingualText(it.orgAr);
            if (oP.ar && oP.en) {
                it.orgAr = oP.ar;
                it.orgEn = oP.en;
            }
            else if (!it.orgEn && it.orgAr) {
                it.orgEn = (!/[\u0600-\u06FF]/.test(it.orgAr)) ? it.orgAr : translateTextToEnglish(it.orgAr);
            }
            if (it.descAr && !it.descEn) {
                it.descEn = (!/[\u0600-\u06FF]/.test(it.descAr)) ? it.descAr : translateTextToEnglish(it.descAr);
            }
        });
        courseItems.forEach(it => {
            const cP = splitBilingualText(it.nameAr);
            if (cP.ar && cP.en) {
                it.nameAr = cP.ar;
                it.nameEn = cP.en;
            }
            else if (!it.nameEn && it.nameAr) {
                it.nameEn = (!/[\u0600-\u06FF]/.test(it.nameAr)) ? it.nameAr : translateTextToEnglish(it.nameAr);
            }
        });
        skillItems.forEach(it => {
            const sP = splitBilingualText(it.nameAr);
            if (sP.ar && sP.en) {
                it.nameAr = sP.ar;
                it.nameEn = sP.en;
            }
            else if (!it.nameEn && it.nameAr) {
                it.nameEn = (!/[\u0600-\u06FF]/.test(it.nameAr)) ? it.nameAr : translateTextToEnglish(it.nameAr);
            }
        });
    }
    else if (isInputEnglish) {
        nameEn = nameAr;
        titleEn = titleAr;
        cityEn = cityAr;
        nationalityEn = nationalityAr || 'Saudi';
        summaryTextEn = summaryTextAr;
        eduItems.forEach(it => {
            if (!it.degreeEn)
                it.degreeEn = it.degreeAr;
            if (!it.schoolEn)
                it.schoolEn = it.schoolAr;
        });
        expItems.forEach(it => {
            if (!it.roleEn)
                it.roleEn = it.roleAr;
            if (!it.orgEn)
                it.orgEn = it.orgAr;
            if (!it.descEn)
                it.descEn = it.descAr;
        });
        courseItems.forEach(it => {
            if (!it.nameEn)
                it.nameEn = it.nameAr;
        });
        skillItems.forEach(it => {
            if (!it.nameEn)
                it.nameEn = it.nameAr;
        });
        langItems.forEach(it => {
            if (!it.nameEn)
                it.nameEn = it.nameAr;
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
                titleAr: 'التعليم',
                titleEn: 'Education',
                visible: true,
                items: eduItems
            },
            {
                id: 's3',
                type: 'experience',
                titleAr: 'الخبرات العملية',
                titleEn: 'Work Experience',
                visible: true,
                items: expItems
            },
            {
                id: 's4',
                type: 'training',
                titleAr: 'الدورات التدريبية',
                titleEn: 'Training Courses',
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
function assertCompleteBilingual(resume) {
    const errors = [];
    const spaceHyphenRegex = /\bAl\s+-\s+/;
    const lowerAlRegex = /\bAl-[a-z]{2,}\b/;
    const phoneticWordsRegex = /\b(?:Asay|Lhwl|Frst|Wzyfyt|Atmkn|Khlalha|Twyr|Mharaty|Mjm|Astqbal|Amla|Wald|Atsfsarat|Msaadt|Tnzym|Mlfat|Mham|Ywmyt|Taaml|Mrajayn|Tqdym|Dam|Adary|Asasy|Ahtyajat|Astkhdam|Andbat|Bfaalyt|Thqyq)\b/i;
    const checkField = (field, text, lang = 'en') => {
        if (!text || !text.trim()) {
            if (resume.targetLanguage === 'bilingual' || (resume.targetLanguage === 'en' && lang === 'en') || (resume.targetLanguage === 'ar' && lang === 'ar')) {
                errors.push(`Field '${field}' is missing or empty.`);
            }
            return;
        }
        if (lang === 'en') {
            if (spaceHyphenRegex.test(text) || lowerAlRegex.test(text) || phoneticWordsRegex.test(text)) {
                errors.push(`Field '${field}' contains rejected phonetic transliteration artifacts: "${text.slice(0, 40)}..."`);
            }
            if (/[\u0600-\u06FF]/.test(text)) {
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
        return rawInput;
    }
    const text = String(rawInput || '');
    const { protectedText, map } = extractProtectedFields(text);
    const parsed = parseUserRawResumeText(protectedText, 'bilingual');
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
    return {
        personal: {
            name: p.nameAr || p.name || '',
            title: p.titleAr || p.title || '',
            email: p.email || '',
            phone: p.phone || '',
            location: p.cityAr || p.city || 'المملكة العربية السعودية'
        },
        objective: sumSec.textAr || (sumSec.items?.[0]?.textAr) || '',
        education: (eduSec.items || []).map((it, idx) => ({
            id: it.id || `edu-${idx + 1}`,
            degree: it.degreeAr || it.degree || '',
            institution: it.schoolAr || it.school || '',
            details: it.descAr || it.gpaAr || it.gpa || '',
            year: it.year || '',
            gpa: it.gpaAr || it.gpa || ''
        })),
        experience: (expSec.items || []).map((it, idx) => ({
            id: it.id || `exp-${idx + 1}`,
            title: it.roleAr || it.role || '',
            company: it.orgAr || it.org || '',
            dates: [it.start, it.end].filter(Boolean).join(' – '),
            bullets: it.descAr ? it.descAr.split(/\r?\n/).map((l) => l.replace(/^[•\-\*\d+\.]+\s*/, '').trim()).filter(Boolean) : []
        })),
        courses: (trainSec.items || []).map((it) => (it.nameAr || it.name || '') + (it.issuerAr ? ` (${it.issuerAr})` : '')).filter(Boolean),
        skills: (skillSec.items || []).map((it) => it.nameAr || it.name || '').filter(Boolean),
        languages: (langSec.items || []).map((it, idx) => ({
            id: it.id || `lang-${idx + 1}`,
            name: it.nameAr || it.name || '',
            level: it.levelAr || it.level || 'اللغة الأم'
        }))
    };
}
function isBadOrPhoneticEnglish(text) {
    if (!text || typeof text !== 'string')
        return true;
    const t = text.trim();
    if (!t)
        return true;
    // Contains Arabic characters
    if (/[\u0600-\u06FF]/.test(t))
        return true;
    // Lowercase hyphen or spaced hyphen in names/titles like "Al - "
    if (/\bAl\s+-\s+/.test(t) || /\bAl-[a-z]{2,}\b/.test(t))
        return true;
    // Known transliteration/phonetic patterns
    const phoneticRegex = /\b(?:Asay|Lhwl|Frst|Wzyfyt|Atmkn|Khlalha|Twyr|Mharaty|Mjm|Astqbal|Amla|Wald|Atsfsarat|Msaadt|Tnzym|Mlfat|Mham|Ywmyt|Taaml|Mrajayn|Tqdym|Dam|Adary|Asasy|Ahtyajat|Astkhdam|Andbat|Bfaalyt|Thqyq|Khurij|Thanawiya|Tumouh|Aammah|Khadamat|Etisal|Masooliya|Moazzf|Modir|Khibrah|Mutadareb|Jeed|Jiddan|Aml)\b/i;
    if (phoneticRegex.test(t))
        return true;
    // Bad translations
    if (t.toLowerCase() === 'practical' || t.toLowerCase() === 'practical experience')
        return true;
    return false;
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
    const nameEn = (!isBadOrPhoneticEnglish(p.nameEn) ? p.nameEn : '') || (nameAr ? translateArabicNameToEnglish(nameAr) : '');
    const titleAr = p.titleAr || p.title || '';
    const titleEn = (!isBadOrPhoneticEnglish(p.titleEn) ? p.titleEn : '') || (titleAr ? translateTextToEnglish(titleAr) : '');
    const cityAr = p.cityAr || p.city || '';
    const cityEn = (!isBadOrPhoneticEnglish(p.cityEn) ? p.cityEn : '') || (cityAr ? translateTextToEnglish(cityAr) : 'Saudi Arabia');
    const objAr = sumSec.textAr || (sumSec.items?.[0]?.textAr) || '';
    const objEn = (!isBadOrPhoneticEnglish(sumSec.textEn) ? sumSec.textEn : '') || (objAr ? translateTextToEnglish(objAr) : '');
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
            const gpaAr = it.gpaAr || it.gpa || '';
            const degEn = (!isBadOrPhoneticEnglish(it.degreeEn) ? it.degreeEn : '') || (degAr ? translateTextToEnglish(degAr) : '');
            const schEn = (!isBadOrPhoneticEnglish(it.schoolEn) ? it.schoolEn : '') || (schAr ? translateTextToEnglish(schAr) : '');
            const gpaEn = (!isBadOrPhoneticEnglish(it.gpaEn) ? it.gpaEn : '') || (gpaAr ? translateTextToEnglish(gpaAr) : '');
            return {
                id: it.id || `edu-${idx + 1}`,
                degree: degEn,
                institution: schEn,
                details: gpaEn || (it.descEn && !isBadOrPhoneticEnglish(it.descEn) ? it.descEn : (it.descAr ? translateTextToEnglish(it.descAr) : '')),
                year: it.year || '',
                gpa: gpaEn
            };
        }),
        experience: (expSec.items || []).map((it, idx) => {
            const roleAr = it.roleAr || it.role || '';
            const orgAr = it.orgAr || it.org || '';
            const descAr = it.descAr || '';
            const roleEn = (!isBadOrPhoneticEnglish(it.roleEn) ? it.roleEn : '') || (roleAr ? translateTextToEnglish(roleAr) : '');
            const orgEn = (!isBadOrPhoneticEnglish(it.orgEn) ? it.orgEn : '') || (orgAr ? translateTextToEnglish(orgAr) : '');
            const descEn = (!isBadOrPhoneticEnglish(it.descEn) ? it.descEn : '') || (descAr ? translateTextToEnglish(descAr) : '');
            return {
                id: it.id || `exp-${idx + 1}`,
                title: roleEn,
                company: orgEn,
                dates: [it.start, it.end].filter(Boolean).join(' – '),
                bullets: descEn ? descEn.split(/\r?\n/).map((l) => l.replace(/^[•\-\*\d+\.]+\s*/, '').trim()).filter(Boolean) : []
            };
        }),
        courses: (trainSec.items || []).map((it) => {
            const nAr = it.nameAr || it.name || '';
            const iAr = it.issuerAr || it.issuer || '';
            const nEn = (!isBadOrPhoneticEnglish(it.nameEn) ? it.nameEn : '') || (nAr ? translateTextToEnglish(nAr) : '');
            const iEn = (!isBadOrPhoneticEnglish(it.issuerEn) ? it.issuerEn : '') || (iAr ? translateTextToEnglish(iAr) : '');
            return (nEn || '') + (iEn ? ` (${iEn})` : '');
        }).filter(Boolean),
        skills: (skillSec.items || []).map((it) => {
            const sAr = it.nameAr || it.name || '';
            return (!isBadOrPhoneticEnglish(it.nameEn) ? it.nameEn : '') || (sAr ? translateTextToEnglish(sAr) : '');
        }).filter(Boolean),
        languages: (langSec.items || []).map((it, idx) => ({
            id: it.id || `lang-${idx + 1}`,
            name: (!isBadOrPhoneticEnglish(it.nameEn) ? it.nameEn : '') || (it.nameAr ? translateTextToEnglish(it.nameAr) : 'Arabic'),
            level: (!isBadOrPhoneticEnglish(it.levelEn) ? it.levelEn : '') || (it.levelAr ? translateTextToEnglish(it.levelAr) : 'Native')
        }))
    };
}
function buildBilingualResume(sourceInput, generationId, options = {}) {
    const genId = generationId || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'gen-' + Math.random().toString(36).slice(2, 9));
    const srcLang = options.sourceLanguage || 'ar';
    const tgtLang = options.targetLanguage || 'bilingual';
    const canonical = parseToCanonicalResume(sourceInput);
    if (canonical.mode === 'exact_data') {
        return canonical;
    }
    logTranslationDiagnostics({
        generationId: genId,
        sourceLanguage: srcLang,
        targetLanguage: tgtLang,
        pipeline: 'buildBilingualResume',
        status: 'started'
    });
    let arResume = canonical.ar;
    if (!arResume || tgtLang === 'ar' || !arResume.personal?.name) {
        arResume = buildArabicResume(canonical);
    }
    let enResume = canonical.en;
    if (!enResume || tgtLang === 'en' || tgtLang === 'bilingual' || !enResume.personal?.name || !enResume.objective || isBadOrPhoneticEnglish(enResume.objective)) {
        enResume = translateCanonicalResumeToEnglish(canonical);
    }
    // Sync canonical properties to ensure backwards compatibility with template renderers
    canonical.generationId = genId;
    canonical.targetLanguage = tgtLang;
    canonical.ar = arResume;
    canonical.en = enResume;
    canonical.personal.nameAr = arResume.personal.name;
    canonical.personal.nameEn = enResume.personal.name;
    canonical.personal.titleAr = arResume.personal.title;
    canonical.personal.titleEn = enResume.personal.title;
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
                it.degreeAr = arResume.education[idx].degree;
                it.schoolAr = arResume.education[idx].institution;
            }
            if (enResume.education[idx]) {
                it.degreeEn = enResume.education[idx].degree;
                it.schoolEn = enResume.education[idx].institution;
            }
        });
    }
    // Sync experience
    const expSec = (canonical.sections || []).find(s => s.type === 'experience');
    if (expSec && expSec.items) {
        expSec.items.forEach((it, idx) => {
            if (arResume.experience[idx]) {
                it.roleAr = arResume.experience[idx].title;
                it.orgAr = arResume.experience[idx].company;
                it.descAr = arResume.experience[idx].bullets.map((b) => '• ' + b).join('\n');
            }
            if (enResume.experience[idx]) {
                it.roleEn = enResume.experience[idx].title;
                it.orgEn = enResume.experience[idx].company;
                it.descEn = enResume.experience[idx].bullets.map((b) => '• ' + b).join('\n');
            }
        });
    }
    // Sync training
    const trainSec = (canonical.sections || []).find(s => s.type === 'training' || s.type === 'courses' || s.type === 'certifications');
    if (trainSec && trainSec.items) {
        trainSec.items.forEach((it, idx) => {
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
    // Sync languages
    const langSec = (canonical.sections || []).find(s => s.type === 'languages');
    if (langSec && langSec.items) {
        langSec.items.forEach((it, idx) => {
            if (arResume.languages[idx]) {
                it.nameAr = arResume.languages[idx].name;
                it.levelAr = arResume.languages[idx].level;
            }
            if (enResume.languages[idx]) {
                it.nameEn = enResume.languages[idx].name;
                it.levelEn = enResume.languages[idx].level;
            }
        });
    }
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
if (typeof window !== 'undefined') {
    window.parseUserRawResumeText = parseUserRawResumeText;
    window.classifySectionHeading = classifySectionHeading;
    window.translateArabicNameToEnglish = translateArabicNameToEnglish;
    window.translateTextToEnglish = translateTextToEnglish;
    window.isBadOrPhoneticEnglish = isBadOrPhoneticEnglish;
    window.translateResume = translateResume;
    window.buildBilingualResume = buildBilingualResume;
    window.validateEnglishResume = validateEnglishResume;
    window.assertCompleteBilingual = assertCompleteBilingual;
    window.cleanGeneratedText = cleanGeneratedText;
    window.detectDocumentLanguages = detectDocumentLanguages;
    window.splitBilingualText = splitBilingualText;
    window.translateWithGTX = translateWithGTX;
    window.ensureBilingualResumeAsync = ensureBilingualResumeAsync;
    window.smartAIEngine = {
        generateResumeFromSmartEngine,
        handleSmartAssist,
        generateCoverLetterFromSmartEngine,
        translateResume,
        buildBilingualResume,
        isBadOrPhoneticEnglish,
        cleanGeneratedText,
        detectDocumentLanguages,
        splitBilingualText,
        translateWithGTX,
        ensureBilingualResumeAsync
    };
}
