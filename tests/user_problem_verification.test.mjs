import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseUserRawResumeText,
  classifySectionHeading,
  buildBilingualResume,
  detectDocumentLanguages,
  splitBilingualText,
  assertCompleteBilingual,
  isBadOrPhoneticEnglish
} from '../src/aiEngine.ts';

test('Verification 1: Section synonyms detection (المؤهل التعليمي, الخبرات والتدريب, المسيرة التعليمية)', () => {
  assert.equal(classifySectionHeading('المؤهل التعليمي'), 'education');
  assert.equal(classifySectionHeading('المؤهلات التعليمية'), 'education');
  assert.equal(classifySectionHeading('المسيرة التعليمية'), 'education');
  assert.equal(classifySectionHeading('الخلفية الأكاديمية'), 'education');
  assert.equal(classifySectionHeading('الخبرات والتدريب'), 'experience');
  assert.equal(classifySectionHeading('الخبرات العملية والتدريب'), 'experience');
  assert.equal(classifySectionHeading('الخبرات الميدانية'), 'experience');
  assert.equal(classifySectionHeading('المسار المهني'), 'experience');
  assert.equal(classifySectionHeading('الشهادات والدورات'), 'training');
  assert.equal(classifySectionHeading('المهارات والكفاءات'), 'skills');
  assert.equal(classifySectionHeading('اللغات المتقنة'), 'languages');
});

test('Verification 2: Location preservation - Never overwrite user location with Riyadh', () => {
  const bahaResume = `عبدالله الغامدي
المسمى الوظيفي: مهندس شبكات
مكان الإقامة: الباحة، المملكة العربية السعودية
الجوال: 0501234567
البريد: abdullah@example.com

المؤهل التعليمي
بكالوريوس هندسة حاسب - جامعة الباحة 2023

الخبرات والتدريب
مهندس دعم فني في مستشفى الملك فهد بالباحة 2023 - 2024
• إدارة الشبكات وصيانة الخوادم.
• حل المشكلات التقنية للمستخدمين.

المهارات
إدارة الشبكات
أنظمة سيسكو
الدعم الفني`;

  const parsed = parseUserRawResumeText(bahaResume, 'ar');
  assert.equal(parsed.personal.cityAr, 'الباحة، المملكة العربية السعودية');
  assert.ok(!parsed.personal.cityAr.includes('الرياض'), 'Location should NOT be Riyadh');

  const bilingual = buildBilingualResume(bahaResume, 'gen-baha', { targetLanguage: 'bilingual' });
  assert.equal(bilingual.personal.cityAr, 'الباحة، المملكة العربية السعودية');
  assert.ok(bilingual.personal.cityEn.includes('Al-Baha'), 'English location should be Al-Baha');
  assert.ok(!bilingual.personal.cityEn.includes('Al - '), 'Zero spaced hyphen in Al-Baha');
  assert.ok(!bilingual.personal.cityEn.includes('Riyadh'), 'English location should NOT be Riyadh');

  // Verify education & experience recognition
  const eduSec = bilingual.sections.find(s => s.type === 'education');
  assert.ok(eduSec && eduSec.items.length > 0, 'Education recognized from المؤهل التعليمي');
  assert.ok(eduSec.items[0].degreeAr.includes('بكالوريوس هندسة حاسب'));

  const expSec = bilingual.sections.find(s => s.type === 'experience');
  assert.ok(expSec && expSec.items.length > 0, 'Experience recognized from الخبرات والتدريب');
  assert.ok(expSec.items[0].roleAr.includes('مهندس دعم فني'));
});

test('Verification 3: Language detection (Arabic, English, Bilingual) ignores emails/urls', () => {
  const arText = `محمد القحطاني
مهندس مدني
البريد: mohammed.civil@gmail.com
الموقع: linkedin.com/in/mohammed-civil
الهاتف: +966500000000
المدينة: أبها

الهدف المهني
مهندس مدني بخبرة في إدارة المشاريع الإنشائية والإشراف الميداني.`;

  const arDet = detectDocumentLanguages(arText);
  assert.equal(arDet.hasArabic, true);
  assert.equal(arDet.hasEnglish, false);
  assert.equal(arDet.primaryLanguage, 'ar');

  const enText = `Johnathan Taylor
Software Engineer
Email: j.taylor@techcorp.io
Phone: +1 555-0199
Location: Dubai, United Arab Emirates

Professional Summary
Senior Software Engineer with 8 years of experience building distributed backend systems.

Education
B.S. in Computer Science - Stanford University 2018

Work Experience
Lead Developer - CloudScale Inc 2020 - Present
• Designed fault-tolerant microservices.`;

  const enDet = detectDocumentLanguages(enText);
  assert.equal(enDet.hasArabic, false);
  assert.equal(enDet.hasEnglish, true);
  assert.equal(enDet.primaryLanguage, 'en');

  const biText = `أحمد خليل / Ahmed Khalil
المسمى الوظيفي: محاسب مالي / Financial Accountant
Email: ahmed@finance.com
المدينة: جدة / Jeddah

الهدف المهني / Career Objective
محاسب مالي معتمد / Certified Financial Accountant seeking to join a professional firm.`;

  const biDet = detectDocumentLanguages(biText);
  assert.equal(biDet.hasArabic, true);
  assert.equal(biDet.hasEnglish, true);
  assert.equal(biDet.isBilingual, true);
  assert.equal(biDet.primaryLanguage, 'bilingual');
});

