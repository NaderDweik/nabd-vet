import type { DemoMeta } from '../types';

export const meta: DemoMeta = {
  slug: 'nabd-vet',
  domain: 'nabdvet.jo',
  name: { en: 'Nabd Veterinary Clinic', ar: 'عيادة نبض البيطرية' },
  type: { en: 'Veterinary clinic', ar: 'عيادة بيطرية' },
  tagline: {
    en: 'Calm, careful care for dogs, cats, rabbits and birds in Abdoun.',
    ar: 'رعاية هادئة ودقيقة للكلاب والقطط والأرانب والطيور في عبدون.',
  },
  brief: {
    en: 'Pet owners tracked vaccines in their heads and in old phone notes. Birthdays were forgotten, weights were never written down, and every new symptom meant a long call to ask whether it could wait.',
    ar: 'كان أصحاب الحيوانات يتابعون التطعيمات في رؤوسهم أو في ملاحظات قديمة على الهاتف. تُنسى أعياد الميلاد، ولا تُدوَّن الأوزان أبداً، وكل عرض جديد يعني مكالمة طويلة لمعرفة إن كان يمكن أن ينتظر.',
  },
  solution: {
    en: 'A friendly bilingual site with a pet profile for every animal, an automatic vaccine tracker that marks doses due, overdue or done, a symptom checklist that flags urgent cases with an emergency call banner, and a weight history drawn as a live chart.',
    ar: 'موقع ودود بلغتين فيه ملف لكل حيوان، ومتتبّع تطعيمات يحدد الجرعات المستحقة والمتأخرة والمنجزة، وقائمة أعراض تُظهر الحالات العاجلة مع زر اتصال طارئ، ومخطط وزن يُرسم بشكل حيّ.',
  },
  features: {
    en: [
      'Pet profiles with age calculated from the birthday',
      'Vaccine schedule by species, marked due, overdue or done',
      'Symptom checklist with urgent-case alerts',
      'Online booking that only offers free time slots',
      'Weight history charted over time',
      'Food search: can my pet eat this, by species, with amounts',
      'Feeding calculator: grams of food a day from weight, age and activity',
      'Pet age in human years, with the life stage and what helps',
      'Night mode that follows the device and remembers your choice',
      'Medication tracker: doses by time, ticked off, with missed doses',
      'Lost pet poster filled from the pet profile, ready to print on A4',
      'First-aid cards for choking, heatstroke, bleeding and poisoning, with when to call the vet',
      'Pet diary: mood, appetite and signs by day, with a two-week summary to print for the vet',
    ],
    ar: [
      'ملفات الحيوانات مع عمر محسوب من تاريخ الميلاد',
      'جدول تطعيمات حسب النوع: مستحق أو متأخر أو منجز',
      'قائمة أعراض مع تنبيه للحالات العاجلة',
      'حجز أونلاين يعرض المواعيد المتاحة فقط',
      'مخطط تاريخ الوزن عبر الزمن',
      'بحث في الأطعمة: هل يأكل حيواني هذا؟ حسب النوع مع الكميات',
      'حاسبة التغذية: غرامات الطعام اليومية من الوزن والعمر والنشاط',
      'عمر الحيوان بالسنوات البشرية مع المرحلة العمرية وما يساعده',
      'وضع ليلي يتبع جهازك ويحفظ اختيارك',
      'متتبّع الأدوية: جرعات حسب الوقت، تعليم وجرعات فائتة',
      'ملصق حيوان مفقود يُملأ من ملف الحيوان، جاهز للطباعة بقياس A4',
      'بطاقات إسعافات أولية للاختناق وضربة الحرارة والنزيف والتسمّم، مع متى تتصل بالطبيب',
      'يوميات الحيوان: المزاج والشهية والعلامات كل يوم، مع ملخص لأسبوعين يُطبع للطبيب',
    ],
  },
  views: ['', 'pets', 'vaccines', 'book', 'team', 'food', 'feeding', 'age', 'medication', 'poster', 'first-aid', 'diary'],
  pages: {
    en: ['Home', 'My pets', 'Vaccines', 'Book a visit', 'Our vets', 'Food safety', 'Feeding', 'Pet age', 'Medication', 'Lost pet poster', 'First aid', 'Pet diary'],
    ar: ['الرئيسية', 'حيواناتي', 'التطعيمات', 'احجز موعداً', 'فريقنا', 'سلامة الطعام', 'التغذية', 'عمر الحيوان', 'الأدوية', 'ملصق مفقود', 'الإسعافات الأولية', 'يوميات الحيوان'],
  },
  palette: [
    { name: { en: 'Clinic green', ar: 'أخضر العيادة' }, hex: '#0f5a46' },
    { name: { en: 'Fresh leaf', ar: 'أخضر ورقي' }, hex: '#2fa873' },
    { name: { en: 'Sky', ar: 'سماوي' }, hex: '#8fd3f4' },
    { name: { en: 'Warm cream', ar: 'كريمي دافئ' }, hex: '#fff6e6' },
    { name: { en: 'Sunny yellow', ar: 'أصفر مشمس' }, hex: '#f6b93b' },
  ],
  fonts: [
    { role: { en: 'Headings', ar: 'العناوين' }, family: 'Fredoka' },
    { role: { en: 'Body', ar: 'النصوص' }, family: 'Quicksand' },
    { role: { en: 'Arabic headings', ar: 'العناوين العربية' }, family: 'Baloo Bhaijaan 2' },
    { role: { en: 'Arabic body', ar: 'النصوص العربية' }, family: 'Zain' },
  ],
  fontsUrl:
    'https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@400;500;600;700;800&family=Fredoka:wght@400;500;600;700&family=Quicksand:wght@400;500;600;700&family=Zain:wght@300;400;700;800&display=swap',
  themeColor: '#fff6e6',
};
