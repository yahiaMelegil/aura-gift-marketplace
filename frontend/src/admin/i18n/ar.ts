/*
 * Every word of the admin panel. The panel is Arabic only (owner's decision), so there is one dictionary and no
 * language switch. It is kept out of src/i18n so none of it reaches the public bundle.
 */
/** Arabic counts: one, two, three to ten, then eleven and up. */
function secondsText(count: number) {
  if (count === 1) return 'ثانية واحدة'
  if (count === 2) return 'ثانيتين'
  const rest = count % 100
  return rest >= 3 && rest <= 10 ? `${count} ثوانٍ` : `${count} ثانية`
}

export const ar = {
  brand: 'أورا',
  panel: 'لوحة الإدارة',
  titleSuffix: 'AURA | الإدارة',
  loading: 'جارٍ التحميل…',
  skip: 'تخطَّ إلى المحتوى',
  roles: { admin: 'مدير', staff: 'موظف' },
  login: {
    title: 'تسجيل الدخول',
    intro: 'للمدير والموظفين فقط.',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    show: 'إظهار كلمة المرور',
    hide: 'إخفاء كلمة المرور',
    submit: 'دخول',
    submitting: 'جارٍ الدخول…',
    emailRequired: 'البريد الإلكتروني مطلوب.',
    emailInvalid: 'يرجى إدخال بريد إلكتروني صحيح.',
    passwordRequired: 'كلمة المرور مطلوبة.',
    wrong: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    tooMany: (seconds: number | null) =>
      seconds
        ? `محاولات كثيرة. حاول مرة أخرى بعد ${secondsText(seconds)}.`
        : 'محاولات كثيرة. حاول مرة أخرى بعد قليل.',
    notices: {
      expired: 'انتهت جلستك. سجّل الدخول من جديد.',
      idle: 'تم تسجيل خروجك لعدم النشاط.',
      signedOut: 'تم تسجيل الخروج.',
    },
  },
  nav: {
    menu: 'القائمة',
    open: 'فتح القائمة',
    close: 'إغلاق القائمة',
    main: 'التنقل الرئيسي',
    dashboard: 'الرئيسية',
    settings: 'الإعدادات',
    menus: 'القوائم',
  },
  top: { signedInAs: 'مسجّل بالدخول باسم', logout: 'تسجيل الخروج' },
  dashboard: {
    title: 'الرئيسية',
    hello: (name: string) => `أهلاً ${name}`,
    emptyTitle: 'لا توجد أقسام بعد',
    emptyText:
      'ستظهر هنا أقسام الإدارة (المنتجات والطلبات والمحتوى) عند إضافتها في المراحل القادمة.',
  },
  forbidden: {
    title: 'لا تملك صلاحية',
    text: 'هذه الصفحة غير متاحة لحسابك.',
    back: 'العودة إلى الرئيسية',
  },
  notFound: { title: 'الصفحة غير موجودة', text: 'تحقق من الرابط أو ارجع إلى الرئيسية.' },
  idle: {
    title: 'هل ما زلت هنا؟',
    text: (minutes: number) =>
      `لم نلاحظ أي نشاط. سيتم تسجيل خروجك بعد حوالي ${minutes} دقائق حمايةً للحساب.`,
    stay: 'ابقَ متصلاً',
    leave: 'تسجيل الخروج',
  },
  unreachable: {
    title: 'تعذّر الاتصال بالخادم',
    text: 'تحقق من الاتصال ثم حاول مرة أخرى.',
    retry: 'إعادة المحاولة',
  },
  common: {
    cancel: 'إلغاء',
    close: 'إغلاق',
    visible: 'ظاهر',
    hidden: 'مخفي',
    visibilityOf: (name: string) => `إظهار ${name}`,
  },
  table: {
    search: 'بحث',
    empty: 'لا توجد نتائج.',
    pages: 'الصفحات',
    previous: 'السابق',
    next: 'التالي',
    page: (page: number, last: number) => `صفحة ${page} من ${last}`,
  },
  sortable: {
    up: (name: string) => `تحريك ${name} لأعلى`,
    down: (name: string) => `تحريك ${name} لأسفل`,
    moved: (name: string, position: number, total: number) =>
      `${name} صار بالموضع ${position} من ${total}.`,
  },
  bilingual: { ar: 'بالعربية', en: 'بالإنجليزية', missing: 'ناقص' },
  form: {
    save: 'حفظ',
    saving: 'جارٍ الحفظ…',
    saved: 'تم الحفظ.',
    undo: 'تراجع عن التغييرات',
    unsaved: 'تغييرات غير محفوظة',
    fix: 'راجع الحقول المعلّمة.',
    required: 'هذا الحقل مطلوب.',
    tooLong: (max: number) => `الحد الأقصى ${max} حرفاً.`,
    leaveTitle: 'تغييرات لم تُحفظ',
    leaveText: 'إذا غادرت الصفحة الآن ستضيع التغييرات.',
    stay: 'ابقَ هنا',
    leave: 'غادر بدون حفظ',
  },
  upload: {
    choose: 'اختيار صورة',
    remove: 'حذف',
    drop: 'أو اسحب الصورة وأفلتها هنا',
    hint: (min: string) => `WebP أو PNG، حتى 8 ميغابايت، الحد الأدنى ${min} بكسل.`,
    file: (name: string) => `ملف ${name}`,
    current: (name: string) => `${name} الحالي`,
    builtIn: 'من ملفات الموقع (لم تُرفع صورة)',
    size: (width: number, height: number) => `${width}×${height} بكسل`,
    sending: (name: string) => `جارٍ رفع ${name}`,
    done: (name: string) => `تم رفع ${name}.`,
    removed: (name: string) => `تم حذف ${name}.`,
    type: 'الصيغ المقبولة: WebP أو PNG فقط.',
    heavy: 'حجم الصورة أكبر من 8 ميغابايت.',
    removeTitle: (name: string) => `حذف ${name}؟`,
    removeText: 'سيعود الموقع لاستعمال صورته الأصلية. لا يمكن استرجاع الملف المحذوف.',
  },
  menus: {
    title: 'القوائم',
    intro: 'روابط أعلى الموقع وأسفله. غيّر الترتيب بالسحب أو بالأسهم.',
    header: 'روابط الأعلى',
    footer: 'روابط الأسفل',
    edit: 'الاسم',
    editOf: (name: string) => `تعديل اسم ${name}`,
    name: 'اسم الرابط',
    label: 'النص الظاهر',
    back: 'العودة إلى القوائم',
    ordered: 'تم حفظ الترتيب.',
  },
  settings: {
    title: 'الإعدادات',
    intro: 'اسم المنصة والتواصل والتوصيل وصور الهوية. تظهر على الموقع العام عند ربطه بالخادم.',
    identity: 'الهوية',
    platformName: 'اسم المنصة',
    footerLead: 'وصف أسفل الصفحة',
    contact: 'التواصل',
    contactHint: 'الحقل الفارغ لا يظهر على الموقع.',
    phone: 'رقم الهاتف',
    email: 'البريد الإلكتروني',
    instagram: 'حساب إنستغرام',
    whatsapp: 'رقم واتساب',
    delivery: 'التوصيل',
    deliveryHint: 'بالشيكل.',
    freeFrom: 'التوصيل مجاني ابتداءً من',
    fee: 'رسوم التوصيل الافتراضية',
    pictures: 'الشعار والرمز',
    picturesHint: 'تُحفظ الصورة فور رفعها، بدون زر الحفظ.',
    logo: 'الشعار',
    mark_dark: 'الرمز الغامق (للخلفيات الفاتحة)',
    mark_light: 'الرمز الفاتح (للخلفيات الغامقة)',
    badPhone: 'أرقام فقط، ويمكن + ومسافات (6 إلى 20 خانة).',
    badHandle: 'اسم الحساب فقط، بدون رابط.',
    badAmount: 'أدخل مبلغاً بالشيكل (منزلتان بعد الفاصلة على الأكثر).',
  },
  errors: {
    network: 'تعذّر الاتصال بالخادم. تحقق من الاتصال وحاول مرة أخرى.',
    server: 'حدث خطأ غير متوقع. حاول لاحقاً.',
    forbidden: 'ليس لديك صلاحية لهذا الإجراء.',
    conflict: 'لا يمكن تنفيذ الطلب في الحالة الحالية.',
  },
}

export type AdminDictionary = typeof ar
