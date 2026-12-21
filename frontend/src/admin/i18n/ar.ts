/*
 * Every word of the admin panel. The panel is Arabic only (owner's decision), so there is one dictionary and no
 * language switch. It is kept out of src/i18n so none of it reaches the public bundle.
 */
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
        ? `محاولات كثيرة. حاول مرة أخرى بعد ${seconds} ثانية.`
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
  errors: {
    network: 'تعذّر الاتصال بالخادم. تحقق من الاتصال وحاول مرة أخرى.',
    server: 'حدث خطأ غير متوقع. حاول لاحقاً.',
    forbidden: 'ليس لديك صلاحية لهذا الإجراء.',
    conflict: 'لا يمكن تنفيذ الطلب في الحالة الحالية.',
  },
}

export type AdminDictionary = typeof ar
