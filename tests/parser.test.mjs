import test from 'node:test';
import assert from 'node:assert/strict';
import { generateResumeFromSmartEngine } from '../src/aiEngine.ts';

test('Smart AI Resume Parser - Noura Saleh Al-Harbi sample', () => {
  const rawText = `
الاسم: نوره صالح الحربي
المسمى الوظيفي: معلمة رياض أطفال
الجوال: 0500123456
البريد: noura.harbi@gmail.com
المدينة: القصيم، المملكة العربية السعودية

الهدف المهني:
معلمة رياض أطفال خريجة طموحة أسعى لتوظيف مهاراتي التربوية والتعليمية في بيئة محفزة للأطفال.

المؤهلات العلمية:
بكالوريوس رياض أطفال - جامعة القصيم - 2022 بمعدل 4.65 من 5 (ممتاز مع مرتبة الشرف)

الخبرات العملية:
معلمة رياض أطفال - روضة أجيال الغد (2022 - 2024)
• إعداد وتنفيذ الأنشطة التعليمية والترفيهية للأطفال
• متابعة احتياجات الأطفال اليومية والتواصل الفعال مع أولياء الأمور
• تنظيم البيئة الصفية وتعزيز مهارات التعلم المبكر

الدورات التدريبية:
- دورة صعوبات التعلم والتدخل المبكر (30 ساعة) - 2023
- دورة الإسعافات الأولية للأطفال - 2022
- مهارات التواصل الفعال وإدارة الصف - 2023

المهارات:
التعامل مع الأطفال، إعداد الأنشطة، إدارة الصف، التواصل الفعال، العمل الجماعي، مهارات الحاسب، الصبر والتحمل

اللغات:
اللغة العربية: اللغة الأم
اللغة الإنجليزية: جيد
  `;

  const jsonStr = generateResumeFromSmartEngine(rawText, 'ar');
  const parsed = JSON.parse(jsonStr);

  assert.ok(parsed.personal, 'Personal info must exist');
  assert.equal(parsed.personal.nameAr, 'نوره صالح الحربي', 'Name must match Noura Saleh Al-Harbi');
  assert.equal(parsed.personal.email, 'noura.harbi@gmail.com', 'Email must match');
  assert.equal(parsed.personal.phone, '0500123456', 'Phone must match');
  assert.ok(parsed.personal.cityAr.includes('القصيم'), 'City must include Al-Qassim');

  const summarySec = parsed.sections.find(s => s.type === 'summary');
  assert.ok(summarySec && summarySec.textAr.length > 10, 'Summary must be populated');

  const eduSec = parsed.sections.find(s => s.type === 'education');
  assert.ok(eduSec && eduSec.items.length > 0, 'Education must be populated');
  assert.ok(eduSec.items[0].degreeAr.includes('بكالوريوس رياض أطفال'), 'Degree must be extracted');
  assert.ok(eduSec.items[0].schoolAr.includes('جامعة القصيم'), 'University must be extracted');

  const expSec = parsed.sections.find(s => s.type === 'experience');
  assert.ok(expSec && expSec.items.length > 0, 'Experience must be populated');
  assert.ok(expSec.items[0].roleAr.includes('معلمة رياض أطفال'), 'Job role must be extracted');
  assert.ok(expSec.items[0].descAr.includes('تنفيذ الأنشطة'), 'Job description bullet points must be extracted');

  const trainingSec = parsed.sections.find(s => s.type === 'training');
  assert.ok(trainingSec && trainingSec.items.length >= 2, 'Training courses must be populated');

  const skillsSec = parsed.sections.find(s => s.type === 'skills');
  assert.ok(skillsSec && skillsSec.items.length >= 4, 'Skills must be populated with multiple items');

  const langSec = parsed.sections.find(s => s.type === 'languages');
  assert.ok(langSec && langSec.items.length >= 2, 'Languages must be populated');
});
