// What can be booked here, when, for how many people and for how much.
export interface Item {
  id: string;
  name: { en: string; ar: string };
  about: { en: string; ar: string };
  minutes: number;
  /** people per session */
  places: number;
  /** price for one person, in fils (1000 fils = 1 JOD) */
  fils: number;
  /** 0 is Sunday */
  weekdays: number[];
  /** start times in Amman, HH:MM */
  times: string[];
}
export interface Site {
  /** first letters of every booking code */
  code: string;
  /** where the demo keeps its data in the browser */
  store: string;
  name: { en: string; ar: string };
  desk: { en: string; ar: string };
  items: Item[];
}
export const site: Site = {
  code: 'NV',
  store: 'nabd-vet:api:',
  name: { en: 'Nabd Veterinary Clinic', ar: 'عيادة نبض البيطرية' },
  desk: { en: 'Clinic desk', ar: 'مكتب العيادة' },
  items: [
    {
      id: 'puppy-school',
      name: { en: 'Puppy school', ar: 'مدرسة الجراء' },
      about: { en: 'First manners and calm play for puppies with their first vaccines.', ar: 'آداب أولى ولعب هادئ للجراء بعد التطعيمات الأولى.' },
      minutes: 45,
      places: 6,
      fils: 8000,
      weekdays: [1, 3, 6],
      times: ['11:00', '17:00'],
    },
    {
      id: 'nails-ears',
      name: { en: 'Nails and ears', ar: 'الأظافر والآذان' },
      about: { en: 'A quick trim and clean, and we show you how to do it at home.', ar: 'قصّ وتنظيف سريع، مع شرح لطريقة ذلك في البيت.' },
      minutes: 20,
      places: 3,
      fils: 6000,
      weekdays: [0, 2, 4],
      times: ['10:00', '10:30', '16:00'],
    },
    {
      id: 'first-aid',
      name: { en: 'Pet first aid', ar: 'إسعاف الحيوانات الأليفة' },
      about: { en: 'Choking, cuts and heat: what to do before you reach us.', ar: 'الاختناق والجروح والحرّ: ما يجب فعله قبل الوصول إلينا.' },
      minutes: 75,
      places: 12,
      fils: 5000,
      weekdays: [4],
      times: ['17:00'],
    },
  ],
};
