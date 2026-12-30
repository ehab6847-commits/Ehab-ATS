import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';

import {
  parseToCanonicalResume,
  buildArabicResume,
  translateCanonicalResumeToEnglish,
  buildBilingualResume,
  generateForFixture,
  parseAndValidateFullTranslation,
  TranslationIncompleteError,
  hasArabicLetters,
  hasLatinLetters,
  hasArabicSentence,
  isUnexpectedEnglishSentence,
  flattenText,
  looksLikeArabicTransliteration,
  assertEnglishField,
  logPipelineStage
} from '../src/aiEngine.ts';

import '../public/static/aiEngine.js';
import '../public/static/templates.js';
import { renderPdfFromHtml, closeBrowser } from '../src/pdfService.ts';

const renderTemplate = globalThis.renderTemplate;
const renderArabicColumn = globalThis.renderArabicColumn;
const renderEnglishColumn = globalThis.renderEnglishColumn;
const renderBilingualTemplate = globalThis.renderBilingualTemplate;

const MANDATORY_ABEER_FIXTURE = `عبير الصليبي
رقم الجوال: +966 50 183 9289
البريد الإلكتروني: aohod1120@gmail.com
الموقع: حفر الباطن، المملكة العربية السعودية
───
الهدف المهني
أسعى للحصول على فرصة وظيفية في مجال السكرتارية أو الأعمال الإدارية أو خدمة العملاء في بيئة عمل احترافية، أسهم من خلالها في تنظيم الأعمال المكتبية وتقديم خدمات متميزة للمستفيدين، مع تطوير مهاراتي المهنية والعملية بشكل مستمر.
المؤهل العلمي
شهادة الثانوية العامة
مدرسة الأبناء الثانوية
الخبرات العملية
سكرتارية ومساعدة إدارية – خبرة عملية
• تنظيم المواعيد والاجتماعات وإعداد المراسلات والخطابات الإدارية.
• حفظ وأرشفة الملفات والسجلات الورقية والإلكترونية بشكل منظم.
• استقبال المراجعين والرد على المكالمات والاستفسارات وتقديم الدعم اللازم.
• متابعة المعاملات اليومية والتنسيق بين الأقسام المختلفة داخل جهة العمل.
موظفة خدمة عملاء – خبرة عملية
• استقبال العملاء والرد على استفساراتهم وتقديم المعلومات بدقة واحترافية.
• تسجيل الملاحظات والشكاوى ومتابعة معالجتها لضمان رضا العملاء.
• تنظيم بيانات العملاء وتحديث السجلات بشكل مستمر.
الدورات التدريبية
• دورة السكرتارية التنفيذية وإدارة المكاتب.
• دورة إدخال البيانات ومعالجة النصوص.
• دورة مهارات خدمة العملاء والتعامل مع المستفيدين.
• دورة تطبيقات الحاسب الآلي والأعمال المكتبية.
المهارات
• إدارة المكاتب وأعمال السكرتارية.
• تنظيم المواعيد والاجتماعات.
• إعداد الخطابات والمراسلات الإدارية.
• خدمة العملاء والتواصل الفعال.
• إدخال البيانات والأرشفة الإلكترونية.
• استخدام الحاسب الآلي وبرامج Microsoft Office.
• الدقة والتنظيم وإدارة الوقت.
• العمل ضمن فريق وتحمل ضغط العمل.
اللغات
• العربية: اللغة الأم.
• الإنجليزية: جيد.`;

const KHALED_ALDOSARI_FIXTURE = `خالد الدوسري
رقم الجوال: +966 54 743 2249
البريد الإلكتروني:kkaled9990@gmail.com
الموقع: الحوطة، بني تميم، المملكة العربية السعودية

───

الهدف المهني
أسعى إلى الحصول على فرصة وظيفية في بيئة عمل احترافية أتمكن من خلالها من توظيف مهاراتي وقدراتي، واكتساب الخبرة العملية، والمساهمة في تحقيق أهداف جهة العمل من خلال الالتزام والانضباط وتحمل المسؤولية والعمل بروح الفريق، مع الحرص على التطوير المستمر واكتساب المهارات الجديدة.
المؤهلات التعليمية
شهادة الثانوية العامة
ثانوية أجيال المعرفة الأهلية
الخبرات العملية
حارس أمن – حراسات أمنية
• مراقبة الموقع والمحافظة على الأمن والسلامة، وتنظيم الدخول والخروج وفق التعليمات.
• الإبلاغ عن الملاحظات والمخالفات الأمنية والالتزام بإجراءات الأمن والسلامة.
موظف مبيعات – متجر تجزئة
• خدمة العملاء وتنظيم المنتجات والمعروضات.
• المساعدة في متابعة المخزون والمحافظة على ترتيب موقع العمل.
مساعد إداري – منشأة تجارية
• تنظيم الملفات والبيانات والمساعدة في تنفيذ المهام اليومية.
• دعم فريق العمل والتنسيق بين المهام الإدارية.
الدورات التدريبية
• أساسيات خدمة العملاء.
• مهارات استخدام الحاسب الآلي.
• مبادئ الذكاء الاصطناعي.
المهارات
• التواصل الفعال.
• الالتزام والانضباط.
• المراقبة والانتباه للتفاصيل.
• تحمل المسؤولية.
• العمل ضمن فريق.
• تنظيم الوقت وإدارة المهام.
• استخدام الحاسب الآلي.
• حل المشكلات وسرعة التعلم.
اللغات
• العربية: اللغة الأم.
• الإنجليزية: متوسط.`;

/**
 * Extracts Unicode text mapped via ToUnicode CMaps and literal PDF strings
 * from FlateDecode streams inside a Puppeteer-generated PDF buffer.
 */
function extractSelectableUnicodeFromPdf(pdfBytes) {
  const buf = Buffer.from(pdfBytes);
  const rawLatin1 = buf.toString('latin1');
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  const decompressedStreams = [];
  let match;
  while ((match = streamRegex.exec(rawLatin1)) !== null) {
    const chunkBuf = Buffer.from(match[1], 'latin1');
    try {
      const inflated = zlib.inflateSync(chunkBuf).toString('latin1');
      decompressedStreams.push(inflated);
    } catch {
      // Non-deflate stream
    }
  }

  // Parse all ToUnicode CMap mappings (<glyphHex> <unicodeHex>)
  const glyphToUnicode = new Map();
  const unicodeChars = [];

  for (const s of decompressedStreams) {
    if (s.includes('beginbfchar') || s.includes('beginbfrange')) {
      const bfcharBlocks = s.matchAll(/beginbfchar([\s\S]*?)endbfchar/g);
      for (const block of bfcharBlocks) {
        const pairs = block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g);
        for (const p of pairs) {
          const glyphHex = p[1].toUpperCase();
          const uniHex = p[2];
          let str = '';
          for (let i = 0; i < uniHex.length; i += 4) {
            const code = parseInt(uniHex.slice(i, i + 4), 16);
            if (!Number.isNaN(code)) str += String.fromCharCode(code);
          }
          glyphToUnicode.set(glyphHex, str);
          unicodeChars.push(str);
        }
      }
      const bfrangeBlocks = s.matchAll(/beginbfrange([\s\S]*?)endbfrange/g);
      for (const block of bfrangeBlocks) {
        const ranges = block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g);
        for (const r of ranges) {
          const startGlyph = parseInt(r[1], 16);
          const endGlyph = parseInt(r[2], 16);
          const startUni = parseInt(r[3], 16);
          const padLen = r[1].length;
          for (let g = startGlyph; g <= endGlyph; g++) {
            const gHex = g.toString(16).toUpperCase().padStart(padLen, '0');
            const ch = String.fromCharCode(startUni + (g - startGlyph));
            glyphToUnicode.set(gHex, ch);
            unicodeChars.push(ch);
          }
        }
      }
    }
  }

  let hasBtEtOperators = false;
  for (const s of decompressedStreams) {
    if (/\bBT\b[\s\S]*?\bET\b/.test(s)) {
      hasBtEtOperators = true;
    }
  }

  return {
    hasFontDescriptor: rawLatin1.includes('/Type /Font'),
    hasToUnicode: rawLatin1.includes('/ToUnicode'),
    hasBtEtOperators,
    mappedGlyphCount: glyphToUnicode.size,
    cmapUnicodeVocabulary: unicodeChars.join('')
  };
}

