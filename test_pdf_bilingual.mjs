import fs from 'fs';
import { renderPdfFromHtml } from './src/pdfService.ts';

// Load templates.js & aiEngine.js
const templatesCode = fs.readFileSync('./public/static/templates.js', 'utf-8');
const aiEngineCode = fs.readFileSync('./public/static/aiEngine.js', 'utf-8');

const ctx = { window: {}, console };
const loadFn = new Function('window', 'console', templatesCode + '\n' + aiEngineCode + '\nreturn { buildBilingualResume: window.buildBilingualResume, renderTemplate: renderTemplate };');
const { buildBilingualResume, renderTemplate } = loadFn(ctx.window, console);

const sampleCv = `
عبدالرحمن محمد القحطاني
الموقع: أبها، المملكة العربية السعودية
رقم الهاتف: 0507525342
البريد الإلكتروني: abodh2391@gmail.com
الهدف المهني
فني ميكانيكا طموح حاصل على تخصص في تقنية المحركات والمركبات، أمتلك معرفة أساسية في صيانة المركبات وتشخيص الأعطال والأنظمة الميكانيكية. أسعى للانضمام إلى بيئة عمل احترافية أساهم من خلالها في تطوير مهاراتي الفنية، وتحقيق أهداف المنشأة، والالتزام بمعايير الجودة والسلامة.
التعليم
الكلية التقنية
قسم التقنية الميكانيكية – تخصص تقنية المحركات والمركبات
الخبرات العملية
متدرب صيانة محركات ومركبات – تدريب تعاوني
المساعدة في فحص وصيانة محركات ومكونات المركبات.
تطبيق إجراءات الصيانة الوقائية وتشخيص الأعطال الأساسية.
استخدام الأدوات والمعدات الفنية وفق إجراءات السلامة.
فني صيانة مركبات – خبرة عملية
تنفيذ أعمال الفحص والصيانة الأساسية للمركبات.
المساعدة في اكتشاف الأعطال الميكانيكية ومعالجتها.
متابعة حالة المركبات والتأكد من جاهزيتها للتشغيل.
الدورات التدريبية
مهارات الحاسب الآلي.
خدمة العملاء.
مهارات الاتصال الإداري.
المهارات
صيانة وفحص المركبات.
تشخيص الأعطال الميكانيكية الأساسية.
استخدام الأدوات والمعدات الفنية.
تطبيق إجراءات السلامة المهنية.
العمل ضمن فريق.
مهارات التواصل والتعامل مع العملاء.
إدارة الوقت وتنظيم المهام.
القدرة على التعلم وحل المشكلات.
اللغات
العربية: اللغة الأم.
الإنجليزية: جيد.
`;

async function testPdf() {
  console.log("Building bilingual data...");
  const data = buildBilingualResume(sampleCv, 'test-pdf-1');
  const cust = { fontAr: 'Cairo', fontEn: 'Inter', fontSize: 10.5, margin: 20 };
  const html = renderTemplate('ats_merged_bilingual', data, cust, 'bilingual');
  
  console.log("Rendering PDF with Puppeteer...");
  const pdfBytes = await renderPdfFromHtml(html);
  fs.writeFileSync('output_bilingual_test.pdf', Buffer.from(pdfBytes));
  console.log("PDF generated successfully! Size:", pdfBytes.length, "bytes");
}

testPdf();
