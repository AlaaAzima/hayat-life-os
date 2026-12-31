import type { Language } from '@shared/ipc/contracts';
import type { NavSection } from '@/hooks/useHayatStore';

export function tr(language: Language, en: string, ar: string): string {
  return language === 'ar' ? ar : en;
}

export const NAV_LABELS: Record<Language, Record<NavSection, string>> = {
  en: {
    command: 'Command Center',
    life: 'My Life',
    goals: 'Goals & Projects',
    planner: 'Planner',
    tasks: 'Tasks & Inbox',
    habits: 'Habits & Routines',
    focus: 'Focus & Execution',
    wellbeing: 'Digital Wellbeing',
    journal: 'Journal & Reflection',
    analytics: 'Analytics & Insights',
    ai: 'AI Life Assistant',
    guide: 'How to Use HAYAT',
    settings: 'Settings',
  },
  ar: {
    command: 'لوحة التحكم',
    life: 'حياتي',
    goals: 'الأهداف والمشاريع',
    planner: 'المخطط',
    tasks: 'المهام وصندوق الوارد',
    habits: 'العادات والروتين',
    focus: 'التركيز والتنفيذ',
    wellbeing: 'العافية الرقمية',
    journal: 'اليوميات والتأمل',
    analytics: 'التحليلات والإحصائيات',
    ai: 'المساعد الذكي',
    guide: 'إزاي تستخدم التطبيق',
    settings: 'الإعدادات',
  },
};

export interface ShellStrings {
  readonly appSubtitle: string;
  readonly searchPlaceholder: string;
  readonly quickCapturePlaceholder: string;
  readonly captureButton: string;
  readonly refreshButton: string;
  readonly dismissButton: string;
  readonly languageToggleLabel: string;
  readonly expandSidebar: string;
  readonly collapseSidebar: string;
  readonly openSettings: string;
  readonly soundOnLabel: string;
  readonly soundOffLabel: string;
}

export const SHELL_STRINGS: Record<Language, ShellStrings> = {
  en: {
    appSubtitle: 'Personal Life Workspace',
    searchPlaceholder: 'Search tasks...',
    quickCapturePlaceholder: 'Quick capture to Inbox...',
    captureButton: 'Capture',
    refreshButton: 'Refresh',
    dismissButton: 'Dismiss',
    languageToggleLabel: 'عربي',
    expandSidebar: 'Expand sidebar',
    collapseSidebar: 'Collapse sidebar',
    openSettings: 'Open Settings',
    soundOnLabel: 'Mute interaction sounds',
    soundOffLabel: 'Enable interaction sounds',
  },
  ar: {
    appSubtitle: 'مساحتك الشخصية للحياة',
    searchPlaceholder: 'ابحث في المهام...',
    quickCapturePlaceholder: 'التقاط سريع إلى صندوق الوارد...',
    captureButton: 'التقاط',
    refreshButton: 'تحديث',
    dismissButton: 'إغلاق',
    languageToggleLabel: 'English',
    expandSidebar: 'توسيع القائمة',
    collapseSidebar: 'طي القائمة',
    openSettings: 'فتح الإعدادات',
    soundOnLabel: 'كتم أصوات التفاعل',
    soundOffLabel: 'تفعيل أصوات التفاعل',
  },
};

export interface SettingsStrings {
  readonly title: string;
  readonly subtitle: string;
  readonly systemStatusTitle: string;
  readonly systemStatusDesc: string;
  readonly applicationLabel: string;
  readonly runtimeLabel: string;
  readonly integrityLabel: string;
  readonly migrationsLabel: string;
  readonly dbPathLabel: string;
  readonly dbSizeLabel: string;
  readonly appearanceTitle: string;
  readonly appearanceDesc: string;
  readonly languageTitle: string;
  readonly languageDesc: string;
  readonly soundTitle: string;
  readonly soundDesc: string;
  readonly soundOnBtn: string;
  readonly soundOffBtn: string;
  readonly backupTitle: string;
  readonly backupDesc: string;
  readonly backupPlaceholder: string;
  readonly restorePlaceholder: string;
  readonly createBackupBtn: string;
  readonly restoreBackupBtn: string;
  readonly confirmRestoreTitle: string;
  readonly confirmRestoreDesc: string;
  readonly cancelBtn: string;
  readonly restoreVerifyBtn: string;
  readonly lastBackupLabel: string;
  readonly themeLabels: Record<'light' | 'dark' | 'system', string>;
}