test('1. Mandatory Fixture Test (عبير الصليبي) — Exact Field & Language Purity Verification', () => {
  const result = generateForFixture(MANDATORY_ABEER_FIXTURE);

  assert.ok(result.source, 'source ResumeLanguage must exist');
  assert.ok(result.ar, 'ar ResumeLanguage must exist');
  assert.ok(result.en, 'en ResumeLanguage must exist');

  assert.equal(result.en.personal.name, 'Abeer Al-Sulaibi');
  assert.equal(result.en.personal.location, 'Hafar Al-Batin, Saudi Arabia');
  assert.equal(
    result.en.objective,
    'Seeking a career opportunity in secretarial services, administrative operations, or customer service within a professional work environment where I can organize office operations, deliver high-quality service to clients, and continuously develop my professional skills.'
  );
  assert.equal(result.en.education[0].degree, 'High School Diploma');
  assert.equal(result.en.education[0].details, 'Al-Abnaa High School');
  assert.equal(result.ar.education[0].details, 'مدرسة الأبناء الثانوية');

  assert.equal(result.en.experience.length, 2);
  assert.equal(result.en.experience[0].title, 'Secretary and Administrative Assistant');
  assert.deepEqual(result.en.experience[0].bullets, [
    'Scheduled appointments and meetings and prepared administrative correspondence and official letters.',
    'Maintained and archived paper and electronic files and records in an organized manner.',
    'Received visitors, answered phone calls and inquiries, and provided necessary support.',
    'Followed up on daily transactions and coordinated across departments.'
  ]);
  assert.equal(result.en.experience[1].title, 'Customer Service Representative');
  assert.deepEqual(result.en.experience[1].bullets, [
    'Received customers, responded to inquiries, and provided accurate and professional information.',
    'Recorded feedback and complaints and followed up on resolution to ensure customer satisfaction.',
    'Organized customer data and continuously updated records.'
  ]);

  assert.deepEqual(result.en.courses, [
    'Executive Secretarial and Office Management Course',
    'Data Entry and Word Processing Course',
    'Customer Service and Client Relations Skills Course',
    'Computer Applications and Office Operations Course'
  ]);
  assert.ok(!result.en.courses.includes('English'), 'Standalone English must never leak into courses');

  assert.deepEqual(result.en.skills, [
    'Office Management and Secretarial Operations',
    'Scheduling Appointments and Coordinating Meetings',
    'Drafting Administrative Letters and Correspondence',
    'Customer Service and Effective Communication',
    'Data Entry and Electronic Archiving',
    'Computer Proficiency and Microsoft Office',
    'Accuracy, Organization, and Time Management',
    'Teamwork and Ability to Work Under Pressure'
  ]);

  assert.deepEqual(result.en.languages, [
    { id: 'lang-1', name: 'Arabic', level: 'Native' },
    { id: 'lang-2', name: 'English', level: 'Good' }
  ]);

  for (const text of flattenText(result.en)) {
    assert.equal(hasArabicLetters(text), false, `Arabic found in English field: ${text}`);
    assert.equal(looksLikeArabicTransliteration(text), false, `Transliteration found in English field: ${text}`);
  }
  for (const text of flattenText(result.ar)) {
    assert.equal(isUnexpectedEnglishSentence(text), false, `Unexpected English sentence found in Arabic field: ${text}`);
  }
});

test('2. Mandatory Fixture Test (خالد الدوسري) — Exact Field & Language Purity Verification', () => {
  const result = generateForFixture(KHALED_ALDOSARI_FIXTURE);

  assert.equal(result.en.personal.name, 'Khaled Al-Dosari');
  assert.equal(result.en.personal.location, 'Al-Houta, Bani Tamim, Saudi Arabia');
  assert.equal(
    result.en.objective,
    'Seeking an opportunity in a professional work environment where I can apply my skills, gain practical experience, and contribute to organizational goals through commitment, discipline, responsibility, and teamwork, while continuously developing my professional skills and knowledge.'
  );
  assert.equal(result.en.education[0].degree, 'High School Diploma');
  assert.equal(result.en.education[0].details, 'Ajyal Al-Maarifa Private High School');
  assert.equal(result.ar.education[0].details, 'ثانوية أجيال المعرفة الأهلية');

  assert.equal(result.en.experience.length, 3);
  assert.equal(result.en.experience[0].title, 'Security Guard');
  assert.equal(result.en.experience[0].company, 'Security Services');
  assert.deepEqual(result.en.experience[0].bullets, [
    'Monitored the premises, maintained security and safety, and controlled access in accordance with established procedures.',
    'Reported security concerns and complied with safety and security regulations.'
  ]);
  assert.equal(result.en.experience[1].title, 'Sales Assistant');
  assert.equal(result.en.experience[1].company, 'Retail Store');
  assert.deepEqual(result.en.experience[1].bullets, [
    'Assisted customers and organized products and displays.',
    'Supported inventory monitoring and maintained an organized workplace.'
  ]);
  assert.equal(result.en.experience[2].title, 'Administrative Assistant');
  assert.equal(result.en.experience[2].company, 'Business Establishment');
  assert.deepEqual(result.en.experience[2].bullets, [
    'Organized files and data and assisted with daily administrative tasks.',
    'Supported team members and coordinated administrative activities.'
  ]);

  assert.deepEqual(result.en.courses, [
    'Customer Service Fundamentals',
    'Computer Skills Fundamentals',
    'Introduction to Artificial Intelligence'
  ]);

  assert.deepEqual(result.en.skills, [
    'Effective Communication',
    'Commitment and Discipline',
    'Observation and Attention to Detail',
    'Responsibility',
    'Teamwork',
    'Time Management',
    'Computer Skills',
    'Problem Solving and Quick Learning'
  ]);

  assert.deepEqual(result.en.languages, [
    { id: 'lang-1', name: 'Arabic', level: 'Native' },
    { id: 'lang-2', name: 'English', level: 'Intermediate' }
  ]);
});

