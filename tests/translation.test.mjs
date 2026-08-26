import test from 'node:test';
import assert from 'node:assert/strict';
import { generateResumeFromSmartEngine, translateResume, validateEnglishResume } from '../src/aiEngine.ts';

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

test('Mandatory Verification 1: Abeer Saud Al-Harbi English Resume Translation Quality', () => {
  const jsonStr = generateResumeFromSmartEngine(MANDATORY_USER_ARABIC_CV, 'en');
  const result = JSON.parse(jsonStr);

  // 1. Name Check
  assert.equal(result.personal.nameAr, 'عبير سعود الحربي', 'Arabic name preserved');
  assert.equal(result.personal.nameEn, 'Abeer Saud Al-Harbi', 'Personal name properly transliterated without distortion');

  // 2. Location Check
  assert.ok(result.personal.cityEn.includes('Al-Qassim'), 'Location contains Al-Qassim');
  assert.ok(result.personal.cityEn.includes('Saudi Arabia'), 'Location contains Saudi Arabia');
  assert.ok(!result.personal.cityEn.includes('Al - qsym'), 'No broken transliteration in city');

  // 3. Email and Phone Preservation
  assert.equal(result.personal.email, 'omwasam5578@gmail.com', 'Email must be preserved exactly');
  assert.equal(result.personal.phone, '0533985227', 'Phone must be preserved exactly');

  // 4. Career Objective Check
  const summarySec = result.sections.find(s => s.type === 'summary');
  assert.ok(summarySec, 'Summary section exists');
  assert.equal(summarySec.titleEn, 'Career Objective', 'Title translated to Career Objective');
  assert.ok(
    summarySec.textEn.toLowerCase().includes('seeking') &&
    summarySec.textEn.toLowerCase().includes('skills') &&
    summarySec.textEn.toLowerCase().includes('professional experience'),
    'Career objective translated to natural English sentence'
  );
  assert.ok(!summarySec.textEn.includes('Asay') && !summarySec.textEn.includes('Lhwl') && !summarySec.textEn.includes('Wzyfyt'), 'No romanized arabic in career objective');

  // 5. Education Check
  const eduSec = result.sections.find(s => s.type === 'education');
  assert.ok(eduSec && eduSec.items.length === 1, 'Education has 1 consolidated degree + school entry');
  assert.equal(eduSec.items[0].degreeEn, 'General Secondary School Certificate', 'Degree correctly translated');
  assert.equal(eduSec.items[0].schoolEn, 'Al-Sulaibi Educational Complex – Saudi Arabia', 'School translated properly');
  assert.ok(!eduSec.items[0].schoolEn.includes('Mjm') && !eduSec.items[0].schoolEn.includes('Al - slyby'), 'No romanized institution name');

  // 6. Experience Roles and Bullets Check
  const expSec = result.sections.find(s => s.type === 'experience');
  assert.ok(expSec && expSec.items.length === 2, 'Two work experience roles parsed');

  // Role 1: Administrative Assistant
  assert.equal(expSec.items[0].roleEn, 'Administrative Assistant', 'Role 1 translated to Administrative Assistant');
  assert.ok(expSec.items[0].descEn.includes('Assisted with organizing files and daily administrative tasks'), 'Bullet 1 translated');
  assert.ok(expSec.items[0].descEn.includes('Supported visitors and provided basic administrative assistance'), 'Bullet 2 translated');
  assert.ok(!expSec.items[0].descEn.includes('Al - msaadt') && !expSec.items[0].descEn.includes('Tnzym'), 'No romanized bullets');

  // Role 2: Customer Service Representative
  assert.ok(
    expSec.items[1].roleEn === 'Customer Service Representative' || expSec.items[1].roleEn === 'Customer Service',
    'Role 2 translated to Customer Service Representative'
  );
  assert.ok(expSec.items[1].descEn.includes('Assisted customers and responded to inquiries'), 'Bullet 3 translated');
  assert.ok(expSec.items[1].descEn.includes('Provided professional service and supported customer needs'), 'Bullet 4 translated');
  assert.ok(!expSec.items[1].descEn.includes('Astqbal') && !expSec.items[1].descEn.includes('Amla'), 'No romanized customer service bullets');

  // 7. Training Courses Check
  const trainingSec = result.sections.find(s => s.type === 'training');
  assert.ok(trainingSec && trainingSec.items.length === 3, 'Three training courses');
  assert.equal(trainingSec.items[0].nameEn, 'Computer Basics Course', 'Course 1 translated');
  assert.equal(trainingSec.items[1].nameEn, 'Customer Service Course', 'Course 2 translated');
  assert.equal(trainingSec.items[2].nameEn, 'Administrative Communication Skills Course', 'Course 3 translated');
  assert.ok(!trainingSec.items[0].nameEn.includes('Dwrt'), 'No Dwrt transliteration');

  // 8. Skills Check
  const skillsSec = result.sections.find(s => s.type === 'skills');
  assert.ok(skillsSec && skillsSec.items.length === 8, 'Eight skills extracted');
  const skillNamesEn = skillsSec.items.map(i => i.nameEn);

  assert.ok(skillNamesEn.includes('Computer Skills'), 'Includes Computer Skills');
  assert.ok(skillNamesEn.includes('Customer Service'), 'Includes Customer Service');
  assert.ok(skillNamesEn.includes('Effective Communication'), 'Includes Effective Communication');
  assert.ok(skillNamesEn.includes('Organization and Time Management'), 'Includes Organization and Time Management');
  assert.ok(skillNamesEn.includes('Teamwork'), 'Includes Teamwork');
  assert.ok(skillNamesEn.includes('Fast Learning'), 'Includes Fast Learning');
  assert.ok(skillNamesEn.includes('Responsibility'), 'Includes Responsibility');
  assert.ok(skillNamesEn.includes('Commitment and Work Discipline'), 'Includes Commitment and Work Discipline');

  for (const sk of skillNamesEn) {
    assert.ok(!/[\u0600-\u06FF]/.test(sk), `Skill "${sk}" has no Arabic`);
    assert.ok(!sk.includes('Al - '), `Skill "${sk}" has no Al - artifact`);
    assert.ok(!sk.includes('Astkhdam'), `Skill "${sk}" has no Astkhdam artifact`);
  }

  // 9. Languages Check
  const langSec = result.sections.find(s => s.type === 'languages');
  assert.ok(langSec && langSec.items.length === 2, 'Two languages');
  assert.equal(langSec.items[0].nameEn, 'Arabic');
  assert.equal(langSec.items[0].levelEn, 'Native');
  assert.equal(langSec.items[1].nameEn, 'English');
  assert.equal(langSec.items[1].levelEn, 'Beginner');

  // 10. Validator Pass
  const validation = validateEnglishResume(result);
  assert.ok(validation.valid, `Validation must pass with zero errors: ${validation.errors.join(', ')}`);
});

