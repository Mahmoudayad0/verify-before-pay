# Verify Before Pay — اتأكد قبل ما تدفع

موقع عالمي لفحص مؤشرات الخطر في الروابط قبل الدفع أو إدخال كلمة السر.
**مش بيقول الموقع «آمن» أو «نصاب»** — بيعرض علامات خطر قابلة للملاحظة وبيشرحها، والمستخدم يقرر.
مفيش اتهامات علنية ومفيش قاعدة بيانات بلاغات عامة.

## المميزات

- فحص فوري داخل المتصفح (من غير خادم): تقليد علامات تجارية (Levenshtein)، IP بدل اسم،
  Punycode، حيلة `@`، روابط مختصرة، امتدادات رخيصة، كلمات ضغط (login/verify/wallet/prize)،
  منافذ غريبة، تحميل APK/EXE، تحويلات مخفية، استضافة مجانية، وغيرها.
- **51 لغة** (لغات Pi) مع اكتشاف تلقائي للغة المتصفح وقائمة اختيار بأسماء اللغات الأصلية،
  وRTL للعربية والفارسية والكردية والأردية والعبرية. ملفات اللغة بتتحمل عند الحاجة بس (`langs/*.json`).
- **PWA**: قابل للتثبيت على الموبايل، وبيشتغل أوفلاين بعد أول زيارة.
- 5 أدلة حماية بالعربية (واتساب، رسائل بنوك، وظائف وهمية، عملات رقمية، تسوق وهمي) — جاهزة للـSEO وAdSense.
- مشاركة النتيجة واتساب/نسخ، وصفحة بلاغات (حفظ محلي + إيميل اختياري).

## البنية

```
index.html  app.js  checker.js  styles.css
privacy.html  terms.html  report.html
manifest.json  sw.js  icons/  favicon.svg  og-cover.svg
langs/   (51 ملف JSON، 112 مفتاح لكل لغة)
guides/  (5 مقالات عربية)
tests/test.js  sitemap.xml  robots.txt
```

## الاختبارات

```bash
node tests/test.js
```

بيتحقق من منطق الفحص ومن إن كل لغة من الـ51 فيها كل المفاتيح وشروح المؤشرات.

## النشر مجانًا — من Termux على موبايل محمود

### الخيار 1: GitHub Pages (الأسهل)

```bash
cd ~/storage/downloads
unzip verify-before-pay.zip -d ~/verify-before-pay
cd ~/verify-before-pay
git init -b main
git add .
git commit -m "Verify Before Pay - 51 languages PWA"
gh repo create verify-before-pay --public --source=. --push
gh api repos/Mahmoudayad0/verify-before-pay/pages -X POST -f 'source[branch]=main' -f 'source[path]=/'
```

الموقع هيبقى على: `https://mahmoudayad0.github.io/verify-before-pay/`

### الخيار 2: Vercel (زي تطبيقات Pi)

```bash
cd ~/verify-before-pay
npx -y vercel deploy --prod --yes
```

## بعد النشر (خطوات النمو)

1. بدّل الدومين في `sitemap.xml` و`robots.txt` بالدومين الحقيقي.
2. سجّل الموقع في Google Search Console وابعت الـsitemap.
3. لما المحتوى والزيارات يكبروا: قدّم على Google AdSense بحساب a.mahmoudayad
   (بيحتاج غالبًا دومين خاص ومحتوى كافي وسياسة خصوصية — موجودة).
4. انشر الرابط في كل قنوات Ayad Tech ولقطة ستور وجروبات Pi وLinkedIn.

## ملحوظات

- إيميل البلاغات في `report.html` هو a.mahmoudayad@gmail.com — غيّره لو عايز إيميل مخصص.
- الأدلة التفصيلية بالعربية حاليًا؛ واجهة الفحص والشروح بكل الـ51 لغة.
- الترجمات سريعة ومعقولة لكن مش مراجعة من ناطقين أصليين لكل لغة.
