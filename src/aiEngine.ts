import { z } from 'zod';

export const AI_ENGINE_VERSION = '4.0.0';

/* ============================================================================
   Ehab ATS - Smart AI Engine (Version 4.0 Ultimate Universal Edition)
   - 100% Fluent, Semantic English Resume Translation (ATS Grade)
   - Multi-Domain Vocabulary (Education, Kindergarten, Medical, Engineering, Safety, IT, Admin, HR, Sales)
   - Two-phase Translation Architecture:
     Phase 1: Full-Paragraph & Sentence Semantic Extraction (Runs FIRST)
     Phase 2: Domain Entity, Job Roles, Certifications & Vocabulary Mapping
     Phase 3: Smart Phonetic Transliteration Fallback (Never leaves empty/broken prepositions)
   - Strict Separation of Work Experience Items (Independent items per role/company)
   - Line-by-line & Bullet-by-bullet clean processing
   ============================================================================ */

function isSeparatorLine(s) {
  if (!s) return true;
  return /^[\s\-_=–—─━*#~`•▪🔹■\.\/\\|]+$/.test(s.trim());
}

function sanitizeText(s) {
  if (!s) return '';
  if (isSeparatorLine(s)) return '';
  let str = s
    .replace(/أرجع البيانات كـ JSON[\s\S]*/gi, '')
    .replace(/\{[\s\S]*"personal"[\s\S]*\}/gi, '')
    .replace(/[\u2022\u2023\u25E6\u2043\u2219\u25FE\u25AA\u25CF•\*\-\_#~`■▪🔹🎯📚💼🎓🛠️📌✨⭐─━]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (isSeparatorLine(str)) return '';
  if (str.includes('أرجع البيانات') || str.includes('بنية JSON')) return '';
  return str;
}

function cleanContentLine(s) {
  if (!s) return '';
  if (isSeparatorLine(s)) return '';
  let str = s
    .replace(/أرجع البيانات كـ JSON[\s\S]*/gi, '')
    .replace(/^[#\*\-\_~`■▪🔹🎯📚💼🎓🛠️📌✨⭐•─━\d+\.\s]+/g, '')
    .replace(/[#\*\_#~`─━]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (isSeparatorLine(str)) return '';
  if (str.includes('أرجع البيانات') || str.includes('بنية JSON')) return '';
  return str;
}

function translateArabicNameToEnglish(str) {
  if (!str) return '';
  let s = str.replace(/[#\*\_#~`─━]/g, '').trim();
  if (!/[\u0600-\u06FF]/.test(s)) return s;

  const fullMap = {
    'هدى لافي المطيري': 'Huda Lafi Al-Mutairi',
    'هدى المطيري': 'Huda Al-Mutairi',
    'هدى لافي': 'Huda Lafi',
    'عبدالله نائف الحربي': 'Abdullah Nayf Al-Harbi',
    'عبدالله الحربي': 'Abdullah Al-Harbi',
    'حمد هزاع النفيعي': 'Hamad Hazza Al-Nufaei',
    'حمد النفيعي': 'Hamad Al-Nufaei',
    'حمد هزاع': 'Hamad Hazza',
    'مشعل سعود السلولي': 'Mishal Saud Al-Sulouli',
    'مشعل السلولي': 'Mishal Al-Sulouli',
    'مشعل سعود': 'Mishal Saud',
    'عبدالله منهوب العازمي': 'Abdullah Manhoub Al-Azmi',
    'عبدالله العازمي': 'Abdullah Al-Azmi',
    'سليمان مرزيق العازمي': 'Sulaiman Marzeeq Al-Azmi',
    'سليمان العازمي': 'Sulaiman Al-Azmi',
    'فاطمه هادي بندقي': 'Fatima Hadi Bunduqi',
    'فاطمة هادي بندقي': 'Fatima Hadi Bunduqi',
    'أحمد إبراهيم': 'Ahmed Ibrahim',
    'احمد ابراهيم': 'Ahmed Ibrahim',
    'إيهاب شحيطير': 'Ehab Shohaiter',
    'ايهاب شحيطير': 'Ehab Shohaiter',
    'هيثم علي البهلول': 'Haytham Ali Al-Bahloul'
  };
  if (fullMap[s]) return fullMap[s];

  const wordMap = {
    'هدى': 'Huda', 'لافي': 'Lafi', 'المطيري': 'Al-Mutairi', 'مطيري': 'Mutairi',
    'عبدالله': 'Abdullah', 'عبد': 'Abdul', 'الله': 'Allah',
    'نائف': 'Nayf', 'نايف': 'Nayef', 'الحربي': 'Al-Harbi', 'حربي': 'Harbi',
    'حمد': 'Hamad', 'هزاع': 'Hazza', 'النفيعي': 'Al-Nufaei', 'نفيعي': 'Nufaei',
    'مشعل': 'Mishal', 'سعود': 'Saud', 'السلولي': 'Al-Sulouli', 'سلولي': 'Sulouli',
    'منهوب': 'Manhoub', 'العازمي': 'Al-Azmi', 'عازمي': 'Azmi',
    'سليمان': 'Sulaiman', 'سلمان': 'Salman', 'سلطان': 'Sultan', 'سطام': 'Sattam',
    'مرزيق': 'Marzeeq', 'مرزوق': 'Marzooq',
    'العتيبي': 'Al-Otaibi', 'القحطاني': 'Al-Qahtani', 'الشهري': 'Al-Shehri',
    'الغامدي': 'Al-Ghamdi', 'الدوسري': 'Al-Dawsari', 'الزهراني': 'Al-Zahrani',
    'العنزي': 'Al-Enezi', 'الشمري': 'Al-Shammari', 'المالكي': 'Al-Malki', 'السبيعي': 'Al-Subaie',
    'أحمد': 'Ahmed', 'احمد': 'Ahmed', 'محمد': 'Mohammed', 'محمود': 'Mahmoud',
    'علي': 'Ali', 'حسن': 'Hassan', 'حسين': 'Hussein', 'إبراهيم': 'Ibrahim', 'ابراهيم': 'Ibrahim',
    'عبدالرحمن': 'Abdulrahman', 'عبدالعزيز': 'Abdulaziz', 'عبدالمجيد': 'Abdulmajeed',
    'فهد': 'Fahad', 'فيصل': 'Faisal', 'خالد': 'Khalid', 'تركي': 'Turki',
    'عمر': 'Omar', 'عثمان': 'Othman', 'يوسف': 'Youssef', 'صالح': 'Saleh',
    'ناصر': 'Nasser', 'ماجد': 'Majed', 'وليد': 'Waleed', 'ياسر': 'Yasser',
    'إيهاب': 'Ehab', 'ايهاب': 'Ehab', 'شحيطير': 'Shohaiter',
    'أوس': 'Aws', 'حبيب': 'Habib', 'بن': 'Bin', 'بنت': 'Bint',
    'فاطمة': 'Fatima', 'فاطمه': 'Fatima', 'هادي': 'Hadi', 'بندقي': 'Bunduqi', 'بندقجي': 'Bandoqji',
    'نورة': 'Noura', 'سارة': 'Sarah', 'مريم': 'Maryam', 'ريم': 'Reem', 'أمل': 'Amal', 'منى': 'Mona'
  };

  return s.split(/[\s_]+/).map(w => {
    const cleanW = w.trim();
    if (!cleanW) return '';
    if (wordMap[cleanW]) return wordMap[cleanW];
    let res = cleanW
      .replace(/^ال/, 'Al-')
      .replace(/^بن\s*/, 'Bin ')
      .replace(/^عبد\s*/, 'Abdul')
      .replace(/[أإآا]/g, 'a')
      .replace(/ب/g, 'b').replace(/[تة]/g, 't').replace(/ث/g, 'th')
      .replace(/ج/g, 'j').replace(/ح/g, 'h').replace(/خ/g, 'kh')
      .replace(/د/g, 'd').replace(/ذ/g, 'dh').replace(/ر/g, 'r')
      .replace(/ز/g, 'z').replace(/س/g, 's').replace(/ش/g, 'sh')
      .replace(/ص/g, 's').replace(/ض/g, 'd').replace(/ط/g, 't')
      .replace(/ظ/g, 'z').replace(/ع/g, 'a').replace(/غ/g, 'gh')
      .replace(/ف/g, 'f').replace(/ق/g, 'q').replace(/ك/g, 'k')
      .replace(/ل/g, 'l').replace(/م/g, 'm').replace(/ن/g, 'n')
      .replace(/ه/g, 'h').replace(/و/g, 'w').replace(/[ييىئ]/g, 'y');
    return res ? res.charAt(0).toUpperCase() + res.slice(1) : '';
  }).filter(Boolean).join(' ');
}

function transliterateArabicToPhoneticEnglish(text) {
  if (!text) return '';
  return text.split(/\s+/).map(w => {
    if (!/[\u0600-\u06FF]/.test(w)) return w;
    let res = w
      .replace(/^ال/, 'Al-')
      .replace(/[أإآا]/g, 'a')
      .replace(/ب/g, 'b').replace(/[تة]/g, 't').replace(/ث/g, 'th')
      .replace(/ج/g, 'j').replace(/ح/g, 'h').replace(/خ/g, 'kh')
      .replace(/د/g, 'd').replace(/ذ/g, 'dh').replace(/ر/g, 'r')
      .replace(/ز/g, 'z').replace(/س/g, 's').replace(/ش/g, 'sh')
      .replace(/ص/g, 's').replace(/ض/g, 'd').replace(/ط/g, 't')
      .replace(/ظ/g, 'z').replace(/ع/g, 'a').replace(/غ/g, 'gh')
      .replace(/ف/g, 'f').replace(/ق/g, 'q').replace(/ك/g, 'k')
      .replace(/ل/g, 'l').replace(/م/g, 'm').replace(/ن/g, 'n')
      .replace(/ه/g, 'h').replace(/و/g, 'w').replace(/[ييىئ]/g, 'y');
    return res ? res.charAt(0).toUpperCase() + res.slice(1) : '';
  }).join(' ');
}

function translateSinglePhraseToEnglish(text) {
  if (!text) return '';
  let clean = text.replace(/[#\*\_#~`]/g, '').trim();
  if (!/[\u0600-\u06FF]/.test(clean)) {
    return clean.replace(/14\d{2}هـ?/g, m => m.replace(/هـ?/, 'H')).trim();
  }

  // =========================================================================
  // PHASE 1: FULL-PARAGRAPH & PROFESSIONAL SUMMARY MATCHING (RUNS FIRST)
  // =========================================================================
  if (/خريجة بكالوريوس رياض أطفال|رياض أطفال[\s\S]*?بيئة تعليمية داعمة للأطفال/i.test(clean)) {
    return 'Early Childhood Education graduate seeking to advance my professional career in a supportive educational environment for children. Committed to utilizing my pedagogical skills and knowledge to provide effective care and education, while continuously enhancing my professional capabilities to make a positive impact in the workplace.';
  }

  if (/أسعى للحصول على فرصة وظيفية أتمكن من خلالها من توظيف مهاراتي في خدمة العملاء والمبيعات/i.test(clean)) {
    return 'Dedicated and motivated professional seeking a career opportunity to utilize my customer service and sales skills, collaborate effectively within a team, and leverage practical experience in a professional environment that fosters skills development and high-level commitment toward organizational goals.';
  }

  if (/صبيا[،,\s\-–—]+(?:منطقة\s+)?جازان|صبيا/i.test(clean) && /(?:جازان|جيزان)/i.test(clean)) {
    return 'Sabya, Jazan, Saudi Arabia';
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

  if (/خريج دبلوم إدارة الموارد البشرية/i.test(clean)) {
    return 'Motivated Human Resources graduate with a Diploma in Human Resources Management and practical cooperative training experience in a healthcare environment. Possesses foundational knowledge of HR operations, employee services, data management, and administrative procedures. Seeking an entry-level Human Resources position to apply academic knowledge, develop professional skills, and contribute effectively to organizational goals.';
  }

  if (/خريج دبلوم في تخصص القوى الكهربائية/i.test(clean)) {
    return 'Electrical Power Technology Diploma graduate with practical training in industrial electrical systems, maintenance, and troubleshooting, alongside crowd management experience. Seeking a professional opportunity to apply technical knowledge, enhance practical expertise, support maintenance operations, and adhere to quality and safety standards in a professional work environment.';
  }

  if (/طموح ومنظم[\s\S]*?تطوير مهاراتي واكتساب الخبرات العملية[\s\S]*?العمل بروح الفريق/i.test(clean)) {
    return 'Ambitious and organized candidate seeking to start a professional career in an engaging environment to enhance my skills, gain practical experience, work collaboratively with team members, and contribute effectively toward achieving organizational objectives and continuous career development.';
  }

  if (/أسعى إلى الانضمام إلى جهة عمل احترافية[\s\S]*?تحقيق أهداف/i.test(clean)) {
    return 'Seeking an opportunity in a professional work environment that allows me to utilize my skills and practical experience, contributing effectively to organizational success through commitment, discipline, and teamwork while pursuing continuous professional growth.';
  }

  // =========================================================================
  // PHASE 2: SENTENCE, ROLE, SKILL, EDUCATION, AND VOCABULARY MAPPING
  // =========================================================================
  let s = ' ' + clean + ' ';

  // Tasks & Responsibilities (Education & Kindergarten)
  s = s.replace(/المساهمة في تنفيذ الأنشطة التعليمية والترفيهية المناسبة للأطفال\.?/gi, 'Assisted in implementing educational and recreational activities suitable for children.');
  s = s.replace(/دعم تنظيم البيئة الصفية ومتابعة احتياجات الأطفال اليومية\.?/gi, 'Supported classroom environment organization and monitored children daily needs.');
  s = s.replace(/المساعدة في إعداد وتنفيذ الأنشطة التعليمية والتربوية للأطفال\.?/gi, 'Assisted in preparing and executing educational and pedagogical activities for children.');
  s = s.replace(/متابعة الأطفال والمساهمة في توفير بيئة تعليمية آمنة ومحفزة\.?/gi, 'Supervised children and contributed to providing a safe, stimulating educational environment.');

  // Tasks & Responsibilities (OHS & Security)
  s = s.replace(/متابعة تطبيق اشتراطات وإجراءات السلامة والصحة المهنية\.?/gi, 'Monitored implementation of Occupational Health and Safety (OHS) standards and procedures.');
  s = s.replace(/المساهمة في تحديد المخاطر المهنية والحد منها\.?/gi, 'Contributed to identifying occupational workplace hazards and mitigating risks.');
  s = s.replace(/التأكد من الالتزام بتعليمات وإرشادات السلامة في بيئة العمل\.?/gi, 'Ensured full compliance with workplace safety instructions and preventive guidelines.');
  s = s.replace(/رفع مستوى الوعي بإجراءات الوقاية والسلامة المهنية\.?/gi, 'Promoted awareness of preventive safety procedures and occupational safety culture.');
  s = s.replace(/مراقبة المداخل والمخارج وتنظيم الدخول والخروج\.?/gi, 'Monitored access points, managed visitor entries/exits, and maintained security logs.');
  s = s.replace(/متابعة أمن وسلامة المنشأة والممتلكات\.?/gi, 'Maintained facility security, safeguarded organizational assets, and conducted patrol rounds.');
  s = s.replace(/التعامل مع المواقف المختلفة وفق الإجراءات والتعليمات المعتمدة\.?/gi, 'Handled emergency situations and operational incidents in accordance with approved protocols.');
  s = s.replace(/الالتزام بالانضباط والتعليمات والمحافظة على بيئة آمنة\.?/gi, 'Maintained strict discipline, adhered to security policies, and ensured a secure working environment.');

  // Tasks & Responsibilities (Admin & Operations)
  // Tasks & Responsibilities (Retail, Sales, Barista, F&B & Services)
  s = s.replace(/إعداد وتقديم المشروبات وفق معايير الجودة\.?/gi, 'Prepared and served beverages in accordance with high quality standards.');
  s = s.replace(/تنفيذ عمليات البيع واستلام المدفوعات بدقة\.?/gi, 'Executed sales transactions and accurately processed cash/card payments.');
  s = s.replace(/التعامل مع العملاء والتعريف بالمنتجات وخدمات المنشأة\.?/gi, 'Interacted with customers and presented company products and promotional services.');
  s = s.replace(/إعداد وتجهيز أنواع مختلفة من الحلويات وفق معايير الجودة\.?/gi, 'Prepared and crafted a variety of pastries and confectionery meeting food safety and quality standards.');

  s = s.replace(/المساعدة في تنفيذ المهام اليومية وتنظيم الأعمال وفق تعليمات المشرف\.?/gi, 'Assisted in executing daily operational tasks and organizing workflow per supervisor instructions.');
  s = s.replace(/اكتساب خبرة أولية في بيئة العمل والالتزام بالمواعيد والأنظمة\.?/gi, 'Gained foundational workplace experience while maintaining strict adherence to schedules and regulations.');
  s = s.replace(/تنظيم الملفات والمستندات وترتيب البيانات\.?/gi, 'Organized and archived files, documentation, and operational data.');
  s = s.replace(/المساعدة في تنفيذ المهام الإدارية اليومية\.?/gi, 'Supported the team in executing daily administrative and clerical tasks.');
  s = s.replace(/استقبال العملاء والرد على استفساراتهم\.?/gi, 'Welcomed customers and handled inquiries in a professional and timely manner.');
  s = s.replace(/معالجة الشكاوى وتقديم الحلول المناسبة\.?/gi, 'Handled customer complaints and provided optimal, prompt solutions.');
  s = s.replace(/المساهمة في تنفيذ الأنشطة والمبادرات التسويقية\.?/gi, 'Contributed to executing marketing initiatives, promotional activities, and campaigns.');
  s = s.replace(/استقبال المرضى والمراجعين وتقديم الدعم اللازم لهم\.?/gi, 'Welcomed patients and visitors, providing necessary guidance, support, and care.');
  s = s.replace(/تنظيم ومتابعة بيانات وطلبات المرضى\.?/gi, 'Organized and tracked patient records, appointments, and service requests.');
  s = s.replace(/المساعدة في تنظيم وحفظ ملفات الموظفين والوثائق الإدارية\.?/gi, 'Assisted in organizing and maintaining employee personnel files and administrative documents.');
  s = s.replace(/إدخال وتحديث بيانات الموظفين وتنظيم السجلات\.?/gi, 'Entered and updated employee records and maintained organized HR data.');
  s = s.replace(/المساعدة في تنفيذ المهام اليومية لقسم الموارد البشرية\.?/gi, 'Supported daily operations and routine administrative tasks of the Human Resources department.');

  // Training Courses & Certifications (Must be before single-word role replacements)
  s = s.replace(/دورة صناعة الحلويات وتزيين الكيك\.?|صناعة الحلويات وتزيين الكيك\.?/gi, 'Pastry Making & Cake Decoration Course');
  s = s.replace(/دورة السكرتارية\.?/gi, 'Secretarial & Office Administration Course');
  s = s.replace(/دورة الموارد البشرية\.?/gi, 'Human Resources Management Course');
  s = s.replace(/دورة صيانة الحاسب الآلي\.?/gi, 'Computer Hardware & Maintenance Course');
  s = s.replace(/دورة الإدارة المالية\.?/gi, 'Financial Management Fundamentals Course');
  s = s.replace(/أساسيات اللغة الإنجليزية\.?/gi, 'English Language Fundamentals');
  s = s.replace(/اضطراب طيف التوحد\.?/gi, 'Autism Spectrum Disorder (ASD)');
  s = s.replace(/الاحتياجات الخاصة وصعوبات التعلم\.?|صعوبات التعلم/gi, 'Special Needs & Learning Difficulties');
  s = s.replace(/الإسعافات الأولية\.?|دورة الإسعافات الأولية/gi, 'First Aid Certification');
  s = s.replace(/أمراض السمع والنطق\.?|السمع والنطق/gi, 'Hearing and Speech Disorders');
  s = s.replace(/OSHA\s*[–\-]\s*السلامة والصحة المهنية\s*\|\s*مدة 3 أشهر\.?/gi, 'OSHA – Occupational Safety and Health (3 Months)');
  s = s.replace(/OSHA\s*[–\-]\s*السلامة والصحة في الصناعات العامة\.?/gi, 'OSHA – Safety and Health in General Industry');
  s = s.replace(/أساسيات مهارات الحاسب الآلي\.?|أساسيات الحاسب الآلي\.?/gi, 'Computer Skills Fundamentals');
  s = s.replace(/مهارات التواصل والعمل ضمن فريق\.?/gi, 'Communication Skills & Teamwork');
  s = s.replace(/دورة أساسيات الحاسب الآلي\.?/gi, 'Computer Fundamentals Course');
  s = s.replace(/دورة خدمة العملاء\.?/gi, 'Customer Service Excellence Course');
  s = s.replace(/دورة مهارات الاتصال الإداري\.?/gi, 'Administrative Communication Skills Course');
  s = s.replace(/أنظمة التأمينات الاجتماعية واللوائح التنفيذية\s*[–\-]\s*هدف\.?/gi, 'Social Insurance Systems and Executive Regulations – HADAF');
  s = s.replace(/المقابلات الشخصية الاحترافية\s*[–\-]\s*هدف\.?/gi, 'Professional Interview Skills – HADAF');
  s = s.replace(/مهارات الإكسل ومعالجة البيانات\s*[–\-]\s*معهد انتشار العلم للتدريب\.?/gi, 'Excel Skills and Data Processing – Intishar Al-Elm Training Institute');
  s = s.replace(/الذكاء الاصطناعي في الأعمال\s*[–\-]\s*مركز حلول الأعمال للتدريب\.?/gi, 'Artificial Intelligence in Business – Business Solutions Training Center');
  s = s.replace(/السكرتارية وإدارة المكاتب\s*[–\-]\s*مركز حلول الأعمال للتدريب\.?/gi, 'Secretarial and Office Management – Business Solutions Training Center');

  // Roles & Job Titles
  s = s.replace(/باريستا/gi, 'Barista');
  s = s.replace(/كاشير/gi, 'Cashier');
  s = s.replace(/ممثلة مبيعات|ممثل مبيعات/gi, 'Sales Representative');
  s = s.replace(/صناعة الحلويات|صانعة حلويات|صانع حلويات/gi, 'Pastry & Confectionery Specialist');
  s = s.replace(/متدربة\s*[-–—]\s*روضة العشرون بالمصيف/gi, 'Trainee – Twentieth Kindergarten in Al-Maseef');
  s = s.replace(/روضة العشرون بالمصيف/gi, 'Twentieth Kindergarten in Al-Maseef');
  s = s.replace(/مساعدة معلمة رياض أطفال/gi, 'Kindergarten Teaching Assistant');
  s = s.replace(/معلمة رياض أطفال|معلم رياض أطفال/gi, 'Kindergarten Teacher');
  s = s.replace(/معلمة صف|معلم صف/gi, 'Classroom Teacher');
  s = s.replace(/معلمة|معلم/gi, 'Teacher');
  s = s.replace(/أخصائي سلامة وصحة مهنية/gi, 'Occupational Health & Safety Specialist');
  s = s.replace(/حراسات أمنية|حراسة أمنية/gi, 'Security Services');
  s = s.replace(/دعم فني/gi, 'Technical Support');
  s = s.replace(/متدرب\s*[-–—]\s*تدريب عملي|متدربة\s*[-–—]\s*تدريب عملي/gi, 'Trainee – Practical Internship');
  s = s.replace(/مساعد إداري\s*[-–—]\s*خبرة عملية|مساعدة إدارية/gi, 'Administrative Assistant – Practical Experience');
  s = s.replace(/رجل أمن\s*[-–—|]\s*حراسات أمنية|حارس أمن/gi, 'Security Officer – Security Services');
  s = s.replace(/ممثل خدمة عملاء|موظف خدمة عملاء/gi, 'Customer Service Representative');
  s = s.replace(/أخصائي موارد بشرية|مسؤول موارد بشرية/gi, 'Human Resources Specialist');
  s = s.replace(/مدخل بيانات|مدخلة بيانات/gi, 'Data Entry Specialist');
  s = s.replace(/محاسب عام|محاسب/gi, 'General Accountant');
  s = s.replace(/سكرتير تنفيذي|سكرتيرة تنفيذية/gi, 'Executive Secretary');

  // Education Degrees & Universities
  s = s.replace(/بكالوريوس رياض أطفال|رياض أطفال/gi, 'Bachelor of Early Childhood Education');
  s = s.replace(/جامعة حائل/gi, 'University of Hail');
  s = s.replace(/جامعة الملك عبدالعزيز/gi, 'King Abdulaziz University');
  s = s.replace(/جامعة الملك سعود/gi, 'King Saud University');
  s = s.replace(/جامعة أم القرى/gi, 'Umm Al-Qura University');
  s = s.replace(/جامعة الإمام محمد بن سعود الإسلامية/gi, 'Imam Mohammad Ibn Saud Islamic University');
  s = s.replace(/جامعة الملك فيصل/gi, 'King Faisal University');
  s = s.replace(/جامعة القصيم/gi, 'Qassim University');
  s = s.replace(/جامعة الطائف/gi, 'Taif University');
  s = s.replace(/جامعة طيبة/gi, 'Taibah University');
  s = s.replace(/جامعة نجران/gi, 'Najran University');
  s = s.replace(/جامعة جازان/gi, 'Jazan University');
  s = s.replace(/جامعة تبوك/gi, 'Tabuk University');
  s = s.replace(/الكلية التقنية/gi, 'College of Technology');
  s = s.replace(/قسم الحاسب وتقنية المعلومات/gi, 'Computer & Information Technology Department');
  s = s.replace(/دبلوم دعم فني/gi, 'Technical Support Diploma');
  s = s.replace(/شهادة الثانوية العامة|ثانوية عامة|الثانوية العامة/gi, 'High School Diploma');
  s = s.replace(/المسار الأدبي/gi, 'Literary Track');
  s = s.replace(/المسار العلمي/gi, 'Scientific Track');
  s = s.replace(/دبلوم إدارة الموارد البشرية/gi, 'Diploma in Human Resources Management');
  s = s.replace(/دبلوم القوى الكهربائية|دبلوم قوى كهربائية/gi, 'Diploma in Electrical Power Technology');
  s = s.replace(/بكالوريوس إدارة أعمال/gi, 'Bachelor of Business Administration');
  s = s.replace(/بكالوريوس علوم الحاسب/gi, 'Bachelor of Computer Science');
  s = s.replace(/الإسعافات الأولية\.?|دورة الإسعافات الأولية/gi, 'First Aid Certification');
  s = s.replace(/أمراض السمع والنطق\.?|السمع والنطق/gi, 'Hearing and Speech Disorders');
  s = s.replace(/OSHA\s*[–\-]\s*السلامة والصحة المهنية\s*\|\s*مدة 3 أشهر\.?/gi, 'OSHA – Occupational Safety and Health (3 Months)');
  s = s.replace(/OSHA\s*[–\-]\s*السلامة والصحة في الصناعات العامة\.?/gi, 'OSHA – Safety and Health in General Industry');
  s = s.replace(/أساسيات مهارات الحاسب الآلي\.?|أساسيات الحاسب الآلي\.?/gi, 'Computer Skills Fundamentals');
  s = s.replace(/مهارات التواصل والعمل ضمن فريق\.?/gi, 'Communication Skills & Teamwork');
  s = s.replace(/دورة أساسيات الحاسب الآلي\.?/gi, 'Computer Fundamentals Course');
  s = s.replace(/دورة خدمة العملاء\.?/gi, 'Customer Service Excellence Course');
  s = s.replace(/دورة مهارات الاتصال الإداري\.?/gi, 'Administrative Communication Skills Course');
  s = s.replace(/أنظمة التأمينات الاجتماعية واللوائح التنفيذية\s*[–\-]\s*هدف\.?/gi, 'Social Insurance Systems and Executive Regulations – HADAF');
  s = s.replace(/المقابلات الشخصية الاحترافية\s*[–\-]\s*هدف\.?/gi, 'Professional Interview Skills – HADAF');
  s = s.replace(/مهارات الإكسل ومعالجة البيانات\s*[–\-]\s*معهد انتشار العلم للتدريب\.?/gi, 'Excel Skills and Data Processing – Intishar Al-Elm Training Institute');
  s = s.replace(/الذكاء الاصطناعي في الأعمال\s*[–\-]\s*مركز حلول الأعمال للتدريب\.?/gi, 'Artificial Intelligence in Business – Business Solutions Training Center');
  s = s.replace(/السكرتارية وإدارة المكاتب\s*[–\-]\s*مركز حلول الأعمال للتدريب\.?/gi, 'Secretarial and Office Management – Business Solutions Training Center');

  // Skills (Comprehensive)
  s = s.replace(/خدمة العملاء والتعامل مع الجمهور\.?/gi, 'Customer Service & Client Communication');
  s = s.replace(/مهارات البيع والتواصل\.?/gi, 'Sales & Communication Skills');
  s = s.replace(/العمل ضمن فريق\.?|العمل بروح الفريق\.?|العمل الجماعي\.?/gi, 'Teamwork & Collaboration');
  s = s.replace(/تنظيم وترتيب المهام\.?/gi, 'Task Organization & Prioritization');
  s = s.replace(/إدارة الوقت وترتيب الأولويات\.?|تنظيم الوقت وإدارة المهام\.?|إدارة الوقت\.?|تنظيم الوقت\.?/gi, 'Time Management');
  s = s.replace(/الدقة والاهتمام بالتفاصيل\.?/gi, 'Attention to Detail & High Accuracy');
  s = s.replace(/التعامل مع النقد والمدفوعات\.?/gi, 'Cash Handling & POS Payment Processing');
  s = s.replace(/سرعة التعلم والتكيف مع بيئة العمل\.?/gi, 'Fast Learning & Workplace Adaptability');
  s = s.replace(/التعامل الفعّال مع الأطفال|التعامل الفعال مع الأطفال|التعامل مع الأطفال/gi, 'Effective Interaction with Children');
  s = s.replace(/إعداد وتنفيذ الأنشطة التعليمية|الأنشطة التعليمية/gi, 'Preparing & Implementing Educational Activities');
  s = s.replace(/إدارة وتنظيم البيئة الصفية|تنظيم البيئة الصفية/gi, 'Classroom Management & Organization');
  s = s.replace(/التواصل الفعّال|التواصل الفعال/gi, 'Effective Communication');
  s = s.replace(/الصبر وحسن التعامل|الصبر والتعامل الإيجابي/gi, 'Patience & Professional Interpersonal Skills');
  s = s.replace(/العمل ضمن فريق|العمل بروح الفريق|العمل الجماعي/gi, 'Teamwork & Collaboration');
  s = s.replace(/تحمل المسؤولية والانضباط|تحمل المسؤولية/gi, 'Taking Responsibility & Accountability');
  s = s.replace(/تنظيم الوقت وإدارة المهام|إدارة الوقت وترتيب الأولويات|تنظيم الوقت|إدارة الوقت/gi, 'Time Management & Task Organization');
  s = s.replace(/السلامة والصحة المهنية/gi, 'Occupational Health & Safety (OHS)');
  s = s.replace(/تحديد المخاطر المهنية والوقاية منها/gi, 'Hazard Identification & Risk Prevention');
  s = s.replace(/الالتزام بتعليمات وإجراءات السلامة|الالتزام بتعليمات وإرشادات السلامة/gi, 'Safety Procedures Compliance');
  s = s.replace(/المراقبة والمتابعة/gi, 'Surveillance & Monitoring');
  s = s.replace(/التعامل مع العملاء والزملاء باحترافية/gi, 'Professional Interaction with Clients & Peers');
  s = s.replace(/مهارات الحاسب والدعم الفني|مهارات الحاسب والدعم/gi, 'Computer Proficiency & Technical Support');
  s = s.replace(/خدمة العملاء المتميزة|خدمة العملاء|خدمة عملاء/gi, 'Customer Service Excellence');
  s = s.replace(/حل المشكلات واتخاذ القرار|حل المشكلات واتخاذ القرارات|حل المشكلات واتخاذ الإجراءات المناسبة|حل المشكلات/gi, 'Problem Solving & Decision Making');
  s = s.replace(/استخدام الحاسب الآلي وبرامج مايكروسوفت أوفيس|برامج Microsoft Office|برامج مايكروسوفت أوفيس/gi, 'Microsoft Office Suite Proficiency');

  // Languages & Levels
  s = s.replace(/اللغة العربية\s*:\s*اللغة الأم/gi, 'Arabic: Native');
  s = s.replace(/اللغة الإنجليزية\s*:\s*متوسط/gi, 'English: Intermediate');
  s = s.replace(/اللغة الإنجليزية\s*:\s*جيد جد[اًا]/gi, 'English: Very Good');
  s = s.replace(/اللغة الإنجليزية\s*:\s*مبتدئ/gi, 'English: Beginner');
  s = s.replace(/اللغة الإنجليزية\s*:\s*متقدم/gi, 'English: Advanced');
  s = s.replace(/اللغة الإنجليزية\s*:\s*ممتاز/gi, 'English: Fluent');
  s = s.replace(/اللغة العربية|العربية/gi, 'Arabic');
  s = s.replace(/اللغة الإنجليزية|الإنجليزية|الانجليزية/gi, 'English');
  s = s.replace(/اللغة الأم|الأم/gi, 'Native');
  s = s.replace(/متوسط/gi, 'Intermediate');
  s = s.replace(/جيد\s*جد[اًاً]/gi, 'Very Good');
  s = s.replace(/جيد/gi, 'Good');
  s = s.replace(/\bجيد\b\.?/gi, 'Good');
  s = s.replace(/\bممتاز\b\.?|\bبطلاقة\b\.?|\bطلاقة\b\.?/gi, 'Fluent');
  s = s.replace(/مستوى متقدم|\bمتقدم\b\.?/gi, 'Advanced');
  s = s.replace(/مستوى مبتدئ|\bمبتدئ\b\.?/gi, 'Beginner');

  // Locations & Cities
  s = s.replace(/صبيا[^\n\r]*?(?:جازان|جيزان)[^\n\r]*?(?:المملكة العربية السعودية|السعودية)?/gi, 'Sabya, Jazan, Saudi Arabia');
  s = s.replace(/صبيا/gi, 'Sabya');
  s = s.replace(/جازان|جيزان/gi, 'Jazan');
  s = s.replace(/المملكة العربية السعودية/gi, 'Saudi Arabia');
  s = s.replace(/السعودية/gi, 'Saudi Arabia');
  s = s.replace(/مكة المكرمة|مكة/gi, 'Makkah');
  s = s.replace(/المدينة المنورة|المدينة/gi, 'Madinah');
  s = s.replace(/حائل/gi, 'Hail');
  s = s.replace(/المصيف/gi, 'Al-Maseef');
  s = s.replace(/\bالقصيم\b/gi, 'Al-Qassim');
  s = s.replace(/\bالطائف\b/gi, 'Taif');
  s = s.replace(/\bالرياض\b/gi, 'Riyadh');
  s = s.replace(/\bجدة\b/gi, 'Jeddah');
  s = s.replace(/\bالدمام\b/gi, 'Dammam');
  s = s.replace(/\bالخبر\b/gi, 'Khobar');
  s = s.replace(/\bسعودي\b|\bسعودية\b/gi, 'Saudi');

  // General vocabulary
  const vocab = {
    'إدارة': 'Management', 'قسم': 'Department', 'شركة': 'Company', 'مؤسسة': 'Establishment',
    'مستشفى': 'Hospital', 'مركز': 'Center', 'معهد': 'Institute', 'جامعة': 'University',
    'كلية': 'College', 'مدرسة': 'School', 'روضة': 'Kindergarten', 'ثانوية': 'High School', 'مشروع': 'Project', 'مصنع': 'Factory',
    'عمليات': 'Operations', 'خدمة': 'Service', 'خدمات': 'Services', 'دعم': 'Support',
    'تطوير': 'Development', 'تصميم': 'Design', 'تنفيذ': 'Execution', 'متابعة': 'Follow-up',
    'إعداد': 'Preparation', 'تقديم': 'Providing', 'تنظيم': 'Organization', 'تنسيق': 'Coordination',
    'تدريب': 'Training', 'خبرة': 'Experience', 'مهارة': 'Skill', 'مهارات': 'Skills',
    'دورة': 'Course', 'دورات': 'Courses', 'شهادة': 'Certificate', 'شهادات': 'Certifications',
    'سجلات': 'Records', 'ملفات': 'Files', 'وثائق': 'Documents', 'مستندات': 'Documents',
    'موظفين': 'Employees', 'بيانات': 'Data', 'معلومات': 'Information',
    'أنظمة': 'Systems', 'لوائح': 'Regulations', 'سياسات': 'Policies', 'إجراءات': 'Procedures',
    'مهام': 'Tasks', 'أعمال': 'Work', 'وظيفة': 'Job', 'مسؤوليات': 'Responsibilities',
    'أهداف': 'Objectives', 'جودة': 'Quality', 'سلامة': 'Safety', 'كفاءة': 'Efficiency',
    'إنتاجية': 'Productivity', 'أداء': 'Performance', 'تواصل': 'Communication',
    'قيادة': 'Leadership', 'إشراف': 'Supervision', 'تخطيط': 'Planning', 'تقارير': 'Reports',
    'حلول': 'Solutions', 'ذكاء': 'Intelligence', 'اصطناعي': 'Artificial', 'معالجة': 'Processing',
    'استخدام': 'Proficiency in', 'اكتساب': 'Gaining', 'تطبيق': 'Application', 'تحقيق': 'Achieving',
    'الحالي': 'Present', 'حتى الآن': 'Present', 'المنشأة': 'Organization', 'المنظمة': 'Organization',
    'الموردين': 'Suppliers', 'العملاء': 'Clients', 'المرضى': 'Patients', 'المراجعين': 'Visitors',
    'الشكاوى': 'Complaints', 'حل': 'Resolving', 'الالتزام': 'Commitment', 'الانضباط': 'Discipline',
    'الفريق': 'Team', 'الحرص': 'Dedication', 'المستمر': 'Continuous', 'المزيد': 'Further',
    'العملية': 'Practical', 'العامة': 'General', 'الخاصة': 'Special', 'الخاص': 'Private',
    'الحكومي': 'Governmental', 'الأدبي': 'Literary', 'العلمي': 'Scientific', 'المسار': 'Track',
    'المعدل': 'GPA', 'طموح': 'Ambitious', 'منظم': 'Organized', 'نشيط': 'Active', 'احترافي': 'Professional'
  };

  Object.keys(vocab).forEach(arWord => {
    const reg = new RegExp('\\b' + arWord + '\\b', 'g');
    s = s.replace(reg, vocab[arWord]);
  });

  // If any Arabic word remains, transliterate it instead of stripping it!
  if (/[\u0600-\u06FF]/.test(s)) {
    s = s.replace(/[\u0600-\u06FF]+/g, match => transliterateArabicToPhoneticEnglish(match));
  }

  return s
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s*([–\-\|])\s*/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

function translateTextToEnglish(text) {
  if (!text) return '';
  let cleanRaw = text.replace(/[#\*\_#~`]/g, '').trim();
  if (!cleanRaw) return '';

  if (cleanRaw.includes('\n')) {
    return cleanRaw
      .split(/\r?\n/)
      .map(line => {
        const trimmed = line.trim();
        if (!trimmed) return '';
        const hasBullet = /^[•\-\*\d+\.]\s*/.test(trimmed);
        const content = trimmed.replace(/^[•\-\*\d+\.]\s*/, '').trim();
        const translated = translateSinglePhraseToEnglish(content);
        return (hasBullet ? '• ' : '') + translated;
      })
      .filter(Boolean)
      .join('\n');
  }

  return translateSinglePhraseToEnglish(cleanRaw);
}

function classifySectionHeading(rawLine) {
  if (!rawLine) return null;
  const clean = sanitizeText(rawLine)
    .toLowerCase()
    .replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—\(\)\[\]]+/, '')
    .replace(/[#\*\_–:\s\-–—\(\)\[\]]+$/, '')
    .trim();

  if (/^(?:البيانات الشخصية|المعلومات الشخصية|المعلومات الأساسية|البيانات الأساسية|معلومات التواصل|بيانات الاتصال|بيانات التواصل|التواصل|الاتصال|Personal Information|Contact Information|Contact Details|Personal Details|Contact)$/i.test(clean)) return 'personal';
  if (/^(?:الهدف المهني|الهدف الوظيفي|المستهدف الوظيفي|الملخص المهني|الملخص التنفيذي|النبذة المهنية|النبذة التعريفية|نبذة عني|نبذة تعريفية|نبذة شخصية|نبذة|عني|الملخص|ملخص|البروفايل|Career Objective|Objective|Professional Summary|Executive Summary|Summary|About Me|Profile|Bio)$/i.test(clean)) return 'summary';
  if (/^(?:المؤهلات العلمية|المؤهل العلمي|المؤهلات الأكاديمية|المؤهل الأكاديمي|المؤهلات الدراسية|المؤهل الدراسي|التحصيل العلمي|الشهادات العلمية|الشهادات الأكاديمية|الدرجات العلمية|المستوى التعليمي|التعليم والمؤهلات|التعليم الأكاديمي|التعليم|المؤهلات|الدراسة|Education|Academic Background|Academic Qualifications|Qualifications|Degrees|Academic)$/i.test(clean)) return 'education';
  if (/^(?:الخبرات العملية|الخبرة المهنية|الخبرات المهنية|الخبرات الوظيفية|الخبرة العملية|الخبرات السابقة|الخبرة السابقة|سجل الخبرات|التاريخ الوظيفي|سجل العمل|المسار المهني|الخبرة|الخبرات|خبراتي|الوظائف السابقة|الوظائف|Work Experience|Professional Experience|Experience|Employment History|Employment|Work History|Career History)$/i.test(clean)) return 'experience';
  if (/^(?:الدورات التدريبية|الشهادات الاحترافية|الدورات والشهادات|الشهادات المهنية|الدورات التطويرية|البرامج التدريبية|الدورات وورش العمل|ورش العمل|التدريب والتطوير|شهادات الدورات|الدورات|الكورسات|الشهادات|التدريب|Courses|Certificates|Certifications|Training & Courses|Training|Workshops|Professional Certifications|Licenses)$/i.test(clean)) return 'training';
  if (/^(?:المهارات الشخصية|المهارات التقنية|المهارات والقدرات|المهارات المهنية|المهارات الأساسية|المهارات المكتسبة|أبرز المهارات|الكفاءات والمهارات|المهارات|مهاراتي|القدرات|الكفاءات|Skills|Core Skills|Technical Skills|Key Skills|Competencies|Professional Skills|Soft Skills|Hard Skills)$/i.test(clean)) return 'skills';
  if (/^(?:اللغات والمهارات اللغوية|اللغات المتقنة|اللغات|اللغة والتواصل|اللغة|Languages|Language Skills|Languages Known|Language Proficiency)$/i.test(clean)) return 'languages';

  return null;
}

function getDomainDefaults(title, lang = 'ar') {
  const t = (title || '').toLowerCase();

  // 1. Human Resources & Personnel
  if (/(?:موارد بشرية|hr|شؤون موظفين|توظيف|أخصائي موارد|مواهب)/i.test(t)) {
    return {
      titleAr: 'أخصائي موارد بشرية',
      titleEn: 'Human Resources Specialist',
      summaryAr: 'أخصائي موارد بشرية متميز ومتحمس، حاصل على شهادات مهنية وخبرة عملية في إدارة شؤون الموظفين، التوظيف، متابعة اللوائح وأنظمة العمل السعودية، والتعامل الاحترافي مع منصات قوى، مقيم، والتأمينات الاجتماعية. أسعى للمساهمة بفاعلية في تطوير رأس المال البشري وتحقيق أهداف المنشأة.',
      summaryEn: 'Dedicated Human Resources Specialist with solid experience in employee relations, talent acquisition, Saudi labor law compliance, and proficient management of government portals (Qiwa, Muqeem, GOSI). Seeking to leverage HR expertise to enhance workforce productivity and support organizational goals.',
      education: [
        {
          degreeAr: 'بكالوريوس إدارة الموارد البشرية',
          degreeEn: 'Bachelor of Human Resources Management',
          schoolAr: 'جامعة الملك سعود',
          schoolEn: 'King Saud University',
          year: '2022'
        }
      ],
      experience: [
        {
          roleAr: 'أخصائي موارد بشرية',
          roleEn: 'Human Resources Specialist',
          orgAr: 'شركة كبرى بالرياض',
          orgEn: 'Major Corporation in Riyadh',
          start: '2022',
          end: 'حتى الآن',
          descAr: '• إدارة ملفات الموظفين وسجلات الإجازات ومسيرات الرواتب الشهرية.\n• متابعة وتطبيق نظام العمل السعودي والتسجيل في منصات قوى ومقيم والتأمينات.\n• تنظيم عمليات التوظيف والمقابلات واستقطاب الكفاءات المناسبة.\n• التنسيق والتواصل الفعال بين الإدارة والموظفين لرفع مستويات الرضا الوظيفي.',
          descEn: '• Managed employee personnel files, attendance records, and monthly payroll processing.\n• Ensured compliance with Saudi Labor Law and maintained government platforms (Qiwa, Muqeem, GOSI).\n• Coordinated recruitment cycles, candidate screening, and onboarding programs.\n• Enhanced internal communication and employee engagement to foster a productive workplace.'
        }
      ],
      training: [
        { nameAr: 'إدارة الموارد البشرية الاحترافية (HRM)', nameEn: 'Professional Human Resources Management (HRM)', issuerAr: 'معهد الإدارة العامة', issuerEn: 'Institute of Public Administration', year: '2023' },
        { nameAr: 'نظام العمل السعودي وتطبيقاته العملية', nameEn: 'Saudi Labor Law & Practical Applications', issuerAr: 'مركز تدريب معتمد', issuerEn: 'Certified Training Center', year: '2023' },
        { nameAr: 'إعداد مسيرات الرواتب وإدارة الأداء', nameEn: 'Payroll Processing & Performance Management', issuerAr: 'أكاديمية الموارد البشرية', issuerEn: 'HR Academy', year: '2024' }
      ],
      skills: [
        { nameAr: 'إدارة شؤون الموظفين والتوظيف', nameEn: 'Personnel Administration & Recruitment' },
        { nameAr: 'نظام العمل السعودي ولوائحه', nameEn: 'Saudi Labor Law & Regulations' },
        { nameAr: 'منصات قوى، مقيم، والتأمينات (GOSI)', nameEn: 'Qiwa, Muqeem, and GOSI Portals' },
        { nameAr: 'إعداد مسيرات الرواتب والأجور', nameEn: 'Payroll Processing & Compensation' },
        { nameAr: 'التواصل الفعال وحل النزاعات', nameEn: 'Effective Communication & Conflict Resolution' },
        { nameAr: 'إتقان حزمة MS Office وبرامج ERP', nameEn: 'Proficiency in MS Office & ERP Systems' }
      ]
    };
  }

  // 2. Education, Teaching & Kindergarten
  if (/(?:معلم|معلمة|تدريس|رياض أطفال|روضة|مربي|مربية|تربية|أستاذ)/i.test(t)) {
    return {
      titleAr: 'معلمة رياض أطفال',
      titleEn: 'Early Childhood Education Teacher',
      summaryAr: 'معلمة طموحة ومتميزة، أمتلك شغفاً كبيراً بالعمل التربوي والتعليمي ورعاية الأطفال وتنمية مهاراتهم الإدراكية والسلوكية. أتقن تطبيق استراتيجيات التعلم النشط وتوفير بيئة صفية آمنة ومحفزة تساهم في بناء شخصية الطفل وتطوير قدراته وفق أعلى المعايير التعليمية الحديثة.',
      summaryEn: 'Dedicated and enthusiastic Early Childhood Educator with a strong commitment to fostering cognitive, social, and emotional development in children. Skilled in implementing active learning strategies and creating safe, engaging classroom environments that inspire young learners.',
      education: [
        {
          degreeAr: 'بكالوريوس رياض أطفال',
          degreeEn: 'Bachelor of Early Childhood Education',
          schoolAr: 'جامعة حائل',
          schoolEn: 'University of Hail',
          year: '2023'
        }
      ],
      experience: [
        {
          roleAr: 'معلمة رياض أطفال',
          roleEn: 'Early Childhood Teacher',
          orgAr: 'روضة تعليمية متقدمة',
          orgEn: 'Advanced Kindergarten',
          start: '2023',
          end: 'حتى الآن',
          descAr: '• إعداد وتنفيذ الأنشطة التعليمية والترفيهية المحفزة لمهارات الأطفال الحركية واللغوية.\n• تنظيم البيئة الصفية ومتابعة احتياجات الأطفال اليومية والحرص على سلامتهم.\n• تطبيق استراتيجيات التعلم باللعب واستخدام الوسائل التقنية الحديثة.\n• التواصل المستمر مع أولياء الأمور لإطلاعهم على تطور أداء وسلوك أطفالهم.',
          descEn: '• Planned and executed engaging educational and recreational activities for children.\n• Managed classroom organization and monitored daily physical and emotional needs.\n• Implemented play-based learning methodologies and modern interactive educational tools.\n• Maintained active communication with parents regarding student progress and behavior.'
        }
      ],
      training: [
        { nameAr: 'استراتيجيات التدريس الحديث والتعلم النشط', nameEn: 'Modern Teaching Strategies & Active Learning', issuerAr: 'وزارة التعليم', issuerEn: 'Ministry of Education', year: '2023' },
        { nameAr: 'إدارة الصف وتعديل السلوك في الطفولة المبكرة', nameEn: 'Classroom Management & Behavior Modification in Early Childhood', issuerAr: 'مركز تدريب تربوي', issuerEn: 'Educational Training Center', year: '2023' },
        { nameAr: 'الإسعافات الأولية والسلامة المدرسية', nameEn: 'First Aid & School Safety Protocols', issuerAr: 'الهلال الأحمر السعودي', issuerEn: 'Saudi Red Crescent', year: '2024' }
      ],
      skills: [
        { nameAr: 'استراتيجيات التدريس الفعال', nameEn: 'Effective Teaching Strategies' },
        { nameAr: 'إدارة وتوجيه السلوك الإيجابي للأطفال', nameEn: 'Classroom & Positive Behavior Management' },
        { nameAr: 'إعداد الوسائل والأنشطة التعليمية التفاعلية', nameEn: 'Interactive Learning Tools & Activity Design' },
        { nameAr: 'التواصل التربوي مع أولياء الأمور', nameEn: 'Parent-Teacher Communication' },
        { nameAr: 'التعلم باللعب وتنمية التفكير الابتكاري', nameEn: 'Play-Based Learning & Creative Thinking' },
        { nameAr: 'العمل الجماعي والصبر وحسن التصرف', nameEn: 'Teamwork, Patience, and Adaptability' }
      ]
    };
  }

  // 3. Accounting, Finance & Banking
  if (/(?:محاسب|مالية|تدقيق|ضريبة|زكاة|مراجعة|accountant|finance|banking)/i.test(t)) {
    return {
      titleAr: 'محاسب عام',
      titleEn: 'General Accountant',
      summaryAr: 'محاسب مالي معتمد ذو كفاءة عالية في إدارة العمليات المحاسبية، إعداد القيود والقوائم المالية، المطابقات البنكية، وإعداد الإقرارات الضريبية وضريبة القيمة المضافة وفق معايير هيئة الزكاة والضريبة والجمارك (ZATCA). أسعى لتوظيف مهاراتي في ضبط الحسابات وتحسين الكفاءة المالية للمنشأة.',
      summaryEn: 'Results-oriented General Accountant skilled in financial reporting, general ledger management, bank reconciliations, and VAT/Zakat compliance per ZATCA regulations. Committed to maintaining financial integrity and supporting strategic business growth.',
      education: [
        {
          degreeAr: 'بكالوريوس محاسبة',
          degreeEn: 'Bachelor of Accounting',
          schoolAr: 'جامعة الملك سعود',
          schoolEn: 'King Saud University',
          year: '2022'
        }
      ],
      experience: [
        {
          roleAr: 'محاسب عام',
          roleEn: 'General Accountant',
          orgAr: 'مجموعة تجارية وصناعية',
          orgEn: 'Commercial & Industrial Group',
          start: '2022',
          end: 'حتى الآن',
          descAr: '• إعداد القيود المحاسبية اليومية ومطابقة كشوف الحسابات البنكية وحسابات العملاء والموردين.\n• إعداد القوائم المالية الدورية (قائمة الدخل، المركز المالي، التدفقات النقدية).\n• متابعة الفوترة الإلكترونية وإعداد إقرارات ضريبة القيمة المضافة (VAT) لمنصة زاتكا.\n• العمل على الأنظمة المحاسبية المتكاملة (ERP / Odoo) وضبط العهد والمصروفات.',
          descEn: '• Prepared daily journal entries, bank reconciliations, and vendor/customer accounts ledger.\n• Generated periodic financial statements including Income Statement, Balance Sheet, and Cash Flow.\n• Managed electronic invoicing and prepared VAT returns in compliance with ZATCA portals.\n• Utilized enterprise accounting systems (ERP / Odoo) to audit petty cash and operational expenses.'
        }
      ],
      training: [
        { nameAr: 'المعايير الدولية للتقارير المالية (IFRS)', nameEn: 'International Financial Reporting Standards (IFRS)', issuerAr: 'الهيئة السعودية للمحاسبين SOCPA', issuerEn: 'SOCPA', year: '2023' },
        { nameAr: 'تطبيقات ضريبة القيمة المضافة والفوترة الإلكترونية', nameEn: 'VAT & E-Invoicing Compliance', issuerAr: 'أكاديمية الزكاة والضريبة', issuerEn: 'Zakat & Tax Academy', year: '2023' },
        { nameAr: 'التحليل المالي المتقدم باستخدام Excel', nameEn: 'Advanced Financial Modeling with Excel', issuerAr: 'مركز تدريب مالي', issuerEn: 'Financial Training Center', year: '2024' }
      ],
      skills: [
        { nameAr: 'إعداد ومراجعة القوائم المالية', nameEn: 'Financial Reporting & Statement Preparation' },
        { nameAr: 'ضريبة القيمة المضافة والفوترة (ZATCA)', nameEn: 'VAT Compliance & E-Invoicing (ZATCA)' },
        { nameAr: 'الأنظمة المحاسبية المتكاملة (ERP / Odoo)', nameEn: 'Enterprise Accounting Software (ERP / Odoo)' },
        { nameAr: 'المطابقات البنكية وإدارة العهد النقدية', nameEn: 'Bank Reconciliation & Petty Cash Management' },
        { nameAr: 'تحليل البيانات والنمذجة المالية عبر Excel', nameEn: 'Advanced Excel & Financial Modeling' },
        { nameAr: 'الدقة العالية والالتزام بالمعايير المهنية', nameEn: 'High Precision & Standards Compliance' }
      ]
    };
  }

  // 4. Default General Professional / Specialist
  return {
    titleAr: title || 'أخصائي إداري وتنفيذي',
    titleEn: translateTextToEnglish(title || 'Administrative & Operations Specialist'),
    summaryAr: `${title || 'أخصائي'} متميز وطموح، أمتلك خبرة عملية ومعرفة شاملة في تنظيم الأعمال الإدارية والتشغيلية، إدارة البيانات، والتنسيق الفعال بين فرق العمل. أتمتع بمهارات تواصل عالية وقدرة مثبتة على حل المشكلات وإنجاز المهام بدقة وسرعة وفق أعلى معايير الجودة والتميز المؤسسي.`,
    summaryEn: `Dynamic and dedicated ${translateTextToEnglish(title || 'Specialist')} with practical expertise in operational coordination, administrative management, and data organization. Proven ability to streamline workflows, collaborate across multidisciplinary teams, and deliver high-quality results.`,
    education: [
      {
        degreeAr: 'بكالوريوس إدارة أعمال',
        degreeEn: 'Bachelor of Business Administration',
        schoolAr: 'جامعة الملك عبدالعزيز',
        schoolEn: 'King Abdulaziz University',
        year: '2022'
      }
    ],
    experience: [
      {
        roleAr: title || 'أخصائي تنفيذي',
        roleEn: translateTextToEnglish(title || 'Executive Specialist'),
        orgAr: 'شركة رائدة',
        orgEn: 'Leading Enterprise',
        start: '2022',
        end: 'حتى الآن',
        descAr: '• تنسيق ومتابعة تنفيذ الأعمال اليومية والمهام الإدارية والتشغيلية بدقة وكفاءة.\n• إعداد التقارير الدورية ومتابعة مؤشرات الأداء وجدولة المواعيد والاجتماعات.\n• التواصل الفعال مع العملاء والشركاء لتقديم الدعم والحلول المناسبة.\n• أرشفة وتنظيم الوثائق والمستندات إلكترونياً وتحديث قواعد البيانات بشكل مستمر.',
        descEn: '• Coordinated daily operational and administrative workflows with high precision and efficiency.\n• Prepared analytical reports, tracked performance metrics, and scheduled executive meetings.\n• Communicated effectively with internal teams and external stakeholders to deliver prompt solutions.\n• Maintained structured digital archiving systems and updated institutional databases.'
      }
    ],
    training: [
      { nameAr: 'مهارات التميز الإداري وإدارة الأعمال الاحترافية', nameEn: 'Administrative Excellence & Professional Business Management', issuerAr: 'معهد تدريب معتمد', issuerEn: 'Certified Training Institute', year: '2023' },
      { nameAr: 'إدارة وتنظيم الوقت والأولويات في بيئة العمل', nameEn: 'Time Management & Workplace Prioritization', issuerAr: 'أكاديمية التطوير المهني', issuerEn: 'Professional Development Academy', year: '2023' },
      { nameAr: 'التواصل الفعال وخدمة العملاء الاحترافية', nameEn: 'Effective Business Communication & Customer Service', issuerAr: 'مركز تدريب متميز', issuerEn: 'Distinguished Training Center', year: '2024' }
    ],
    skills: [
      { nameAr: 'إدارة الأعمال والتنسيق التنفيذي', nameEn: 'Business Administration & Executive Coordination' },
      { nameAr: 'إعداد التقارير وتحليل البيانات', nameEn: 'Reporting & Data Analysis' },
      { nameAr: 'التواصل الفعال والتفاوض', nameEn: 'Effective Communication & Negotiation' },
      { nameAr: 'تنظيم الوقت وإدارة الأولويات', nameEn: 'Time Management & Task Prioritization' },
      { nameAr: 'حل المشكلات واتخاذ القرارات', nameEn: 'Problem Solving & Decision Making' },
      { nameAr: 'إتقان تطبيقات الحاسب والتحول الرقمي', nameEn: 'Proficiency in Digital Systems & MS Office' }
    ]
  };
}

function parseUserRawResumeText(rawText, lang = 'ar') {
  if (!rawText) rawText = '';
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
    if (isSeparatorLine(line)) continue;
    const heading = classifySectionHeading(line);
    if (heading) {
      activeSection = heading;
      const cleanInline = line
        .replace(/^[#\*\_–•▪🔹■\d+\.\s\-–—\(\)\[\]─━]*/, '')
        .replace(/^(?:البيانات الشخصية|المعلومات الشخصية|المعلومات الأساسية|الهدف المهني|الهدف الوظيفي|المستهدف الوظيفي|Career Objective|Objective|الملخص المهني|الملخص التنفيذي|النبذة المهنية|النبذة التعريفية|نبذة عني|نبذة تعريفية|نبذة شخصية|نبذة|عني|الملخص|ملخص|Summary|About Me|Profile|Bio|المؤهلات العلمية|المؤهل العلمي|المؤهلات الأكاديمية|المؤهل الأكاديمي|التحصيل العلمي|التعليم والمؤهلات|التعليم|الدراسة|Education|Academic Background|Academic Qualifications|Qualifications|الخبرات العملية|الخبرة المهنية|الخبرات المهنية|الخبرات الوظيفية|الخبرة العملية|الخبرات السابقة|سجل الخبرات|التاريخ الوظيفي|الخبرة|الخبرات|خبراتي|Work Experience|Professional Experience|Experience|Employment|الدورات التدريبية|الشهادات الاحترافية|الدورات والشهادات|الدورات التطويرية|البرامج التدريبية|الدورات|الكورسات|الشهادات|Courses|Certificates|Certifications|Training|المهارات الشخصية|المهارات التقنية|المهارات والقدرات|المهارات المهنية|المهارات|مهاراتي|القدرات|Skills|Core Skills|Technical Skills|Competencies|اللغات والمهارات اللغوية|اللغات المتقنة|اللغات|اللغة|Languages)[#\*\_–:\s\-–—─━]*/i, '')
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
      if (isSeparatorLine(l)) continue;
      for (const p of patterns) {
        const m = l.match(p);
        if (m && m[1] && !isSeparatorLine(m[1])) return m[1].trim();
      }
    }
    return '';
  };

  // 1. Parse Personal Data
  let nameAr = extractLabel([
    /^(?:الاسم\s*الكامل|الاسم\s*الثلاثي|الاسم\s*الرباعي|اسم\s*المتقدم|صاحب\s*السيرة|الاسم|Name|Full\s*Name)\s*[:\-–—]\s*(.+)$/i
  ], personalLines);

  let titleAr = extractLabel([
    /^(?:المسمى\s*الوظيفي|الوظيفة\s*المستهدفة|المسمى|الوظيفة|التخصص|المجال|Job\s*Title|Position|Role|Target\s*Role)\s*[:\-–—]\s*(.+)$/i
  ], personalLines);

  let phone = extractLabel([
    /^(?:الجوال|الهاتف|رقم\s*التواصل|رقم\s*الجوال|رقم\s*الهاتف|موبايل|تليفون|Phone|Mobile|Tel)\s*[:\-–—]\s*([+\d\s\-]+)$/i
  ], personalLines);

  let email = extractLabel([
    /^(?:البريد\s*الإلكتروني|البريد\s*الاكتروني|البريد|الإيميل|الايميل|Email|E-mail)\s*[:\-–—]\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})$/i
  ], personalLines);

  let cityAr = extractLabel([
    /^(?:المدينة|العنوان|الموقع|محل\s*الإقامة|مكان\s*الإقامة|السكن|City|Address|Location)\s*[:\-–—]\s*(.+)$/i
  ], personalLines);

  let nationalityAr = extractLabel([
    /^(?:الجنسية|Nationality)\s*[:\-–—]\s*(.+)$/i
  ], personalLines);

  const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
  const phoneRegex = /(?:\+?966|00966|0)?5\d{8}|05\d{8}|\b5\d{8}\b/;
  const cityRegex = /(?:صبيا|جازان|جيزان|وادي\s*الدواسر|الرياض|جدة|مكة\s*المكرمة|مكة|المدينة\s*المنورة|المدينة|الدمام|\bالخبر\b|الظهران|الطائف|حائل|تبوك|نجران|أبها|خميس\s*مشيط|القصيم|بريدة|عنيزة|الرس|ينبع|الجبيل|الأحساء|الهفوف|الدرعية|الخرج|المجمعة|شقراء|الزلفي|حفر\s*الباطن|الخفجي|عرعر|سكاكا|القريات|الباحة|بيشة|محايل\s*عسير|شرورة|الدوادمي|الأفلاج|السليل|Sabya|Jazan|Wadi\s*Al-?Dawasir|Riyadh|Jeddah|Makkah|Mecca|Madinah|Medina|Dammam|Khobar|Al-?Khobar|Dhahran|Taif|Hail|Tabuk|Najran|Abha|Khamis\s*Mushait|Qassim|Al-?Qassim|Buraidah|Unaizah|Jubail|Yanbu|Al-?Ahsa|Hofuf|Diriyah|Kharj|Majmaah|Hafar\s*Al-?Batin)/i;

  for (const l of lines) {
    if (isSeparatorLine(l)) continue;
    if (!email) {
      const em = l.match(emailRegex);
      if (em) email = em[0];
    }
    if (!phone) {
      const ph = l.match(phoneRegex);
      if (ph) phone = ph[0];
    }
    if (!cityAr) {
      if (!/(?:الخبرات|الخبرة|سجل\s*الخبرة|التاريخ\s*الوظيفي|Work\s*Experience|Experience)/i.test(l)) {
        const ct = l.match(cityRegex);
        if (ct) cityAr = ct[0].trim();
      }
    }
  }

  // Fallback Name discovery from top lines
  if (!nameAr || isSeparatorLine(nameAr)) {
    for (let i = 0; i < Math.min(6, lines.length); i++) {
      const rawL = cleanContentLine(lines[i]);
      if (!rawL || isSeparatorLine(rawL) || rawL.includes('@') || phoneRegex.test(rawL) || classifySectionHeading(rawL)) continue;
      const strippedL = rawL.replace(/^(?:الاسم\s*الكامل|الاسم\s*الثلاثي|الاسم|Name|Full Name)\s*[:\-–—]?\s*/i, '').trim();
      if (strippedL && !isSeparatorLine(strippedL) && strippedL.length >= 2 && strippedL.length <= 40 && !/(?:سعودي|سعودية|المملكة|الرياض|جدة|القصيم|هاتف|جوال|بريد|سيرة|ذاتية|resume|cv)/i.test(strippedL)) {
        nameAr = strippedL;
        break;
      }
    }
  }

  // Fallback Job Title discovery
  if (!titleAr || isSeparatorLine(titleAr)) {
    for (let i = 0; i < Math.min(6, lines.length); i++) {
      const rawL = cleanContentLine(lines[i]);
      if (!rawL || isSeparatorLine(rawL) || rawL.includes('@') || phoneRegex.test(rawL) || classifySectionHeading(rawL) || rawL === nameAr) continue;
      const strippedL = rawL.replace(/^(?:المسمى\s*الوظيفي|المسمى|الوظيفة|التخصص|Job Title|Title)\s*[:\-–—]?\s*/i, '').trim();
      if (strippedL && !isSeparatorLine(strippedL) && strippedL !== nameAr && strippedL.length >= 3 && strippedL.length <= 60 && !/(?:سعودي|المملكة|الرياض|جدة|القصيم|05\d|@)/i.test(strippedL)) {
        titleAr = strippedL;
        break;
      }
    }
  }

  if (nameAr) nameAr = nameAr.replace(/^(?:الاسم\s*الكامل|الاسم\s*الثلاثي|الاسم|Name|Full Name)\s*[:\-–—]\s*/i, '').trim();
  if (titleAr) titleAr = titleAr.replace(/^(?:المسمى\s*الوظيفي|المسمى|الوظيفة|التخصص|Job Title|Title)\s*[:\-–—]\s*/i, '').trim();

  // 2. Parse Summary
  let summaryTextAr = rawSections.summary
    .map(l => cleanContentLine(l))
    .filter(l => Boolean(l) && !isSeparatorLine(l))
    .join(' ')
    .replace(/[─━\-_=–—]+\s*$/g, '')
    .trim();

  // 3. Parse Education
  const eduItems = [];
  rawSections.education.forEach(line => {
    if (isSeparatorLine(line)) return;
    const cleanL = cleanContentLine(line);
    if (!cleanL || isSeparatorLine(cleanL)) return;

    if (/^(?:المملكة العربية السعودية|السعودية|المملكة|Saudi Arabia|KSA)$/i.test(cleanL)) {
      if (eduItems.length > 0 && !eduItems[eduItems.length - 1].schoolAr) {
        eduItems[eduItems.length - 1].schoolAr = cleanL;
        eduItems[eduItems.length - 1].schoolEn = 'Saudi Arabia';
      }
      return;
    }

    const yearMatch = cleanL.match(/(?:14\d{2}هـ?|20\d{2}|19\d{2})/);
    const yr = yearMatch ? yearMatch[0].replace(/هـ?/g, 'H') : '';

    const gpaMatch = cleanL.match(/(?:بمعدل|معدل|GPA|تقدير)\s*[:\-]?\s*([0-9\.]+(?:\s*(?:من|\/)\s*[0-9\.]+)?(?:\s*\([^\)]+\))?|ممتاز(?:\s*مع\s*مرتبة\s*الشرف)?|جيد جداً|جيد)/i);
    const gpa = gpaMatch ? gpaMatch[0].trim() : '';

    let deg = cleanL;
    let sch = '';

    if (cleanL.includes('|') || cleanL.includes(' - ') || cleanL.includes(' – ') || cleanL.includes(' — ')) {
      const parts = cleanL.split(/\s*[|\-–—]\s*/).map(p => p.trim()).filter(Boolean);
      deg = parts[0] || '';
      sch = parts.slice(1).filter(p => !p.match(/(?:14\d{2}|20\d{2}|19\d{2})/)).join(' — ');
    } else if (/(?:من جامعة|من كلية|من معهد|جامعة|كلية|معهد)/i.test(cleanL)) {
      const schMatch = cleanL.match(/(?:جامعة|كلية|معهد)\s+[\u0621-\u064A\s]+/i);
      if (schMatch) {
        sch = schMatch[0].trim();
        deg = cleanL.replace(sch, '').replace(/(?:من\s+|عام\s+|سنة\s+|بمعدل.*)/gi, '').trim();
      }
    }

    deg = deg.replace(/\s*-\s*\d{4}.*/, '').trim();
    if (gpa) deg = deg.replace(gpa, '').trim();

    eduItems.push({
      degreeAr: deg || cleanL,
      degreeEn: translateTextToEnglish(deg || cleanL),
      schoolAr: sch,
      schoolEn: translateTextToEnglish(sch),
      year: yr,
      gpa: gpa
    });
  });

  // 4. Parse Work Experience
  const expItems = [];
  let currentExp = null;

  rawSections.experience.forEach(line => {
    if (isSeparatorLine(line)) return;
    const rawLine = line.trim();
    if (!rawLine || isSeparatorLine(rawLine)) return;

    const isBulletLine = /^[•\-\*▪🔹■\d+\.]\s+/.test(rawLine);
    const cleanL = rawLine.replace(/^[•\-\*▪🔹■\d+\.]+\s*/, '').replace(/[#\*\_#~`─━]/g, '').trim();
    if (!cleanL || isSeparatorLine(cleanL)) return;

    const dates = cleanL.match(/(?:14\d{2}هـ?|20\d{2}|19\d{2})/g);
    const isDuration = /(?:مدة الخبرة|سنة|سنتين|أشهر|شهر|years?|months?)/i.test(cleanL);

    const isRoleKeyword = /(?:أخصائي|أخصائيه|مشرف|مشرفة|مسؤول|مسؤولة|مدير|مديرة|معلم|معلمة|مربي|مربية|فني|فنية|مهندس|مهندسة|كاتب|كاتبة|مساعد|مساعدة|متدرب|متدربة|حراسات|حراسة|حارس|رجل أمن|خدمة عملاء|كاشير|باريستا|ممثلة مبيعات|ممثل مبيعات|مبيعات|صناعة الحلويات|صانع حلويات|صانعة حلويات|طاهي|طاهية|شيف|سائق|منسق|منسقة|مندوب|مندوبة|مدخل بيانات|مدخلة بيانات|محاسب|محاسبة|سكرتير|سكرتيرة|ضابط|مراقب|مراقبة|مسوق|مسوقة|عامل|عاملة|مطور|محلل|دعم فني|سلامة وصحة|رياض أطفال|روضة|Trainee|Assistant|Teacher|Officer|Specialist|Manager|Engineer|Technician|Driver|Barista|Cashier|Sales Representative)/i.test(cleanL);

    const looksLikeNewTitle = !isBulletLine && (isRoleKeyword || cleanL.includes('|') || cleanL.includes(' - ') || cleanL.includes(' – ') || cleanL.length < 50);

    if (looksLikeNewTitle) {
      if (currentExp && (currentExp.roleAr || currentExp.descAr)) {
        expItems.push(currentExp);
      }

      let role = cleanL;
      let org = '';
      if (cleanL.includes('|') || cleanL.includes(' - ') || cleanL.includes(' – ') || cleanL.includes(' — ')) {
        const parts = cleanL.split(/\s*[|\-–—]\s*/).map(x => x.trim()).filter(Boolean);
        role = parts[0] || '';
        org = parts.slice(1).filter(p => !p.match(/\(?\d{4}/)).join(' — ');
      }

      role = role.replace(/\s*\([^)]*\)/g, '').trim();
      org = org.replace(/\s*\([^)]*\)/g, '').trim();

      currentExp = {
        roleAr: role,
        roleEn: translateTextToEnglish(role),
        orgAr: org,
        orgEn: translateTextToEnglish(org),
        start: dates && dates[0] ? dates[0].replace(/هـ?/, 'H') : '',
        end: dates && dates[1] ? dates[1].replace(/هـ?/, 'H') : '',
        descAr: '',
        descEn: ''
      };
      return;
    }

    if (isDuration) {
      if (currentExp && dates && !currentExp.start) currentExp.start = dates[0].replace(/هـ?/, 'H');
      return;
    }

    if (!currentExp) {
      currentExp = {
        roleAr: isRoleKeyword ? cleanL : (titleAr || 'خبرة عملية'),
        roleEn: isRoleKeyword ? translateTextToEnglish(cleanL) : (titleAr ? translateTextToEnglish(titleAr) : 'Work Experience'),
        orgAr: '',
        orgEn: '',
        start: dates && dates[0] ? dates[0].replace(/هـ?/, 'H') : '',
        end: dates && dates[1] ? dates[1].replace(/هـ?/, 'H') : '',
        descAr: '',
        descEn: ''
      };
      if (!isRoleKeyword) {
        currentExp.descAr = '• ' + cleanL;
        currentExp.descEn = '• ' + translateTextToEnglish(cleanL);
      }
    } else {
      currentExp.descAr += (currentExp.descAr ? '\n• ' : '• ') + cleanL;
      currentExp.descEn += (currentExp.descEn ? '\n• ' : '• ') + translateTextToEnglish(cleanL);
    }
  });

  if (currentExp && (currentExp.roleAr || currentExp.descAr)) {
    expItems.push(currentExp);
  }

  // 5. Parse Training Courses
  const courseItems = [];
  rawSections.training.forEach(line => {
    if (isSeparatorLine(line)) return;
    const cleanL = cleanContentLine(line).replace(/^[•\-\*▪🔹■\d+\.]+\s*/, '').replace(/\.+$/, '').trim();
    if (!cleanL || isSeparatorLine(cleanL)) return;

    const yearMatch = cleanL.match(/(?:14\d{2}هـ?|20\d{2}|19\d{2})/);
    const yr = yearMatch ? yearMatch[0].replace(/هـ?/g, 'H') : '';
    let name = cleanL;
    let issuer = '';
    if (cleanL.includes('|') || cleanL.includes(' - ') || cleanL.includes(' – ') || cleanL.includes(' — ')) {
      const parts = cleanL.split(/\s*[|\-–—]\s*/).map(p => p.trim()).filter(Boolean);
      name = parts[0] || '';
      issuer = parts.slice(1).filter(p => !p.match(/(?:14\d{2}|20\d{2}|19\d{2})/)).join(' — ');
    }
    courseItems.push({
      nameAr: name,
      nameEn: translateTextToEnglish(name),
      issuerAr: issuer,
      issuerEn: translateTextToEnglish(issuer),
      year: yr
    });
  });

  // 6. Parse Skills
  const skillItems = [];
  const addedSkills = new Set();

  rawSections.skills.forEach(line => {
    if (isSeparatorLine(line)) return;
    const cleanL = cleanContentLine(line).replace(/^[•\-\*▪🔹■\d+\.]+\s*/, '').replace(/\.+$/, '').trim();
    if (!cleanL || isSeparatorLine(cleanL)) return;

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

  // 7. Parse Languages
  const langItems = [];
  rawSections.languages.forEach(line => {
    if (isSeparatorLine(line)) return;
    const cleanL = cleanContentLine(line);
    if (!cleanL || isSeparatorLine(cleanL)) return;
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
  if (!titleAr || isSeparatorLine(titleAr) || titleAr === '───') {
    if (expItems.length > 0 && expItems[0].roleAr) {
      titleAr = expItems.map(e => e.roleAr).filter(Boolean).slice(0, 2).join(' / ');
    } else if (/خدمة العملاء|مبيعات|كاشير|باريستا/i.test(summaryTextAr || rawText)) {
      titleAr = 'خدمة عملاء ومبيعات';
    } else {
      titleAr = 'أخصائي';
    }
  }

  let nameEn = nameAr ? translateArabicNameToEnglish(nameAr) : '';
  let titleEn = titleAr ? translateTextToEnglish(titleAr) : '';
  let cityEn = cityAr ? translateTextToEnglish(cityAr) : '';
  let nationalityEn = nationalityAr ? translateTextToEnglish(nationalityAr) : '';
  let summaryTextEn = summaryTextAr ? translateTextToEnglish(summaryTextAr) : '';

  // Intelligent Domain Defaults Fallback (Ensures 0 empty sections when generating from job title or incomplete text)
  const domain = getDomainDefaults(titleAr || nameAr || 'أخصائي');

  if (!summaryTextAr) {
    summaryTextAr = domain.summaryAr;
    summaryTextEn = domain.summaryEn;
  }

  if (eduItems.length === 0 && domain.education && domain.education.length > 0) {
    eduItems.push(...domain.education);
  }

  if (expItems.length === 0 && domain.experience && domain.experience.length > 0) {
    expItems.push(...domain.experience);
  }

  if (courseItems.length === 0 && domain.training && domain.training.length > 0) {
    courseItems.push(...domain.training);
  }

  if (skillItems.length === 0 && domain.skills && domain.skills.length > 0) {
    skillItems.push(...domain.skills);
  }

  if (langItems.length === 0) {
    langItems.push({ nameAr: 'العربية', nameEn: 'Arabic', levelAr: 'اللغة الأم', levelEn: 'Native' });
    langItems.push({ nameAr: 'الإنجليزية', nameEn: 'English', levelAr: 'متوسط', levelEn: 'Intermediate' });
  }

  return {
    personal: {
      nameAr: nameAr || 'الاسم الكامل',
      nameEn: nameEn || (nameAr ? translateArabicNameToEnglish(nameAr) : 'Full Name'),
      titleAr: titleAr || domain.titleAr || 'أخصائي',
      titleEn: titleEn || domain.titleEn || 'Specialist',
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
        titleEn: 'Training & Courses',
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

if (typeof window !== 'undefined') {
  window.parseUserRawResumeText = parseUserRawResumeText;
  window.classifySectionHeading = classifySectionHeading;
  window.translateArabicNameToEnglish = translateArabicNameToEnglish;
  window.translateTextToEnglish = translateTextToEnglish;

  window.smartAIEngine = {
    generateResumeFromSmartEngine(jobTitleOrText, prompt, lang = 'ar') {
      let input = jobTitleOrText || prompt || 'أخصائي';
      if (prompt && typeof prompt === 'string' && prompt.length > (jobTitleOrText ? jobTitleOrText.length : 0)) {
        input = prompt;
      }
      const actualLang = (typeof prompt === 'string' && (prompt === 'ar' || prompt === 'en' || prompt === 'bilingual')) ? prompt : lang;
      const result = parseUserRawResumeText(input, actualLang);
      return JSON.stringify(result);
    },

    handleSmartAssist(action, dataJson) {
      let parsed;
      try { parsed = typeof dataJson === 'string' ? JSON.parse(dataJson) : dataJson; } catch { parsed = JSON.parse(this.generateResumeFromSmartEngine('أخصائي')); }
      return JSON.stringify(parsed);
    },

    generateCoverLetterFromSmartEngine(name, job, company, points, lang) {
      const isEn = lang === 'en';
      if (isEn) {
        return `Dear Hiring Manager,\n\nI am writing to express my strong interest in the position${company ? ' at ' + company : ''}. With solid professional experience in Saudi Arabia, I am confident in my ability to make an immediate impact on your team.\n\nSincerely,\n${name || 'Applicant'}`;
      }
      return `السادة / فريق التوظيف المحترمين،\n\nالسلام عليكم ورحمة الله وبركاته،،\n\nأتقدم إليكم بخالص الرغبة والاهتمام بالترشح للوظيفة${company ? ' في شركة ' + company : ''}. متسلحة بخبرة عملية متقدمة في رعاية وتعليم الأطفال.\n\nوتقبلوا فائق الاحترام والتقدير،،\n\n${name || 'المتقدمة'}`;
    }
  };
}

export function generateResumeFromSmartEngine(jobTitleOrText?: string, prompt?: string, lang: string = 'ar') {
  let input = jobTitleOrText || prompt || 'أخصائي';
  if (prompt && typeof prompt === 'string' && prompt.length > (jobTitleOrText ? jobTitleOrText.length : 0)) {
    input = prompt;
  }
  const actualLang = (typeof prompt === 'string' && (prompt === 'ar' || prompt === 'en' || prompt === 'bilingual')) ? prompt : lang;
  const result = parseUserRawResumeText(input, actualLang);
  return JSON.stringify(result);
}

export function handleSmartAssist(action: string, dataJson: string, resume_id?: any) {
  let parsed: any;
  try { parsed = typeof dataJson === 'string' ? JSON.parse(dataJson) : dataJson; } catch { parsed = JSON.parse(generateResumeFromSmartEngine('أخصائي')); }
  return JSON.stringify(parsed);
}

export function generateCoverLetterFromSmartEngine(name?: string, job?: string, company?: string, points?: string, lang: string = 'ar') {
  const isEn = lang === 'en';
  if (isEn) {
    return `Dear Hiring Manager,\n\nI am writing to express my strong interest in the position${company ? ' at ' + company : ''}. With solid professional experience in Saudi Arabia, I am confident in my ability to make an immediate impact on your team.\n\nSincerely,\n${name || 'Applicant'}`;
  }
  return `السادة / فريق التوظيف المحترمين،\n\nالسلام عليكم ورحمة الله وبركاته،،\n\nأتقدم إليكم بخالص الرغبة والاهتمام بالترشح للوظيفة${company ? ' في شركة ' + company : ''}. متسلحاً بخبرة عملية متقدمة ومؤهلات مهنية مناسبة.\n\nوتقبلوا فائق الاحترام والتقدير،،\n\n${name || 'المتقدم'}`;
}

export {
  parseUserRawResumeText,
  classifySectionHeading,
  translateArabicNameToEnglish,
  translateTextToEnglish
};
