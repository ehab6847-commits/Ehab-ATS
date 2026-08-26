import fs from 'fs';
import { renderPdfFromHtml } from './src/pdfService.ts';

const fullSampleHtml = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=794, initial-scale=1">
  <title>محمد نجر الدوسري</title>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
</head>
<body class="font-cairo">
  <div class="cv-page" data-pdf-root="true" dir="rtl" style="--cv-color:#0f172a;--cv-accent:#0284c7;--cv-fs:13px;--cv-lh:1.55;font-family:'Cairo',sans-serif;">
    <div class="cv-inner" style="padding:28px 32px;">
      <header class="cv-header-center" style="text-align:center;margin-bottom:16px;">
        <h1 class="cv-name" style="font-size:26px;font-weight:900;color:#0f172a;margin:0 0 4px;">محمد نجر الدوسري</h1>
        <div class="cv-jobtitle" style="font-size:15px;font-weight:700;color:#0284c7;margin-bottom:8px;">أخصائي تسويق وعلاقات عامة</div>
        <div class="cv-contact" style="display:flex;justify-content:center;gap:16px;font-size:12px;color:#475569;">
          <span>0501234567</span>
          <span>mohammed@example.com</span>
          <span>الرياض، المملكة العربية السعودية</span>
        </div>
      </header>

      <section class="cv-section" style="margin-bottom:14px;">
        <h2 class="cv-sec-title" style="font-size:14px;font-weight:800;color:#0f172a;border-bottom:2px solid #0284c7;padding-bottom:4px;margin:0 0 8px;">الملخص المهني</h2>
        <div class="cv-item cv-summary-text" style="font-size:12.5px;color:#334155;line-height:1.6;">
          أخصائي تسويق متميز بخبرة تزيد عن 6 سنوات في تخطيط وتنفيذ الحملات الترويجية الرقمية وإدارة الهوية المؤسسية للشركات.
        </div>
      </section>

      <section class="cv-section" style="margin-bottom:14px;">
        <h2 class="cv-sec-title" style="font-size:14px;font-weight:800;color:#0f172a;border-bottom:2px solid #0284c7;padding-bottom:4px;margin:0 0 8px;">الخبرات المهنية</h2>
        <div class="cv-item" style="margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;font-weight:700;font-size:13px;color:#0f172a;">
            <span>مدير تسويق رقمي — شركة الرواد للتجارة</span>
            <span>2021 — حتى الآن</span>
          </div>
          <div style="font-size:12px;color:#334155;margin-top:4px;line-height:1.5;">
            • قيادة فريق التسويق الرقمي وزيادة المبيعات بنسبة 40% خلال عامين.<br>
            • إدارة الميزانيات الإعلانية على منصات التواصل الاجتماعي وتحسين العائد على الاستثمار.
          </div>
        </div>
      </section>

      <section class="cv-section" style="margin-bottom:14px;">
        <h2 class="cv-sec-title" style="font-size:14px;font-weight:800;color:#0f172a;border-bottom:2px solid #0284c7;padding-bottom:4px;margin:0 0 8px;">التعليم والمؤهلات</h2>
        <div class="cv-item">
          <div style="display:flex;justify-content:space-between;font-weight:700;font-size:13px;color:#0f172a;">
            <span>بكالوريوس إدارة أعمال وتسويق — جامعة الملك سعود</span>
            <span>2019</span>
          </div>
        </div>
      </section>

      <section class="cv-section" style="margin-bottom:14px;">
        <h2 class="cv-sec-title" style="font-size:14px;font-weight:800;color:#0f172a;border-bottom:2px solid #0284c7;padding-bottom:4px;margin:0 0 8px;">المهارات والكفاءات</h2>
        <div style="display:flex;flex-wrap:wrap;gap:8px;font-size:12px;">
          <span style="background:#e0f2fe;color:#0369a1;padding:4px 10px;border-radius:4px;font-weight:700;">التسويق الرقمي</span>
          <span style="background:#e0f2fe;color:#0369a1;padding:4px 10px;border-radius:4px;font-weight:700;">إدارة الحملات الإعلانية</span>
          <span style="background:#e0f2fe;color:#0369a1;padding:4px 10px;border-radius:4px;font-weight:700;">تحليل البيانات SEO/SEM</span>
          <span style="background:#e0f2fe;color:#0369a1;padding:4px 10px;border-radius:4px;font-weight:700;">التواصل الفعال والتفاوض</span>
        </div>
      </section>

      <section class="cv-section">
        <h2 class="cv-sec-title" style="font-size:14px;font-weight:800;color:#0f172a;border-bottom:2px solid #0284c7;padding-bottom:4px;margin:0 0 8px;">اللغات</h2>
        <div style="font-size:12px;color:#334155;">
          • اللغة العربية: اللغة الأم (ممتاز)<br>
          • اللغة الإنجليزية: طلاقة مهنية كاملة (متقدم)
        </div>
      </section>
    </div>
  </div>
</body>
</html>
`;

console.log('--- Starting Comprehensive PDF Export Test ---');
const t0 = performance.now();
const pdfBuffer = await renderPdfFromHtml(fullSampleHtml);
const t1 = performance.now();

fs.writeFileSync('test_output.pdf', Buffer.from(pdfBuffer));
console.log(`✓ PDF Generated successfully in ${(t1 - t0).toFixed(0)} ms!`);
console.log(`✓ File size: ${pdfBuffer.length} bytes`);

// Inspect vector text content inside generated PDF
const pdfText = Buffer.from(pdfBuffer).toString('latin1');
const hasStreamText = pdfText.includes('stream');
console.log(`✓ PDF contains binary vector streams: ${hasStreamText}`);
console.log(`✓ File saved to: test_output.pdf`);