test('Verification 4: English input generates pure English resume', () => {
  const enInput = `Ehab Developer
Full Stack Engineer
Location: Riyadh, Saudi Arabia
Email: ehab@example.com
Phone: +966501112233

Career Objective
Versatile Full Stack Engineer with expertise in TypeScript, React, and Node.js.

Education
Bachelor in Information Technology
King Saud University 2021

Experience
Frontend Developer
Tech Solutions Co. 2022 - Present
• Developed modern web applications and mobile responsive interfaces.
• Optimized Core Web Vitals and load performance.

Skills
TypeScript
React
Node.js`;

  const parsed = parseUserRawResumeText(enInput, 'en');
  assert.equal(parsed.sourceLanguage, 'en');
  assert.equal(parsed.targetLanguage, 'en');
  assert.equal(parsed.personal.nameEn, 'Ehab Developer');
  assert.equal(parsed.personal.titleEn, 'Full Stack Engineer');
  assert.equal(parsed.personal.cityEn, 'Riyadh, Saudi Arabia');

  const sumSec = parsed.sections.find(s => s.type === 'summary');
  assert.ok(sumSec && sumSec.textEn.includes('Full Stack Engineer with expertise'));

  const expSec = parsed.sections.find(s => s.type === 'experience');
  assert.ok(expSec && expSec.items.length > 0);
  assert.ok(expSec.items[0].roleEn.includes('Frontend Developer') || expSec.items[0].descEn.includes('Developed modern web applications'));
});

test('Verification 5: Bilingual input separates pairs accurately without data loss', () => {
  const biInput = `سلطان المطيري / Sultan Al-Mutairi
المسمى الوظيفي: أخصائي موارد بشرية / Human Resources Specialist
العنوان: الخبر / Khobar
البريد: sultan@hr.sa
الهاتف: 0544443322

الهدف المهني / Career Objective
أخصائي موارد بشرية طموح / Ambitious HR Specialist seeking to drive organizational excellence.

المؤهل التعليمي / Education
بكالوريوس إدارة أعمال / Bachelor of Business Administration - جامعة الملك فهد / KFUPM

الخبرات العملية / Work Experience
مسؤول توظيف / Recruitment Officer
شركة الحلول المتقدمة / Advanced Solutions Co. 2022 - 2024
• إدارة عمليات التوظيف والمقابلات الشخصية / Managed recruitment and interviews.

المهارات / Skills
إدارة الموارد البشرية / Human Resources Management
التوظيف والاستقطاب / Talent Acquisition`;

  const parsed = parseUserRawResumeText(biInput, 'bilingual');
  assert.equal(parsed.sourceLanguage, 'mixed');
  assert.equal(parsed.targetLanguage, 'bilingual');

  assert.equal(parsed.personal.nameAr, 'سلطان المطيري');
  assert.equal(parsed.personal.nameEn, 'Sultan Al-Mutairi');
  assert.equal(parsed.personal.titleAr, 'أخصائي موارد بشرية');
  assert.equal(parsed.personal.titleEn, 'Human Resources Specialist');
  assert.equal(parsed.personal.cityAr, 'الخبر');
  assert.equal(parsed.personal.cityEn, 'Khobar');

  const resume = buildBilingualResume(biInput, 'gen-sultan', { targetLanguage: 'bilingual' });
  const validation = assertCompleteBilingual(resume);
  assert.equal(validation.valid, true, 'Bilingual resume must be complete and valid');
});

