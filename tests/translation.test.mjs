import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {
  generateResumeFromSmartEngine,
  translateResume,
  buildBilingualResume,
  assertCompleteBilingual,
  cleanGeneratedText,
  translateArabicNameToEnglish,
  translateTextToEnglish
} from '../src/aiEngine.ts';

// Load templates.js into global test context
const templatesCode = fs.readFileSync(path.resolve('public/static/templates.js'), 'utf-8');
const testContext = {
  window: globalThis,
  global: globalThis,
  globalThis: globalThis,
  console,
  translateArabicNameToEnglish,
  translateTextToEnglish,
  buildBilingualResume,
  cleanGeneratedText
};
vm.createContext(testContext);
vm.runInContext(templatesCode, testContext);

const renderTemplate = testContext.renderTemplate || testContext.window.renderTemplate || globalThis.renderTemplate;
const TEMPLATE_DEFS = testContext.TEMPLATE_DEFS || testContext.window.TEMPLATE_DEFS || globalThis.TEMPLATE_DEFS;

const MANDATORY_USER_ARABIC_CV = `# عبير سعود الحربي

**البريد الإلكتروني:** omwasam5578@gmail.com  
**رقم الهاتف:** 0533985227  
**المنطقة:** القصيم، المملكة العربية السعودية

## الهدف المهني
أسعى للحصول على فرصة وظيفية أتمكن من خلالها من تطوير مهاراتي العملية واكتساب الخبرة المهنية، والمساهمة بفاعلية في تحقيق أهداف جهة العمل من خلال الالتزام، وسرعة التعلم، وحسن التعامل، وتحمل المسؤولية.

## التعليم
**الثانوية العامة**  
مجمع الصليبي التعليمي – المملكة العربية السعودية

## الخبرات العملية
**مساعدة إدارية**

- المساعدة في تنظيم الملفات والمهام اليومية.
- التعامل مع المراجعين وتقديم الدعم الإداري الأساسي.

**خدمة عملاء**

- استقبال العملاء والرد على الاستفسارات.
- تقديم خدمة مهنية والمساعدة في تلبية احتياجات العملاء.

## الدورات التدريبية

- دورة أساسيات الحاسب الآلي.
- دورة خدمة العملاء.
- دورة مهارات الاتصال الإداري.

## المهارات

- استخدام الحاسب الآلي.
- خدمة العملاء.
- مهارات التواصل الفعال.
- التنظيم وإدارة الوقت.
- العمل ضمن فريق.
- سرعة التعلم.
- تحمل المسؤولية.
- الالتزام والانضباط في العمل.

## اللغات

- **العربية:** اللغة الأم.
- **الإنجليزية:** مبتدئ.`;

test('Regression Test 1: Arabic-only generation twice in succession', () => {
  const run1 = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-ar-1', { targetLanguage: 'ar' });
  const run2 = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-ar-2', { targetLanguage: 'ar' });

  assert.equal(run1.personal.nameAr, 'عبير سعود الحربي');
  assert.equal(run2.personal.nameAr, 'عبير سعود الحربي');
  assert.equal(run1.sections.length, run2.sections.length);

  // Assert Arabic fields are populated
  assert.ok(run2.personal.nameAr.includes('عبير'));
  assert.ok(run2.personal.cityAr.includes('القصيم'));
});

test('Regression Test 2: English generation from Arabic input twice in succession', () => {
  const run1 = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-en-1', { targetLanguage: 'en' });
  const run2 = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-en-2', { targetLanguage: 'en' });

  // Assert 100% semantic English
  assert.equal(run1.personal.nameEn, 'Abeer Saud Al-Harbi');
  assert.equal(run2.personal.nameEn, 'Abeer Saud Al-Harbi');
  assert.ok(run2.personal.cityEn.includes('Al-Qassim'));
  assert.ok(!run2.personal.cityEn.includes('Al - qsym'));

  const validation = assertCompleteBilingual(run2);
  assert.equal(validation.valid, true, `Validation failed: ${validation.errors.join('; ')}`);
});

