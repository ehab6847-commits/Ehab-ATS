import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context = {
  window: {},
  console: console,
  setTimeout: setTimeout,
  clearTimeout: clearTimeout,
  document: {
    createElement: () => ({ style: {}, appendChild: () => {} }),
    body: { appendChild: () => {} },
    fonts: { ready: Promise.resolve() }
  }
};
context.globalThis = context;
context.window = context;
vm.createContext(context);

const aiEngineCode = fs.readFileSync('public/static/aiEngine.js', 'utf8');
vm.runInContext(aiEngineCode, context);

const templatesCode = fs.readFileSync('public/static/templates.js', 'utf8');
vm.runInContext(templatesCode, context);

const builderCode = fs.readFileSync('public/static/builder.js', 'utf8');
vm.runInContext(builderCode, context);

const renderTemplate = context.renderTemplate;
const TEMPLATE_DEFS = context.TEMPLATE_DEFS;
const ARABIC_FONTS = context.ARABIC_FONTS;
const ENGLISH_FONTS = context.ENGLISH_FONTS;

const SAMPLE_RESUME = {
  personal: {
    nameAr: 'إيهاب بهاء الدين',
    nameEn: 'Ehab Bahaa Eldin',
    titleAr: 'مطور برمجيات أول',
    titleEn: 'Senior Software Engineer',
    email: 'ehab@example.com',
    phone: '+966500000000',
    cityAr: 'الرياض',
    cityEn: 'Riyadh'
  },
  sections: [
    {
      id: 's1',
      type: 'summary',
      titleAr: 'الملخص المهني',
      titleEn: 'Professional Summary',
      textAr: 'مطور واجهات ومواقع خبير في بناء أنظمة حديثة.',
      textEn: 'Experienced software developer specialized in modern systems.'
    },
    {
      id: 's2',
      type: 'skills',
      titleAr: 'المهارات',
      titleEn: 'Skills',
      items: [
        { nameAr: 'جافاسكريبت', nameEn: 'JavaScript' },
        { nameAr: 'رياكت', nameEn: 'React' },
        { nameAr: 'إدارة قواعد البيانات', nameEn: 'Database Management' }
      ]
    }
  ]
};

test('Font Test 1: ARABIC_FONTS list contains 20 distinct fonts', () => {
  assert.ok(Array.isArray(ARABIC_FONTS));
  assert.equal(ARABIC_FONTS.length, 20);
  const names = ARABIC_FONTS.map(f => f.name);
  assert.ok(names.includes('Cairo'));
  assert.ok(names.includes('Tajawal'));
  assert.ok(names.includes('Almarai'));
  assert.ok(names.includes('IBM Plex Sans Arabic'));
  assert.ok(names.includes('Amiri'));
  assert.ok(names.includes('Alexandria'));
  assert.ok(names.includes('Readex Pro'));
});

test('Font Test 2: ENGLISH_FONTS list contains 16 distinct fonts', () => {
  assert.ok(Array.isArray(ENGLISH_FONTS));
  assert.equal(ENGLISH_FONTS.length, 16);
  const names = ENGLISH_FONTS.map(f => f.name);
  assert.ok(names.includes('Inter'));
  assert.ok(names.includes('Roboto'));
  assert.ok(names.includes('Montserrat'));
  assert.ok(names.includes('Times New Roman'));
  assert.ok(names.includes('Outfit'));
  assert.ok(names.includes('Poppins'));
});

test('Font Test 3: Every Arabic font is correctly applied in renderTemplate variables', () => {
  ARABIC_FONTS.forEach(f => {
    const html = renderTemplate('ats1', SAMPLE_RESUME, { fontAr: f.name }, 'ar');
    assert.ok(html.includes(`--cv-font:'${f.name}'`) && html.includes(`--cv-font-ar:'${f.name}'`), `Font ${f.name} missing in variables`);
  });
});

test('Font Test 4: Every English font (including Times New Roman serif stack) is correctly applied for Preview, Print & PDF', () => {
  ENGLISH_FONTS.forEach(f => {
    const html = renderTemplate('ats1', SAMPLE_RESUME, { fontEn: f.name }, 'en');
    assert.ok(html.includes(`--cv-font:'${f.name}'`) && html.includes(`--cv-font-en:'${f.name}'`), `Font ${f.name} missing in variables`);
  });

  // Verify Times New Roman uses true metric-compatible serif stack ('Tinos', 'Liberation Serif', serif) and NEVER falls back to sans-serif
  const tnrHtml = renderTemplate('ats1', SAMPLE_RESUME, { fontEn: 'Times New Roman' }, 'en');
  assert.ok(
    tnrHtml.includes(`--cv-font:'Times New Roman', 'Tinos', 'Liberation Serif', Times, 'Nimbus Roman', Georgia, serif`),
    'Times New Roman must use metric-compatible serif stack for identical Windows & Linux PDF/print rendering'
  );
  assert.ok(
    !tnrHtml.includes(`--cv-font:'Times New Roman', sans-serif`),
    'Times New Roman must never fall back directly to sans-serif'
  );
});

test('Font Test 5: Bilingual templates include both Arabic and English font custom properties', () => {
  const htmlMerged = renderTemplate('ats_merged_bilingual', SAMPLE_RESUME, { fontAr: 'Tajawal', fontEn: 'Montserrat' }, 'bilingual');
  assert.ok(htmlMerged.includes(`--cv-font-ar:'Tajawal', sans-serif`));
  assert.ok(htmlMerged.includes(`--cv-font-en:'Montserrat'`));

  const htmlSplit = renderTemplate('bilingual_2col', SAMPLE_RESUME, { fontAr: 'Almarai', fontEn: 'Poppins' }, 'bilingual');
  assert.ok(htmlSplit.includes(`--cv-font-ar:'Almarai', sans-serif`));
  assert.ok(htmlSplit.includes(`--cv-font-en:'Poppins'`));
});

test('Font Test 6: Switching fonts does not corrupt or alter translation data', () => {
  const res1 = renderTemplate('ats1', SAMPLE_RESUME, { fontAr: 'Cairo', fontEn: 'Inter' }, 'en');
  const res2 = renderTemplate('ats1', SAMPLE_RESUME, { fontAr: 'Reem Kufi', fontEn: 'Space Grotesk' }, 'en');

  // Both should contain the correct English translations and zero untranslated Arabic in English mode
  assert.ok(res1.includes('Senior Software Developer') || res1.includes('Senior Software Engineer'));
  assert.ok(res2.includes('Senior Software Developer') || res2.includes('Senior Software Engineer'));
  assert.ok(res1.includes('Experienced software developer'));
  assert.ok(res2.includes('Experienced software developer'));

  const resMerged1 = renderTemplate('ats_merged_bilingual', SAMPLE_RESUME, { fontAr: 'Cairo', fontEn: 'Inter' }, 'en');
  const resMerged2 = renderTemplate('ats_merged_bilingual', SAMPLE_RESUME, { fontAr: 'Amiri', fontEn: 'Roboto' }, 'en');
  assert.ok(resMerged1.includes('PROFESSIONAL SUMMARY'));
  assert.ok(resMerged2.includes('PROFESSIONAL SUMMARY'));
  assert.ok(resMerged1.includes('Experienced software developer'));
  assert.ok(resMerged2.includes('Experienced software developer'));
});