test('Verification 6: Arabic input switched to Bilingual produces complete English without word drops', () => {
  const arResume = `سارة بنت فهد الدوسري
المسمى الوظيفي: أخصائية تسويق رقمي
مكان الإقامة: الرياض، المملكة العربية السعودية
الجوال: 0559988776
البريد: sara.dossary@gmail.com

الهدف المهني
أخصائية تسويق رقمي متميزة بخبرة عملية في إدارة الحملات الإعلانية وتحسين محركات البحث وصناعة المحتوى الإبداعي، أسعى للانضمام إلى فريق عمل احترافي يتيح لي استثمار مهاراتي وتحقيق أهداف المنشأة التسويقية والبيعية.

المؤهل التعليمي
بكالوريوس تسويق - جامعة الإمام محمد بن سعود الإسلامية 2022

الخبرات والتدريب
أخصائية تسويق ومحتوى - مؤسسة الأفق للدعاية والإعلان 2022 - 2024
• إدارة الحملات الإعلانية على منصات التواصل الاجتماعي.
• إعداد الخطط التسويقية وتحليل نتائج الأداء وزيادة التفاعل.

الدورات التدريبية
دورة التسويق الرقمي المتقدم
دورة إدارة الحملات الإعلانية الممولة

المهارات
التسويق الرقمي
إدارة وسائل التواصل الاجتماعي
تحليل البيانات الإعلانية
كتابة المحتوى الإبداعي

اللغات
اللغة العربية: اللغة الأم
اللغة الإنجليزية: جيد جداً`;

  // First generate in Arabic
  const arBuilt = buildBilingualResume(arResume, 'gen-sara-ar', { targetLanguage: 'ar' });
  assert.equal(arBuilt.personal.nameAr, 'سارة بنت فهد الدوسري');
  assert.equal(arBuilt.personal.cityAr, 'الرياض، المملكة العربية السعودية');

  // Then user switches to bilingual (simulate bSet('language', 'bilingual'))
  const biBuilt = buildBilingualResume(arBuilt, 'gen-sara-bi', { targetLanguage: 'bilingual' });

  // Verify English name transliteration
  assert.equal(biBuilt.personal.nameEn, 'Sarah Bint Fahad Al-Dawsari');
  assert.equal(biBuilt.personal.cityEn, 'Riyadh, Saudi Arabia');

  // Verify Objective is a full professional English text (NOT 2-word fragment!)
  const sumSec = biBuilt.sections.find(s => s.type === 'summary');
  assert.ok(sumSec && sumSec.textEn, 'English summary must not be empty');
  assert.ok(sumSec.textEn.length > 50, 'English summary must be comprehensive, not 2 words');
  assert.ok(!isBadOrPhoneticEnglish(sumSec.textEn), 'English summary must have no phonetic artifacts');

  // Verify Experience & Education
  const expSec = biBuilt.sections.find(s => s.type === 'experience');
  assert.ok(expSec && expSec.items.length > 0);
  assert.ok(expSec.items[0].descEn && expSec.items[0].descEn.length > 20);

  const validation = assertCompleteBilingual(biBuilt);
  assert.equal(validation.valid, true, 'Switched bilingual resume must pass all purity and completeness checks');
});