test('Regression Test 3: Bilingual generation twice in succession', () => {
  const run1 = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-bi-1', { targetLanguage: 'bilingual' });
  const run2 = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-bi-2', { targetLanguage: 'bilingual' });

  assert.equal(run2.personal.nameAr, 'عبير سعود الحربي');
  assert.equal(run2.personal.nameEn, 'Abeer Saud Al-Harbi');
  assert.equal(run1.sections.length, run2.sections.length);

  // Check that every section has both Ar and En
  run2.sections.forEach((sec) => {
    assert.ok(sec.titleAr && sec.titleEn, `Section ${sec.type} has both titles`);
    (sec.items || []).forEach((it) => {
      if (sec.type === 'education') {
        assert.ok(it.degreeAr && it.degreeEn, 'Edu item has both Ar and En');
      } else if (sec.type === 'experience') {
        assert.ok(it.roleAr && it.roleEn, 'Exp item has both Ar and En');
      }
    });
  });

  const val = assertCompleteBilingual(run2);
  assert.equal(val.valid, true, `Bilingual validation errors: ${val.errors.join('; ')}`);
});

test('Regression Test 4: Switching templates after bilingual generation', () => {
  const resume = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-bi-switch', { targetLanguage: 'bilingual' });
  const templatesToTest = ['ats_merged_bilingual', 'bilingual_2col', 'ats1', 'modern', 'formal_pro', 'canva_sage_banner'];

  templatesToTest.forEach((tplId) => {
    const html = renderTemplate(tplId, resume, {}, 'bilingual');
    assert.ok(html && html.length > 200, `Template ${tplId} rendered valid HTML`);
    assert.ok(!html.includes('undefined'), `Template ${tplId} contains no undefined values`);
    assert.ok(!html.includes('NaN'), `Template ${tplId} contains no NaN values`);
  });
});

test('Regression Test 5: Switching language: ar -> bilingual -> en -> ar', () => {
  let current = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-lang-1', { targetLanguage: 'ar' });
  assert.equal(current.targetLanguage, 'ar');

  current = buildBilingualResume(current, 'gen-lang-2', { targetLanguage: 'bilingual' });
  assert.equal(current.targetLanguage, 'bilingual');
  assert.equal(current.personal.nameAr, 'عبير سعود الحربي');
  assert.equal(current.personal.nameEn, 'Abeer Saud Al-Harbi');

  current = buildBilingualResume(current, 'gen-lang-3', { targetLanguage: 'en' });
  assert.equal(current.targetLanguage, 'en');

  current = buildBilingualResume(current, 'gen-lang-4', { targetLanguage: 'ar' });
  assert.equal(current.targetLanguage, 'ar');
  assert.equal(current.personal.nameAr, 'عبير سعود الحربي');
});

test('Regression Test 6: Full Arabic markdown input', () => {
  const result = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-md', { targetLanguage: 'bilingual' });
  assert.equal(result.personal.nameAr, 'عبير سعود الحربي');
  assert.equal(result.personal.email, 'omwasam5578@gmail.com');
  assert.equal(result.personal.phone, '0533985227');

  const expSec = result.sections.find(s => s.type === 'experience');
  assert.ok(expSec && expSec.items.length === 2);
});

test('Regression Test 7: Plain Arabic text input without markdown headings', () => {
  const plainText = `عبير سعود الحربي
0533985227
omwasam5578@gmail.com
القصيم
الهدف المهني
أسعى للحصول على فرصة وظيفية لتطوير مهاراتي
التعليم
الثانوية العامة مجمع الصليبي التعليمي
الخبرات
مساعدة إدارية مجمع الصليبي
المساعدة في تنظيم الملفات
المهارات
الحاسب الآلي
خدمة العملاء
اللغات
العربية: ممتاز`;

  const result = buildBilingualResume(plainText, 'gen-plain', { targetLanguage: 'bilingual' });
  assert.equal(result.personal.nameAr, 'عبير سعود الحربي');
  assert.equal(result.personal.nameEn, 'Abeer Saud Al-Harbi');
  assert.equal(result.personal.phone, '0533985227');
  assert.equal(result.personal.email, 'omwasam5578@gmail.com');
});

test('Regression Test 8: Mixed Arabic and English input', () => {
  const mixed = `Name: عبير سعود الحربي
Email: omwasam5578@gmail.com
Phone: 0533985227
Job Title: Administrative Assistant
Education: الثانوية العامة
Experience: Customer Service Representative at Saudi Company
Skills: Computer Applications Proficiency, التواصل الفعال`;

  const result = buildBilingualResume(mixed, 'gen-mixed', { targetLanguage: 'bilingual' });
  assert.equal(result.personal.nameAr, 'عبير سعود الحربي');
  assert.equal(result.personal.nameEn, 'Abeer Saud Al-Harbi');
  assert.equal(result.personal.email, 'omwasam5578@gmail.com');
});