export const SETTINGS_STRINGS: Record<Language, SettingsStrings> = {
  en: {
    title: 'Settings & Data',
    subtitle: 'Appearance, language preferences, interaction sounds, and verified backups.',
    systemStatusTitle: 'System status',
    systemStatusDesc: 'Live information from the local main process and database.',
    applicationLabel: 'Application',
    runtimeLabel: 'Runtime',
    integrityLabel: 'Database integrity',
    migrationsLabel: 'Applied migrations',
    dbPathLabel: 'Database path',
    dbSizeLabel: 'Database size',
    appearanceTitle: 'Appearance',
    appearanceDesc: 'Stored locally in the application database.',
    languageTitle: 'Language / اللغة',
    languageDesc: 'Switch interface language and reading direction (LTR / RTL). Stored locally.',
    soundTitle: 'Interaction Sounds',
    soundDesc: 'Subtle paper-click and completion chimes generated offline via Web Audio.',
    soundOnBtn: 'Sounds On',
    soundOffBtn: 'Muted',
    backupTitle: 'Backup and restore',
    backupDesc: 'Create a verified SQLite snapshot or restore one after explicit confirmation.',
    backupPlaceholder: 'Absolute path to new .db backup',
    restorePlaceholder: 'Absolute path to existing .db backup',
    createBackupBtn: 'Create backup',
    restoreBackupBtn: 'Restore backup',
    confirmRestoreTitle: 'Confirm backup restore',
    confirmRestoreDesc:
      'This replaces the current local database with the selected backup after validation. A temporary safety copy is created automatically.',
    cancelBtn: 'Cancel',
    restoreVerifyBtn: 'Restore and verify',
    lastBackupLabel: 'Last backup:',
    themeLabels: { light: 'light', dark: 'dark', system: 'system' },
  },
  ar: {
    title: 'الإعدادات والبيانات',
    subtitle: 'المظهر، لغة الواجهة، أصوات التفاعل، والنسخ الاحتياطي الموثق.',
    systemStatusTitle: 'حالة النظام',
    systemStatusDesc: 'معلومات حية من العملية الرئيسية وقاعدة البيانات المحلية.',
    applicationLabel: 'التطبيق',
    runtimeLabel: 'بيئة التشغيل',
    integrityLabel: 'سلامة قاعدة البيانات',
    migrationsLabel: 'الترحيلات المطبقة',
    dbPathLabel: 'مسار قاعدة البيانات',
    dbSizeLabel: 'حجم قاعدة البيانات',
    appearanceTitle: 'المظهر',
    appearanceDesc: 'يتم حفظ التفضيل محلياً داخل قاعدة البيانات.',
    languageTitle: 'اللغة / Language',
    languageDesc:
      'التبديل بين العربية (من اليمين لليسار) والإنجليزية (من اليسار لليمين) وحفظها محلياً.',
    soundTitle: 'أصوات التفاعل الهادئة',
    soundDesc: 'نقرات ورقية ناعمة ونغمات تحفيزية عند إتمام المهام تعمل محلياً بدون ملفات خارجية.',
    soundOnBtn: 'مفعّلة',
    soundOffBtn: 'صامتة',
    backupTitle: 'النسخ الاحتياطي والاستعادة',
    backupDesc: 'أنشئ نسخة SQLite موثقة أو استعد نسخة سابقة بعد التأكيد الصريح.',
    backupPlaceholder: 'المسار الكامل لحفظ ملف النسخة الاحتياطية .db',
    restorePlaceholder: 'المسار الكامل لملف النسخة الاحتياطية المراد استعادتها .db',
    createBackupBtn: 'إنشاء نسخة احتياطية',
    restoreBackupBtn: 'استعادة نسخة',
    confirmRestoreTitle: 'تأكيد استعادة النسخة الاحتياطية',
    confirmRestoreDesc:
      'سيتم استبدال قاعدة البيانات الحالية بالنسخة المختارة بعد التحقق منها، مع حفظ نسخة أمان مؤقتة تلقائياً.',
    cancelBtn: 'إلغاء',
    restoreVerifyBtn: 'استعادة وتحقق',
    lastBackupLabel: 'آخر نسخة:',
    themeLabels: { light: 'فاتح', dark: 'داكن', system: 'تلقائي' },
  },
};