test('3. Strict Validator Negative Tests — Rejects Incomplete, Arabic-Leaked, or Transliterated English Fields', () => {
  const sourceResume = parseToCanonicalResume(MANDATORY_ABEER_FIXTURE);
  const validEn = translateCanonicalResumeToEnglish(sourceResume);

  // Case A: Empty objective
  const missingObjective = structuredClone(validEn);
  missingObjective.objective = '.';
  assert.throws(
    () => parseAndValidateFullTranslation(JSON.stringify(missingObjective), sourceResume),
    (err) => err instanceof TranslationIncompleteError && err.missingFields.includes('en.objective')
  );

  // Case B: Empty education[0].details
  const missingEduDetails = structuredClone(validEn);
  missingEduDetails.education[0].details = '';
  assert.throws(
    () => parseAndValidateFullTranslation(JSON.stringify(missingEduDetails), sourceResume),
    (err) => err instanceof TranslationIncompleteError && err.missingFields.includes('en.education[0].details')
  );

  // Case C: Missing experience bullets
  const missingBullets = structuredClone(validEn);
  missingBullets.experience[0].bullets = ['Only one bullet'];
  assert.throws(
    () => parseAndValidateFullTranslation(JSON.stringify(missingBullets), sourceResume),
    (err) => err instanceof TranslationIncompleteError && err.missingItems.includes('en.experience[0].bullets')
  );

  // Case D: Standalone 'English' leaked into courses
  const leakedCourse = structuredClone(validEn);
  leakedCourse.courses[0] = 'English';
  assert.throws(
    () => parseAndValidateFullTranslation(JSON.stringify(leakedCourse), sourceResume),
    (err) => err instanceof TranslationIncompleteError && err.missingFields.includes('en.courses[0]')
  );

  // Case E: Arabic text inside English skills
  const arabicInSkill = structuredClone(validEn);
  arabicInSkill.skills[2] = 'استخدام الحاسب الآلي';
  assert.throws(
    () => parseAndValidateFullTranslation(JSON.stringify(arabicInSkill), sourceResume),
    (err) => err instanceof TranslationIncompleteError && err.missingFields.includes('en.skills[2]')
  );

  // Case F: Phonetic transliteration inside English objective
  const phoneticObjective = structuredClone(validEn);
  phoneticObjective.objective = 'Asay Lhwl Ala Frst Wzyfyt Fy Mjal Alskrtaryt';
  assert.throws(
    () => parseAndValidateFullTranslation(JSON.stringify(phoneticObjective), sourceResume),
    (err) => err instanceof TranslationIncompleteError && err.missingFields.includes('en.objective')
  );

  // Case G: Template rendering gracefully auto-repairs an archived/corrupted en object without crashing preview
  const brokenBilingual = buildBilingualResume(MANDATORY_ABEER_FIXTURE, 'gen-broken-test', { targetLanguage: 'bilingual' });
  const corruptedEn = structuredClone(brokenBilingual.en);
  corruptedEn.objective = '';
  corruptedEn.languages.push({ id: 'lang-3', name: '1234', level: '' }, { id: 'lang-4', name: '', level: '' });
  const corruptedResume = Object.assign({}, brokenBilingual, { en: corruptedEn });
  const repairedHtml = renderTemplate('ats_merged_bilingual', corruptedResume, {}, 'bilingual');
  assert.ok(repairedHtml && repairedHtml.includes('Abeer'), 'Graceful fallback must render preview cleanly without throwing TranslationIncompleteError');
  assert.ok(!repairedHtml.includes('TranslationIncompleteError'), 'Preview must never display TranslationIncompleteError');
});

