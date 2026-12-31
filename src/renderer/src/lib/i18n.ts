import type { Language } from '@shared/ipc/contracts';
import type { NavSection } from '@/hooks/useHayatStore';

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
}

export const SHELL_STRINGS: Record<Language, ShellStrings> = {
  en: {
    appSubtitle: 'Personal Life OS',
    searchPlaceholder: 'Search tasks...',
    quickCapturePlaceholder: 'Quick capture to Inbox...',
    captureButton: 'Capture',
    refreshButton: 'Refresh',
    dismissButton: 'Dismiss',
    languageToggleLabel: 'عربي',
    expandSidebar: 'Expand sidebar',
    collapseSidebar: 'Collapse sidebar',
    openSettings: 'Open Settings',
  },
  ar: {
    appSubtitle: 'نظام التشغيل الشخصي للحياة',
    searchPlaceholder: 'ابحث في المهام...',
    quickCapturePlaceholder: 'التقاط سريع إلى صندوق الوارد...',
    captureButton: 'التقاط',
    refreshButton: 'تحديث',
    dismissButton: 'إغلاق',
    languageToggleLabel: 'English',
    expandSidebar: 'توسيع القائمة',
    collapseSidebar: 'طي القائمة',
    openSettings: 'فتح الإعدادات',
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
  readonly backupTitle: string;
  readonly backupDesc: string;
  readonly createBackupBtn: string;
  readonly restoreBackupBtn: string;
  readonly confirmRestoreTitle: string;
  readonly confirmRestoreDesc: string;
  readonly cancelBtn: string;
  readonly restoreVerifyBtn: string;
  readonly lastBackupLabel: string;
}

export const SETTINGS_STRINGS: Record<Language, SettingsStrings> = {
  en: {
    title: 'Settings & Data',
    subtitle: 'Appearance, language preferences, local database diagnostics, and verified backups.',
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
    backupTitle: 'Backup and restore',
    backupDesc: 'Create a verified SQLite snapshot or restore one after explicit confirmation.',
    createBackupBtn: 'Create backup',
    restoreBackupBtn: 'Restore backup',
    confirmRestoreTitle: 'Confirm backup restore',
    confirmRestoreDesc:
      'This replaces the current local database with the selected backup after validation. A temporary safety copy is created automatically.',
    cancelBtn: 'Cancel',
    restoreVerifyBtn: 'Restore and verify',
    lastBackupLabel: 'Last backup:',
  },
  ar: {
    title: 'الإعدادات والبيانات',
    subtitle: 'المظهر، لغة الواجهة، فحص قاعدة البيانات المحلية، والنسخ الاحتياطي الموثق.',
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
    backupTitle: 'النسخ الاحتياطي والاستعادة',
    backupDesc: 'أنشئ نسخة SQLite موثقة أو استعد نسخة سابقة بعد التأكيد الصريح.',
    createBackupBtn: 'إنشاء نسخة احتياطية',
    restoreBackupBtn: 'استعادة نسخة',
    confirmRestoreTitle: 'تأكيد استعادة النسخة الاحتياطية',
    confirmRestoreDesc:
      'سيتم استبدال قاعدة البيانات الحالية بالنسخة المختارة بعد التحقق منها، مع حفظ نسخة أمان مؤقتة تلقائياً.',
    cancelBtn: 'إلغاء',
    restoreVerifyBtn: 'استعادة وتحقق',
    lastBackupLabel: 'آخر نسخة:',
  },
};