const AR_VALUE_LABELS: Record<string, string> = {
  // Task / project / goal / session statuses
  inbox: 'صندوق الوارد',
  pending: 'قيد الانتظار',
  scheduled: 'مُجدولة',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
  postponed: 'مؤجلة',
  cancelled: 'ملغي',
  active: 'نشط',
  archived: 'مؤرشف',
  planned: 'مخطط',
  on_hold: 'متوقف مؤقتاً',
  interrupted: 'متوقفة بمقاطعة',
  paused: 'متوقف مؤقتاً',
  approved: 'تمت الموافقة',
  rejected: 'مرفوض',

  // Priorities
  low: 'منخفضة',
  medium: 'متوسطة',
  high: 'عالية',
  urgent: 'عاجلة',
  critical: 'حرجة',

  // Horizons & recurrences & routines
  annual: 'سنوي',
  quarterly: 'ربع سنوي',
  monthly: 'شهري',
  weekly: 'أسبوعي',
  daily: 'يومياً',
  weekdays: 'أيام العمل',
  weekends: 'نهاية الأسبوع',
  custom: 'مخصص',
  morning: 'صباحي',
  evening: 'مسائي',

  // Wellbeing & Journal enums
  productive: 'منتج',
  neutral: 'محايد',
  distracting: 'مشتّت',
  manual: 'يدوي',
  imported: 'مستورد',
  integration: 'تكامل',
  recorded: 'مُقاس فعلياً',
  estimated: 'تقديري',
  energized: 'نشيط ومُقبل',
  calm: 'هادئ ومطمئن',
  stressed: 'مضغوط',
  tired: 'مُرهق',

  // Interruptions & AI
  distraction: 'مشتّت',
  interruption: 'مقاطعة',
  read: 'قراءة فقط',
  reversible_write: 'تعديل قابل للتراجع',
  destructive: 'تعديل جوهري',
  user: 'أنت',
  assistant: 'مساعد حياة',
  system: 'النظام',
};

export function labelValue(language: Language, value: string): string {
  if (language !== 'ar') {
    return value;
  }
  return AR_VALUE_LABELS[value] ?? value;
}