test('4. Ordered 8-Scenario End-to-End Pipeline & Real Selectable PDF Verification', async () => {
  // Simulate state store matching builder.js (state.bilingualResume, state.activeRequestId, state.templateId, state.displayMode)
  const state = {
    activeRequestId: null,
    bilingualResume: null,
    templateId: 'ats1',
    displayMode: 'ar',
    renderedHtml: ''
  };

  function generateStateResume(rawInput, { targetLanguage = 'ar', templateId = 'ats1' } = {}) {
    const requestId = 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    state.activeRequestId = requestId;
    state.bilingualResume = null;
    state.renderedHtml = '';

    const built = buildBilingualResume(rawInput, requestId, {
      sourceLanguage: 'ar',
      targetLanguage,
      templateId
    });
    if (requestId !== state.activeRequestId) return null;

    state.bilingualResume = built;
    state.templateId = templateId;
    state.displayMode = targetLanguage;
    logPipelineStage('7. state/store', state.bilingualResume, {
      requestId,
      sourceLanguage: 'ar',
      targetLanguage,
      templateId
    });
    state.renderedHtml = renderTemplate(state.templateId, state.bilingualResume, {}, state.displayMode);
    return state.bilingualResume;
  }

  function changeTemplateState(newTemplateId) {
    state.templateId = newTemplateId;
    state.renderedHtml = renderTemplate(state.templateId, state.bilingualResume, {}, state.displayMode);
    return state.renderedHtml;
  }

  function changeDisplayModeState(newMode) {
    state.displayMode = newMode;
    state.renderedHtml = renderTemplate(state.templateId, state.bilingualResume, {}, state.displayMode);
    return state.renderedHtml;
  }

  try {
    // =========================================================================
    // Scenario 1: Generate Arabic only ('ar')
    // =========================================================================
    generateStateResume(MANDATORY_ABEER_FIXTURE, { targetLanguage: 'ar', templateId: 'ats1' });
    assert.ok(state.renderedHtml.includes('عبير الصليبي'), 'Scenario 1: Arabic name must render');
    assert.ok(state.renderedHtml.includes('مدرسة الأبناء الثانوية'), 'Scenario 1: Arabic school details must render');
    assert.ok(!hasArabicSentence(flattenText(state.bilingualResume.en).join(' ')), 'Scenario 1: .en must be clean English');

    // =========================================================================
    // Scenario 2: Generate English from Arabic input ('en')
    // =========================================================================
    generateStateResume(MANDATORY_ABEER_FIXTURE, { targetLanguage: 'en', templateId: 'ats1' });
    assert.ok(state.renderedHtml.includes('Abeer Al-Sulaibi'), 'Scenario 2: English name must render');
    assert.ok(state.renderedHtml.includes('Al-Abnaa High School'), 'Scenario 2: English school details must render');
    assert.ok(state.renderedHtml.includes('Executive Secretarial and Office Management Course'), 'Scenario 2: English courses must render');
    const sc2StripTags = state.renderedHtml.replace(/<[^>]+>/g, ' ');
    assert.equal(hasArabicLetters(sc2StripTags), false, 'Scenario 2: Pure English view must contain zero Arabic characters');

    // =========================================================================
    // Scenario 3: Generate Bilingual ('bilingual')
    // =========================================================================
    generateStateResume(MANDATORY_ABEER_FIXTURE, { targetLanguage: 'bilingual', templateId: 'ats_merged_bilingual' });
    assert.ok(state.renderedHtml.includes('عبير الصليبي') && state.renderedHtml.includes('Abeer Al-Sulaibi'));
    assert.ok(state.renderedHtml.includes('مدرسة الأبناء الثانوية') && state.renderedHtml.includes('Al-Abnaa High School'));
    assert.ok(state.renderedHtml.includes('Executive Secretarial and Office Management Course'));

    // =========================================================================
    // Scenario 4: Regenerate Bilingual twice with different inputs (Zero Stale Data Leakage)
    // =========================================================================
    const firstGenId = state.bilingualResume.generationId;
    generateStateResume(KHALED_ALDOSARI_FIXTURE, { targetLanguage: 'bilingual', templateId: 'ats_merged_bilingual' });
    const secondGenId = state.bilingualResume.generationId;
    assert.notEqual(firstGenId, secondGenId, 'Scenario 4: New generationId must be assigned');
    assert.ok(state.renderedHtml.includes('Khaled Al-Dosari'), 'Scenario 4: Second candidate English name must appear');
    assert.ok(state.renderedHtml.includes('Ajyal Al-Maarifa Private High School'), 'Scenario 4: Second candidate school must appear');
    assert.ok(state.renderedHtml.includes('Security Guard'), 'Scenario 4: Security Guard must appear');
    assert.equal(state.renderedHtml.includes('Abeer'), false, 'Scenario 4: Zero stale data from Abeer allowed');
    assert.equal(state.renderedHtml.includes('عبير'), false, 'Scenario 4: Zero stale Arabic data from Abeer allowed');
    assert.equal(state.renderedHtml.includes('Al-Abnaa'), false, 'Scenario 4: Zero stale school from Abeer allowed');

    // Regenerate back to Abeer
    generateStateResume(MANDATORY_ABEER_FIXTURE, { targetLanguage: 'bilingual', templateId: 'ats_merged_bilingual' });
    assert.equal(state.renderedHtml.includes('Khaled'), false, 'Scenario 4b: Zero stale data from Khaled allowed');
    assert.equal(state.renderedHtml.includes('خالد'), false, 'Scenario 4b: Zero stale Arabic data from Khaled allowed');

    // =========================================================================
    // Scenario 5: Switch template after generation across all layouts without mutating bilingualResume
    // =========================================================================
    const snapshotBeforeSwitch = JSON.stringify(state.bilingualResume);
    const refBeforeSwitch = state.bilingualResume;
    const templatesToTest = [
      'ats1',
      'ats2',
      'ats_merged_bilingual',
      'bilingual_2col',
      'canva_ribbon',
      'canva_spine',
      'canva_framed_beige',
      'canva_sage_banner',
      'canva_card',
      'exec1',
      'mod1',
      'min1'
    ];
    for (const tplKey of templatesToTest) {
      const html = changeTemplateState(tplKey);
      assert.ok(html.includes('Abeer Al-Sulaibi'), `Scenario 5 (${tplKey}): Must contain Abeer Al-Sulaibi`);
      assert.ok(html.includes('Al-Abnaa High School'), `Scenario 5 (${tplKey}): Must contain Al-Abnaa High School`);
      assert.equal(state.bilingualResume, refBeforeSwitch, `Scenario 5 (${tplKey}): Reference must not change`);
      assert.equal(JSON.stringify(state.bilingualResume), snapshotBeforeSwitch, `Scenario 5 (${tplKey}): Object must not be mutated`);
    }

    // =========================================================================
    // Scenario 6: Switch display language bilingual -> en -> ar without mutating bilingualResume
    // =========================================================================
    changeTemplateState('ats1');
    const htmlBi = changeDisplayModeState('bilingual');
    assert.ok(htmlBi.includes('عبير الصليبي') && htmlBi.includes('Abeer Al-Sulaibi'), 'Scenario 6 (bilingual): Both languages present');

    const htmlEn = changeDisplayModeState('en');
    assert.ok(htmlEn.includes('Abeer Al-Sulaibi'), 'Scenario 6 (en): English name present');
    assert.equal(hasArabicLetters(htmlEn.replace(/<[^>]+>/g, ' ')), false, 'Scenario 6 (en): Zero Arabic letters in English display mode');

    const htmlAr = changeDisplayModeState('ar');
    assert.ok(htmlAr.includes('عبير الصليبي'), 'Scenario 6 (ar): Arabic name present');
    assert.equal(JSON.stringify(state.bilingualResume), snapshotBeforeSwitch, 'Scenario 6: bilingualResume must not be mutated across display mode switches');

    // =========================================================================
    // Scenario 7: Open another template without re-translating
    // =========================================================================
    changeDisplayModeState('bilingual');
    const genIdBeforeTpl = state.bilingualResume.generationId;
    const htmlSplit = changeTemplateState('bilingual_2col');
    assert.equal(state.bilingualResume.generationId, genIdBeforeTpl, 'Scenario 7: generationId unchanged when opening another template');
    assert.ok(htmlSplit.includes('Abeer Al-Sulaibi') && htmlSplit.includes('عبير الصليبي'), 'Scenario 7: bilingual_2col rendered both columns from existing state');

    // =========================================================================
    // Scenario 8: Export Real Vector PDF & Verify Selectable Text (Arabic, English, Bilingual)
    // =========================================================================
    for (const mode of ['ar', 'en', 'bilingual']) {
      changeDisplayModeState(mode);
      if (mode === 'bilingual') changeTemplateState('ats_merged_bilingual');
      else changeTemplateState('ats1');

      logPipelineStage('11. PDF input', state.bilingualResume, {
        requestId: state.bilingualResume.generationId,
        sourceLanguage: 'ar',
        targetLanguage: mode,
        templateId: state.templateId
      });

      const pdfBytes = await renderPdfFromHtml(state.renderedHtml);
      assert.ok(pdfBytes.byteLength > 5000, `Scenario 8 (${mode}): PDF buffer must be non-empty (${pdfBytes.byteLength} bytes)`);
      const pdfHeader = Buffer.from(pdfBytes.slice(0, 5)).toString('ascii');
      assert.equal(pdfHeader, '%PDF-', `Scenario 8 (${mode}): Must be a valid PDF file`);

      const pdfInfo = extractSelectableUnicodeFromPdf(pdfBytes);
      assert.equal(pdfInfo.hasFontDescriptor, true, `Scenario 8 (${mode}): PDF must contain embedded vector Font descriptors`);
      assert.equal(pdfInfo.hasToUnicode, true, `Scenario 8 (${mode}): PDF must contain ToUnicode CMap for selectable text`);
      assert.equal(pdfInfo.hasBtEtOperators, true, `Scenario 8 (${mode}): PDF must contain BT..ET text operators (not raster image)`);
      assert.ok(pdfInfo.mappedGlyphCount > 20, `Scenario 8 (${mode}): PDF must map selectable Unicode glyphs (got ${pdfInfo.mappedGlyphCount})`);

      if (mode === 'en' || mode === 'bilingual') {
        for (const ch of ['A', 'b', 'e', 'r', 'S', 'u', 'l', 'i']) {
          assert.ok(pdfInfo.cmapUnicodeVocabulary.includes(ch), `Scenario 8 (${mode}): Selectable PDF CMap must include '${ch}'`);
        }
      }
      if (mode === 'ar' || mode === 'bilingual') {
        assert.equal(hasArabicLetters(pdfInfo.cmapUnicodeVocabulary), true, `Scenario 8 (${mode}): Selectable PDF CMap must include Arabic characters`);
      }
    }
  } finally {
    await closeBrowser();
  }
});