test('Mandatory Verification 2: Object-based translateResume pipeline preserves data & validates', () => {
  const parsed = JSON.parse(generateResumeFromSmartEngine(MANDATORY_USER_ARABIC_CV, 'ar'));
  const translated = translateResume(parsed, { sourceLanguage: 'ar', targetLanguage: 'en' });

  assert.equal(translated.personal.nameEn, 'Abeer Saud Al-Harbi');
  assert.equal(translated.personal.email, 'omwasam5578@gmail.com');
  assert.equal(translated.personal.phone, '0533985227');

  const validation = validateEnglishResume(translated);
  assert.ok(validation.valid, 'translateResume produces clean valid English resume');
});

test('Mandatory Verification 3: HTML Template rendering in English mode produces clean vector text', async () => {
  const fs = await import('node:fs');
  const vm = await import('node:vm');

  const aiEngineCode = fs.readFileSync('public/static/aiEngine.js', 'utf8');
  const templatesCode = fs.readFileSync('public/static/templates.js', 'utf8');

  const sandbox = {
    window: {},
    console: console,
    bEsc: s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    bGetSecTitle: (sec, lang) => (lang === 'en' ? (sec.titleEn || sec.titleAr || sec.title) : (sec.titleAr || sec.titleEn || sec.title)),
    bGetField: (obj, f, lang) => (lang === 'en' ? (obj[f + 'En'] || obj[f + 'Ar'] || obj[f] || '') : (obj[f + 'Ar'] || obj[f + 'En'] || obj[f] || ''))
  };
  sandbox.window = sandbox;

  vm.createContext(sandbox);
  vm.runInContext(aiEngineCode, sandbox);
  vm.runInContext(templatesCode, sandbox);

  const jsonStr = sandbox.smartAIEngine.generateResumeFromSmartEngine(MANDATORY_USER_ARABIC_CV, 'en');
  const resume = JSON.parse(jsonStr);

  const htmlATS = sandbox.renderTemplate('ats1', resume, {}, 'en');
  const htmlModern = sandbox.renderTemplate('modern1', resume, {}, 'en');

  // Verify ATS template
  assert.ok(htmlATS.includes('Abeer Saud Al-Harbi'), 'ATS Template renders English name');
  assert.ok(htmlATS.includes('omwasam5578@gmail.com'), 'ATS Template renders email');
  assert.ok(htmlATS.includes('0533985227'), 'ATS Template renders phone');
  assert.ok(htmlATS.includes('Administrative Assistant'), 'ATS Template renders Administrative Assistant');
  assert.ok(htmlATS.includes('General Secondary School Certificate'), 'ATS Template renders degree');
  assert.ok(htmlATS.includes('Al-Sulaibi Educational Complex – Saudi Arabia'), 'ATS Template renders institution');
  assert.ok(htmlATS.includes('Career Objective'), 'ATS Template renders Career Objective');
  assert.ok(!htmlATS.includes('Asay Lhwl') && !htmlATS.includes('Astqbal') && !htmlATS.includes('Al - slyby'), 'ATS Template contains zero corrupt transliteration');

  // Verify Modern template
  assert.ok(htmlModern.includes('Abeer Saud Al-Harbi'), 'Modern Template renders English name');
  assert.ok(htmlModern.includes('omwasam5578@gmail.com'), 'Modern Template renders email');
  assert.ok(htmlModern.includes('0533985227'), 'Modern Template renders phone');
  assert.ok(!htmlModern.includes('Asay Lhwl'), 'Modern Template contains zero corrupt transliteration');
});