test('Verification 7: Khalid Al-Dawsari Full Arabic CV translated to Bilingual ATS without data loss or fragment errors', () => {
  const khalidCv = `خالد الدوسري
kkaled9990@gmail.com
0547432249
الحوطة، بني تميم، المملكة العربية السعودية

الهدف المهني
أسعى إلى الحصول على فرصة وظيفية في بيئة عمل احترافية أتمكن من خلالها من توظيف مهاراتي وقدراتي، واكتساب الخبرة العملية، والمساهمة في تحقيق أهداف جهة العمل من خلال الالتزام والانضباط وتحمل المسؤولية والعمل بروح الفريق، مع الحرص على التطوير المستمر واكتساب المهارات الجديدة.

المؤهلات العلمية
شهادة الثانوية العامة
ثانوية أجيال المعرفة الأهلية

الخبرات العملية
حارس أمن - حراسات أمنية
• مراقبة الموقع والمحافظة على الأمن والسلامة، وتنظيم الدخول والخروج وفق التعليمات.
• الإبلاغ عن الملاحظات والمخالفات الأمنية والالتزام بإجراءات الأمن والسلامة.

موظف مبيعات - متجر تجزئة
• خدمة العملاء وتنظيم المنتجات والمعروضات.
• المساعدة في متابعة المخزون والمحافظة على ترتيب موقع العمل.

مساعد إداري - منشأة تجارية
• تنظيم الملفات والبيانات والمساعدة في تنفيذ المهام اليومية.
• دعم فريق العمل والتنسيق بين المهام الإدارية.

الشهادات والدورات
• أساسيات خدمة العملاء
• مهارات استخدام الحاسب الآلي
• مبادئ الذكاء الاصطناعي

المهارات المهنية
01. التواصل الفعال
02. الالتزام والانضباط
03. المراقبة والانتباه للتفاصيل
04. تحمل المسؤولية
05. العمل ضمن فريق
06. تنظيم الوقت وإدارة المهام
07. استخدام الحاسب الآلي
08. حل المشكلات وسرعة التعلم

اللغات
العربية: اللغة الأم
الإنجليزية: متوسط`;

  const parsed = parseUserRawResumeText(khalidCv, 'ar');
  const biResume = buildBilingualResume(parsed, 'gen-khalid-verify', { targetLanguage: 'bilingual' });

  // 1. Name & Location
  assert.equal(biResume.personal.nameAr, 'خالد الدوسري');
  assert.ok(biResume.personal.nameEn.includes('Al-Dosari') || biResume.personal.nameEn.includes('Al-Dawsari'));
  assert.ok(biResume.personal.cityEn.includes('Al-Houta') || biResume.personal.cityEn.includes('Al-Hawtah'));
  assert.ok(!biResume.personal.cityEn.includes('Riyadh'));

  // 2. Summary
  const sum = biResume.sections.find(s => s.type === 'summary');
  assert.ok(sum && sum.textEn, 'Summary textEn must exist');
  assert.ok(!sum.textEn.includes('Work Work Experience'), 'Summary must NOT contain fragment errors');
  assert.ok(sum.textEn.length > 80, 'Summary must be a full professional paragraph');

  // 3. Education
  const edu = biResume.sections.find(s => s.type === 'education');
  assert.equal(edu.items.length, 1, 'Education should have exactly 1 item');
  assert.ok(edu.items[0].degreeEn.includes('Secondary') || edu.items[0].degreeEn.includes('High School'));
  assert.ok(edu.items[0].schoolEn.includes('Ajyal Al-Maarifa') || edu.items[0].schoolEn.includes('Ajyal Al-Ma\'refah'));

  // 4. Experience
  const exp = biResume.sections.find(s => s.type === 'experience');
  assert.equal(exp.items.length, 3, 'Must have 3 experience items');
  assert.equal(exp.items[0].roleEn, 'Security Guard');
  assert.equal(exp.items[0].orgEn, 'Security Services');
  assert.ok(exp.items[0].descEn.includes('security and safety'));

  assert.ok(exp.items[1].roleEn === 'Sales Assistant' || exp.items[1].roleEn === 'Sales Associate');
  assert.equal(exp.items[1].orgEn, 'Retail Store');
  assert.ok(exp.items[1].descEn.includes('customers and organized products') || exp.items[1].descEn.includes('customer service'));

  assert.equal(exp.items[2].roleEn, 'Administrative Assistant');
  assert.ok(exp.items[2].orgEn === 'Business Establishment' || exp.items[2].orgEn === 'Commercial Enterprise');
  assert.ok(exp.items[2].descEn.includes('Organized files and data'));

  // 5. Courses
  const crs = biResume.sections.find(s => s.type === 'training' || s.type === 'courses');
  assert.equal(crs.items.length, 3, 'Must have 3 course items');
  assert.equal(crs.items[0].nameEn, 'Customer Service Fundamentals');
  assert.ok(crs.items[2].nameEn === 'Introduction to Artificial Intelligence' || crs.items[2].nameEn === 'Principles of Artificial Intelligence (AI)');

  // 6. Skills
  const skl = biResume.sections.find(s => s.type === 'skills');
  assert.equal(skl.items.length, 8, 'Must have 8 skills items');
  assert.equal(skl.items[0].nameEn, 'Effective Communication');
  assert.equal(skl.items[1].nameEn, 'Commitment and Discipline');
  assert.equal(skl.items[2].nameEn, 'Observation and Attention to Detail');
  assert.equal(skl.items[3].nameEn, 'Responsibility');
  assert.equal(skl.items[4].nameEn, 'Teamwork');
  assert.ok(skl.items[5].nameEn.includes('Time Management'));
  assert.equal(skl.items[6].nameEn, 'Computer Skills');
  assert.ok(skl.items[7].nameEn.includes('Problem Solving'));

  const val = assertCompleteBilingual(biResume);
  assert.equal(val.valid, true, 'Khalid resume must be 100% valid bilingual resume');
});