test('5. Universal Section Heading Recognition (Varied Naming, Numbering, Emojis, Bilingual & Inline Colons)', () => {
  const variedHeadingsResume = `
الاسم الثلاثي: خالد الدوسري
رقم التواصل: 0547432249
البريد: kkaled9990@gmail.com
مكان الإقامة: الحوطة، بني تميم، المملكة العربية السعودية

أولاً: النبذة التعريفية: أسعى إلى الحصول على فرصة وظيفية في بيئة عمل احترافية أتمكن من خلالها من توظيف مهاراتي وقدراتي، واكتساب الخبرة العملية، والمساهمة في تحقيق أهداف جهة العمل من خلال الالتزام والانضباط وتحمل المسؤولية والعمل بروح الفريق، مع الحرص على التطوير المستمر واكتساب المهارات الجديدة.

2- قسم المؤهل التعليمي / Education
شهادة الثانوية العامة
ثانوية الملك فهد الأهلية

ثالثاً: الخبرات والتدريب (Work Experience)
حارس أمن – حراسات أمنية
• مراقبة الموقع والمحافظة على الأمن والسلامة، وتنظيم الدخول والخروج وفق التعليمات.
• الإبلاغ عن الملاحظات والمخالفات الأمنية والالتزام بإجراءات الأمن والسلامة.

📜 الدورات والشهادات المهنية:
• أساسيات خدمة العملاء
• مهارات استخدام الحاسب الآلي

خامساً - المهارات والقدرات | Skills & Competencies
التواصل الفعال، الالتزام والانضباط، العمل ضمن فريق، استخدام الحاسب الآلي

🌐 اللغات ومستوى الإتقان:
العربية: اللغة الأم
الإنجليزية: متوسط
`.trim();

  const res = generateForFixture(variedHeadingsResume, {
    sourceLanguage: 'ar',
    targetLanguage: 'bilingual',
    templateId: 'bilingual_ats_1'
  });

  assert.equal(res.ar.personal.name, 'خالد الدوسري');
  assert.equal(res.en.personal.name, 'Khaled Al-Dosari');
  assert.equal(res.ar.personal.location, 'الحوطة، بني تميم، المملكة العربية السعودية');
  assert.equal(res.en.personal.location, 'Al-Houta, Bani Tamim, Saudi Arabia');
  assert.ok(res.ar.objective.includes('أسعى إلى الحصول على فرصة وظيفية'));
  assert.ok(res.en.objective.startsWith('Seeking an opportunity in a professional work environment'));
  assert.equal(res.ar.education.length, 1);
  assert.equal(res.ar.education[0].degree, 'شهادة الثانوية العامة');
  assert.equal(res.ar.education[0].institution, 'ثانوية الملك فهد الأهلية');
  assert.equal(res.en.education[0].degree, 'High School Diploma');
  assert.equal(res.en.education[0].institution, 'King Fahad Private High School');
  assert.equal(res.ar.experience.length, 1);
  assert.equal(res.en.experience[0].title, 'Security Guard');
  assert.equal(res.en.experience[0].bullets.length, 2);
  assert.equal(res.en.courses.length, 2);
  assert.equal(res.en.skills.length, 4);
  assert.equal(res.en.languages.length, 2);
});

test('6. Bidirectional English Input -> Arabic & Bilingual Output (100% Language Purity)', () => {
  const englishFixture = `
Khaled Al-Dosari
Phone: +966 54 743 2249
Email: kkaled9990@gmail.com
Location: Al-Houta, Bani Tamim, Saudi Arabia

Career Objective
Seeking an opportunity in a professional work environment where I can apply my skills, gain practical experience, and contribute to organizational goals through commitment, discipline, responsibility, and teamwork, while continuously developing my professional skills and knowledge.

Academic Qualifications
High School Diploma
Ajyal Al-Maarifa Private High School

Employment History
Security Guard – Security Services
• Monitored the premises, maintained security and safety, and controlled access in accordance with established procedures.
• Reported security concerns and complied with safety and security regulations.

Sales Assistant – Retail Store
• Assisted customers and organized products and displays.
• Supported inventory monitoring and maintained an organized workplace.

Certifications & Courses
• Customer Service Fundamentals
• Computer Skills Fundamentals
• Introduction to Artificial Intelligence

Core Competencies
• Effective Communication
• Commitment and Discipline
• Teamwork
• Computer Skills

Language Proficiency
• Arabic: Native
• English: Intermediate
`.trim();

  const result = generateForFixture(englishFixture, {
    sourceLanguage: 'en',
    targetLanguage: 'bilingual',
    templateId: 'bilingual_ats_1'
  });

  // Verify Arabic side is 100% Arabic
  assert.equal(result.ar.personal.name, 'خالد الدوسري');
  assert.equal(result.ar.personal.location, 'الحوطة، بني تميم، المملكة العربية السعودية');
  assert.ok(result.ar.objective.includes('أسعى إلى الحصول على فرصة وظيفية'));
  assert.equal(result.ar.education[0].degree, 'شهادة الثانوية العامة');
  assert.equal(result.ar.education[0].institution, 'ثانوية أجيال المعرفة الأهلية');
  assert.equal(result.ar.experience.length, 2);
  assert.equal(result.ar.experience[0].title, 'حارس أمن');
  assert.equal(result.ar.experience[0].company, 'حراسات أمنية');
  assert.equal(result.ar.courses.length, 3);
  assert.equal(result.ar.skills.length, 4);
  assert.equal(result.ar.languages.length, 2);

  for (const text of flattenText(result.ar)) {
    assert.equal(isUnexpectedEnglishSentence(text), false, `Arabic field leaked English sentence from English input: "${text}"`);
  }

  for (const text of flattenText(result.en)) {
    assert.equal(hasArabicLetters(text), false, `English field leaked Arabic letters from English input: "${text}"`);
  }

  const htmlAr = renderTemplate('ats1', result, {}, 'ar');
  assert.ok(htmlAr.includes('خالد الدوسري'));
  assert.ok(htmlAr.includes('ثانوية أجيال المعرفة الأهلية'));

  const htmlBi = renderTemplate('ats_merged_bilingual', result, {}, 'bilingual');
  assert.ok(htmlBi.includes('خالد الدوسري') && htmlBi.includes('Khaled Al-Dosari'));
});