test('Regression Test 9: Full resume with education, experience, courses, skills, and languages', () => {
  const result = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-all-sec', { targetLanguage: 'bilingual' });
  const types = result.sections.map(s => s.type);

  assert.ok(types.includes('summary'), 'Has summary');
  assert.ok(types.includes('education'), 'Has education');
  assert.ok(types.includes('experience'), 'Has experience');
  assert.ok(types.includes('training'), 'Has training/courses');
  assert.ok(types.includes('skills'), 'Has skills');
  assert.ok(types.includes('languages'), 'Has languages');
});

test('Regression Test 10: Resume with photo, email, phone, location, website', () => {
  const inputObj = {
    personal: {
      nameAr: 'عبير سعود الحربي',
      titleAr: 'مساعدة إدارية',
      email: 'omwasam5578@gmail.com',
      phone: '0533985227',
      cityAr: 'القصيم',
      website: 'https://example.com',
      linkedin: 'https://linkedin.com/in/example',
      photo: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      signature: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    },
    sections: [
      { id: 's1', type: 'summary', titleAr: 'الهدف المهني', textAr: 'أسعى للحصول على فرصة وظيفية', visible: true }
    ]
  };

  const result = buildBilingualResume(inputObj, 'gen-assets', { targetLanguage: 'bilingual' });
  assert.equal(result.personal.email, 'omwasam5578@gmail.com');
  assert.equal(result.personal.phone, '0533985227');
  assert.equal(result.personal.website, 'https://example.com');
  assert.equal(result.personal.photo, inputObj.personal.photo);
  assert.equal(result.personal.signature, inputObj.personal.signature);
});

test('Regression Test 11: Resume with empty optional sections', () => {
  const emptySectionsCV = {
    personal: { nameAr: 'سعود فهد', titleAr: 'محاسب', email: 'saud@example.com', phone: '0500000000', cityAr: 'الرياض' },
    sections: [
      { id: 's1', type: 'summary', titleAr: 'الملخص', textAr: 'محاسب عام ذو خبرة', visible: true },
      { id: 's2', type: 'education', titleAr: 'التعليم', items: [], visible: true },
      { id: 's3', type: 'experience', titleAr: 'الخبرات', items: [], visible: true },
      { id: 's4', type: 'skills', titleAr: 'المهارات', items: [{ nameAr: 'المحاسبة المالية' }], visible: true }
    ]
  };

  const result = buildBilingualResume(emptySectionsCV, 'gen-empty-sec', { targetLanguage: 'bilingual' });
  const html = renderTemplate('ats_merged_bilingual', result, {}, 'bilingual');
  assert.ok(html && !html.includes('undefined'));
});

test('Regression Test 12: Long resume without truncation', () => {
  const longItems = Array.from({ length: 15 }, (_, i) => ({
    nameAr: `مهارة رقم ${i + 1}`,
    nameEn: `Skill Number ${i + 1}`
  }));

  const longCV = {
    personal: { nameAr: 'أحمد علي', titleAr: 'مهندس برمجيات', email: 'ahmed@test.com', phone: '0555555555', cityAr: 'جدة' },
    sections: [
      { id: 's1', type: 'skills', titleAr: 'المهارات', items: longItems, visible: true }
    ]
  };

  const result = buildBilingualResume(longCV, 'gen-long', { targetLanguage: 'bilingual' });
  const skills = result.sections.find(s => s.type === 'skills');
  assert.equal(skills.items.length, 15, 'All 15 skills preserved');
});

test('Regression Test 13: All 16 templates verification', () => {
  const result = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-all-tpls', { targetLanguage: 'bilingual' });
  const templateKeys = Object.keys(TEMPLATE_DEFS);
  assert.ok(templateKeys.length >= 16, `Found ${templateKeys.length} templates`);

  templateKeys.forEach((key) => {
    const htmlAr = renderTemplate(key, result, {}, 'ar');
    const htmlEn = renderTemplate(key, result, {}, 'en');
    const htmlBi = renderTemplate(key, result, {}, 'bilingual');

    assert.ok(htmlAr && htmlAr.length > 100, `Template ${key} (ar) rendered successfully`);
    assert.ok(htmlEn && htmlEn.length > 100, `Template ${key} (en) rendered successfully`);
    assert.ok(htmlBi && htmlBi.length > 100, `Template ${key} (bilingual) rendered successfully`);
  });
});

