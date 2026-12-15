// Pure food lookup for "Can my pet eat this?". No DOM. Verdicts are general guidance only.
import type { T } from '../../types';

export type Species = 'dog' | 'cat' | 'rabbit' | 'bird';
export type Verdict = 'safe' | 'treat' | 'avoid';
export type Shown = Verdict | 'unknown';
export type Rule = { verdict: Verdict; amount: T };
export type Food = { id: string; name: T; terms: string[]; note: T; rules: Partial<Record<Species, Rule>> };
export type Result = { id: string; name: T; note: T; verdict: Shown; amount: T; urgent: boolean };

export const SPECIES: Species[] = ['dog', 'cat', 'rabbit', 'bird'];

const t = (en: string, ar: string): T => ({ en, ar });
const AVOID: T = t('Do not give it. If your pet ate some, call a vet now.', 'لا تُعطِه أبداً. إن أكل منه حيوانك، اتصل بالطبيب الآن.');
const UNLISTED: T = t('Not on our list for this pet. Ask your vet before giving it.', 'غير مدرج في قائمتنا لهذا الحيوان. اسأل طبيبك قبل إعطائه.');
const ORDER: Record<Shown, number> = { avoid: 0, treat: 1, safe: 2, unknown: 3 };

export const FOODS: Food[] = [
  {
    id: 'carrot', name: t('Carrot', 'جزر'), terms: ['carrots', 'جزرة'],
    note: t('Crunchy and low in calories. A good swap for biscuits.', 'مقرمش وقليل السعرات. بديل جيد عن البسكويت.'),
    rules: {
      dog: { verdict: 'safe', amount: t('Raw or cooked, in small pieces. Keep treats to about a tenth of daily food.', 'نيء أو مطبوخ، بقطع صغيرة. اجعل الحلويات نحو عُشر طعامه اليومي.') },
      rabbit: { verdict: 'treat', amount: t('A small piece a few times a week. Hay stays the main food.', 'قطعة صغيرة بضع مرات في الأسبوع. يبقى الدريس الطعام الأساسي.') },
      bird: { verdict: 'treat', amount: t('A thin slice now and then, fresh and washed.', 'شريحة رفيعة من حين لآخر، طازجة ومغسولة.') },
    },
  },
  {
    id: 'apple', name: t('Apple', 'تفاح'), terms: ['apples', 'تفّاح'],
    note: t('Sweet, so keep it small. Seeds and core are not for pets.', 'حلو، فاجعل الكمية صغيرة. البذور والقلب لا تُعطى للحيوانات.'),
    rules: {
      dog: { verdict: 'treat', amount: t('Slices without seeds or core. A few small pieces at most.', 'شرائح بلا بذور ولا قلب. بضع قطع صغيرة كحد أقصى.') },
      rabbit: { verdict: 'treat', amount: t('A thin slice, a couple of times a week. It is sugary.', 'شريحة رفيعة مرتين في الأسبوع تقريباً. فيه سكر.') },
      bird: { verdict: 'treat', amount: t('Small pieces without seeds or pips. Fruit is a treat, not the diet.', 'قطع صغيرة بلا بذور. الفاكهة حلوى للطائر وليست غذاءه الأساسي.') },
    },
  },
  {
    id: 'chocolate', name: t('Chocolate', 'شوكولاتة'), terms: ['cocoa', 'cacao', 'dark chocolate', 'شوكولاتا', 'كاكاو'],
    note: t('Contains theobromine and caffeine. Dark chocolate is the most dangerous.', 'يحتوي على الثيوبرومين والكافيين. الشوكولاتة الداكنة هي الأخطر.'),
    rules: {
      dog: { verdict: 'avoid', amount: AVOID },
      cat: { verdict: 'avoid', amount: AVOID },
      rabbit: { verdict: 'avoid', amount: AVOID },
      bird: { verdict: 'avoid', amount: AVOID },
    },
  },
  {
    id: 'grapes', name: t('Grapes and raisins', 'عنب وزبيب'), terms: ['grape', 'grapes', 'raisin', 'raisins', 'عنب', 'زبيب'],
    note: t('Can damage the kidneys, even in small amounts. The reason is not fully known.', 'قد يُلحق ضرراً بالكلى حتى بكميات صغيرة. السبب غير معروف بالكامل.'),
    rules: {
      dog: { verdict: 'avoid', amount: AVOID },
      cat: { verdict: 'avoid', amount: AVOID },
    },
  },
  {
    id: 'onion', name: t('Onion and garlic', 'بصل وثوم'), terms: ['onion', 'onions', 'garlic', 'leek', 'بصل', 'ثوم', 'كراث'],
    note: t('Damages red blood cells. Raw, cooked and powdered all count.', 'يُتلف خلايا الدم الحمراء. النيء والمطبوخ والمسحوق كلها ضارة.'),
    rules: {
      dog: { verdict: 'avoid', amount: AVOID },
      cat: { verdict: 'avoid', amount: AVOID },
      rabbit: { verdict: 'avoid', amount: AVOID },
      bird: { verdict: 'avoid', amount: AVOID },
    },
  },
  {
    id: 'chicken', name: t('Plain cooked chicken', 'دجاج مطبوخ بلا إضافات'), terms: ['chicken', 'دجاج'],
    note: t('Good protein when plain. Remove bones and skin, and add no salt, oil or spices.', 'بروتين جيد إذا كان بلا إضافات. أزل العظام والجلد، ولا تضف ملحاً أو زيتاً أو توابل.'),
    rules: {
      dog: { verdict: 'treat', amount: t('Boneless and unseasoned. A small share of the day’s food at most.', 'بلا عظم ولا توابل. حصة صغيرة من طعامه اليومي كحد أقصى.') },
      cat: { verdict: 'treat', amount: t('A few plain pieces. Most of the diet should be complete cat food.', 'قطع قليلة بلا إضافات. معظم غذائه يجب أن يكون طعام قطط متكاملاً.') },
    },
  },
  {
    id: 'cheese', name: t('Cheese', 'جبن'), terms: ['cheese', 'جبنة'],
    note: t('Rich and salty. Many adult pets do not digest its lactose well.', 'غني ومالح. كثير من الحيوانات البالغة لا تهضم اللاكتوز فيه جيداً.'),
    rules: {
      dog: { verdict: 'treat', amount: t('A pea-sized piece now and then. Choose a low-salt kind.', 'قطعة بحجم حبة البازلاء من حين لآخر. اختر نوعاً قليل الملح.') },
      cat: { verdict: 'treat', amount: t('A tiny crumb, rarely. It is not a daily treat.', 'فتات صغير جداً ونادراً. ليس حلوى يومية.') },
      rabbit: { verdict: 'avoid', amount: t('Rabbits do not need dairy. Keep to hay and greens.', 'الأرانب لا تحتاج منتجات الألبان. اكتفِ بالدريس والخضار الورقية.') },
    },
  },
  {
    id: 'milk', name: t('Cow’s milk', 'حليب بقري'), terms: ['milk', 'dairy', 'حليب', 'لبن'],
    note: t('Most adult dogs and cats cannot digest lactose well and may get diarrhoea.', 'معظم الكلاب والقطط البالغة لا تهضم اللاكتوز جيداً وقد تصاب بالإسهال.'),
    rules: {
      dog: { verdict: 'avoid', amount: t('Not needed. Water is the best drink, and milk can upset the stomach.', 'غير ضروري. الماء أفضل شراب، والحليب قد يُسبب اضطراب المعدة.') },
      cat: { verdict: 'avoid', amount: t('Not needed. Water is the best drink, and milk can upset the stomach.', 'غير ضروري. الماء أفضل شراب، والحليب قد يُسبب اضطراب المعدة.') },
    },
  },
  {
    id: 'tuna', name: t('Tuna', 'تونة'), terms: ['tuna', 'تونا'],
    note: t('Mercury builds up over time. Keep it a rare treat, not a daily food.', 'يتراكم الزئبق فيه مع الوقت. اجعلها حلوى نادرة وليست طعاماً يومياً.'),
    rules: {
      cat: { verdict: 'treat', amount: t('Now and then, in water with no added salt or oil. A few flakes.', 'أحياناً، معلّبة في الماء بلا ملح أو زيت مضاف. بضع لقيمات.') },
    },
  },
  {
    id: 'avocado', name: t('Avocado', 'أفوكادو'), terms: ['avocado', 'أفوكادو', 'افوكادو'],
    note: t('Skin, pit and leaves contain persin. It is harmful to birds and can upset other pets.', 'القشرة والنواة والأوراق تحتوي على مادة البرسين. وهي ضارة للطيور وقد تزعج حيوانات أخرى.'),
    rules: {
      dog: { verdict: 'avoid', amount: AVOID },
      cat: { verdict: 'avoid', amount: AVOID },
      rabbit: { verdict: 'avoid', amount: AVOID },
      bird: { verdict: 'avoid', amount: AVOID },
    },
  },
  {
    id: 'iceberg', name: t('Iceberg lettuce', 'خس آيسبرغ'), terms: ['lettuce', 'iceberg', 'خس', 'آيسبرغ'],
    note: t('Mostly water, with little goodness, and it can upset a rabbit’s stomach. Darker leaves are better.', 'معظمه ماء وفيه القليل من الفائدة، وقد يزعج معدة الأرنب. الأوراق الداكنة أفضل.'),
    rules: {
      rabbit: { verdict: 'avoid', amount: t('Not recommended. Offer darker leafy greens instead.', 'لا يُنصح به. قدّم بدلاً منه خضاراً ورقية داكنة.') },
    },
  },
  {
    id: 'greens', name: t('Dark leafy greens', 'خضار ورقية داكنة'), terms: ['greens', 'spinach', 'parsley', 'romaine', 'kale', 'coriander', 'سبانخ', 'بقدونس', 'كزبرة', 'خضار'],
    note: t('Rich in fibre. Wash well and make sure they were not sprayed with pesticide.', 'غنية بالألياف. اغسلها جيداً وتأكد من أنها لم تُرشّ بالمبيدات.'),
    rules: {
      rabbit: { verdict: 'safe', amount: t('A handful a day from a mix. Vary the kinds so the tummy stays settled.', 'قبضة يومياً من خليط متنوع. بدّل الأنواع حتى تبقى معدته مستقرة.') },
      bird: { verdict: 'safe', amount: t('A small amount a day, fresh and washed.', 'كمية صغيرة يومياً، طازجة ومغسولة.') },
    },
  },
  {
    id: 'hay', name: t('Timothy hay', 'دريس التيموثي'), terms: ['hay', 'timothy', 'دريس', 'تيموثي'],
    note: t('Fresh grass hay should make up most of a rabbit’s diet.', 'ينبغي أن يشكّل الدريس الطازج معظم غذاء الأرنب.'),
    rules: {
      rabbit: { verdict: 'safe', amount: t('Unlimited and fresh. It is most of the daily diet.', 'بلا حد ومتجدد. هو معظم غذائه اليومي.') },
    },
  },
  {
    id: 'seeds', name: t('Sunflower and seed mixes', 'بذور دوار الشمس وخلطات البذور'), terms: ['seed', 'seeds', 'sunflower', 'بذور', 'دوار الشمس'],
    note: t('High in fat. Seeds are a treat; pellets should be the base of the diet.', 'عالية الدهون. البذور حلوى، والحبوب المتوازنة هي أساس الغذاء.'),
    rules: {
      bird: { verdict: 'treat', amount: t('A pinch a day at most. Pellets should be the base.', 'قرصة واحدة في اليوم كحد أقصى. الحبوب المتوازنة هي الأساس.') },
    },
  },
  {
    id: 'caffeine', name: t('Tea and coffee', 'الشاي والقهوة'), terms: ['tea', 'coffee', 'caffeine', 'شاي', 'قهوة', 'كافيين'],
    note: t('Caffeine is a stimulant. A small sip can cause a fast heartbeat and shaking.', 'الكافيين منبّه. حتى رشفة صغيرة قد تسبب تسارع النبض والرعشة.'),
    rules: {
      dog: { verdict: 'avoid', amount: AVOID },
      cat: { verdict: 'avoid', amount: AVOID },
      bird: { verdict: 'avoid', amount: AVOID },
    },
  },
  {
    id: 'xylitol', name: t('Xylitol (sugar-free gum and sweets)', 'الزيليتول (علكة وحلوى خالية من السكر)'), terms: ['xylitol', 'sugar free', 'sugar-free', 'gum', 'زيليتول', 'الزيليتول', 'علكة', 'خالي من السكر'],
    note: t('A sugar substitute. It makes a dog’s blood sugar drop fast and can harm the liver.', 'بديل للسكر. يُسقط سكر دم الكلب بسرعة ويضر الكبد.'),
    rules: {
      dog: { verdict: 'avoid', amount: AVOID },
    },
  },
  {
    id: 'alcohol', name: t('Alcohol', 'الكحول'), terms: ['alcohol', 'beer', 'wine', 'raw dough', 'dough', 'بيرة', 'نبيذ', 'خمر', 'عجين'],
    note: t('Even a little can cause vomiting, weakness and collapse. Raw bread dough is also dangerous because it swells and makes alcohol in the stomach.', 'حتى القليل منه قد يسبب القيء والضعف والانهيار. وعجين الخبز النيء خطر أيضاً لأنه ينتفخ ويُنتج الكحول في المعدة.'),
    rules: {
      dog: { verdict: 'avoid', amount: AVOID },
      cat: { verdict: 'avoid', amount: AVOID },
      rabbit: { verdict: 'avoid', amount: AVOID },
      bird: { verdict: 'avoid', amount: AVOID },
    },
  },
  {
    id: 'macadamia', name: t('Macadamia nuts', 'جوز المكاديميا'), terms: ['macadamia', 'nuts', 'مكاديميا', 'مكسرات'],
    note: t('Can cause weakness, vomiting and shaking in dogs, even from a few nuts.', 'قد يسبب الضعف والقيء والرعشة للكلاب، حتى من حبات قليلة.'),
    rules: {
      dog: { verdict: 'avoid', amount: AVOID },
    },
  },
  {
    id: 'peanut', name: t('Peanut butter', 'زبدة الفول السوداني'), terms: ['peanut', 'peanut butter', 'فول سوداني', 'زبدة الفول'],
    note: t('A useful treat if it has no xylitol, sugar or added salt.', 'حلوى مفيدة إذا كانت خالية من الزيليتول والسكر والملح المضاف.'),
    rules: {
      dog: { verdict: 'treat', amount: t('A small spoon now and then. Check the label for xylitol first.', 'ملعقة صغيرة من حين لآخر. تحقق من الملصق أولاً ليتأكد خلوها من الزيليتول.') },
    },
  },
];