test('7. Naif Hamdan Al-Balawi Full Arabic CV -> Zero Section Mixing & 100% Accurate Bilingual Translation', () => {
  const naifFixture = `
نايف حمدان البلوي
المدينة المنورة، المملكة العربية السعودية
رقم الجوال: 0536108946
البريد الإلكتروني:naif.1g99@gmail.com

───

الهدف المهني
أسعى إلى الحصول على فرصة وظيفية أستطيع من خلالها توظيف مهاراتي وخبراتي العملية في بيئة عمل احترافية، والمساهمة في تحقيق أهداف المنشأة من خلال الالتزام والمسؤولية، والقدرة على تنظيم المهام ومتابعة الأداء ومعالجة التحديات، مع الحرص على التطوير المستمر واكتساب الخبرات المهنية.

───

المؤهلات التعليمية
دبلوم إدارة مكتبة
الكلية التقنية

───

الخبرات العملية
موظف قسم التصعيدات
مدة الخبرة: سنة و8 أشهر
المهام والمسؤوليات:
• إعداد وإرسال التقارير الدورية المتعلقة بأداء المركز إلى المشغل.
• مراجعة وتقييم أداء الموظفين ومتابعة مستوى الأداء الوظيفي.
• متابعة شكاوى العملاء وتصعيد الحالات التي تتطلب معالجة متخصصة.
• متابعة طلبات العملاء والتأكد من اتخاذ الإجراءات المناسبة بشأنها.
• رصد الملاحظات المتعلقة بجودة الخدمة والمساهمة في تحسين الأداء.
• متابعة الحالات المصعّدة والتنسيق لضمان معالجتها وفق الإجراءات المعتمدة.

───

الدورات التدريبية
• دورة اللغة الإنجليزية.
• دورة أساسيات الحاسب الآلي.
• دورة مهارات الاتصال الإداري.

───

المهارات الشخصية والمهنية
1. إعداد التقارير وتحليل مؤشرات الأداء.
2. متابعة وتقييم الأداء الوظيفي.
3. معالجة شكاوى العملاء وتصعيد الطلبات.
4. مهارات التواصل والتعامل مع العملاء.
5. التنظيم وإدارة الوقت وتحديد الأولويات.
6. إجادة استخدام الحاسب الآلي.
7. العمل ضمن فريق وتحمل ضغط العمل.
8. حل المشكلات واتخاذ الإجراءات المناسبة.

───

اللغات
• اللغة العربية: اللغة الأم.
• اللغة الإنجليزية: جيد جداً.
`.trim();

  const res = generateForFixture(naifFixture, {
    sourceLanguage: 'ar',
    targetLanguage: 'bilingual',
    templateId: 'ats_merged_bilingual'
  });

  assert.equal(res.ar.personal.name, 'نايف حمدان البلوي');
  assert.equal(res.en.personal.name, 'Naif Hamdan Al-Balawi');
  assert.equal(res.en.personal.location, 'Madinah, Saudi Arabia');
  assert.equal(res.ar.education.length, 1);
  assert.equal(res.en.education[0].degree, 'Diploma in Library Management');
  assert.equal(res.en.education[0].institution, 'Technical College');
  assert.equal(res.ar.experience.length, 1);
  assert.equal(res.ar.experience[0].title, 'موظف قسم التصعيدات');
  assert.equal(res.en.experience[0].title, 'Escalations Department Officer');
  assert.equal(res.en.experience[0].dates, '1 Year and 8 Months');
  assert.equal(res.ar.experience[0].bullets.length, 6);
  assert.equal(res.en.experience[0].bullets.length, 6);
  assert.equal(res.ar.courses.length, 3);
  assert.equal(res.en.courses.length, 3);
  assert.equal(res.ar.skills.length, 8);
  assert.equal(res.en.skills.length, 8);
  assert.deepEqual(res.en.languages, [
    { id: 'lang-1', name: 'Arabic', level: 'Native' },
    { id: 'lang-2', name: 'English', level: 'Very Good' }
  ]);
  for (const text of flattenText(res.en)) {
    assert.equal(hasArabicLetters(text), false, `Arabic leaked into Naif English field: "${text}"`);
  }
});

test('10. Hijri & Gregorian Dates (ريم سليم العطوي + Labeled/Standalone/Inline Dates) — Zero Orphan هـ/م', () => {
  const reemFixture = `
ريم سليم العطوي
تبوك، المملكة العربية السعودية
رقم الجوال: 0507462389
البريد الإلكتروني: aalkrym660@gmail.com

الهدف المهني
أسعى إلى الحصول على فرصة عمل أتمكن من خلالها من توظيف مهاراتي وقدراتي في بيئة عمل احترافية، والمساهمة في تحقيق أهداف جهة العمل من خلال الالتزام والمسؤولية وحسن التعامل مع الآخرين، مع الحرص على تطوير مهاراتي واكتساب المزيد من الخبرات العملية.

التعليم
شهادة الثانوية العامة
المسار العام
١٤٤٤هـ

الخبرات العملية
العمل في مجال العطور - 2021م - 2022م
• استقبال العملاء والتعرف على احتياجاتهم، والتسويق للمنتجات وإتمام عمليات البيع.
العمل في مجال العبايات
تاريخ المباشرة: 1444هـ - حتى الآن
• خدمة العملاء وترتيب وتنسيق المنتجات والمساهمة في عمليات المبيعات.
العمل في حضانة الأطفال (2020 م)
• رعاية الأطفال وتنظيم الأنشطة الترفيهية والمساهمة في توفير بيئة آمنة ومناسبة لهم.

الدورات التدريبية
• دورة أساسيات الحاسب الآلي - 1445هـ
• دورة خدمة العملاء 2023م

المهارات
• التواصل الفعال.
• العمل ضمن فريق.

اللغات
• العربية: اللغة الأم.
• الإنجليزية: جيد.
`.trim();

  const res = generateForFixture(reemFixture, {
    sourceLanguage: 'ar',
    targetLanguage: 'bilingual',
    templateId: 'ats1'
  });

  // Education: 1 item (not 2!), full Hijri year preserved, no orphan "هـ"
  assert.equal(res.ar.education.length, 1, 'Education must not split Hijri date or track into extra items');
  assert.equal(res.ar.education[0].degree, 'شهادة الثانوية العامة');
  assert.equal(res.ar.education[0].institution, 'المسار العام');
  assert.equal(res.ar.education[0].year, '1444هـ');
  assert.equal(res.en.education[0].degree, 'High School Diploma');
  assert.equal(res.en.education[0].institution, 'General Track');
  assert.equal(res.en.education[0].year, '1444 AH');

  // Experience: 3 distinct roles, all dates preserved in Ar and purely translated in En
  assert.equal(res.ar.experience.length, 3);
  assert.equal(res.ar.experience[0].title, 'العمل في مجال العطور');
  assert.equal(res.ar.experience[0].dates, '2021م – 2022م');
  assert.equal(res.en.experience[0].dates, '2021 – 2022');

  assert.equal(res.ar.experience[1].title, 'العمل في مجال العبايات');
  assert.equal(res.ar.experience[1].dates, '1444هـ – حتى الآن');
  assert.equal(res.en.experience[1].dates, '1444 AH – Present');

  assert.equal(res.ar.experience[2].title, 'العمل في حضانة الأطفال');
  assert.equal(res.ar.experience[2].dates, '2020م');
  assert.equal(res.en.experience[2].dates, '2020');

  // Strict purity: zero Arabic characters in any English field
  for (const text of flattenText(res.en)) {
    assert.equal(hasArabicLetters(text), false, `Arabic leaked into English field: "${text}"`);
  }
});