test('Regression Test 14: Purity check (Arabic template shows Arabic only, English shows English only)', () => {
  const resume = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-purity', { targetLanguage: 'bilingual' });

  // In ats_merged_bilingual:
  const htmlMerged = renderTemplate('ats_merged_bilingual', resume, {}, 'bilingual');

  const allEnCols = Array.from(htmlMerged.matchAll(/class="cv-merged-col-en"[^>]*>([\s\S]*?)<\/div>\s*<div class="cv-merged-divider-col"/g)).map(m => m[1]).join(' ');
  const allArCols = Array.from(htmlMerged.matchAll(/class="cv-merged-col-ar"[^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/g)).map(m => m[1]).join(' ');

  // English side verification
  assert.ok(allEnCols.includes('Administrative Assistant'), 'English column contains Administrative Assistant');
  assert.ok(allEnCols.includes('High School Diploma') || allEnCols.includes('General Secondary School Certificate'), 'English column contains High School Diploma');
  assert.ok(!allEnCols.includes('مساعدة إدارية'), 'English column does NOT have Arabic role');
  assert.ok(!allEnCols.includes('الثانوية العامة'), 'English column does NOT have Arabic degree');

  // Arabic side verification
  assert.ok(allArCols.includes('مساعدة إدارية'), 'Arabic column contains Arabic role');
  assert.ok(allArCols.includes('الثانوية العامة'), 'Arabic column contains Arabic degree');
  assert.ok(!allArCols.includes('Administrative Assistant'), 'Arabic column does NOT have English role');
  assert.ok(!allArCols.includes('General Secondary School Certificate'), 'Arabic column does NOT have English degree');
});

test('Regression Test 15: No "Al - ", transliteration words, empty items, or markdown slashes', () => {
  const resume = buildBilingualResume(MANDATORY_USER_ARABIC_CV, 'gen-clean', { targetLanguage: 'en' });
  const html = renderTemplate('ats1', resume, {}, 'en');

  // Verify zero broken phonetic patterns
  assert.ok(!html.includes('Al - '), 'Zero Al - with space hyphen');
  assert.ok(!html.includes('Asay Lhwl'), 'Zero Asay Lhwl');
  assert.ok(!html.includes('Mjm Al - slyby'), 'Zero Mjm Al - slyby');
  assert.ok(!html.includes('General Secondary Certificate\\'), 'Zero markdown escape slashes');

  // CleanGeneratedText tests
  assert.equal(cleanGeneratedText('General Secondary Certificate\\'), 'General Secondary Certificate');
  assert.equal(cleanGeneratedText('• Administrative Assistant'), 'Administrative Assistant');
  assert.equal(cleanGeneratedText('Education.'), 'Education.');
});

test('Regression Test 16: Abdulmajid CV Semantic Translation and Multi-Field Parsing', () => {
  const abdulmajidCV = `عبدالمجيد مفرح قرادي جازان، المملكة العربية السعودية 📞 0535794114 ✉️ wzzgsyy1584@gmail.com
الهدف المهني
خريج ثانوية عامة طموح وأسعى إلى الحصول على فرصة وظيفية تمكنني من تطوير مهاراتي العملية والإدارية، والاستفادة من مهارات الحاسب الآلي وخدمة العملاء والاتصال الإداري، مع الالتزام بالعمل وتحمل المسؤولية والمساهمة بفاعلية في تحقيق أهداف جهة العمل.
التعليم
شهادة الثانوية العامة مجمع منجد التعليمي بنين – جازان 1445هـ
الخبرات العملية
مساعد إداري – تدريب تطبيقي 2024
تنظيم الملفات وإدخال البيانات ومتابعة الأعمال المكتبية.
دعم الموظفين في تنفيذ المهام اليومية والالتزام بالإجراءات.
ممثل خدمة عملاء – خبرة عملية 2024
استقبال العملاء والرد على الاستفسارات بطريقة مهنية.
معالجة الطلبات والمساعدة في حل المشكلات وتحسين تجربة العملاء.
الدورات التدريبية
دورة مهارات الحاسب الآلي
دورة خدمة العملاء
دورة مهارات الاتصال الإداري
المهارات
استخدام الحاسب الآلي وتطبيقاته
خدمة العملاء والتعامل مع المستفيدين
مهارات الاتصال والتواصل
تنظيم الملفات والبيانات
العمل ضمن فريق
إدارة الوقت وترتيب الأولويات
تحمل المسؤولية والانضباط
سرعة التعلم والتكيف مع بيئة العمل
اللغات
العربية: اللغة الأم الإنجليزية: متوسط`;

  const resume = buildBilingualResume(abdulmajidCV, 'gen-abdulmajid', { targetLanguage: 'bilingual' });

  assert.equal(resume.personal.nameAr, 'عبدالمجيد مفرح قرادي');
  assert.equal(resume.personal.nameEn, 'Abdulmajid Mufarah Qaradi');
  assert.equal(resume.personal.email, 'wzzgsyy1584@gmail.com');
  assert.equal(resume.personal.phone, '0535794114');
  assert.ok(resume.personal.cityEn.includes('Jazan'));

  const sumSec = resume.sections.find(s => s.type === 'summary');
  assert.ok(sumSec && sumSec.textEn.includes('Motivated high school graduate seeking an entry-level opportunity'));
  assert.ok(!sumSec.textEn.includes('Aamt') && !sumSec.textEn.includes('Wasay') && !sumSec.textEn.includes('Tmwh'));

  const eduSec = resume.sections.find(s => s.type === 'education');
  assert.ok(eduSec && eduSec.items[0].degreeEn.includes('General Secondary School Certificate') || eduSec.items[0].degreeEn.includes('High School'));
  assert.ok(eduSec.items[0].schoolEn.includes('Manjad Educational Complex for Boys – Jazan'));

  const expSec = resume.sections.find(s => s.type === 'experience');
  assert.equal(expSec.items.length, 2);
  assert.equal(expSec.items[0].roleEn, 'Administrative Assistant');
  assert.ok(expSec.items[0].descEn.includes('Organized files, entered data, and supported office tasks.'));
  assert.equal(expSec.items[1].roleEn, 'Customer Service Representative');
  assert.ok(expSec.items[1].descEn.includes('Assisted customers and responded to inquiries professionally.'));

  const langSec = resume.sections.find(s => s.type === 'languages');
  assert.equal(langSec.items.length, 2);
  assert.equal(langSec.items[0].nameEn, 'Arabic');
  assert.equal(langSec.items[0].levelEn, 'Native');
  assert.equal(langSec.items[1].nameEn, 'English');
  assert.equal(langSec.items[1].levelEn, 'Intermediate');

  const validation = assertCompleteBilingual(resume);
  assert.equal(validation.valid, true, `Validation failed: ${validation.errors.join('; ')}`);
});

test('Regression Test 17: Tariq Saud Al-Mutairi Automotive CV Semantic Translation, Optional Title, GPA & Multi-Experience Parsing', () => {
  const tariqCV = `طارق سعود المطيري

البريد الإلكتروني: ta707096@gmail.com
رقم الهاتف: 0532863099
الموقع: الرياض، المملكة العربية السعودية

الهدف المهني
أسعى إلى الحصول على فرصة وظيفية في بيئة مهنية تمكنني من توظيف معرفتي في مجال ميكانيكا السيارات والمحركات والمركبات، وتطوير مهاراتي الفنية والعملية، والمساهمة بفعالية في تحقيق أهداف جهة العمل من خلال الالتزام والجودة وسرعة التعلم.

التعليم
دبلوم فني ميكانيكا سيارات – تخصص محركات ومركبات
المعدل: جيد جدًا

الخبرات العملية
فني ميكانيكا سيارات – متدرب
المساعدة في فحص وصيانة محركات ومكونات المركبات.
تطبيق إجراءات السلامة واستخدام الأدوات والمعدات الفنية بشكل صحيح.

مساعد فني صيانة سيارات
المساعدة في تشخيص الأعطال وتنفيذ أعمال الصيانة الأساسية للمركبات.
فحص مكونات السيارات والمساهمة في الحفاظ على جاهزيتها التشغيلية.

الدورات التدريبية
مهارات استخدام الحاسب الآلي في الأعمال المكتبية.
برنامج اللغة الإنجليزية المكثف (المستوى A2) – المؤسسة العامة للتدريب التقني والمهني (TVTC).

المهارات
صيانة وفحص المركبات.
أساسيات تشخيص أعطال السيارات.
معرفة محركات ومكونات المركبات.
استخدام الأدوات والمعدات الميكانيكية.
الالتزام بإجراءات السلامة المهنية.
استخدام الحاسب الآلي وتطبيقات الأعمال المكتبية.
العمل ضمن فريق.
سرعة التعلم وحل المشكلات.

اللغات
العربية: اللغة الأم.
الإنجليزية: متوسط.`;

  const resume = buildBilingualResume(tariqCV, 'gen-tariq', { targetLanguage: 'bilingual' });

  // 1. Personal details & strictly optional job title (not hallucinated or guessed)
  assert.equal(resume.personal.nameAr, 'طارق سعود المطيري');
  assert.equal(resume.personal.nameEn, 'Tariq Saud Al-Mutairi');
  assert.equal(resume.personal.titleAr, '');
  assert.equal(resume.personal.titleEn, '');
  assert.equal(resume.personal.email, 'ta707096@gmail.com');
  assert.equal(resume.personal.phone, '0532863099');
  assert.ok(resume.personal.cityEn.includes('Riyadh'));

  // 2. Summary (Semantic translation, no phonetic transliteration)
  const sumSec = resume.sections.find(s => s.type === 'summary');
  assert.ok(sumSec && sumSec.textEn.includes('Seeking a career opportunity in a professional environment that enables me to utilize my knowledge in automotive mechanics'));

  // 3. Education (Single item with specialization preserved and GPA attached)
  const eduSec = resume.sections.find(s => s.type === 'education');
  assert.equal(eduSec.items.length, 1);
  assert.equal(eduSec.items[0].degreeAr, 'دبلوم فني ميكانيكا سيارات – تخصص محركات ومركبات');
  assert.equal(eduSec.items[0].degreeEn, 'Technical Diploma in Automotive Mechanics – Engines and Vehicles');
  assert.equal(eduSec.items[0].gpa, 'جيد جدًا');
  assert.equal(eduSec.items[0].gpaEn, 'Very Good');

  // 4. Experience (2 distinct items, not lumped)
  const expSec = resume.sections.find(s => s.type === 'experience');
  assert.equal(expSec.titleEn, 'Work Experience');
  assert.equal(expSec.items.length, 2);
  assert.equal(expSec.items[0].roleEn, 'Automotive Mechanic');
  assert.equal(expSec.items[0].orgEn, 'Trainee');
  assert.ok(expSec.items[0].descEn.includes('Assisted in inspecting and maintaining vehicle engines and components.'));
  assert.ok(expSec.items[0].descEn.includes('Applied safety procedures and properly used technical tools and equipment.'));

  assert.equal(expSec.items[1].roleEn, 'Automotive Maintenance Technician Assistant');
  assert.ok(expSec.items[1].descEn.includes('Assisted in troubleshooting faults and performing basic vehicle maintenance.'));
  assert.ok(expSec.items[1].descEn.includes('Inspected vehicle components and contributed to maintaining operational readiness.'));

  // 5. Training (TVTC translation)
  const trainSec = resume.sections.find(s => s.type === 'training');
  assert.equal(trainSec.items.length, 2);
  assert.ok(trainSec.items[1].nameEn.includes('Technical and Vocational Training Corporation (TVTC)'));

  // 6. Skills (8 distinct items)
  const skillSec = resume.sections.find(s => s.type === 'skills');
  assert.equal(skillSec.items.length, 8);
  assert.equal(skillSec.items[0].nameEn, 'Vehicle Inspection and Maintenance');
  assert.equal(skillSec.items[1].nameEn, 'Automotive Troubleshooting Fundamentals');

  // 7. Validation
  const val = assertCompleteBilingual(resume);
  assert.equal(val.valid, true, `Validation failed: ${val.errors.join('; ')}`);

  // 8. Template Render Verification (English mode displays Work Experience and Very Good, no Arabic in English output)
  const enRenderHtml = renderTemplate('ats1', resume, {}, 'en');
  assert.ok(enRenderHtml.includes('Work Experience'), 'Rendered English template must contain Work Experience heading');
  assert.ok(!enRenderHtml.includes('>Practical<'), 'Rendered English template must not use Practical as heading');
  assert.ok(enRenderHtml.includes('Very Good'), 'Rendered English template must contain Very Good GPA');
  assert.ok(!enRenderHtml.includes('جيد جد'), 'Rendered English template must not contain Arabic GPA');
});