/** Lower-case, strip Arabic marks and accents, unify common letter forms, drop punctuation. */
export function normalize(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/ـ/g, '')
    .replace(/[آأإٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Verdict for one food and one kind of pet. Foods with no rule for that pet are "unknown". */
export function verdictFor(food: Food, species: Species): Result['verdict'] {
  return food.rules[species]?.verdict ?? 'unknown';
}

const STOP = new Set(['and', 'the', 'for', 'with', 'can', 'eat', 'pet', 'dog', 'cat', 'من', 'مع', 'في']);

function matches(food: Food, q: string): boolean {
  const haystack = [food.name.en, food.name.ar, ...food.terms].map(normalize);
  if (haystack.some((h) => h.includes(q))) return true;
  // Any real word counts, so "chocolate cake" still finds chocolate. Danger shows first in the results.
  const words = q.split(' ').filter((w) => w.length > 2 && !STOP.has(w));
  return words.length > 1 && words.some((w) => haystack.some((h) => h.includes(w)));
}

/**
 * Foods for a search, most dangerous first. An empty or punctuation-only search returns the whole list.
 * Results keep the list order inside each verdict group (sort is stable).
 */
export function lookup(query: string, species: Species): Result[] {
  const q = normalize(query);
  const rows = FOODS.filter((f) => q === '' || matches(f, q)).map((f) => {
    const rule = f.rules[species];
    return {
      id: f.id,
      name: f.name,
      note: f.note,
      verdict: verdictFor(f, species),
      amount: rule?.amount ?? UNLISTED,
      urgent: rule?.amount === AVOID,
    };
  });
  return rows.sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict]);
}