test('11. All 28 Active Templates — Adjacent Inline Date Rendering & Zero Opposite-Margin Separation', () => {
  const datedFixture = `
أحمد محمد الحربي
الرياض، المملكة العربية السعودية
0551234567
ahmed@example.com

الهدف المهني
أسعى للحصول على فرصة وظيفية في مجال خدمة العملاء والمبيعات لتوظيف مهاراتي وخبراتي والمساهمة في تحقيق أهداف المنشأة.

المؤهلات التعليمية
بكالوريوس إدارة أعمال - جامعة الملك سعود
تاريخ التخرج: 1443هـ

الخبرات العملية
موظف خدمة عملاء - شركة الاتصالات
من 2021م إلى حتى الآن
• استقبال العملاء والرد على استفساراتهم وتقديم المعلومات بدقة واحترافية.

الدورات التدريبية
• دورة مهارات الاتصال الإداري - 2022م

المهارات
• التواصل الفعال.
• العمل ضمن فريق.

اللغات
• العربية: اللغة الأم.
• الإنجليزية: جيد جداً.
`.trim();

  const built = generateForFixture(datedFixture, {
    sourceLanguage: 'ar',
    targetLanguage: 'bilingual'
  });

  const allTemplateIds = Object.keys(globalThis.TEMPLATE_DEFS || {});
  assert.equal(allTemplateIds.length, 28, 'Expected exactly 28 active templates after deleting the 5 removed templates');

  for (const tplId of allTemplateIds) {
    const isBiTpl = tplId === 'ats_merged_bilingual' || tplId === 'bilingual_2col';

    // 1. Arabic or Bilingual rendering
    const htmlAr = renderTemplate(tplId, built, {}, isBiTpl ? 'bilingual' : 'ar');
    assert.ok(htmlAr.includes('1443هـ'), `Template "${tplId}" (ar/bi) missing graduation Hijri year 1443هـ`);
    assert.ok(htmlAr.includes('2021م – حتى الآن'), `Template "${tplId}" (ar/bi) missing experience date 2021م – حتى الآن`);
    assert.ok(!/>\s*(?:هـ|ه|م)\s*</.test(htmlAr), `Template "${tplId}" (ar/bi) rendered an orphan calendar symbol!`);
    assert.ok(!/class="cv-item-head"[^>]*justify-content:\s*space-between/i.test(htmlAr), `Template "${tplId}" pushed .cv-item-head date to opposite side!`);

    // 2. Pure English rendering (for single-language templates) or Bilingual English column check
    const htmlEn = renderTemplate(tplId, built, {}, isBiTpl ? 'bilingual' : 'en');
    assert.ok(htmlEn.includes('1443 AH'), `Template "${tplId}" (en/bi) missing English graduation year 1443 AH`);
    assert.ok(htmlEn.includes('2021 – Present'), `Template "${tplId}" (en/bi) missing English experience date 2021 – Present`);
    if (!isBiTpl) {
      const textOnlyEn = htmlEn.replace(/<[^>]+>/g, ' ');
      assert.equal(/[\u0600-\u06FF]/.test(textOnlyEn), false, `Template "${tplId}" (en) leaked Arabic characters into English HTML`);
    }
  }
});

test('12. 5-Pillar Overhaul Verification — Deleted Templates Fallback, Contact Strip Pipes/SVGs, World Languages, Compound Headings & Skill Sub-Categories', () => {
  // Pillar 1: 5 deleted templates are permanently absent and safely fall back to ats1
  const deletedTemplates = ['green', 'engineering', 'modern', 'minimal', 'elegant'];
  for (const delId of deletedTemplates) {
    assert.equal(Boolean(globalThis.TEMPLATE_DEFS[delId]), false, `Deleted template "${delId}" must not exist in TEMPLATE_DEFS`);
    assert.equal(globalThis.resolveTemplateId(delId), 'ats1', `Deleted template "${delId}" must fall back to ats1`);
  }
  assert.equal(globalThis.resolveTemplateId('nonexistent_legacy_tpl'), 'ats1');

  // Pillar 4 & 5: Compound Heading ("الخبرات العملية والتدريبية"), Skill Sub-Categories ("مهارات إبداعية" / "مهارات عملية"), and 5 World Languages
  const complexArabicCV = `
هيثم علي البهلول
الرياض، المملكة العربية السعودية
رقم الجوال: 0509988776
البريد الإلكتروني: haytham@example.com

الهدف المهني
أسعى إلى الحصول على فرصة وظيفية في بيئة عمل احترافية لتوظيف مهاراتي الإبداعية والعملية والمساهمة في تحقيق أهداف المنشأة.

المؤهلات التعليمية
بكالوريوس تصميم جرافيكي
جامعة الملك سعود - 1443هـ

الخبرات العملية والتدريبية
مصمم ومشرف محتوى - وكالة إبداع (2022م - حتى الآن)
• تصميم الهويات البصرية وإعداد التقارير الدورية.
متدرب تسويق رقمي - شركة الأفق (2021م)
• إدارة الحملات الإعلانية على منصات التواصل الاجتماعي.

الدورات التدريبية
• دورة مهارات الاتصال الإداري.
• دورة أساسيات الحاسب الآلي.

المهارات
مهارات إبداعية
• كتابة المحتوى الإبداعي
• التصميم البصري

مهارات عملية
• التنظيم وإدارة الوقت وتحديد الأولويات
• العمل ضمن فريق وتحمل ضغط العمل

اللغات
• العربية: اللغة الأم
• الإنجليزية: جيد جداً
• التركية: جيد
• الفرنسية: متوسط
• الأوردية: مبتدئ
`.trim();

  const built = generateForFixture(complexArabicCV, {
    sourceLanguage: 'ar',
    targetLanguage: 'bilingual'
  });

  // Verify compound section heading recognized independently & exact title preserved
  const expSec = built.sections.find(s => s.type === 'experience');
  assert.ok(expSec, 'Experience section must exist');
  assert.equal(expSec.titleAr, 'الخبرات العملية والتدريبية', 'Compound Arabic heading must be preserved verbatim');
  assert.equal(expSec.titleEn, 'Work & Training Experience', 'Compound English heading must be translated cleanly');
  assert.equal(expSec.items.length, 2, 'Both work and training experience entries must be parsed under experience (not merged into education)');

  const eduSec = built.sections.find(s => s.type === 'education');
  assert.equal(eduSec.items.length, 1, 'Education section must not absorb experience items');

  // Verify skills are preserved verbatim as entered without artificial sub-headers
  const skillSec = built.sections.find(s => s.type === 'skills');
  assert.ok(skillSec && skillSec.items.length >= 4, 'Expected verbatim skill lines preserved');
  assert.ok(built.ar.skills.includes('كتابة المحتوى الإبداعي'));
  assert.ok(built.ar.skills.includes('التصميم البصري'));
  assert.ok(built.ar.skills.includes('التنظيم وإدارة الوقت وتحديد الأولويات'));
  assert.ok(built.ar.skills.includes('العمل ضمن فريق وتحمل ضغط العمل'));

  // Verify all 5 languages translated with valid Latin letters (zero TranslationIncompleteError on en.languages[2..4].name)
  assert.equal(built.en.languages.length, 5);
  assert.deepEqual(
    built.en.languages.map(l => l.name),
    ['Arabic', 'English', 'Turkish', 'French', 'Urdu']
  );

  // Pillar 2: Contact info bar SVG icons, balanced `|` separators (never trailing), and unified flex spacing
  const htmlAts = renderTemplate('ats1', built, {}, 'ar');
  assert.ok(htmlAts.includes('الخبرات العملية والتدريبية'), 'Rendered ATS template must show preserved compound heading');
  assert.ok(!htmlAts.includes('مهارات عامة'), 'Rendered ATS template must NOT invent "مهارات عامة" sub-heading');
  assert.ok(htmlAts.includes('class="cv-contact"') && htmlAts.includes('gap:8px 12px'), 'Contact bar must use unified gap:8px 12px');
  assert.ok(htmlAts.includes('<svg') && htmlAts.includes('class="cv-contact-sep"'), 'Contact bar must include inline SVG icons and pipe separators');
  // 3 contact items (phone, email, city) => exactly 2 pipe separators
  const pipeMatches = htmlAts.match(/class="cv-contact-sep"/g) || [];
  assert.equal(pipeMatches.length, 2, '3 contact items must have exactly 2 pipe separators and no trailing pipe');

  // Verify archived resume referencing a deleted template + missing English language translations auto-heals gracefully
  const archivedCorrupted = JSON.parse(JSON.stringify(built));
  archivedCorrupted.en.languages[2].name = '';
  archivedCorrupted.en.languages[3].name = 'الفرنسية';
  archivedCorrupted.en.languages[4].name = '---';
  const htmlArchived = renderTemplate('green', archivedCorrupted, {}, 'bilingual');
  assert.ok(htmlArchived.includes('cv-template-ats1'), 'Archived CV with deleted template "green" must render using fallback ats1');
  assert.ok(htmlArchived.includes('Turkish') && htmlArchived.includes('French') && htmlArchived.includes('Urdu'), 'Archived CV with untranslated languages[2..4] must auto-repair cleanly');
});

