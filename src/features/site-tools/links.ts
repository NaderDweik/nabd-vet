// Links in the tools row of the footer. Each tool adds one line.
export interface ToolLink { hash: string; en: string; ar: string }

export const toolLinks: ToolLink[] = [
  { hash: '#/comfort', en: 'Comfort settings', ar: 'إعدادات الراحة' },
  { hash: '#/offline', en: 'Use offline', ar: 'الاستخدام دون إنترنت' },
  { hash: '#/privacy', en: 'Your data', ar: 'بياناتك' },
  { hash: '#/passport', en: 'Pet passport', ar: 'جواز الحيوان' },
  { hash: '#/sitter', en: 'Sitter sheet', ar: 'ورقة المربّي' },
  { hash: '#/year', en: 'Year of paws', ar: 'عام مع حيواناتي' },
  { hash: '#/sessions', en: 'Pet sessions', ar: 'جلسات الحيوانات' },
  { hash: '#/manage', en: 'My session booking', ar: 'حجز الجلسة' },
  { hash: '#/desk', en: 'Team sign-in', ar: 'دخول الفريق' },
];
