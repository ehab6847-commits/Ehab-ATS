/* ============================================================================
   Ehab ATS - Professional Arabic-to-English Resume Semantic Engine (v5.1.0)
   ============================================================================ */

const AI_ENGINE_VERSION = '5.0.0';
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
    // Restore Emails
    map.emails.forEach((val, idx) => {
        restored = restored.replace(new RegExp(`__PROTECTED_EMAIL_${idx}__`, 'g'), val);
    });
    // Restore Phones
    map.phones.forEach((val, idx) => {
        restored = restored.replace(new RegExp(`__PROTECTED_PHONE_${idx}__`, 'g'), val);
    });
    // Restore URLs
    map.urls.forEach((val, idx) => {
        restored = restored.replace(new RegExp(`__PROTECTED_URL_${idx}__`, 'g'), val);
    });
    return restored;
}
// ============================================================================
// 4. PROFESSIONAL GLOSSARIES (Terms, Sections, Degrees, Locations, Courses)
// ============================================================================
const PROFESSIONAL_GLOSSARY = {
    // Mechanical, Automotive, Engineering & Technical
    'فني ميكانيكا': 'Mechanical Technician',
    'فني ميكانيكي': 'Mechanical Technician',
    'فني صيانة مركبات': 'Vehicle Maintenance Technician',
    'متدرب صيانة محركات ومركبات': 'Engine & Vehicle Maintenance Trainee',
    'صيانة محركات ومركبات': 'Engine and Vehicle Maintenance',
    'تقنية المحركات والمركبات': 'Engine and Vehicle Technology',
    'تخصص تقنية المحركات والمركبات': 'Major: Engine and Vehicle Technology',
    'قسم التقنية الميكانيكية': 'Department of Mechanical Technology',
    'قسم التقنية الميكانيكية – تخصص تقنية المحركات والمركبات': 'Department of Mechanical Technology – Major: Engine and Vehicle Technology',
    'قسم التقنية الميكانيكية - تخصص تقنية المحركات والمركبات': 'Department of Mechanical Technology – Major: Engine and Vehicle Technology',
    'تدريب تعاوني': 'Cooperative Training',
    'خبرة عملية': 'Practical Experience',
    'صيانة وفحص المركبات': 'Vehicle Inspection and Maintenance',
    'تشخيص الأعطال الميكانيكية الأساسية': 'Basic Mechanical Troubleshooting',
    'تشخيص الأعطال': 'Fault Diagnosis / Troubleshooting',
    'استخدام الأدوات والمعدات الفنية': 'Technical Tools and Equipment',
    'تطبيق إجراءات السلامة المهنية': 'Workplace Safety Procedures',
    'مهارات التواصل والتعامل مع العملاء': 'Customer Service and Communication',
    'القدرة على التعلم وحل المشكلات': 'Problem Solving and Learning Ability',
    'القدرة على التعلم': 'Learning Ability',
    'حل المشكلات': 'Problem Solving',

    // Hospitality, Food & Beverage, Barista & Pastry
    'باريستا': 'Barista',
    'صانعة حلويات وكيك': 'Pastry & Cake Maker',
    'صانع حلويات وكيك': 'Pastry & Cake Maker',
    'صانعة حلويات': 'Pastry Maker',
    'صانع حلويات': 'Pastry Maker',
    'صانعة كيك': 'Cake Decorator',
    'صانع كيك': 'Cake Maker',
    'شيف': 'Chef',
    'طاهي': 'Chef',
    'طاهية': 'Chef',
    'مساعد طاهي': 'Assistant Chef',
    'مساعدة طاهية': 'Assistant Chef',
    'مقدم طعام': 'Food Server',
    'مقدمة طعام': 'Food Server',
    'نادل': 'Waiter',
    'نادلة': 'Waitress',
    'مقدم طلبات': 'Order Server',
    'مقدمة طلبات': 'Order Server',
    'عامل نظافة': 'Sanitation Specialist',
    'صناعة القهوة والمشروبات': 'Coffee & Beverage Preparation',
    'صناعة وتزيين الحلويات': 'Pastry Making & Decoration',
    'صناعة وتزيين الكيك': 'Cake Making & Decoration',
    'إعداد المشروبات': 'Beverage Preparation',
    'إعداد القهوة': 'Coffee Brewing & Preparation',
    'صناعة الحلويات': 'Pastry Making',
    'صناعة الكيك': 'Cake Making',
    'تزيين الكيك': 'Cake Decorating',
    'تزيين الحلويات': 'Dessert Decoration',
    'خدمة العملاء والتعامل مع الطلبات باحترافية': 'Customer Service & Professional Order Handling',
    'خدمة العملاء والتعامل مع الطلبات': 'Customer Service & Order Handling',
    'التعامل مع الطلبات باحترافية': 'Professional Order Handling',
    'التعامل مع الطلبات': 'Order Handling & Processing',
    'إدارة وتنظيم الطلبات': 'Order Management & Organization',
    'سلامة الغذاء': 'Food Safety',
    'صحة وسلامة الغذاء': 'Food Health & Safety',
    'دورة إعداد المشروبات': 'Beverage Preparation Course',
    'دورة صناعة وتزيين الكيك': 'Cake Making & Decorating Course',
    'دورة صناعة القهوة': 'Barista & Coffee Making Course',
    'دورة فن الباريستا': 'Barista Skills Course',
    'دورة إعداد القهوة المختصة': 'Specialty Coffee Brewing Course',
    'دورة صناعة وتزيين الحلويات': 'Pastry Making & Decoration Course',
    'دورة خدمة العملاء': 'Customer Service Course',
    'دورة سلامة الغذاء (HACCP)': 'Food Safety & HACCP Course',
    'دورة سلامة الغذاء': 'Food Safety Course',

    // Headings & Sections
    'الهدف المهني': 'Career Objective',
    'الهدف الوظيفي': 'Career Objective',
    'المستهدف الوظيفي': 'Career Objective',
    'الملخص المهني': 'Professional Summary',
    'الملخص التنفيذي': 'Executive Summary',
    'النبذة المهنية': 'Professional Summary',
    'النبذة التعريفية': 'Professional Summary',
    'نبذة عني': 'About Me',
    'التعليم': 'Education',
    'المؤهلات العلمية': 'Education',
    'المؤهلات الأكاديمية': 'Academic Qualifications',
    'الخبرات العملية': 'Work Experience',
    'الخبرة المهنية': 'Professional Experience',
    'الخبرات المهنية': 'Work Experience',
    'الدورات التدريبية': 'Training Courses',
    'الشهادات الاحترافية': 'Professional Certifications',
    'المهارات': 'Skills',
    'المهارات الشخصية': 'Soft Skills',
    'المهارات التقنية': 'Technical Skills',
    'اللغات': 'Languages',
    'اللغات والمهارات اللغوية': 'Languages',
    // Degrees
    'الثانوية العامة': 'General Secondary School Certificate',
    'شهادة الثانوية العامة': 'General Secondary School Certificate',
    'ثانوية عامة': 'General Secondary School Certificate',
    'بكالوريوس رياض أطفال': 'Bachelor of Early Childhood Education',
    'دبلوم تقنية اتصالات': 'Diploma in Telecommunications Technology',
    'دبلوم الاتصالات': 'Diploma in Telecommunications',
    'تقنية اتصالات': 'Telecommunications Technology',
    'اتصالات': 'Telecommunications',
    'دبلوم اتصالات': 'Diploma in Telecommunications',
    'دبلوم تقنية معلومات': 'Diploma in Information Technology',
    'تقنية معلومات': 'Information Technology',
    'دبلوم إلكترونيات': 'Diploma in Electronics Technology',
    'دبلوم كهرباء': 'Diploma in Electrical Technology',
    'دبلوم ميكانيكا': 'Diploma in Mechanical Technology',
    'دبلوم شبكات': 'Diploma in Computer Networking',
    'دبلوم محاسبة': 'Diploma in Accounting',
    'دبلوم إدارة مكتبية': 'Diploma in Office Management',
    'دبلوم أمن سيبراني': 'Diploma in Cybersecurity',
    'دبلوم سياحة وفندقة': 'Diploma in Tourism and Hospitality',
    'دبلوم سلاسل الإمداد': 'Diploma in Supply Chain Management',
    'دبلوم تطبيقات الحاسب الآلي': 'Diploma in Computer Applications',
    'دبلوم إدارة الموارد البشرية': 'Diploma in Human Resources Management',
    'دبلوم القوى الكهربائية': 'Diploma in Electrical Power Technology',
    'دبلوم قوى كهربائية': 'Diploma in Electrical Power Technology',
    'دبلوم دعم فني': 'Technical Support Diploma',
    'بكالوريوس إدارة أعمال': 'Bachelor of Business Administration',
    'بكالوريوس علوم الحاسب': 'Bachelor of Computer Science',
    'بكالوريوس نظم المعلومات': 'Bachelor of Information Systems',
    'بكالوريوس محاسبة': 'Bachelor of Accounting',
    'بكالوريوس تمريض': 'Bachelor of Nursing',
    'المسار الأدبي': 'Literary Track',
    'المسار العلمي': 'Scientific Track',
    // Job Titles / Roles
    'مساعدة إدارية': 'Administrative Assistant',
    'مساعد إداري': 'Administrative Assistant',
    'خدمة عملاء': 'Customer Service Representative',
    'خدمة العملاء': 'Customer Service',
    'ممثل خدمة عملاء': 'Customer Service Representative',
    'ممثلة خدمة عملاء': 'Customer Service Representative',
    'موظف خدمة عملاء': 'Customer Service Representative',
    'موظفة خدمة عملاء': 'Customer Service Representative',
    'مشرف': 'Supervisor',
    'مشرفة': 'Supervisor',
    'مشرف مبيعات': 'Sales Supervisor',
    'مشرف خدمة عملاء': 'Customer Service Supervisor',
    'مشرف فرع': 'Branch Supervisor',
    'مشرف وردية': 'Shift Supervisor',
    'إدارية': 'Administrative Specialist',
    'إداري': 'Administrative Specialist',
    'معلمة رياض أطفال': 'Kindergarten Teacher',
    'معلم رياض أطفال': 'Kindergarten Teacher',
    'مساعدة معلمة رياض أطفال': 'Kindergarten Teaching Assistant',
    'معلمة': 'Teacher',
    'معلم': 'Teacher',
    'كاشير': 'Cashier',
    'كاشير ومبيعات': 'Cashier and Sales Associate',
    'باريستا': 'Barista',
    'ممثل مبيعات': 'Sales Representative',
    'ممثلة مبيعات': 'Sales Representative',
    'أخصائي موارد بشرية': 'Human Resources Specialist',
    'أخصائية موارد بشرية': 'Human Resources Specialist',
    'مسؤول موارد بشرية': 'Human Resources Specialist',
    'مدخل بيانات': 'Data Entry Specialist',
    'مدخلة بيانات': 'Data Entry Specialist',
    'محاسب': 'Accountant',
    'محاسب عام': 'General Accountant',
    'أخصائي سلامة وصحة مهنية': 'Occupational Health & Safety Specialist',
    'حارس أمن': 'Security Officer',
    'رجل أمن': 'Security Officer',
    'دعم فني': 'Technical Support Specialist',
    'سكرتير': 'Secretary',
    'سكرتيرة': 'Secretary',
    'سكرتير تنفيذي': 'Executive Secretary',
    'سكرتيرة تنفيذية': 'Executive Secretary',
    // Durations
    'مدة 4 أشهر': '4 Months',
    'مدة 6 أشهر': '6 Months',
    'مدة 3 أشهر': '3 Months',
    'مدة سنة': '1 Year',
    'مدة سنتين': '2 Years',
    '4 أشهر': '4 Months',
    '6 أشهر': '6 Months',
    '3 أشهر': '3 Months',
    '5 أشهر': '5 Months',
    // Courses & Training
    'دورة مفاهيم الذكاء الاصطناعي': 'Artificial Intelligence Concepts Course',
    'مفاهيم الذكاء الاصطناعي': 'Artificial Intelligence Concepts',
    'مفاهيم الذكاء الاصطناعي وتطبيقاته': 'AI Concepts and Applications',
    'دورة أساسيات الحاسب الآلي': 'Computer Basics Course',
    'أساسيات الحاسب الآلي': 'Computer Basics',
    'أساسيات مهارات الحاسب الآلي': 'Computer Skills Fundamentals',
    'دورة خدمة العملاء': 'Customer Service Course',
    'خدمة العملاء المتميزة': 'Customer Service Excellence',
    'دورة مهارات الاتصال الإداري': 'Administrative Communication Skills Course',
    'مهارات الاتصال الإداري': 'Administrative Communication Skills',
    'مهارات التواصل الفعال في بيئة العمل': 'Effective Communication in the Workplace',
    'مهارات التواصل الفعال': 'Effective Communication',
    'إدارة الوقت وتنظيم الأولويات': 'Time Management & Prioritization',
    'مهارات خدمة المستفيدين والتعامل الاحترافي': 'Client Service Skills and Professional Interpersonal Relations',
    'دورة صعوبات التعلم والتدخل المبكر': 'Learning Difficulties and Early Intervention Course',
    'دورة الإسعافات الأولية للأطفال': 'Pediatric First Aid Course',
    'دورة الإسعافات الأولية': 'First Aid Course',
    'مهارات التواصل الفعال وإدارة الصف': 'Effective Communication and Classroom Management',
    'دورة صناعة الحلويات وتزيين الكيك': 'Pastry Making and Cake Decorating Course',
    'دورة السكرتارية': 'Secretarial Skills Course',
    'دورة الموارد البشرية': 'Human Resources Course',
    'دورة صيانة الحاسب الآلي': 'Computer Maintenance Course',
    'دورة الإدارة المالية': 'Financial Management Course',
    'أساسيات اللغة الإنجليزية': 'English Language Fundamentals',
    'أنظمة التأمينات الاجتماعية واللوائح التنفيذية': 'Social Insurance Systems & Executive Regulations – GOSI',
    'المقابلات الشخصية الاحترافية': 'Professional Interview Skills – HADAF',
    'الذكاء الاصطناعي في الأعمال': 'Artificial Intelligence in Business',
    'السكرتارية وإدارة المكاتب': 'Secretarial and Office Management',
    'السلامة والصحة المهنية': 'Occupational Health & Safety (OHS)',
    'دورة الأمن السيبراني': 'Cybersecurity Fundamentals Course',
    'دورة إدارة المشاريع': 'Project Management Course',
    // Categories & Experience Types
    'خبرة تدريبية': 'Internship / Practical Training',
    'خبرة عملية': 'Work Experience',
    'الخبرة العملية': 'Work Experience',
    // Skills
    'مهارات التواصل الفعال مع العملاء والزملاء': 'Effective Communication with Clients and Colleagues',
    'التواصل الفعال مع العملاء والزملاء': 'Effective Communication with Clients and Colleagues',
    'التواصل الفعال مع العملاء': 'Effective Client Communication',
    'القدرة على العمل ضمن فريق': 'Teamwork and Collaboration',
    'إدارة الوقت وتنظيم المهام': 'Time Management and Task Organization',
    'تنظيم المهام': 'Task Organization',
    'تنظيم المهام والعمليات': 'Task and Operations Organization',
    'حل المشكلات واتخاذ القرارات': 'Problem Solving and Decision Making',
    'مهارات استخدام الحاسب الآلي': 'Computer Skills',
    'سرعة التعلم والتكيف مع بيئة العمل': 'Fast Learning and Workplace Adaptability',
    'الالتزام وتحمل المسؤولية': 'Commitment and Responsibility',
    'القدرة على العمل تحت الضغط': 'Ability to Work Under Pressure',
    'العمل تحت الضغط': 'Working Under Pressure',
    'تحت الضغط': 'Under Pressure',
    'استخدام تطبيقات الحاسب الآلي مايكروسوفت أوفيس': 'Microsoft Office and Computer Applications Proficiency',
    'تطبيقات الحاسب الآلي مايكروسوفت أوفيس': 'Microsoft Office and Computer Applications Proficiency',
    'استخدام الحاسب الآلي': 'Computer Skills',
    'استخدام تطبيقات الحاسب الآلي': 'Computer Applications Proficiency',
    'استخدام تطبيقات الحاسب': 'Computer Applications Proficiency',
    'مهارات الحاسب الآلي': 'Computer Skills',
    'مهارات الحاسب': 'Computer Skills',
    'تنظيم الملفات والمهامات': 'File and Task Organization',
    'تنظيم الملفات والمهام': 'File and Task Organization',
    'تنظيم الملفات والمستندات': 'File and Document Organization',
    'تنظيم الملفات': 'File Organization',
    'التنظيم وإدارة الوقت': 'Organization and Time Management',
    'تنظيم وإدارة الوقت': 'Organization and Time Management',
    'إدارة وتنظيم الوقت': 'Time Management and Organization',
    'إدارة الوقت وترتيب الأولويات': 'Time Management and Task Prioritization',
    'إدارة الوقت': 'Time Management',
    'العمل ضمن فريق': 'Teamwork',
    'العمل بروح الفريق': 'Teamwork',
    'العمل الجماعي': 'Teamwork',
    'سرعة التعلم': 'Fast Learning',
    'سرعة التعلم والتكيف': 'Fast Learning and Adaptability',
    'تحمل المسؤولية': 'Responsibility',
    'الدقة وتحمل المسؤولية': 'Accuracy and Responsibility',
    'الالتزام والانضباط في العمل': 'Commitment and Work Discipline',
    'الالتزام بالعمل': 'Work Commitment',
    'حسن التعامل': 'Strong Interpersonal Skills',
    'التعامل مع المراجعين': 'Visitor Support & Client Relations',
    'التعامل مع الجمهور': 'Public Relations & Customer Support',
    'تنظيم الملفات والمهام اليومية': 'File Organization and Daily Task Management',
    'إدارة وتنظيم الملفات': 'File Management and Organization',
    'إعداد البيانات والتقارير': 'Data Preparation and Reporting',
    'المهارات الإدارية والتنظيمية': 'Administrative and Organizational Skills',
    'الصبر والتحمل': 'Patience and Resilience',
    'حل المشكلات': 'Problem Solving',
    'اتخاذ القرارات': 'Decision Making',
    'إدخال البيانات': 'Data Entry',
    'إدارة الصف': 'Classroom Management',
    'التعامل مع الأطفال': 'Child Interaction & Care',
    'إعداد الأنشطة': 'Activity Design & Preparation',
    'التواصل الفعال': 'Effective Communication',
    'التواصل': 'Communication',
    'مهارات التواصل': 'Communication Skills',
    'مهارات الاتصال': 'Communication Skills',
    'المرونة والتكيف': 'Flexibility and Adaptability',
    'خدمة العملاء والتعامل مع الجمهور': 'Customer Service and Public Relations',
    'إدارة العمليات اليومية ومتابعة سير العمل': 'Managing daily operations and monitoring workflow',
    'إدارة العمليات ومتابعة سير العمل': 'Managing operations and monitoring workflow',
    'التعامل مع العملاء وتقديم خدمة متميزة': 'Handling customer interactions and delivering distinguished service',
    'تنظيم المهام والتأكد من الالتزام بإجراءات العمل': 'Organizing tasks and ensuring adherence to work procedures',
    // Locations & Companies & Institutions
    'كلية خميس مشيط': 'Khamis Mushait College',
    'الكلية التقنية بخميس مشيط': 'Khamis Mushait Technical College',
    'الكلية التقنية بأبها': 'Abha Technical College',
    'الكلية التقنية بالرياض': 'Riyadh Technical College',
    'الكلية التقنية بجدة': 'Jeddah Technical College',
    'الكلية التقنية بالدمام': 'Dammam Technical College',
    'جامعة الملك خالد': 'King Khalid University',
    'شركة شبرا': 'Shobra Company',
    'شركة شبرا للتجارة': 'Shubra Trading Company',
    'شبرا': 'Shobra',
    // Locations
    'خيبر': 'Khaybar',
    'بخيبر': 'in Khaybar',
    'القصيم، المملكة العربية السعودية': 'Al-Qassim, Saudi Arabia',
    'القصيم': 'Al-Qassim',
    'المملكة العربية السعودية': 'Saudi Arabia',
    'السعودية': 'Saudi Arabia',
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
    // Institutions & Organizations
    'الثانوية الأولى بخيبر': 'First High School in Khaybar',
    'الثانوية الأولى بالخرج': 'First High School in Al-Kharj',
    'مجمع الصليبي التعليمي': 'Al-Sulaibi Educational Complex',
    'مجمع الصليبي التعليمي – المملكة العربية السعودية': 'Al-Sulaibi Educational Complex – Saudi Arabia',
    'مجمع الصليبي التعليمي - المملكة العربية السعودية': 'Al-Sulaibi Educational Complex – Saudi Arabia',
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
    'الكلية التقنية': 'College of Technology',
    'معهد الإدارة العامة': 'Institute of Public Administration',
    'وزارة التعليم': 'Ministry of Education',
    'الهلال الأحمر السعودي': 'Saudi Red Crescent',
    'روضة أجيال الغد': 'Ajyal Al-Ghad Kindergarten',
    'المتوسطة 34': '34th Intermediate School',
    'معهد انتشار العلم للتدريب': 'Intishar Al-Elm Training Institute',
    'مركز حلول الأعمال للتدريب': 'Business Solutions Training Center',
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
    'ممتاز': 'Fluent',
    'ممتازة': 'Fluent',
    'جيد جداً': 'Very Good',
    'جيد جدا': 'Very Good',
    'جيد': 'Good',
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
        'عبدالمجيد': 'Abdulmajeed', 'فهد': 'Fahad', 'فيصل': 'Faisal', 'خالد': 'Khalid',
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
    // If already English, return as-is
    if (!/[\u0600-\u06FF]/.test(clean)) return clean;
    // Direct glossary check
    if (PROFESSIONAL_GLOSSARY[clean]) {
        return PROFESSIONAL_GLOSSARY[clean];
    }
    // Handle protected tokens
    if (/^__PROTECTED_(?:EMAIL|PHONE|URL)_\d+__$/.test(clean)) {
        return clean;
    }
    // =========================================================================
    // MASSIVE SEMANTIC VOCABULARY (covers 500+ CV terms and phrases)
    // =========================================================================
    const SEMANTIC_DICT = {
        // ---- Full Career Objective / Summary patterns ----
        'خريج ثانوية عامة': 'High school graduate',
        'خريجة ثانوية عامة': 'High school graduate',
        'خريج': 'Graduate',
        'خريجة': 'Graduate',
        'طموح': 'ambitious',
        'طموحة': 'ambitious',
        'ومنظم': 'and organized',
        'ومنظمة': 'and organized',
        'منظم': 'organized',
        'منظمة': 'organized',
        'أسعى إلى الحصول على فرصة وظيفية': 'seeking an employment opportunity',
        'أسعى للحصول على فرصة وظيفية': 'seeking an employment opportunity',
        'أسعى إلى': 'seeking to',
        'أسعى للانضمام إلى': 'seeking to join',
        'أسعى للحصول على': 'seeking to obtain',
        'فرصة وظيفية': 'employment opportunity',
        'فرصة عمل': 'job opportunity',
        'تمكنني من': 'that enables me to',
        'تتيح لي': 'that allows me to',
        'أتمكن من خلالها من': 'through which I can',
        'من خلالها': 'through which',
        'تطوير مهاراتي العملية والإدارية': 'develop my practical and administrative skills',
        'تطوير مهاراتي العملية': 'develop my practical skills',
        'تطوير مهاراتي': 'develop my skills',
        'تطوير': 'developing',
        'مهاراتي': 'my skills',
        'مهارات': 'skills',
        'العملية': 'practical',
        'والإدارية': 'and administrative',
        'الإدارية': 'administrative',
        'والاستفادة من': 'and to utilize',
        'الاستفادة من': 'utilizing',
        'مهارات الحاسب الآلي': 'computer skills',
        'الحاسب الآلي': 'computer',
        'الحاسب': 'computer',
        'الآلي': '',
        'وتطبيقاته': 'and its applications',
        'تطبيقاته': 'its applications',
        'تطبيقات': 'applications',
        'وخدمة العملاء': 'and customer service',
        'خدمة العملاء': 'customer service',
        'خدمة عملاء': 'customer service',
        'والاتصال الإداري': 'and administrative communication',
        'الاتصال الإداري': 'administrative communication',
        'مهارات الاتصال الإداري': 'administrative communication skills',
        'مهارات الاتصال والتواصل': 'communication skills',
        'مهارات الاتصال': 'communication skills',
        'مهارات التواصل': 'communication skills',
        'مع الالتزام بالعمل': 'with commitment to work',
        'الالتزام بالعمل': 'work commitment',
        'الالتزام': 'commitment',
        'وتحمل المسؤولية': 'and responsibility',
        'تحمل المسؤولية': 'responsibility',
        'تحمل المسؤولية والانضباط': 'responsibility and discipline',
        'المسؤولية': 'responsibility',
        'والمساهمة بفاعلية في': 'and contributing effectively to',
        'المساهمة بفاعلية في': 'contributing effectively to',
        'والمساهمة في': 'and contributing to',
        'المساهمة في': 'contributing to',
        'بفاعلية': 'effectively',
        'تحقيق أهداف جهة العمل': 'achieving organizational goals',
        'تحقيق أهداف المنشأة': 'achieving organizational goals',
        'تحقيق أهداف': 'achieving goals',
        'أهداف جهة العمل': 'organizational goals',
        'أهداف المنشأة': 'organizational goals',
        'أهداف': 'goals',
        'جهة العمل': 'the organization',
        'المنشأة': 'the organization',
        'بيئة عمل احترافية': 'professional work environment',
        'بيئة عمل': 'work environment',
        'بيئة العمل': 'the work environment',

        // ---- Education ----
        'شهادة الثانوية العامة': 'High School Diploma',
        'الثانوية العامة': 'High School Diploma',
        'ثانوية عامة': 'High School',
        'مجمع': 'Complex',
        'التعليمي': 'Educational',
        'بنين': 'for Boys',
        'بنات': 'for Girls',
        'هـ': 'AH',

        // ---- Job Titles ----
        'مساعد إداري': 'Administrative Assistant',
        'مساعدة إدارية': 'Administrative Assistant',
        'تدريب تطبيقي': 'Practical Training',
        'تدريب تعاوني': 'Cooperative Training',
        'ممثل خدمة عملاء': 'Customer Service Representative',
        'ممثلة خدمة عملاء': 'Customer Service Representative',
        'خبرة عملية': 'Practical Experience',

        // ---- Work Experience Bullets ----
        'تنظيم الملفات وإدخال البيانات ومتابعة الأعمال المكتبية': 'Organized files, entered data, and supported office tasks',
        'تنظيم الملفات': 'file organization',
        'وإدخال البيانات': 'and data entry',
        'إدخال البيانات': 'data entry',
        'ومتابعة الأعمال المكتبية': 'and office task follow-up',
        'الأعمال المكتبية': 'office tasks',
        'المكتبية': 'office',
        'دعم الموظفين في تنفيذ المهام اليومية والالتزام بالإجراءات': 'Assisted employees with daily activities and followed work procedures',
        'دعم الموظفين': 'supporting employees',
        'الموظفين': 'employees',
        'في تنفيذ': 'in executing',
        'المهام اليومية': 'daily tasks',
        'والالتزام بالإجراءات': 'and following procedures',
        'بالإجراءات': 'procedures',
        'الإجراءات': 'procedures',
        'استقبال العملاء والرد على الاستفسارات بطريقة مهنية': 'Assisted customers and responded to inquiries professionally',
        'استقبال العملاء': 'welcoming customers',
        'والرد على الاستفسارات': 'and responding to inquiries',
        'الرد على الاستفسارات': 'responding to inquiries',
        'الاستفسارات': 'inquiries',
        'بطريقة مهنية': 'professionally',
        'مهنية': 'professional',
        'معالجة الطلبات والمساعدة في حل المشكلات وتحسين تجربة العملاء': 'Processed requests, handled basic issues, and supported customer satisfaction',
        'معالجة الطلبات': 'processing requests',
        'والمساعدة في حل المشكلات': 'and assisting in problem solving',
        'المساعدة في حل المشكلات': 'assisting in problem solving',
        'حل المشكلات': 'problem solving',
        'المشكلات': 'problems',
        'وتحسين تجربة العملاء': 'and improving customer experience',
        'تحسين تجربة العملاء': 'improving customer experience',
        'تحسين': 'improving',
        'تجربة العملاء': 'customer experience',

        // ---- Courses ----
        'دورة مهارات الحاسب الآلي': 'Computer Skills Course',
        'دورة خدمة العملاء': 'Customer Service Course',
        'دورة مهارات الاتصال الإداري': 'Administrative Communication Skills Course',
        'دورة': 'Course',

        // ---- Skills ----
        'استخدام الحاسب الآلي وتطبيقاته': 'Computer Applications',
        'استخدام الحاسب الآلي': 'Computer Skills',
        'استخدام تطبيقات الحاسب الآلي': 'Computer Applications Proficiency',
        'استخدام': 'using',
        'خدمة العملاء والتعامل مع المستفيدين': 'Customer Service',
        'والتعامل مع المستفيدين': 'and beneficiary relations',
        'التعامل مع المستفيدين': 'beneficiary relations',
        'المستفيدين': 'beneficiaries',
        'مهارات الاتصال والتواصل': 'Communication Skills',
        'تنظيم الملفات والبيانات': 'Data and File Organization',
        'والبيانات': 'and data',
        'البيانات': 'data',
        'العمل ضمن فريق': 'Teamwork',
        'ضمن فريق': 'as a team',
        'فريق': 'team',
        'إدارة الوقت وترتيب الأولويات': 'Time Management and Task Prioritization',
        'إدارة الوقت': 'time management',
        'وترتيب الأولويات': 'and task prioritization',
        'ترتيب الأولويات': 'task prioritization',
        'الأولويات': 'priorities',
        'سرعة التعلم والتكيف مع بيئة العمل': 'Fast Learning and Adaptability',
        'سرعة التعلم والتكيف': 'fast learning and adaptability',
        'سرعة التعلم': 'fast learning',
        'والتكيف مع': 'and adapting to',
        'التكيف مع': 'adapting to',
        'التكيف': 'adaptability',
        'الانضباط': 'discipline',

        // ---- Languages ----
        'اللغة العربية': 'Arabic',
        'العربية': 'Arabic',
        'اللغة الإنجليزية': 'English',
        'الإنجليزية': 'English',
        'اللغة الأم': 'Native',
        'الأم': 'Native',
        'متوسط': 'Intermediate',

        // ---- Common verbs and connectors ----
        'المساعدة في': 'assisting with',
        'التعامل مع': 'handling',
        'تنظيم': 'organizing',
        'إدارة': 'managing',
        'متابعة': 'following up on',
        'تنفيذ': 'executing',
        'إعداد': 'preparing',
        'تقديم': 'providing',
        'استقبال': 'welcoming',
        'تنسيق': 'coordinating',
        'إنجاز': 'completing',
        'دعم': 'supporting',
        'معالجة': 'processing',
        'أرشفة': 'archiving',
        'تحديث': 'updating',
        'صيانة': 'maintenance',
        'فحص': 'inspection',
        'مراقبة': 'monitoring',
        'الإشراف': 'supervision',

        // ---- Common nouns ----
        'سجلات': 'records',
        'ملفات': 'files',
        'الملفات': 'files',
        'وثائق': 'documents',
        'بيانات': 'data',
        'تقارير': 'reports',
        'عملاء': 'clients',
        'العملاء': 'customers',
        'المراجعين': 'visitors',
        'المرضى': 'patients',
        'مهام': 'tasks',
        'المهام': 'tasks',
        'الأعمال': 'work',
        'أعمال': 'work',

        // ---- Common adjectives ----
        'اليومية': 'daily',
        'المهنية': 'professional',
        'الأساسية': 'basic',
        'المتميزة': 'distinguished',
        'الفعالة': 'effective',
        'الفعال': 'effective',
        'المناسب': 'appropriate',
        'المناسبة': 'appropriate',

        // ---- Durations ----
        'مدة الخبرة': 'experience duration',
        'سنة': 'year',
        'سنوات': 'years',
        'أشهر': 'months',
        'شهر': 'month',
        'عام': 'year',
        'حتى الآن': 'present',
        'الحالي': 'present',

        // ---- Academic ----
        'بمعدل': 'with GPA',
        'معدل': 'GPA',
        'تقدير': 'grade',
        'ممتاز مع مرتبة الشرف': 'Excellent with Honors',
        'ممتاز': 'excellent',
        'جيد جداً': 'very good',
        'جيد جدا': 'very good',
        'جيد': 'good',
        'ساعة': 'hours',
        'تدريبية': 'training',
        'عملية': 'practical',

        // ---- Additional common words ----
        'خدمة': 'service',
        'مساعدة': 'assistance',
        'التواصل': 'communication',
        'الوقت': 'time',
        'سرعة': 'fast',
        'التعلم': 'learning',
        'العمل': 'work',
        'الجماعي': 'teamwork',
        'الفريق': 'team',
        'تحمل': 'bearing',
        'مايكروسوفت': 'Microsoft',
        'أوفيس': 'Office',
        'أساسيات': 'basics',
        'اللغة': 'language',
        'باريستا': 'Barista',
        'حلويات': 'pastries',
        'الحلويات': 'pastries',
        'كيك': 'cakes',
        'الكيك': 'cakes',
        'قهوة': 'coffee',
        'القهوة': 'coffee',
        'مشروبات': 'beverages',
        'المشروبات': 'beverages',
        'صناعة': 'preparation',
        'تزيين': 'decorating',
        'طلبات': 'orders',
        'الطلبات': 'orders',
        'باحترافية': 'professionally',
        'احترافية': 'professional',
        'جودة': 'quality',
        'الجودة': 'quality',
        'معايير': 'standards',
        'وفق': 'according to',
        'مبيعات': 'sales',
        'المبيعات': 'sales',
        'تسويق': 'marketing',
        'التسويق': 'marketing',
        'كاشير': 'Cashier',
        'الكاشير': 'Cashier',
        'مع': 'with',
        'في': 'in',
        'من': 'from',
        'على': 'on',
        'إلى': 'to',
        'عن': 'about',
        'أو': 'or',
        'ثم': 'then',
        'كذلك': 'also',
        'أيضاً': 'also',
        'أيضا': 'also',
        'بالإضافة إلى': 'in addition to',
        'وكذلك': 'as well as',
        'حيث': 'where',
        'لدى': 'at',
        'بين': 'between',
        'خلال': 'during',
        'عبر': 'through',
        'حسب': 'according to',
        'ضمن': 'within',
        'لضمان': 'to ensure',
        'لتحقيق': 'to achieve',
        'لتطوير': 'to develop'
    };

    // =========================================================================
    // 1. FULL CAREER OBJECTIVES (regex-based sentence matching)
    // =========================================================================
    // Generic ambitious high school graduate objective
    if (/خريج(?:ة)?\s*ثانوية\s*عامة\s*طموح/i.test(clean)) {
        return 'Motivated high school graduate seeking an entry-level opportunity to develop practical and administrative skills, utilize knowledge in computer applications, customer service, and administrative communication, and contribute effectively to organizational goals while demonstrating commitment, responsibility, and a strong willingness to learn.';
    }
    if (/فني ميكانيكا طموح|تقنية المحركات والمركبات[\s\S]*?صيانة المركبات وتشخيص الأعطال/i.test(clean)) {
        return 'Motivated Mechanical Technician specializing in Engine and Vehicle Technology, with basic knowledge of vehicle maintenance, fault diagnosis, and mechanical systems. Seeking a professional opportunity to develop my technical skills, contribute to organizational goals, and maintain high standards of quality and safety.';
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
        return 'Seeking a suitable job opportunity where I can utilize my skills in customer service, sales, and teamwork, while gaining practical experience, developing my professional abilities, and contributing effectively to the organization\'s goals.';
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
    // Generic catch-all for long career objectives with common keywords
    if (clean.length > 80 && /أسعى|طموح|فرصة وظيفية|الحصول على|تطوير مهاراتي|المساهمة|تحقيق أهداف/i.test(clean)) {
        return 'Motivated and dedicated professional seeking a career opportunity to develop skills, gain practical experience, and contribute effectively to organizational goals while demonstrating commitment, responsibility, and strong work ethic.';
    }

    // =========================================================================
    // 2. FULL WORK EXPERIENCE BULLET POINTS
    // =========================================================================
    const bulletPatterns = [
        // Admin / Office
        [/تنظيم الملفات وإدخال البيانات ومتابعة الأعمال المكتبية\.?/gi, 'Organized files, entered data, and supported office tasks.'],
        [/دعم الموظفين في تنفيذ المهام اليومية والالتزام بالإجراءات\.?/gi, 'Assisted employees with daily activities and followed work procedures.'],
        [/تنظيم الملفات والمستندات وترتيب البيانات\.?/gi, 'Organized and archived files, documentation, and operational data.'],
        [/المساعدة في تنظيم الملفات والمهام اليومية\.?/gi, 'Assisted with organizing files and daily administrative tasks.'],
        [/المساعدة في تنفيذ المهام الإدارية اليومية\.?/gi, 'Supported the team in executing daily administrative tasks.'],
        [/تنظيم الوثائق والملفات ومتابعة الأعمال المكتبية\.?/gi, 'Organized files and documentation and handled clerical office tasks.'],
        [/استخدام تطبيقات الحاسب في إعداد البيانات وإنجاز المهام الإدارية\.?/gi, 'Utilized computer applications for data preparation and completing administrative assignments.'],
        [/المساعدة في تنظيم وحفظ ملفات الموظفين والوثائق الإدارية\.?/gi, 'Assisted in organizing and maintaining employee files and administrative documents.'],
        [/إدخال وتحديث بيانات الموظفين وتنظيم السجلات\.?/gi, 'Entered and updated employee records and maintained organized data.'],
        [/تنفيذ وتنظيم الأعمال الإدارية اليومية ومتابعة الملفات والسجلات\.?/gi, 'Executed and organized daily administrative workflows and tracked records and files.'],
        [/التعامل مع المراجعين وتقديم الدعم الإداري الأساسي\.?/gi, 'Supported visitors and provided basic administrative assistance.'],

        // Customer Service
        [/استقبال العملاء والرد على الاستفسارات بطريقة مهنية\.?/gi, 'Assisted customers and responded to inquiries professionally.'],
        [/استقبال العملاء والرد على الاستفسارات\.?/gi, 'Assisted customers and responded to inquiries.'],
        [/استقبال العملاء والرد على استفساراتهم\.?/gi, 'Assisted customers and responded to inquiries.'],
        [/معالجة الطلبات والمساعدة في حل المشكلات وتحسين تجربة العملاء\.?/gi, 'Processed requests, handled basic issues, and supported customer satisfaction.'],
        [/معالجة الطلبات والمساعدة في حل المشكلات\.?/gi, 'Processed requests and assisted in resolving issues.'],
        [/التعامل مع العملاء وتقديم خدمة متميزة\.?/gi, 'Handled customer interactions and delivered high-quality service.'],
        [/التعامل مع العملاء وتلبية احتياجاتهم باحترافية\.?/gi, 'Assisted customers and responded to their needs professionally.'],
        [/تنفيذ عمليات البيع واستلام المدفوعات بدقة\.?/gi, 'Processed sales transactions and handled payments accurately.'],
        [/تقديم خدمة عملاء متميزة والمحافظة على تنظيم منطقة العمل\.?/gi, 'Provided excellent customer service and maintained an organized work area.'],
        [/معالجة الشكاوى وتقديم الحلول المناسبة\.?/gi, 'Handled customer complaints and provided solutions.'],
        [/التعامل مع العملاء والتعريف بالمنتجات وخدمات المنشأة\.?/gi, 'Assisted customers and introduced products and services.'],
        [/المساهمة في تحقيق أهداف المبيعات وبناء علاقات جيدة مع العملاء\.?/gi, 'Contributed to achieving sales targets and maintaining positive customer relationships.'],

        // Mechanical / Technical
        [/المساعدة في فحص وصيانة محركات ومكونات المركبات\.?/gi, 'Assisted in inspecting and maintaining vehicle engines and components.'],
        [/تطبيق إجراءات الصيانة الوقائية وتشخيص الأعطال الأساسية\.?/gi, 'Performed basic preventive maintenance and fault diagnosis tasks.'],
        [/استخدام الأدوات والمعدات الفنية وفق إجراءات السلامة\.?/gi, 'Used technical tools and equipment while following safety procedures.'],
        [/تنفيذ أعمال الفحص والصيانة الأساسية للمركبات\.?/gi, 'Performed basic vehicle inspection and maintenance tasks.'],
        [/المساعدة في اكتشاف الأعطال الميكانيكية ومعالجتها\.?/gi, 'Assisted in identifying and resolving mechanical faults.'],
        [/متابعة حالة المركبات والتأكد من جاهزيتها للتشغيل\.?/gi, 'Monitored vehicle condition and ensured operational readiness.'],
        [/إجراء الفحص الدوري والصيانة الوقائية\.?/gi, 'Conducted periodic inspection and preventive maintenance.'],

        // Food & Beverage
        [/إعداد وتقديم المشروبات وفق معايير الجودة\.?/gi, 'Prepared and served beverages according to quality standards.'],
        [/إعداد وتجهيز أنواع مختلفة من الحلويات وفق معايير الجودة\.?/gi, 'Prepared various types of desserts according to quality standards.'],
        [/تزيين الحلويات والكيك بطريقة منظمة وجذابة\.?/gi, 'Decorated desserts and cakes in an organized and attractive manner.'],
        [/المحافظة على نظافة وترتيب مكان العمل\.?/gi, 'Maintained cleanliness and organization of the workspace.'],
        [/الالتزام بمعايير النظافة وسلامة الغذاء\.?/gi, 'Adhered to hygiene standards and food safety regulations.'],

        // Operations & Supervisory
        [/إدارة العمليات اليومية ومتابعة سير العمل\.?/gi, 'Managed daily operations and monitored workflow.'],
        [/تنظيم المهام والتأكد من الالتزام بإجراءات العمل\.?/gi, 'Organized tasks and ensured compliance with work procedures.'],

        // Education / Kindergarten
        [/المساهمة في تنفيذ الأنشطة التعليمية والترفيهية المناسبة للأطفال\.?/gi, 'Assisted in implementing educational and recreational activities for children.'],
        [/دعم تنظيم البيئة الصفية ومتابعة احتياجات الأطفال اليومية\.?/gi, 'Supported classroom organization and monitored children daily needs.'],
        [/المساعدة في إعداد وتنفيذ الأنشطة التعليمية والتربوية للأطفال\.?/gi, 'Assisted in preparing educational activities for children.'],

        // OHS & Security
        [/متابعة تطبيق اشتراطات وإجراءات السلامة والصحة المهنية\.?/gi, 'Monitored implementation of OHS standards and procedures.'],
        [/المساهمة في تحديد المخاطر المهنية والحد منها\.?/gi, 'Contributed to identifying workplace hazards and mitigating risks.'],
        [/مراقبة المداخل والمخارج وتنظيم الدخول والخروج\.?/gi, 'Monitored access points and managed visitor entries/exits.'],
        [/متابعة أمن وسلامة المنشأة والممتلكات\.?/gi, 'Maintained facility security and safeguarded organizational assets.']
    ];
    for (const [regex, replacement] of bulletPatterns) {
        if (regex.test(clean)) {
            return clean.replace(regex, replacement).trim();
        }
    }

    // =========================================================================
    // 3. DICTIONARY-BASED PHRASE REPLACEMENT
    // =========================================================================
    let s = ' ' + clean + ' ';

    // Dynamic School patterns
    s = s.replace(/(?:الثانوية|ثانوية)\s*(الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|العاشرة|\d+)?\s*(?:بـ?|في\s+)?([^\s\d\-\|،,]+)?/g, (match, numAr, cityAr) => {
        const numMap = { 'الأولى': 'First', 'الثانية': 'Second', 'الثالثة': 'Third', 'الرابعة': 'Fourth', 'الخامسة': 'Fifth', 'السادسة': 'Sixth', 'السابعة': 'Seventh', 'الثامنة': 'Eighth', 'التاسعة': 'Ninth', 'العاشرة': 'Tenth' };
        const cityMap = { 'خيبر': 'Khaybar', 'الخرج': 'Al-Kharj', 'الرياض': 'Riyadh', 'جدة': 'Jeddah', 'مكة': 'Makkah', 'المدينة': 'Madinah', 'الدمام': 'Dammam', 'الخبر': 'Khobar', 'الطائف': 'Taif', 'بريدة': 'Buraidah', 'عنيزة': 'Unaizah', 'حائل': 'Hail', 'تبوك': 'Tabuk', 'جازان': 'Jazan', 'صبيا': 'Sabya', 'أبها': 'Abha' };
        const rank = (numAr && numMap[numAr]) || (numAr ? `${numAr}th` : '');
        const cleanCity = (cityAr || '').replace(/^بـ?/, '');
        const cityName = (cleanCity && cityMap[cleanCity]) || (cleanCity ? translateArabicNameToEnglish(cleanCity) : '');
        return `${rank ? rank + ' ' : ''}High School${cityName ? ' in ' + cityName : ''}`;
    });

    // Institutions
    s = s.replace(/مجمع الصليبي التعليمي/g, 'Al-Sulaibi Educational Complex');
    s = s.replace(/المملكة العربية السعودية/g, 'Saudi Arabia');
    s = s.replace(/جامعة الإمام محمد بن سعود الإسلامية/g, 'Imam Mohammad Ibn Saud Islamic University');
    s = s.replace(/جامعة القصيم/g, 'Qassim University');
    s = s.replace(/جامعة الملك سعود/g, 'King Saud University');
    s = s.replace(/جامعة الملك عبدالعزيز/g, 'King Abdulaziz University');
    s = s.replace(/جامعة حائل/g, 'University of Hail');

    // Combine ALL glossaries + semantic dict
    const allReplacements = { ...PROFESSIONAL_GLOSSARY, ...SEMANTIC_DICT };
    const sortedKeys = Object.keys(allReplacements).sort((a, b) => b.length - a.length);
    for (const arKey of sortedKeys) {
        if (s.includes(arKey)) {
            const escaped = arKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            s = s.replace(new RegExp(escaped, 'g'), allReplacements[arKey]);
        }
    }

    // Final cleanup
    let result = s
        .replace(/،/g, ', ')
        .replace(/\s+([.,;:!?])/g, '$1')
        .replace(/\s*([\–\-\|])\s*/g, ' $1 ')
        .replace(/\s+/g, ' ')
        .trim();

    // =========================================================================
    // 4. HANDLE REMAINING ARABIC WORDS - DROP them, NEVER transliterate
    // =========================================================================
    if (/[\u0600-\u06FF]/.test(result)) {
        result = result.split(/\s+/).map(w => {
            if (!/[\u0600-\u06FF]/.test(w)) return w;
            // Try dictionary lookup
            if (allReplacements[w]) return allReplacements[w];
            // Strip common prefixes and try again
            let cleanW = w;
            let pfx = '';
            if (cleanW.startsWith('و')) { pfx = 'and '; cleanW = cleanW.slice(1); }
            if (cleanW.startsWith('ال')) { cleanW = cleanW.slice(2); }
            if (cleanW.startsWith('بـ') || cleanW.startsWith('ب')) { pfx += 'in '; cleanW = cleanW.slice(cleanW.startsWith('بـ') ? 2 : 1); }
            if (cleanW.startsWith('ل')) { pfx += 'for '; cleanW = cleanW.slice(1); }
            if (allReplacements[cleanW]) return pfx + allReplacements[cleanW];
            if (allReplacements['ال' + cleanW]) return pfx + allReplacements['ال' + cleanW];
            // *** CRITICAL: DROP the word instead of transliterating ***
            // Return empty string - NEVER do character-by-character transliteration
            return '';
        }).filter(Boolean).join(' ');
        // Clean up any remaining Arabic characters
        result = result
            .replace(/[\u0600-\u06FF]+/g, '')
            .replace(/\s+/g, ' ')
            .replace(/^[\–\-\|, \s]+|[\–\-\|, \s]+$/g, '')
            .trim();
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
// ============================================================================
// 7. SECTION CLASSIFIER & STRUCTURED PARSER
// ============================================================================
function classifySectionHeading(rawLine) {
    if (!rawLine)
        return null;
    const clean = sanitizeText(rawLine)
        .toLowerCase()
        .replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—\(\)\[\]]+/, '')
        .replace(/[#\*\_–:\s\-–—\(\)\[\]]+$/, '')
        .trim();
    if (/^(?:البيانات الشخصية|المعلومات الشخصية|المعلومات الأساسية|البيانات الأساسية|معلومات التواصل|بيانات الاتصال|بيانات التواصل|التواصل|الاتصال|Personal Information|Contact Information|Contact Details|Personal Details|Contact)$/i.test(clean))
        return 'personal';
    if (/^(?:الهدف المهني|الهدف الوظيفي|المستهدف الوظيفي|الملخص المهني|الملخص التنفيذي|النبذة المهنية|النبذة التعريفية|نبذة عني|نبذة تعريفية|نبذة شخصية|نبذة|عني|الملخص|ملخص|الهدف|الهدف العام|الرسالة المهنية|المستهدف|البروفايل|Career Objective|Objective|Professional Summary|Executive Summary|Summary|About Me|Profile|Bio)$/i.test(clean))
        return 'summary';
    if (/^(?:المؤهلات العلمية|المؤهل العلمي|المؤهلات الأكاديمية|المؤهل الأكاديمي|المؤهلات الدراسية|المؤهل الدراسي|التحصيل العلمي|الشهادات العلمية|الشهادات الأكاديمية|الدرجات العلمية|المستوى التعليمي|التعليم والمؤهلات|التعليم الأكاديمي|التعليم|المؤهلات|الدراسة|Education|Academic Background|Academic Qualifications|Qualifications|Degrees|Academic)$/i.test(clean))
        return 'education';
    if (/^(?:الخبرات العملية|الخبرة المهنية|الخبرات المهنية|الخبرات الوظيفية|الخبرة العملية|الخبرات السابقة|الخبرة السابقة|سجل الخبرات|التاريخ الوظيفي|سجل العمل|المسار المهني|الخبرة|الخبرات|خبراتي|الوظائف السابقة|الوظائف|Work Experience|Professional Experience|Experience|Employment History|Employment|Work History|Career History)$/i.test(clean))
        return 'experience';
    if (/^(?:الشهادات والدورات|الدورات والشهادات|الدورات التدريبية|الشهادات الاحترافية|الشهادات المهنية|الدورات التطويرية|البرامج التدريبية|الدورات وورش العمل|ورش العمل|التدريب والتطوير|شهادات الدورات|الدورات|الكورسات|الشهادات|التدريب|Courses|Certificates|Certifications|Training & Courses|Certificates and Courses|Certificates & Courses|Courses & Certificates|Training|Workshops|Professional Certifications|Licenses)$/i.test(clean))
        return 'training';
    if (/^(?:المهارات المهنية|المهارات الشخصية|المهارات التقنية|المهارات والقدرات|المهارات الأساسية|المهارات المكتسبة|أبرز المهارات|الكفاءات والمهارات|المهارات|مهاراتي|القدرات|الكفاءات|Skills|Core Skills|Technical Skills|Key Skills|Competencies|Professional Skills|Soft Skills|Hard Skills)$/i.test(clean))
        return 'skills';
    if (/^(?:اللغات والمهارات اللغوية|اللغات المتقنة|اللغات|اللغة والتواصل|اللغة|Languages|Language Skills|Languages Known|Language Proficiency)$/i.test(clean))
        return 'languages';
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
        languages: []
    };
    let activeSection = 'personal';
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (isSeparatorLine(line))
            continue;
        const heading = classifySectionHeading(line);
        if (heading) {
            activeSection = heading;
            const cleanInline = line
                .replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—\(\)\[\]─━]*/, '')
                .replace(/^(?:البيانات الشخصية|المعلومات الشخصية|المعلومات الأساسية|الهدف المهني|الهدف الوظيفي|المستهدف الوظيفي|Career Objective|Objective|الملخص المهني|الملخص التنفيذي|النبذة المهنية|النبذة التعريفية|نبذة عني|نبذة تعريفية|نبذة شخصية|نبذة|عني|الملخص|ملخص|الهدف|الهدف العام|الرسالة المهنية|المستهدف|Summary|Professional Summary|About Me|Profile|Bio|المؤهلات العلمية|المؤهل العلمي|المؤهلات الأكاديمية|المؤهل الأكاديمي|التحصيل العلمي|التعليم والمؤهلات|التعليم|الدراسة|Education|Academic Background|Academic Qualifications|Qualifications|الخبرات العملية|الخبرة المهنية|الخبرات المهنية|الخبرات الوظيفية|الخبرة العملية|الخبرات السابقة|سجل الخبرات|التاريخ الوظيفي|الخبرة|الخبرات|خبراتي|Work Experience|Professional Experience|Experience|Employment|الشهادات والدورات|الدورات والشهادات|الدورات التدريبية|الشهادات الاحترافية|الدورات التطويرية|البرامج التدريبية|الدورات|الكورسات|الشهادات|Courses|Certificates|Certifications|Training|المهارات الشخصية|المهارات التقنية|المهارات المهنية|المهارات والقدرات|المهارات|مهاراتي|القدرات|Skills|Core Skills|Technical Skills|Competencies|اللغات والمهارات اللغوية|اللغات المتقنة|اللغات|اللغة|Languages)[#\*\_–:\s\-–—─━]*/i, '')
                .trim();
            if (cleanInline && !isSeparatorLine(cleanInline) && rawSections[activeSection]) {
                rawSections[activeSection].push(cleanInline);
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
    // 1. Personal Details Extraction
    let nameAr = extractLabel([
        /^(?:الاسم\s*الكامل|الاسم\s*الثلاثي|الاسم\s*الرباعي|اسم\s*المتقدم|صاحب\s*السيرة|الاسم|Name|Full\s*Name)\s*[:\-–—]\s*(.+)$/i
    ], personalLines);
    let titleAr = extractLabel([
        /^(?:المسمى\s*الوظيفي|الوظيفة\s*المستهدفة|المسمى|الوظيفة|التخصص|المجال|Job\s*Title|Position|Role|Target\s*Role)\s*[:\-–—]\s*(.+)$/i
    ], personalLines);
    let phone = extractLabel([
        /^(?:الجوال|الهاتف|رقم\s*التواصل|رقم\s*الجوال|رقم\s*الهاتف|موبايل|تليفون|Phone|Mobile|Tel)\s*[:\-–—]\s*([+\d\s\-]+|__PROTECTED_PHONE_\d+__)$/i
    ], personalLines);
    let email = extractLabel([
        /^(?:البريد\s*الإلكتروني|البريد\s*الاكتروني|البريد|الإيميل|الايميل|Email|E-mail)\s*[:\-–—]\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|__PROTECTED_EMAIL_\d+__)$/i
    ], personalLines);
    let cityAr = extractLabel([
        /^(?:المدينة|العنوان|الموقع|المنطقة|محل\s*الإقامة|مكان\s*الإقامة|السكن|City|Address|Location)\s*[:\-–—]\s*(.+)$/i
    ], personalLines);
    let nationalityAr = extractLabel([
        /^(?:الجنسية|Nationality)\s*[:\-–—]\s*(.+)$/i
    ], personalLines);
    const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|__PROTECTED_EMAIL_\d+__)/;
    const phoneRegex = /((?:\+?966|00966|0)?5\d{8}|05\d{8}|\b5\d{8}\b|__PROTECTED_PHONE_\d+__)/;
    const cityRegex = /(?:القصيم،\s*المملكة\s*العربية\s*السعودية|القصيم|صبيا|جازان|جيزان|وادي\s*الدواسر|الرياض|جدة|مكة\s*المكرمة|مكة|المدينة\s*المنورة|المدينة|الدمام|\bالخبر\b|الظهران|الطائف|حائل|تبوك|نجران|أبها|خميس\s*مشيط|بريدة|عنيزة|الرس|ينبع|الجبيل|الأحساء|الهفوف|الدرعية|الخرج|المجمعة|شقراء|الزلفي|حفر\s*الباطن|الخفجي|عرعر|سكاكا|القريات|الباحة|بيشة|محايل\s*عسير|شرورة|الدوادمي|الأفلاج|السليل)/i;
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
        if (!cityAr) {
            if (!/(?:الخبرات|الخبرة|سجل\s*الخبرة|التاريخ\s*الوظيفي|Work\s*Experience|Experience)/i.test(l)) {
                const ct = l.match(cityRegex);
                if (ct)
                    cityAr = ct[0].trim();
            }
        }
    }
    // Fallback Name discovery from top markdown lines (e.g. `# عبير سعود الحربي`)
    if (!nameAr || isSeparatorLine(nameAr)) {
        for (let i = 0; i < Math.min(6, lines.length); i++) {
            const rawL = cleanContentLine(lines[i]);
            if (!rawL || isSeparatorLine(rawL) || rawL.includes('@') || phoneRegex.test(rawL) || classifySectionHeading(rawL))
                continue;
            const strippedL = rawL.replace(/^(?:الاسم\s*الكامل|الاسم\s*الثلاثي|الاسم|Name|Full Name)\s*[:\-–—]?\s*/i, '').trim();
            if (strippedL && !isSeparatorLine(strippedL) && strippedL.length >= 2 && strippedL.length <= 40 && !/(?:سعودي|سعودية|المملكة|الرياض|جدة|القصيم|هاتف|جوال|بريد|سيرة|ذاتية|resume|cv|PROTECTED)/i.test(strippedL)) {
                nameAr = strippedL;
                break;
            }
        }
    }
    // Fallback Job Title discovery (Ignore personal info metadata lines)
    if (!titleAr || isSeparatorLine(titleAr)) {
        for (let i = 0; i < Math.min(6, lines.length); i++) {
            const rawL = cleanContentLine(lines[i]);
            if (!rawL || isSeparatorLine(rawL) || rawL.includes('@') || phoneRegex.test(rawL) || classifySectionHeading(rawL) || rawL === nameAr)
                continue;
            if (/(?:بريد|هاتف|جوال|منطقة|موقع|مدينة|عنوان|إيميل|سعودي|المملكة|القصيم|خميس\s*مشيط|أبها|الرياض|جدة|الدمام|مكة|المدينة|PROTECTED)/i.test(rawL))
                continue;
            if (cityRegex.test(rawL) || (cityAr && rawL === cityAr))
                continue;
            const strippedL = rawL.replace(/^(?:المسمى\s*الوظيفي|المسمى|الوظيفة|التخصص|Job Title|Title)\s*[:\-–—]?\s*/i, '').trim();
            if (strippedL && !isSeparatorLine(strippedL) && strippedL !== nameAr && strippedL.length >= 3 && strippedL.length <= 60) {
                titleAr = strippedL;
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
    // 3. Education (Handles multi-line degree + institution pairs)
    const eduItems = [];
    const rawEduLines = rawSections.education.map(l => cleanContentLine(l)).filter(Boolean);
    for (let i = 0; i < rawEduLines.length; i++) {
        const cleanL = rawEduLines[i];
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            continue;
        if (/^(?:المملكة العربية السعودية|السعودية|المملكة|Saudi Arabia|KSA)$/i.test(cleanL)) {
            if (eduItems.length > 0 && !eduItems[eduItems.length - 1].schoolAr) {
                eduItems[eduItems.length - 1].schoolAr = cleanL;
                eduItems[eduItems.length - 1].schoolEn = 'Saudi Arabia';
            }
            continue;
        }
        const yearMatch = cleanL.match(/(?:14\d{2}هـ?|20\d{2}|19\d{2})/);
        let yr = yearMatch ? yearMatch[0].replace(/هـ?/g, 'H') : '';
        const gpaMatch = cleanL.match(/(?:بمعدل|معدل|GPA|تقدير)\s*[:\-]?\s*([0-9\.]+(?:\s*(?:من|\/)\s*[0-9\.]+)?(?:\s*\([^\)]+\))?|ممتاز(?:\s*مع\s*مرتبة\s*الشرف)?|جيد جداً|جيد)/i);
        const gpa = gpaMatch ? gpaMatch[0].trim() : '';
        let deg = cleanL;
        let sch = '';
        if (cleanL.includes('|') || cleanL.includes(' - ') || cleanL.includes(' – ') || cleanL.includes(' — ')) {
            const parts = cleanL.split(/\s*[|\-–—]\s*/).map(p => p.trim()).filter(Boolean);
            deg = parts[0] || '';
            sch = parts.slice(1).filter(p => !p.match(/(?:14\d{2}|20\d{2}|19\d{2})/)).join(' – ');
        }
        else if (/(?:من جامعة|من كلية|من معهد|جامعة|كلية|معهد|مجمع|الثانوية الأولى|الثانوية الثانية|مدرسة)/i.test(cleanL) && !/(?:الثانوية العامة|بكالوريوس|دبلوم|ماجستير|دكتوراه)/i.test(cleanL)) {
            const nextL = rawEduLines[i + 1];
            if (nextL && /(?:قسم|تخصص|دبلوم|بكالوريوس|تقنية|إدارة|محاسبة|اتصالات|ميكانيكا)/i.test(nextL)) {
                sch = cleanL;
                deg = nextL;
                i++; // consume next line as degree
            } else if (eduItems.length > 0 && !eduItems[eduItems.length - 1].schoolAr) {
                eduItems[eduItems.length - 1].schoolAr = cleanL;
                eduItems[eduItems.length - 1].schoolEn = translateTextToEnglish(cleanL);
                continue;
            } else {
                sch = cleanL;
                deg = 'الكلية التقنية';
            }
        }
        else if (/(?:الثانوية العامة|ثانوية عامة|بكالوريوس|دبلوم|ماجستير|دكتوراه)/i.test(cleanL)) {
            const nextLine = rawEduLines[i + 1];
            if (nextLine && /(?:مجمع|جامعة|كلية|معهد|مدرسة|روضة|الثانوية|المتوسطة|بخيبر|بالخرج|بالرياض|بجدة)/i.test(nextLine)) {
                deg = cleanL;
                sch = nextLine;
                i++; // skip next line as it's consumed
                const nextNextLine = rawEduLines[i + 1];
                if (nextNextLine && /^(?:14\d{2}هـ?|20\d{2}|19\d{2})$/.test(nextNextLine.trim())) {
                    yr = nextNextLine.trim();
                    i++; // consume year line
                }
            }
        }
        deg = deg.replace(/\s*-\s*\d{4}.*/, '').trim();
        if (gpa)
            deg = deg.replace(gpa, '').trim();
        eduItems.push({
            degreeAr: deg || cleanL,
            degreeEn: translateTextToEnglish(deg || cleanL),
            schoolAr: sch,
            schoolEn: sch ? translateTextToEnglish(sch) : '',
            year: yr,
            gpa: gpa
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
        // Ignore section markers like "التعليم." or "الدورات." that accidentally leak into experience
        if (classifySectionHeading(rawLine) || /^(?:التعليم|الدورات|المهارات|اللغات|المؤهلات)\.?$/i.test(rawLine)) {
            return;
        }
        const cleanL = rawLine.replace(/^[•\-\*▪🔹■\d+\.]+\s*/, '').replace(/[#\*\_#~`─━]/g, '').trim();
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            return;
        // Check if line is a category label like "خبرة تدريبية" or "خبرة عملية"
        if (/^(?:خبرة تدريبية|الخبرة التدريبية|خبرة عملية|الخبرة العملية|تدريب عملي|تدريب تعاوني)$/i.test(cleanL)) {
            pendingCategoryOrg = cleanL;
            return;
        }
        const isBulletLine = /^[•\-\*▪🔹■\d+\.]\s+/.test(rawLine);
        const dates = cleanL.match(/(?:14\d{2}هـ?|20\d{2}|19\d{2})/g);
        const isDuration = /(?:مدة الخبرة|سنة|سنتين|أشهر|شهر|years?|months?)/i.test(cleanL);
        const isTaskActionVerb = /^(?:المساعدة|التعامل|تقديم|استقبال|تنفيذ|إعداد|المساهمة|تزيين|متابعة|إدخال|تنظيم|تنسيق|معالجة|أرشفة|صيانة|إدارة|دعم|الرد|تحقيق|بناء|المحافظة|فحص|تطوير|تصميم|تشغيل|مراقبة|الإشراف|الالتزام|Assisted|Supported|Provided|Welcomed|Executed|Organized|Handled)/i.test(cleanL);
        const isExplicitRoleTitle = /^(?:مساعدة إدارية|مساعد إداري|خدمة عملاء|ممثل خدمة عملاء|ممثلة خدمة عملاء|أخصائي|أخصائيه|مشرف|مشرفة|مسؤول|مسؤولة|مدير|مديرة|معلم|معلمة|مربي|مربية|فني|فنية|مهندس|مهندسة|كاتب|كاتبة|متدرب|متدربة|حراسات|حراسة|حارس|رجل أمن|كاشير|باريستا|ممثلة مبيعات|ممثل مبيعات|صانع حلويات وكيك|صانعة حلويات وكيك|صانع حلويات|صانعة حلويات|صانع كيك|صانعة كيك|طاهي|طاهية|شيف|سائق|منسق|منسقة|مندوب|مندوبة|مدخل بيانات|مدخلة بيانات|محاسب|محاسبة|سكرتير|سكرتيرة|ضابط|مراقب|مراقبة|مسوق|مسوقة|عامل|عاملة|مطور|محلل|دعم فني|سلامة وصحة|رياض أطفال|روضة|Trainee|Assistant|Teacher|Officer|Specialist|Manager|Engineer|Technician|Driver|Barista|Cashier|Sales Representative)$/i.test(cleanL) || (/^(?:باريستا|كاشير|صانعة حلويات وكيك|صانع حلويات وكيك|صانعة حلويات|صانع حلويات|معلم|معلمة|محاسب|سكرتير|مدخل بيانات|حارس أمن)/.test(cleanL) && cleanL.length < 35);
        const looksLikeNewTitle = !isBulletLine && !isTaskActionVerb && (isExplicitRoleTitle ||
            cleanL.includes('|') ||
            cleanL.includes(' - ') ||
            cleanL.includes(' – ') ||
            cleanL.includes(' — ') ||
            Boolean(pendingCategoryOrg) ||
            (!currentExp && cleanL.length < 50));
        if (looksLikeNewTitle) {
            if (currentExp && (currentExp.roleAr || currentExp.descAr)) {
                expItems.push(currentExp);
            }
            let role = cleanL;
            let org = pendingCategoryOrg || '';
            pendingCategoryOrg = '';
            if (cleanL.includes('|') || cleanL.includes(' - ') || cleanL.includes(' – ') || cleanL.includes(' — ')) {
                const parts = cleanL.split(/\s*[|\-–—]\s*/).map(x => x.trim()).filter(Boolean);
                role = parts[0] || '';
                org = parts.slice(1).filter(p => !p.match(/\(?\d{4}/)).join(' – ') || org;
            }
            role = role.replace(/\s*\([^)]*\)/g, '').trim();
            org = org.replace(/\s*\([^)]*\)/g, '').trim();
            currentExp = {
                roleAr: role,
                roleEn: translateTextToEnglish(role),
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
    // 7. Languages
    const langItems = [];
    rawSections.languages.forEach(line => {
        if (isSeparatorLine(line))
            return;
        const cleanL = cleanContentLine(line);
        if (!cleanL || isSeparatorLine(cleanL) || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(cleanL))
            return;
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
    });
    // Smart Title Inference
    if (!titleAr || isSeparatorLine(titleAr) || titleAr === '───' || /^(?:خبرة تدريبية|خبرة عملية|أخصائي)\s*[\/–\-]?$/i.test(titleAr)) {
        if (expItems.length > 0 && expItems[0].roleAr) {
            titleAr = expItems.map(e => e.roleAr).filter(r => !/^(?:خبرة تدريبية|خبرة عملية)$/i.test(r)).slice(0, 2).join(' / ');
        }
        else if (/خدمة العملاء|مبيعات|كاشير|باريستا/i.test(summaryTextAr || rawText)) {
            titleAr = 'خدمة عملاء ومبيعات';
        }
        else {
            titleAr = 'أخصائي';
        }
    }
    // Clean leading/trailing slashes or punctuation in titles
    titleAr = titleAr.replace(/^(?:خبرة تدريبية|خبرة عملية)\s*[\/–\-]\s*/gi, '').replace(/^[\s\/–\-,،]+|[\s\/–\-,،]+$/g, '').trim();
    // If summary text is missing or just dots, auto-generate standard summary based on clean title
    if (!summaryTextAr || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(summaryTextAr)) {
        const cleanJob = titleAr || 'أخصائي';
        summaryTextAr = `أسعى للحصول على فرصة وظيفية في مجال ${cleanJob} أتمكن من خلالها من توظيف مهاراتي وخبراتي والمساهمة بفاعلية في تحقيق أهداف جهة العمل.`;
    }
    let nameEn = nameAr ? translateArabicNameToEnglish(nameAr) : '';
    let titleEn = titleAr ? translateTextToEnglish(titleAr) : '';
    let cityEn = cityAr ? translateTextToEnglish(cityAr) : '';
    let nationalityEn = nationalityAr ? translateTextToEnglish(nationalityAr) : '';
    let summaryTextEn = summaryTextAr ? translateTextToEnglish(summaryTextAr) : '';
    return {
        sourceLanguage: 'ar',
        targetLanguage: (lang === 'en' ? 'en' : (lang === 'bilingual' ? 'bilingual' : 'ar')),
        personal: {
            nameAr: nameAr || 'الاسم الكامل',
            nameEn: nameEn || (nameAr ? translateArabicNameToEnglish(nameAr) : 'Full Name'),
            titleAr: titleAr || 'أخصائي',
            titleEn: titleEn || 'Specialist',
            email: email || '',
            phone: phone || '',
            cityAr: cityAr || 'المملكة العربية السعودية',
            cityEn: cityEn || 'Saudi Arabia',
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
    checkField('personal.titleAr', resume.personal?.titleAr, 'ar');
    checkField('personal.titleEn', resume.personal?.titleEn, 'en');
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

    const arResume = canonical.ar || buildArabicResume(canonical);
    const enResume = canonical.en || translateCanonicalResumeToEnglish(canonical);

    // Sync canonical properties to ensure backwards compatibility with template renderers
    canonical.generationId = genId;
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
                it.descAr = arResume.experience[idx].bullets.map(b => '• ' + b).join('\n');
            }
            if (enResume.experience[idx]) {
                it.roleEn = enResume.experience[idx].title;
                it.orgEn = enResume.experience[idx].company;
                it.descEn = enResume.experience[idx].bullets.map(b => '• ' + b).join('\n');
            }
        });
    }

    // Sync training
    const trainSec = (canonical.sections || []).find(s => s.type === 'training' || s.type === 'courses' || s.type === 'certifications');
    if (trainSec && trainSec.items) {
        trainSec.items.forEach((it, idx) => {
            if (arResume.courses[idx]) it.nameAr = arResume.courses[idx];
            if (enResume.courses[idx]) it.nameEn = enResume.courses[idx];
        });
    }

    // Sync skills
    const skillSec = (canonical.sections || []).find(s => s.type === 'skills' || s.type === 'techskills' || s.type === 'softskills');
    if (skillSec && skillSec.items) {
        skillSec.items.forEach((it, idx) => {
            if (arResume.skills[idx]) it.nameAr = arResume.skills[idx];
            if (enResume.skills[idx]) it.nameEn = enResume.skills[idx];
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

// ============================================================================
// CANONICAL BILINGUAL RESUME ARCHITECTURE (Dual-Language Decoupling)
// ============================================================================

function looksLikeArabicTransliteration(str) {
    if (!str || typeof str !== 'string') return false;
    const s = str.trim();
    // Valid English sentences and legitimate proper names (e.g. Al-Qahtani, Al-Harbi, Saudi Arabia, Riyadh) are NOT transliteration.
    const badTranslitPatterns = [
        /\b(?:Fny|Mykanyka|Tmwh|Hasl|Aly|Tkhss|Fy|Tqnyt|Al-Mhrkat|Walmrkbat|Amttk|Marft|Asasyt|Syant|Al-Mrkbat|Wtshkhys|Al-Aatal|Walanzmt|Al-Mykanykyt|Asay|Llandmam|Byyt|Aml|Ahtrafyt|Asahm|Mn|Khlalha|Twyr|Mharaty|Al-Fnyt|Wthqyq|Ahdaf|Al-Mnshat|Walaltzam|Bmaayyr|Al-Jwdt|Walslamt)\b/i,
        /\b(?:Dblwm|Mtzst|Qsm|Mtdrb|Tdryb|Taawny|Al-Msaadt|Fhs|Wsyant|Wmkwnat|Ttbyq|Ajraat|Al-Wqayyt|Astkhdam|Al-Adwat|Walmadat|Wfq|Al-Slamt|Aktshaf|Wmaaljtha|Halt|Waltaakd|Jahzytha|Ltshghyl)\b/i,
        /\b(?:Mjm|Astqbal|Amla|Wald|Atsfsarat|Dam|Adary|Ahtyajat|Andbat|Bfaalyt|Thqyq|Khdmt|Mhnty|Al-tnym)\b/i,
        /\b(?:Snaat|Wtzyyn|Hlwyat|Wkyk|Mshrwbat|Walmshrwbat|Bahtrafyt|Waltaaml)\b/i
    ];
    for (const pat of badTranslitPatterns) {
        if (pat.test(s)) return true;
    }
    // Check if sentence contains high proportion of transliterated word roots
    const words = s.split(/\s+/).filter(w => w.length > 2);
    if (words.length >= 3) {
        const translitCount = words.filter(w => /^(?:Al-[A-Z][a-z]+|[A-Z][a-z]*(?:yt|at|ny|ty|hm|ha|wm|fy|aly))$/i.test(w)).length;
        if (translitCount / words.length > 0.5) return true;
    }
    return false;
}

function assertEnglishField(value, path) {
    const text = String(value || '').trim();
    if (!text) {
        throw new Error(`Missing English field: ${path}`);
    }
    if (looksLikeArabicTransliteration(text)) {
        throw new Error(`Arabic transliteration detected in field: ${path} -> "${text}"`);
    }
}

function parseToCanonicalResume(rawInput) {
    if (typeof rawInput === 'object' && rawInput !== null && rawInput.personal && rawInput.sections) {
        return rawInput;
    }
    const text = String(rawInput || '');
    if (typeof detectDocumentLanguages === 'function') {
        const langs = detectDocumentLanguages(text);
        if (langs.hasArabic && langs.hasEnglish && typeof extractExactBilingualResume === 'function') {
            return extractExactBilingualResume(text);
        }
    }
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
            id: it.id || `edu-${idx+1}`,
            degree: it.degreeAr || it.degree || '',
            institution: it.schoolAr || it.school || '',
            details: it.descAr || it.gpa || '',
            year: it.year || ''
        })),
        experience: (expSec.items || []).map((it, idx) => ({
            id: it.id || `exp-${idx+1}`,
            title: it.roleAr || it.role || '',
            company: it.orgAr || it.org || '',
            dates: [it.start, it.end].filter(Boolean).join(' – '),
            bullets: it.descAr ? it.descAr.split(/\r?\n/).map(l => l.replace(/^[•\-\*\d+\.]+\s*/, '').trim()).filter(Boolean) : []
        })),
        courses: (trainSec.items || []).map(it => (it.nameAr || it.name || '') + (it.issuerAr ? ` (${it.issuerAr})` : '')).filter(Boolean),
        skills: (skillSec.items || []).map(it => it.nameAr || it.name || '').filter(Boolean),
        languages: (langSec.items || []).map((it, idx) => ({
            id: it.id || `lang-${idx+1}`,
            name: it.nameAr || it.name || '',
            level: it.levelAr || it.level || 'اللغة الأم'
        }))
    };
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
    const nameEn = p.nameEn || (nameAr ? translateArabicNameToEnglish(nameAr) : '');
    const titleAr = p.titleAr || p.title || '';
    const titleEn = p.titleEn || (titleAr ? translateTextToEnglish(titleAr) : '');
    const cityAr = p.cityAr || p.city || '';
    const cityEn = p.cityEn || (cityAr ? translateTextToEnglish(cityAr) : 'Saudi Arabia');

    const objAr = sumSec.textAr || (sumSec.items?.[0]?.textAr) || '';
    const objEn = sumSec.textEn || (objAr ? translateTextToEnglish(objAr) : '');

    return {
        personal: {
            name: nameEn,
            title: titleEn,
            email: p.email || '',
            phone: p.phone || '',
            location: cityEn
        },
        objective: objEn,
        education: (eduSec.items || []).map((it, idx) => ({
            id: it.id || `edu-${idx+1}`,
            degree: it.degreeEn || (it.degreeAr ? translateTextToEnglish(it.degreeAr) : ''),
            institution: it.schoolEn || (it.schoolAr ? translateTextToEnglish(it.schoolAr) : ''),
            details: it.descEn || (it.descAr ? translateTextToEnglish(it.descAr) : ''),
            year: it.year || ''
        })),
        experience: (expSec.items || []).map((it, idx) => {
            const roleAr = it.roleAr || it.role || '';
            const orgAr = it.orgAr || it.org || '';
            const descAr = it.descAr || '';
            const roleEn = it.roleEn || (roleAr ? translateTextToEnglish(roleAr) : '');
            const orgEn = it.orgEn || (orgAr ? translateTextToEnglish(orgAr) : '');
            const descEn = it.descEn || (descAr ? translateTextToEnglish(descAr) : '');
            return {
                id: it.id || `exp-${idx+1}`,
                title: roleEn,
                company: orgEn,
                dates: [it.start, it.end].filter(Boolean).join(' – '),
                bullets: descEn ? descEn.split(/\r?\n/).map(l => l.replace(/^[•\-\*\d+\.]+\s*/, '').trim()).filter(Boolean) : []
            };
        }),
        courses: (trainSec.items || []).map(it => {
            const nAr = it.nameAr || it.name || '';
            const iAr = it.issuerAr || it.issuer || '';
            const nEn = it.nameEn || (nAr ? translateTextToEnglish(nAr) : '');
            const iEn = it.issuerEn || (iAr ? translateTextToEnglish(iAr) : '');
            return (nEn || '') + (iEn ? ` (${iEn})` : '');
        }).filter(Boolean),
        skills: (skillSec.items || []).map(it => {
            const sAr = it.nameAr || it.name || '';
            return it.nameEn || (sAr ? translateTextToEnglish(sAr) : '');
        }).filter(Boolean),
        languages: (langSec.items || []).map((it, idx) => ({
            id: it.id || `lang-${idx+1}`,
            name: it.nameEn || (it.nameAr ? translateTextToEnglish(it.nameAr) : 'Arabic'),
            level: it.levelEn || (it.levelAr ? translateTextToEnglish(it.levelAr) : 'Native')
        }))
    };
}

// ============================================================================
// 10. DETERMINISTIC EXACT DATA EXTRACTION ENGINE (ZERO AI / NO HALLUCINATION)
// ============================================================================

function detectDocumentLanguages(text) {
    const raw = String(text || '');
    // Strip emails, urls, phone numbers before counting body language characters
    const cleanForLang = raw
        .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '')
        .replace(/https?:\/\/[^\s]+/g, '')
        .replace(/(?:05\d{8}|\+?966\s*5\d{8}|\+?\d{1,4}[-\s]?\d{6,12})/g, '');

    const arChars = (cleanForLang.match(/[\u0600-\u06FF]/g) || []).length;
    const enChars = (cleanForLang.match(/[a-zA-Z]/g) || []).length;
    const total = arChars + enChars || 1;
    const arRatio = arChars / total;
    const enRatio = enChars / total;

    const hasArabic = arChars > 25 || arRatio > 0.20;
    const hasEnglish = enChars > 35 || (enRatio > 0.25 && enChars > 20);

    let dominant = 'bilingual';
    if (hasArabic && !hasEnglish) dominant = 'ar';
    else if (!hasArabic && hasEnglish) dominant = 'en';
    else if (arRatio > 0.8) dominant = 'ar';
    else if (enRatio > 0.8) dominant = 'en';

    return {
        hasArabic,
        hasEnglish,
        arChars,
        enChars,
        arRatio,
        enRatio,
        dominant
    };
}

function splitDualLanguageDocument(text) {
    const str = String(text || '').trim();
    const langs = detectDocumentLanguages(str);

    if (!langs.hasArabic || !langs.hasEnglish) {
        return {
            arText: langs.hasArabic ? str : '',
            enText: langs.hasEnglish ? str : '',
            isSplit: false
        };
    }

    // 1. Check for explicit divider markers
    const explicitDividers = [
        /(?:={3,}|-{3,}|\*{3,})\s*(?:ENGLISH\s*VERSION|النسخة\s*الإنجليزية|ENGLISH|العربية|النسخة\s*العربية)\s*(?:={3,}|-{3,}|\*{3,})/i,
        /\b(?:ENGLISH\s*VERSION|النسخة\s*الإنجليزية)\b/i,
        /\b(?:ARABIC\s*VERSION|النسخة\s*العربية)\b/i
    ];

    for (const div of explicitDividers) {
        const match = str.match(div);
        if (match && match.index !== undefined) {
            const part1 = str.slice(0, match.index).trim();
            const part2 = str.slice(match.index + match[0].length).trim();
            const lang1 = detectDocumentLanguages(part1);
            const lang2 = detectDocumentLanguages(part2);
            if (lang1.hasArabic && lang2.hasEnglish) {
                return { arText: part1, enText: part2, isSplit: true };
            } else if (lang1.hasEnglish && lang2.hasArabic) {
                return { arText: part2, enText: part1, isSplit: true };
            }
        }
    }

    // 2. Line-by-line block transition detection
    const lines = str.split(/\r?\n/);
    let transitionIdx = -1;
    let currentLang = null;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || line.length < 4) continue;
        const lAr = (line.match(/[\u0600-\u06FF]/g) || []).length;
        const lEn = (line.match(/[a-zA-Z]/g) || []).length;
        if (lAr > lEn * 2) {
            if (currentLang === 'en' && transitionIdx === -1) transitionIdx = i;
            currentLang = 'ar';
        } else if (lEn > lAr * 2) {
            if (currentLang === 'ar' && transitionIdx === -1) transitionIdx = i;
            currentLang = 'en';
        }
    }

    if (transitionIdx > 0) {
        const part1 = lines.slice(0, transitionIdx).join('\n').trim();
        const part2 = lines.slice(transitionIdx).join('\n').trim();
        const l1 = detectDocumentLanguages(part1);
        const l2 = detectDocumentLanguages(part2);
        if (l1.hasArabic && l2.hasEnglish) {
            return { arText: part1, enText: part2, isSplit: true };
        } else if (l1.hasEnglish && l2.hasArabic) {
            return { arText: part2, enText: part1, isSplit: true };
        }
    }

    // Fallback: Filter lines by script
    const arLines = [];
    const enLines = [];
    for (const line of lines) {
        const lAr = (line.match(/[\u0600-\u06FF]/g) || []).length;
        const lEn = (line.match(/[a-zA-Z]/g) || []).length;
        if (lAr >= lEn) arLines.push(line);
        if (lEn >= lAr || /[@\d\+]/.test(line)) enLines.push(line);
    }

    return {
        arText: arLines.join('\n').trim(),
        enText: enLines.join('\n').trim(),
        isSplit: true
    };
}

function cleanChatMarkdownArtifacts(str) {
    if (!str || typeof str !== 'string') return '';
    return str
        .replace(/\*\*(.*?)\*\*/g, '$1') // strip bold **text**
        .replace(/\*(.*?)\*/g, '$1')     // strip italic *text*
        .replace(/__(.*?)__/g, '$1')     // strip __text__
        .replace(/`(.*?)`/g, '$1')       // strip `code`
        .replace(/\[\s*[\sxX✓✔]?\s*\]/g, '') // strip checkboxes [ ] or [x]
        .replace(/^[#\s]+/, '')          // strip leading #
        .replace(/\s+/g, ' ')
        .trim();
}

function parseSingleLanguageResume(rawText, lang = 'ar') {
    const text = String(rawText || '').trim();
    if (!text) return null;

    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let email = '';
    let phone = '';
    let location = '';
    let name = '';
    let title = '';

    const emailMatch = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
    if (emailMatch) email = emailMatch[0];

    const phoneMatch = text.match(/(?:05\d{8}|\+?966\s*5\d{8}|\+?\d{1,4}[-\s]?\d{6,12})/);
    if (phoneMatch) phone = phoneMatch[0].replace(/\s+/g, '');

    const SECTION_HEADERS = {
        summary: lang === 'ar' 
            ? /^(?:##?\s*)?(?:\*\*)?(?:الهدف المهني|الهدف الوظيفي|المستهدف الوظيفي|الملخص المهني|الملخص التنفيذي|النبذة المهنية|النبذة التعريفية|نبذة عني|نبذة تعريفية|نبذة شخصية|نبذة|عني|الملخص|ملخص|الهدف|الهدف العام|الرسالة المهنية|المستهدف|البروفايل)(?:\*\*)?(?:\s|$|[:：/–—-])/i
            : /^(?:##?\s*)?(?:\*\*)?(?:CAREER OBJECTIVE|PROFESSIONAL SUMMARY|EXECUTIVE SUMMARY|SUMMARY|OBJECTIVE|ABOUT ME|PROFILE|BIO)(?:\*\*)?(?:\s|$|[:：/–—-])/i,
        education: lang === 'ar'
            ? /^(?:##?\s*)?(?:\*\*)?(?:المؤهلات العلمية|المؤهلات الأكاديمية|المؤهل العلمي|المؤهل الأكاديمي|التحصيل العلمي|التعليم|المؤهلات|الدرجات العلمية|الدراسة)(?:\*\*)?(?:\s|$|[:：/–—-])/i
            : /^(?:##?\s*)?(?:\*\*)?(?:EDUCATION|ACADEMIC BACKGROUND|QUALIFICATIONS|ACADEMIC DEGREES|DEGREES)(?:\*\*)?(?:\s|$|[:：/–—-])/i,
        experience: lang === 'ar'
            ? /^(?:##?\s*)?(?:\*\*)?(?:الخبرات العملية|الخبرة المهنية|الخبرات المهنية|الخبرات الوظيفية|الخبرة العملية|الخبرات|سجل العمل|التاريخ المهني|التاريخ الوظيفي|الخبرة)(?:\*\*)?(?:\s|$|[:：/–—-])/i
            : /^(?:##?\s*)?(?:\*\*)?(?:WORK EXPERIENCE|EXPERIENCE|PROFESSIONAL EXPERIENCE|EMPLOYMENT HISTORY|EMPLOYMENT)(?:\*\*)?(?:\s|$|[:：/–—-])/i,
        courses: lang === 'ar'
            ? /^(?:##?\s*)?(?:\*\*)?(?:الدورات التدريبية|الشهادات والدورات|الدورات والشهادات|الدورات|الشهادات المهنية|الشهادات الاحترافية|الكورسات|البرامج التدريبية)(?:\*\*)?(?:\s|$|[:：/–—-])/i
            : /^(?:##?\s*)?(?:\*\*)?(?:TRAINING COURSES|COURSES|CERTIFICATES AND COURSES|CERTIFICATIONS|TRAINING|CERTIFICATES)(?:\*\*)?(?:\s|$|[:：/–—-])/i,
        skills: lang === 'ar'
            ? /^(?:##?\s*)?(?:\*\*)?(?:المهارات المهنية|المهارات التقنية|المهارات الشخصية|المهارات والقدرات|المهارات|أهم المهارات|الكفاءات)(?:\*\*)?(?:\s|$|[:：/–—-])/i
            : /^(?:##?\s*)?(?:\*\*)?(?:PROFESSIONAL SKILLS|TECHNICAL SKILLS|SKILLS|CORE COMPETENCIES|SOFT SKILLS|HARD SKILLS)(?:\*\*)?(?:\s|$|[:：/–—-])/i,
        languages: lang === 'ar'
            ? /^(?:##?\s*)?(?:\*\*)?(?:اللغات والمهارات اللغوية|اللغات الأجنبية|اللغات المتقنة|اللغات|اللغة)(?:\*\*)?(?:\s|$|[:：/–—-])/i
            : /^(?:##?\s*)?(?:\*\*)?(?:LANGUAGES|LANGUAGE PROFICIENCY|LANGUAGE SKILLS)(?:\*\*)?(?:\s|$|[:：/–—-])/i,
        projects: lang === 'ar'
            ? /^(?:##?\s*)?(?:\*\*)?(?:المشاريع|المشاريع السابقة|أبرز المشاريع)(?:\*\*)?(?:\s|$|[:：/–—-])/i
            : /^(?:##?\s*)?(?:\*\*)?(?:PROJECTS|NOTABLE PROJECTS)(?:\*\*)?(?:\s|$|[:：/–—-])/i
    };

    function matchHeader(line) {
        const clean = cleanChatMarkdownArtifacts(line.replace(/^[#\-*=_]+\s*/, '').replace(/[:：]$/, ''));
        for (const [secKey, pat] of Object.entries(SECTION_HEADERS)) {
            if (pat.test(clean)) return secKey;
        }
        return null;
    }

    let firstHeaderIdx = -1;
    for (let i = 0; i < lines.length; i++) {
        if (matchHeader(lines[i])) {
            firstHeaderIdx = i;
            break;
        }
    }

    const headerLines = (firstHeaderIdx === -1) ? lines.slice(0, 4) : lines.slice(0, firstHeaderIdx);
    const remainingLines = (firstHeaderIdx === -1) ? [] : lines.slice(firstHeaderIdx);

    for (const rawHl of headerLines) {
        const hl = cleanChatMarkdownArtifacts(rawHl);
        const locMatch = hl.match(/(?:الموقع|العنوان|المدينة|Location|Address|City)[:：]\s*(.+)/i);
        if (locMatch) {
            location = locMatch[1].trim();
            continue;
        }
        if (hl.includes('@') || /(?:05\d{8}|\+?966)/.test(hl)) continue;
        if (/(?:رقم الهاتف|الهاتف|الجوال|البريد|Phone|Email)[:：]/i.test(hl)) continue;

        if (!name && hl.length > 2 && hl.length < 50) {
            name = hl.replace(/^[#\-*=_]+\s*/, '').trim();
        } else if (!title && hl.length > 2 && hl.length < 60 && !hl.includes(':')) {
            title = hl.replace(/^[#\-*=_]+\s*/, '').trim();
        }
    }

    const sectionsData = {
        summary: '',
        education: [],
        experience: [],
        courses: [],
        skills: [],
        languages: [],
        projects: [],
        custom: []
    };

    let curSec = null;
    let curBuffer = [];

    function flushBuffer() {
        if (!curSec || curBuffer.length === 0) return;
        const bLines = curBuffer.filter(Boolean);

        if (curSec === 'summary') {
            sectionsData.summary = bLines.map(l => cleanChatMarkdownArtifacts(l)).filter(Boolean).join(' ').trim();
        } else if (curSec === 'education') {
            let curItem = null;
            for (const line of bLines) {
                const clean = cleanChatMarkdownArtifacts(line.replace(/^[•\-\*▪▫■□●◆◇►✔✓\d+\.]+\s*/, ''));
                if (!clean) continue;
                if (/^(?:الكلية|جامعة|معهد|ثانوية|مدرسة|قسم|دبلوم|بكالوريوس|ماجستير|College|University|Institute|School|High School|Department|Diploma|Bachelor|Master)\b/i.test(clean) || !curItem) {
                    if (curItem) sectionsData.education.push(curItem);
                    curItem = { degree: clean, institution: '', details: '', year: '' };
                } else if (curItem) {
                    if (!curItem.institution) curItem.institution = clean;
                    else if (!curItem.details) curItem.details = clean;
                }
            }
            if (curItem) sectionsData.education.push(curItem);
        } else if (curSec === 'experience') {
            let curJob = null;
            for (const rawLine of bLines) {
                const orig = rawLine.trim();
                if (!orig || /^[\s\.\-_=–—─━*#~`•▪🔹■/\\|]+$/.test(orig)) continue;

                const hasBulletPrefix = /^[•\-\*▪▫■□●◆◇►✔✓\d+\.]+\s+/.test(orig) || /^[•▪▫■□●◆◇►✔✓]/.test(orig);
                const cleaned = cleanChatMarkdownArtifacts(orig.replace(/^[•\-\*▪▫■□●◆◇►✔✓\d+\.]+\s*/, ''));
                if (!cleaned) continue;

                const isActionVerb = /^(?:المساعدة|التعامل|تقديم|استقبال|تنفيذ|إجراء|إعداد|المساهمة|تزيين|متابعة|إدخال|تنظيم|تنسيق|معالجة|أرشفة|صيانة|إدارة|دعم|الرد|تحقيق|بناء|المحافظة|فحص|تطوير|تصميم|تشغيل|مراقبة|الإشراف|الالتزام|Assisted|Supported|Provided|Welcomed|Executed|Organized|Handled|Performed|Monitored|Maintained|Developed|Managed|Inspected|Used|Diagnosed)/i.test(cleaned);
                const isMarkdownBoldHeader = /^\*\*[^*]+\*\*/.test(orig);
                const hasTitleSeparator = cleaned.includes(' – ') || cleaned.includes(' - ') || cleaned.includes(' — ') || cleaned.includes(' | ') || cleaned.includes('–') || cleaned.includes('-');
                const isJobTitlePattern = /^(?:فني|مهندس|مدير|مشرف|مسؤول|أخصائي|مطور|مبرمج|محاسب|كاتب|سكرتير|باريستا|كاشير|طاهي|شيف|سائق|معلم|مدرب|متدرب|حارس|رجل أمن|Technician|Engineer|Manager|Supervisor|Specialist|Developer|Programmer|Accountant|Barista|Cashier|Teacher|Trainee|Assistant|Lead|Senior|Junior)\b/i.test(cleaned);

                const looksLikeNewJob = !hasBulletPrefix && (isMarkdownBoldHeader || (hasTitleSeparator && !isActionVerb) || (isJobTitlePattern && !isActionVerb) || !curJob);

                if (looksLikeNewJob) {
                    if (curJob) sectionsData.experience.push(curJob);
                    const parts = cleaned.split(/\s*[-–—|]\s*/);
                    curJob = {
                        title: parts[0] || cleaned,
                        company: parts.slice(1).join(' – ') || '',
                        dates: '',
                        bullets: []
                    };
                } else if (curJob) {
                    curJob.bullets.push(cleaned);
                } else {
                    curJob = {
                        title: cleaned,
                        company: '',
                        dates: '',
                        bullets: []
                    };
                }
            }
            if (curJob) sectionsData.experience.push(curJob);
        } else if (curSec === 'courses') {
            for (const l of bLines) {
                const c = cleanChatMarkdownArtifacts(l.replace(/^[•\-\*▪▫■□●◆◇►✔✓\d+\.]+\s*/, '').replace(/\.$/, ''));
                if (c) sectionsData.courses.push(c);
            }
        } else if (curSec === 'skills') {
            for (const l of bLines) {
                const s = cleanChatMarkdownArtifacts(l.replace(/^[•\-\*▪▫■□●◆◇►✔✓\d+\.]+\s*/, '').replace(/\.$/, ''));
                if (s) sectionsData.skills.push(s);
            }
        } else if (curSec === 'languages') {
            for (const l of bLines) {
                const cleanL = cleanChatMarkdownArtifacts(l.replace(/^[•\-\*▪▫■□●◆◇►✔✓\d+\.]+\s*/, '').replace(/\.$/, ''));
                if (!cleanL) continue;
                const parts = cleanL.split(/[:：]\s*/);
                sectionsData.languages.push({
                    name: parts[0] || cleanL,
                    level: parts[1] || (lang === 'ar' ? 'اللغة الأم' : 'Native')
                });
            }
        } else {
            sectionsData.custom.push(bLines.map(l => cleanChatMarkdownArtifacts(l)).join('\n'));
        }
        curBuffer = [];
    }

    const headerStripRegex = /^(?:##?\s*)?(?:\*\*)?(?:الهدف المهني|الهدف الوظيفي|المستهدف الوظيفي|الملخص المهني|الملخص التنفيذي|النبذة المهنية|النبذة التعريفية|نبذة عني|نبذة تعريفية|نبذة شخصية|نبذة|عني|الملخص|ملخص|الهدف|الهدف العام|الرسالة المهنية|المستهدف|البروفايل|المؤهلات العلمية|المؤهلات الأكاديمية|المؤهل العلمي|المؤهل الأكاديمي|التحصيل العلمي|التعليم|المؤهلات|الدرجات العلمية|الدراسة|الخبرات العملية|الخبرة المهنية|الخبرات المهنية|الخبرات الوظيفية|الخبرة العملية|الخبرات|سجل العمل|التاريخ المهني|التاريخ الوظيفي|الخبرة|الدورات التدريبية|الشهادات والدورات|الدورات والشهادات|الدورات|الشهادات المهنية|الشهادات الاحترافية|الكورسات|البرامج التدريبية|المهارات المهنية|المهارات التقنية|المهارات الشخصية|المهارات والقدرات|المهارات|أهم المهارات|الكفاءات|اللغات والمهارات اللغوية|اللغات الأجنبية|اللغات المتقنة|اللغات|اللغة|المشاريع|المشاريع السابقة|أبرز المشاريع|CAREER OBJECTIVE|PROFESSIONAL SUMMARY|EXECUTIVE SUMMARY|SUMMARY|OBJECTIVE|ABOUT ME|PROFILE|BIO|EDUCATION|ACADEMIC BACKGROUND|QUALIFICATIONS|ACADEMIC DEGREES|DEGREES|WORK EXPERIENCE|EXPERIENCE|PROFESSIONAL EXPERIENCE|EMPLOYMENT HISTORY|EMPLOYMENT|TRAINING COURSES|COURSES|CERTIFICATES AND COURSES|CERTIFICATIONS|TRAINING|CERTIFICATES|PROFESSIONAL SKILLS|TECHNICAL SKILLS|SKILLS|CORE COMPETENCIES|SOFT SKILLS|HARD SKILLS|LANGUAGES|LANGUAGE PROFICIENCY|LANGUAGE SKILLS|PROJECTS|NOTABLE PROJECTS)(?:\*\*)?[:：\s\-–—]*/i;

    for (const line of remainingLines) {
        const matched = matchHeader(line);
        if (matched) {
            flushBuffer();
            curSec = matched;
            const inlineText = cleanChatMarkdownArtifacts(line.replace(/^[#\-*=_]+\s*/, '').replace(headerStripRegex, '')).trim();
            if (inlineText && !matchHeader(inlineText)) {
                curBuffer.push(inlineText);
            }
        } else if (curSec) {
            curBuffer.push(line);
        }
    }
    flushBuffer();

    return {
        personal: {
            name: name || (lang === 'ar' ? 'الاسم الكامل' : 'Full Name'),
            title: title || '',
            email,
            phone,
            location: location || (lang === 'ar' ? 'المملكة العربية السعودية' : 'Saudi Arabia')
        },
        objective: sectionsData.summary,
        education: sectionsData.education,
        experience: sectionsData.experience,
        courses: sectionsData.courses,
        skills: sectionsData.skills,
        languages: sectionsData.languages,
        custom: sectionsData.custom
    };
}

function extractExactBilingualResume(rawInput, options = {}) {
    const text = String(rawInput || '').trim();
    const genId = options.generationId || ('exact-' + Math.random().toString(36).slice(2, 9));
    const langs = detectDocumentLanguages(text);
    const split = splitDualLanguageDocument(text);

    const arResume = langs.hasArabic ? parseSingleLanguageResume(split.arText, 'ar') : null;
    const enResume = langs.hasEnglish ? parseSingleLanguageResume(split.enText, 'en') : null;

    const result = {
        generationId: genId,
        mode: 'exact_data',
        sourceLanguage: langs.dominant,
        detectedLanguages: {
            hasArabic: langs.hasArabic,
            hasEnglish: langs.hasEnglish,
            dominant: langs.dominant
        },
        ar: arResume,
        en: enResume,
        personal: {
            nameAr: arResume?.personal?.name || '',
            nameEn: enResume?.personal?.name || '',
            titleAr: arResume?.personal?.title || '',
            titleEn: enResume?.personal?.title || '',
            email: arResume?.personal?.email || enResume?.personal?.email || '',
            phone: arResume?.personal?.phone || enResume?.personal?.phone || '',
            cityAr: arResume?.personal?.location || '',
            cityEn: enResume?.personal?.location || ''
        },
        sections: []
    };

    if (arResume?.objective || enResume?.objective) {
        result.sections.push({
            id: 's1',
            type: 'summary',
            titleAr: 'الهدف المهني',
            titleEn: 'Career Objective',
            visible: true,
            textAr: arResume?.objective || '',
            textEn: enResume?.objective || ''
        });
    }

    const maxEdu = Math.max(arResume?.education?.length || 0, enResume?.education?.length || 0);
    if (maxEdu > 0) {
        const eduItems = [];
        for (let i = 0; i < maxEdu; i++) {
            const arIt = arResume?.education?.[i] || {};
            const enIt = enResume?.education?.[i] || {};
            eduItems.push({
                degreeAr: arIt.degree || '',
                degreeEn: enIt.degree || '',
                schoolAr: arIt.institution || '',
                schoolEn: enIt.institution || '',
                year: arIt.year || enIt.year || ''
            });
        }
        result.sections.push({
            id: 's2',
            type: 'education',
            titleAr: 'المؤهلات العلمية',
            titleEn: 'Education',
            visible: true,
            items: eduItems
        });
    }

    const maxExp = Math.max(arResume?.experience?.length || 0, enResume?.experience?.length || 0);
    if (maxExp > 0) {
        const expItems = [];
        for (let i = 0; i < maxExp; i++) {
            const arIt = arResume?.experience?.[i] || {};
            const enIt = enResume?.experience?.[i] || {};
            expItems.push({
                roleAr: arIt.title || '',
                roleEn: enIt.title || '',
                orgAr: arIt.company || '',
                orgEn: enIt.company || '',
                descAr: (arIt.bullets || []).map(b => '• ' + b).join('\n'),
                descEn: (enIt.bullets || []).map(b => '• ' + b).join('\n')
            });
        }
        result.sections.push({
            id: 's3',
            type: 'experience',
            titleAr: 'الخبرات العملية',
            titleEn: 'Work Experience',
            visible: true,
            items: expItems
        });
    }

    const maxCourses = Math.max(arResume?.courses?.length || 0, enResume?.courses?.length || 0);
    if (maxCourses > 0) {
        const courseItems = [];
        for (let i = 0; i < maxCourses; i++) {
            courseItems.push({
                nameAr: arResume?.courses?.[i] || '',
                nameEn: enResume?.courses?.[i] || ''
            });
        }
        result.sections.push({
            id: 's4',
            type: 'training',
            titleAr: 'الدورات التدريبية',
            titleEn: 'Training Courses',
            visible: true,
            items: courseItems
        });
    }

    const maxSkills = Math.max(arResume?.skills?.length || 0, enResume?.skills?.length || 0);
    if (maxSkills > 0) {
        const skillItems = [];
        for (let i = 0; i < maxSkills; i++) {
            skillItems.push({
                nameAr: arResume?.skills?.[i] || '',
                nameEn: enResume?.skills?.[i] || ''
            });
        }
        result.sections.push({
            id: 's5',
            type: 'skills',
            titleAr: 'المهارات المهنية',
            titleEn: 'Professional Skills',
            visible: true,
            items: skillItems
        });
    }

    const maxLangs = Math.max(arResume?.languages?.length || 0, enResume?.languages?.length || 0);
    if (maxLangs > 0) {
        const langItems = [];
        for (let i = 0; i < maxLangs; i++) {
            const arL = arResume?.languages?.[i] || {};
            const enL = enResume?.languages?.[i] || {};
            langItems.push({
                nameAr: arL.name || '',
                nameEn: enL.name || '',
                levelAr: arL.level || '',
                levelEn: enL.level || ''
            });
        }
        result.sections.push({
            id: 's6',
            type: 'languages',
            titleAr: 'اللغات',
            titleEn: 'Languages',
            visible: true,
            items: langItems
        });
    }

    return result;
}

// ============================================================================
// 11. SMART ENGINE EXPORTS & BROWSER WINDOW BINDINGS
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
    window.translateResume = translateResume;
    window.buildBilingualResume = buildBilingualResume;
    window.validateEnglishResume = validateEnglishResume;
    window.assertCompleteBilingual = assertCompleteBilingual;
    window.cleanGeneratedText = cleanGeneratedText;
    window.detectDocumentLanguages = detectDocumentLanguages;
    window.splitDualLanguageDocument = splitDualLanguageDocument;
    window.parseSingleLanguageResume = parseSingleLanguageResume;
    window.extractExactBilingualResume = extractExactBilingualResume;
    window.smartAIEngine = {
        generateResumeFromSmartEngine,
        handleSmartAssist,
        generateCoverLetterFromSmartEngine,
        translateResume,
        buildBilingualResume,
        cleanGeneratedText,
        detectDocumentLanguages,
        splitDualLanguageDocument,
        parseSingleLanguageResume,
        extractExactBilingualResume
    };
}