test('13. Verbatim Technical & Laboratory Skills Preservation (Zero Phonetic Gibberish, Zero Shattered Slashes/Parens, Zero Invented Sub-Headers)', () => {
  const ruyufArabicCV = `
ريوف عرنان السبيعي
الرياض، المملكة العربية السعودية
رقم الجوال: 0551234567
البريد الإلكتروني: ruyuf@example.com

الهدف المهني
أسعى إلى الحصول على فرصة وظيفية في بيئة عمل احترافية لتوظيف مهاراتي العلمية والمخبرية والمساهمة في تحقيق أهداف المنشأة.

المؤهلات التعليمية
بكالوريوس أحياء
جامعة الأميرة نورة - 1445هـ

الخبرات العملية
أخصائية مختبر - مختبرات الجودة (2023م - حتى الآن)
• فحص العينات وتطبيق معايير الجودة والسلامة المخبرية.

الدورات التدريبية
• شهادة OSHA (30 ساعة) في الصناعات العامة
• معيار ISO 14001: نظام الإدارة البيئية
• شهادة NCBI
• الإنعاش القلبي الرئوي (CPR)
• برنامج مهارات الإسعافات الأولية الأساسية
• سلسلة دورات Biology Everywhere (دورات متنوعة)

المهارات
• الجودة والامتثال: ضمان ومراقبة الجودة (QA/QC)، الممارسات المخبرية الجيدة (GLP)، إجراءات التشغيل القياسية (SOP)، التدقيق الداخلي، إدارة المخاطر، السلامة المخبرية
• المهارات المخبرية: جمع ومعالجة العينات، استخلاص DNA، التقنيات النسيجية، Microtomy، الطرد المركزي، تشغيل المجاهر والأجهزة المخبرية المتقدمة
• المهارات التقنية: Microsoft Office (Word, Excel, PowerPoint, Outlook)، التوثيق المخبري، تحليل البيانات وإعداد التقارير
• المهارات الشخصية: العمل الجماعي، حل المشكلات، التفكير النقدي، إدارة الوقت، الدقة والانتباه للتفاصيل
• Microtomy
• QA/QC

اللغات
• العربية: اللغة الأم
• الإنجليزية: جيد جداً
`.trim();

  const built = generateForFixture(ruyufArabicCV, {
    sourceLanguage: 'ar',
    targetLanguage: 'ar'
  });

  const htmlAr = renderTemplate('ats1', built, {}, 'ar');

  // 1. Forbidden phonetic gibberish MUST NEVER appear anywhere
  for (const forbidden of ['قك', 'ميكرتمي', 'ميكرسفت', 'ففيك', 'xكل', 'بوربينت', 'وتلوك', 'مهارات عامة']) {
    assert.equal(htmlAr.includes(forbidden), false, `Arabic CV output must NEVER contain gibberish or invented header "${forbidden}"`);
  }

  // 2. User-entered skill lines (including slashes, parentheses, colons, and English technical terms) MUST be preserved verbatim
  assert.ok(htmlAr.includes('ضمان ومراقبة الجودة (QA/QC)'), 'QA/QC inside parentheses must remain intact and never split on "/"');
  assert.ok(htmlAr.includes('الممارسات المخبرية الجيدة (GLP)'), 'GLP must remain intact');
  assert.ok(htmlAr.includes('إجراءات التشغيل القياسية (SOP)'), 'SOP must remain intact');
  assert.ok(htmlAr.includes('Microtomy'), 'English technical term Microtomy must be preserved verbatim');
  assert.ok(htmlAr.includes('المهارات التقنية: Microsoft Office (Word, Excel, PowerPoint, Outlook)، التوثيق المخبري، تحليل البيانات وإعداد التقارير'), 'Technical skills line with Microsoft Office (...) must remain intact verbatim as entered');
  assert.ok(htmlAr.includes('سلسلة دورات Biology Everywhere (دورات متنوعة)'), 'Mixed Arabic+English course title must remain intact verbatim');

  // 3. Switching to English and Bilingual modes also renders cleanly without errors
  const htmlEn = renderTemplate('ats1', built, {}, 'en');
  assert.ok(htmlEn.includes('QA/QC') && htmlEn.includes('Microtomy') && htmlEn.includes('Microsoft Office (Word, Excel, PowerPoint, Outlook)'));
  assert.equal(/[\u0600-\u06FF]/.test(htmlEn.replace(/<[^>]+>/g, ' ')), false, 'English mode must not leak Arabic characters');

  const htmlBi = renderTemplate('ats_merged_bilingual', built, {}, 'bilingual');
  assert.ok(htmlBi.includes('QA/QC') && htmlBi.includes('Microtomy'));
});