const AR_NOTICE_MAP: Record<string, string> = {
  'Theme preference saved.': 'تم حفظ تفضيل المظهر.',
  'Backup restored and verified.': 'تمت استعادة النسخة الاحتياطية والتحقق منها.',
  'Life area created.': 'تم إنشاء مجال الحياة.',
  'Life area updated.': 'تم تحديث مجال الحياة.',
  'Life vision saved.': 'تم حفظ الرؤية الشخصية.',
  'Life vision updated.': 'تم تحديث الرؤية الشخصية.',
  'Life vision removed.': 'تم حذف الرؤية الشخصية.',
  'Goal created.': 'تم إنشاء الهدف.',
  'Goal updated.': 'تم تحديث الهدف.',
  'Milestone added.': 'تمت إضافة المرحلة.',
  'Milestone updated.': 'تم تحديث المرحلة.',
  'Milestone removed.': 'تم حذف المرحلة.',
  'Project created.': 'تم إنشاء المشروع.',
  'Project updated.': 'تم تحديث المشروع.',
  'Project milestone added.': 'تمت إضافة مرحلة المشروع.',
  'Project milestone updated.': 'تم تحديث مرحلة المشروع.',
  'Project milestone removed.': 'تم حذف مرحلة المشروع.',
  'Task saved.': 'تم حفظ المهمة.',
  'Task updated.': 'تم تحديث المهمة.',
  'Task postponed and history recorded.': 'تم تأجيل المهمة وتسجيل السبب في السجل.',
  'Dependency added.': 'تم ربط المهمة المعتمدة.',
  'Dependency removed.': 'تم إزالة الاعتمادية.',
  'Task deleted.': 'تم حذف المهمة.',
  'Availability rule updated.': 'تم تحديث قاعدة التوافر.',
  'Fixed commitment added.': 'تمت إضافة الموعد الثابت.',
  'Fixed commitment removed.': 'تم حذف الموعد الثابت.',
  'Time block scheduled.': 'تمت جدولة كتلة الوقت.',
  'Time block updated.': 'تم تحديث كتلة الوقت.',
  'Time block removed.': 'تم حذف كتلة الوقت.',
  'Approved schedule proposal applied.': 'تم اعتماد وتطبيق الخطة المقترحة.',
  'Focus session started.': 'بدأت جلسة التركيز.',
  'Focus session paused.': 'تم إيقاف جلسة التركيز مؤقتاً.',
  'Focus session resumed.': 'تم استئناف جلسة التركيز.',
  'Focus session recorded.': 'تم تسجيل جلسة التركيز.',
  'Interruption logged.': 'تم تسجيل المقاطعة.',
  'Habit created.': 'تم إنشاء العادة.',
  'Habit updated.': 'تم تحديث العادة.',
  'Habit logged.': 'تم تسجيل إنجاز العادة.',
  'Routine created.': 'تم إنشاء الروتين.',
  'Routine updated.': 'تم تحديث الروتين.',
  'Routine deleted.': 'تم حذف الروتين.',
  'AI provider settings saved.': 'تم حفظ إعدادات مزود الذكاء الاصطناعي.',
  'New AI session started.': 'بدأت جلسة محادثة ذكية جديدة.',
  'Approved AI action executed and logged.': 'تم تنفيذ إجراء المساعد الذكي وتوثيقه في السجل.',
  'AI suggestion rejected.': 'تم رفض اقتراح المساعد الذكي.',
  'App category created.': 'تم إنشاء تصنيف التطبيق.',
  'App category updated.': 'تم تحديث تصنيف التطبيق.',
  'Screen time logged.': 'تم تسجيل وقت الشاشة.',
  'Screen time records imported.': 'تم استيراد سجلات وقت الشاشة.',
  'Screen time record deleted.': 'تم حذف سجل وقت الشاشة.',
  'Distraction logged.': 'تم تسجيل المشتّت.',
  'Distraction removed.': 'تم حذف المشتّت.',
  'Phone-free session started.': 'بدأت جلسة بدون هاتف.',
  'Phone-free session updated.': 'تم تحديث جلسة بدون هاتف.',
  'Daily usage target saved.': 'تم حفظ حد الاستخدام اليومي.',
  'Usage target removed.': 'تم حذف حد الاستخدام.',
  'Reduction plan created.': 'تم إنشاء خطة التخفيض التدريجي.',
  'Reduction plan updated.': 'تم تحديث خطة التخفيض.',
  'Journal entry saved.': 'تم حفظ تدوينة اليوميات.',
  'Journal entry updated.': 'تم تحديث تدوينة اليوميات.',
  'Journal entry deleted.': 'تم حذف تدوينة اليوميات.',
  'Gratitude entry added.': 'تمت إضافة نقطة الامتنان.',
  'Gratitude entry removed.': 'تم حذف نقطة الامتنان.',
  'Reflection review saved.': 'تم حفظ المراجعة الدورية.',
  'Reflection review updated.': 'تم تحديث المراجعة الدورية.',
  'Reflection review deleted.': 'تم حذف المراجعة الدورية.',
  'Review draft generated.': 'تم توليد مسودة المراجعة من بياناتك الفعلية.',
  'Personal note saved.': 'تم حفظ الملاحظة الشخصية.',
  'Personal note updated.': 'تم تحديث الملاحظة الشخصية.',
  'Personal note deleted.': 'تم حذف الملاحظة الشخصية.',
};

export function localizeNotice(language: Language, enMessage: string): string {
  if (language !== 'ar') {
    return enMessage;
  }
  return AR_NOTICE_MAP[enMessage] ?? enMessage;
}
