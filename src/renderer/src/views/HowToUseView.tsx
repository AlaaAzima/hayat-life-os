import { useState } from 'react';
import type { Language } from '@shared/ipc/contracts';
import heroWorkspaceImg from '@/assets/hero-workspace.jpg';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useHayatStore, type NavSection } from '@/hooks/useHayatStore';

interface GuideSectionItem {
  readonly id: NavSection;
  readonly badge: string;
  readonly title: Record<Language, string>;
  readonly purpose: Record<Language, string>;
  readonly steps: Record<Language, readonly string[]>;
  readonly tips: Record<Language, string>;
}

const GUIDE_SECTIONS: readonly GuideSectionItem[] = [
  {
    id: 'command',
    badge: '01',
    title: {
      en: 'Command Center (Home Dashboard)',
      ar: 'لوحة التحكم الرئيسية (Command Center)',
    },
    purpose: {
      en: 'Your daily cockpit showing live counts across active goals, overdue tasks, scheduled vs. available time, focus minutes, and habits.',
      ar: 'نقطة الانطلاق اليومية؛ تعرض إحصائيات حية للأهداف النشطة، المهام المتأخرة، الوقت المتاح مقابل المخطط، دقائق التركيز، وعادات اليوم.',
    },
    steps: {
      en: [
        'Use the top Quick Capture bar anytime to drop any thought directly into your Smart Inbox without breaking focus.',
        'Check Overdue Tasks and Today Time Blocks at the start of the day to decide immediate priorities.',
        'Monitor Delayed Goals or Active Focus Sessions in one glance.',
      ],
      ar: [
        'استخدم شريط الالتقاط السريع في أعلى التطبيق لإضافة أي مهمة أو فكرة مباشرة إلى صندوق الوارد (Smart Inbox) في أي وقت.',
        'راجع المهام المتأخرة وكتل الوقت اليومية في بداية يومك لتحديد أولوياتك.',
        'تابع الأهداف المتأخرة أو جلسة التركيز الجارية من مكان واحد.',
      ],
    },
    tips: {
      en: 'All numbers are computed live from your local SQLite database — nothing is static or hardcoded.',
      ar: 'جميع الأرقام تُحسب مباشرة من قاعدة بياناتك المحلية SQLite ولا توجد أي أرقام وهمية.',
    },
  },
  {
    id: 'life',
    badge: '02',
    title: {
      en: 'My Life (Life Areas & Life Vision)',
      ar: 'حياتي (مجالات الحياة والرؤية الشخصية)',
    },
    purpose: {
      en: 'Define the core pillars of your life (e.g., Career, Health, Learning, Family) with importance weights and long-term visions.',
      ar: 'تحديد الركائز الأساسية لحياتك (مثل: العمل، الصحة، التعلم، الأسرة) مع وزن الأهمية وكتابة رؤيتك طويلة المدى.',
    },
    steps: {
      en: [
        'Create each Life Area and assign an Importance Weight (1–5) so Analytics can compare planned attention vs. actual life balance.',
        'Write one or more Life Visions describing the direction you want to move toward.',
        'Archive any Life Area you are temporarily pausing without deleting historical tasks or analytics.',
      ],
      ar: [
        'أنشئ كل مجال حياة وحدد وزن الأهمية (من 1 إلى 5) لتظهر مقارنة التوازن لاحقاً في التحليلات.',
        'اكتب رؤية أو أكثر تصف المسار الذي تطمح للوصول إليه.',
        'يمكنك أرشفة أي مجال مؤقتاً مع الحفاظ الكامل على تاريخ المهام والبيانات.',
      ],
    },
    tips: {
      en: 'Start with 4–6 clear Life Areas; every Goal, Habit, and Task can link back to a Life Area.',
      ar: 'يفضّل البدء بـ 4 إلى 6 مجالات واضحة؛ لترتبط بها أهدافك وعاداتك ومهامك.',
    },
  },
  {
    id: 'goals',
    badge: '03',
    title: {
      en: 'Goals & Projects (Outcomes & Milestones)',
      ar: 'الأهداف والمشاريع (النتائج والمراحل)',
    },
    purpose: {
      en: 'Turn abstract intentions into measurable Goals with Milestones, then execute them through structured Projects.',
      ar: 'تحويل الأهداف إلى نتائج قابلة للقياس عبر مراحل (Milestones)، ثم تنفيذها من خلال مشاريع مرتبطة بالأهداف.',
    },
    steps: {
      en: [
        'Create a Goal linked to a Life Area, choose its horizon (short/medium/long/quarterly/annual) and target date.',
        'Break the goal down by adding Goal Milestones and checking them off as progress accumulates automatically.',
        'Switch to the Projects tab to create Projects, link them to one or more Goals, and add Project Milestones.',
      ],
      ar: [
        'أنشئ هدفاً مرتبطاً بمجال حياة مع تحديد الإطار الزمني وتاريخ الاستحقاق.',
        'قسّم الهدف إلى مراحل (Milestones)؛ عند إتمام أي مرحلة يُحدّث التقدّم تلقائياً.',
        'من تبويب المشاريع، أنشئ المشاريع واربط كل مشروع بهدف أو أكثر وأضف مراحله التنفيذية.',
      ],
    },
    tips: {
      en: 'If a Goal passes its target date or has stalled progress past expectations, HAYAT marks it as Delayed.',
      ar: 'إذا تجاوز الهدف تاريخه المستهدف دون اكتمال، يظهر تلقائياً تنبيه تأخر (Delayed) لمساعدتك في المراجعة.',
    },
  },
  {
    id: 'tasks',
    badge: '04',
    title: {
      en: 'Tasks & Smart Inbox (Capture, Prioritize & Recover)',
      ar: 'المهام وصندوق الوارد الذكي (الالتقاط والترتيب)',
    },
    purpose: {
      en: 'Organize actionable work with Smart Inbox triage, dependencies, tags, estimated duration, and honest postponement tracking.',
      ar: 'إدارة المهام عبر صندوق الوارد، التبعيات بين المهام، الوسوم، الوقت المقدّر، وتتبع التأجيلات بشفافية.',
    },
    steps: {
      en: [
        'Capture raw thoughts to Smart Inbox using the header bar or the Tasks form.',
        'Move triaged tasks to Pending, assign Priority (Urgent/High/Medium/Low), Life Area, Project, Due Date, and Estimated Minutes.',
        'Link Dependencies between tasks (HAYAT automatically prevents circular dependency loops).',
        'Use Postpone with a reason whenever you move a deadline — HAYAT preserves the original due date in task history.',
      ],
      ar: [
        'التقط الأفكار أولاً في Smart Inbox من الشريط العلوي أو صفحة المهام.',
        'نظّم المهام بنقلها إلى Pending وتحديد الأولوية، المجال، المشروع، تاريخ الاستحقاق، والمدة المقدّرة.',
        'اربط المهام المعتمدة على بعضها (يمنع النظام تلقائياً أي اعتماد دائري Circular Dependency).',
        'عند تأجيل مهمة استخدم زر Postpone مع سبب؛ يحتفظ النظام بالتاريخ الأصلي وسجل التأجيلات.',
      ],
    },
    tips: {
      en: 'Adding Estimated Minutes allows the Planner to slot your tasks automatically into free time.',
      ar: 'إدخال الوقت المقدّر (بالدقائق) يمكّن المخطط من توزيع المهام تلقائياً داخل أوقات فراغك.',
    },
  },
  {
    id: 'planner',
    badge: '05',
    title: {
      en: 'Daily & Weekly Planner (Time Blocking & Conflicts)',
      ar: 'المخطط اليومي والأسبوعي (كتل الوقت وكشف التعارض)',
    },
    purpose: {
      en: 'Schedule tasks against your real weekly availability while respecting fixed calendar events and avoiding overload.',
      ar: 'جدولة المهام بناءً على ساعات توافرك الحقيقية، مع احترام المواعيد الثابتة وكشف أي تعارض أو ضغط زائد.',
    },
    steps: {
      en: [
        'Set your realistic working window per weekday in Weekly Availability Rules.',
        'Add Fixed Calendar Events (meetings, classes, appointments) that cannot overlap with work blocks.',
        'Create Time Blocks manually (linked to tasks) or click Generate Schedule Proposal to build a non-conflicting draft.',
        'Review proposed blocks and explicitly click Apply Approved Proposal — nothing is saved without your approval.',
      ],
      ar: [
        'اضبط ساعات توافرك الواقعية لكل يوم من أيام الأسبوع في قواعد التوافر (Availability Rules).',
        'أضف المواعيد الثابتة (Calendar Events) مثل المحاضرات أو الاجتماعات.',
        'أضف كتل وقت (Time Blocks) يدوياً أو اضغط Generate Schedule Proposal لتوليد خطة مقترحة بلا تعارض.',
        'راجع الخطة المقترحة واضغط للموافقة والتطبيق — لا يُعدّل الجدول بدون تأكيدك.',
      ],
    },
    tips: {
      en: 'If planned hours exceed available hours on any day, the Planner flags an Overload warning immediately.',
      ar: 'عند تجاوز ساعات التخطيط المتاح اليومي، يظهر تحذير Overload لتعديل الجدول مبكراً.',
    },
  },
  {
    id: 'habits',
    badge: '06',
    title: {
      en: 'Habits & Routines (Consistency & Streaks)',
      ar: 'العادات والروتين (الاستمرارية والسلاسل)',
    },
    purpose: {
      en: 'Build daily, weekday, weekend, or custom habits and group them into Morning, Evening, or Custom routines.',
      ar: 'بناء عادات يومية أو مخصصة وتجميعها داخل روتين صباحي أو مسائي أو مخصص.',
    },
    steps: {
      en: [
        'Create a Habit with recurrence (daily, weekdays, weekends, or specific days) and target value/unit.',
        'Check off habits daily; HAYAT computes both Current/Best Streak and honest Completion Rate separately.',
        'Create Routines (Morning/Evening/Custom) and select ordered habits to track routine completion together.',
      ],
      ar: [
        'أنشئ عادة وحدد تكرارها (يومياً، أيام العمل، نهاية الأسبوع، أو أيام محددة) والهدف اليومي.',
        'سجّل إتمام العادة يومياً؛ يحسب التطبيق السلسلة (Streak) ومعدل الالتزام (Completion Rate) بشكل مستقل.',
        'أنشئ روتيناً صباحياً أو مسائياً واربط العادات داخله لمتابعتها كسلسلة واحدة.',
      ],
    },
    tips: {
      en: 'Missing a single occurrence never deletes your historical completion logs or best streak record.',
      ar: 'تفويت يوم واحد لا يمسح سجلاتك السابقة أو أعلى سلسلة حققتها.',
    },
  },
  {
    id: 'focus',
    badge: '07',
    title: {
      en: 'Focus & Execution (Live Timer & Actual Hours)',
      ar: 'التركيز والتنفيذ (مؤقت التركيز والوقت الفعلي)',
    },
    purpose: {
      en: 'Run distraction-tracked work sessions linked to tasks so your actual hours flow automatically into Analytics.',
      ar: 'تشغيل جلسات تركيز مرتبطة بالمهام مع تسجيل المقاطعات ليتم حساب الساعات الفعلية بدقة في التحليلات.',
    },
    steps: {
      en: [
        'Select an optional Task and target duration, then click Start Focus Session.',
        'Pause/Resume anytime, or log an Interruption with a reason while keeping execution transparent.',
        'Click Complete when done — actual duration is added automatically to the linked task’s Actual Minutes.',
      ],
      ar: [
        'اختر مهمة (اختياري) ومدة الجلسة ثم ابدأ جلسة التركيز.',
        'يمكنك الإيقاف المؤقت والاستئناف أو تسجيل أي مقاطعة (Interruption) مع ذكر السبب.',
        'عند الضغط على Complete تُسجّل الدقائق الفعلية وتُضاف تلقائياً إلى وقت المهمة الفعلي.',
      ],
    },
    tips: {
      en: 'Compare task Estimated vs. Actual minutes over time to improve how accurately you estimate.',
      ar: 'قارن الوقت المقدّر بالوقت الفعلي لكل مهمة لتحسين دقة تخطيطك مستقبلاً.',
    },
  },
  {
    id: 'wellbeing',
    badge: '08',
    title: {
      en: 'Digital Wellbeing (Screen Time, Limits & Phone-Free)',
      ar: 'العافية الرقمية (وقت الشاشة، الحدود، وجلسات بدون هاتف)',
    },
    purpose: {
      en: 'Monitor screen time manually or via CSV/JSON import, manage app categories & daily limits, log distraction triggers, and run phone-free sessions.',
      ar: 'متابعة وقت الشاشة يدوياً أو عبر استيراد CSV/JSON، تصنيف التطبيقات، وضع حدود يومية، تسجيل المشتتات، وتشغيل جلسات بدون هاتف.',
    },
    steps: {
      en: [
        'Add App Categories classified as Productive, Neutral, or Distracting.',
        'Log Screen Time manually (marking Recorded vs. Estimated) or paste CSV/JSON exports under Import Screen Time (explicitly tagged as Imported).',
        'Set Daily Usage Targets and Gradual Reduction Plans to monitor daily limits.',
        'Use Start Phone-Free Session for offline focus blocks and log Distraction Triggers whenever your attention is pulled away.',
      ],
      ar: [
        'أنشئ تصنيفات للتطبيقات (منتج Productive، محايد Neutral، مشتّت Distracting).',
        'سجّل وقت الشاشة يدوياً مع توضيح هل هو فعلي (Recorded) أم تقديري (Estimated)، أو استورد ملف CSV/JSON.',
        'حدد أهداف الاستخدام اليومي وخطط التخفيض التدريجي (Reduction Plans) لمتابعة التزامك.',
        'استخدم مؤقت Phone-Free Sessions لفترات العمل بدون هاتف وسجّل مسببات التشتت لتحليلها.',
      ],
    },
    tips: {
      en: 'Desktop transparency: HAYAT never fakes automatic Android app blocking; mobile collection uses explicit imports or a future companion integration.',
      ar: 'بكل شفافية: تطبيق سطح المكتب لا يدّعي حظر تطبيقات الهاتف تلقائياً، ويعتمد على الإدخال اليدوي أو الاستيراد وجلسات بدون هاتف.',
    },
  },
  {
    id: 'journal',
    badge: '09',
    title: {
      en: 'Journal & Reflection (Mood, Gratitude, Notes & Reviews)',
      ar: 'اليوميات والتأمل (المزاج، الامتنان، الملاحظات، والمراجعات)',
    },
    purpose: {
      en: 'Capture daily reflections, mood & energy check-ins, gratitude logs, evergreen notes, and periodic data-backed reviews.',
      ar: 'تدوين اليوميات، تتبع المزاج ومستوى الطاقة، سجل الامتنان، الملاحظات الشخصية، والمراجعات الدورية.',
    },
    steps: {
      en: [
        'Write Daily Journal Entries with date, mood (energized/calm/neutral/stressed/tired), energy level (1–5), and reflection notes.',
        'Add short Gratitude entries and store Personal Notes & Ideas pinned or linked to any Life Area.',
        'Switch to Periodic Reviews (Weekly, Monthly, Quarterly, Annual) and click Generate Review Draft to synthesize real tasks, focus hours, habits, and screen time.',
      ],
      ar: [
        'سجّل تدويناتك اليومية مع التاريخ والمزاج ومستوى الطاقة (1–5) وخلاصة التأمل اليومي.',
        'أضف نقاط الامتنان اليومية واحفظ أفكارك في الملاحظات الشخصية مع إمكانية التثبيت والربط بمجال حياة.',
        'في قسم المراجعات الدورية (أسبوعية/شهرية/ربع سنوية/سنوية) اضغط Generate Review Draft لتوليد مسودة مبنية على إنجازك الفعلي.',
      ],
    },
    tips: {
      en: 'Use the Search bar in Journal & Reflection to quickly find past entries, gratitude items, notes, or reviews.',
      ar: 'استخدم مربع البحث أعلى صفحة اليوميات للعثور السريع على أي تدوينة أو ملاحظة أو مراجعة.',
    },
  },
  {
    id: 'analytics',
    badge: '10',
    title: {
      en: 'Analytics & Insights (Real Metrics & Filters)',
      ar: 'التحليلات والإحصائيات (البيانات الحقيقية والفلاتر)',
    },
    purpose: {
      en: 'Evaluate planned vs. actual hours, life-area attention balance, goal/project progress, habit consistency, overdue trends, and screen time.',
      ar: 'مقارنة الساعات المخططة بالفعلية، توازن الاهتمام بين مجالات الحياة، تقدّم الأهداف والمشاريع، العادات، واتجاهات وقت الشاشة.',
    },
    steps: {
      en: [
        'Filter any report by custom Date Range (or quick 7d/14d/30d buttons) and optionally by a single Life Area.',
        'Check the Data Sufficiency Notice at the top: HAYAT explicitly warns when sample days/records are still small.',
        'Review the Monthly Growth Report and Screen Time Trends card alongside life-area balance bars.',
      ],
      ar: [
        'فلتر التقارير حسب الفترة الزمنية (أو أزرار 7/14/30 يوماً) وحسب مجال حياة محدد.',
        'انتبه لتنبيه كفاية البيانات (Data Sufficiency Notice)؛ ينبّهك النظام إذا كانت البيانات ما زالت قليلة.',
        'راجع تقرير النمو الشهري واتجاهات وقت الشاشة وتوزيع الجهد بين مجالات حياتك.',
      ],
    },
    tips: {
      en: 'Every chart aggregates real SQLite tables — no estimated projections are disguised as recorded metrics.',
      ar: 'كل الرسوم البيانية تُحسب من الجداول الحقيقية المخزنة محلياً بدون بيانات مصطنعة.',
    },
  },
  {
    id: 'ai',
    badge: '11',
    title: {
      en: 'AI Life Assistant & MCP Tools',
      ar: 'المساعد الذكي وبروتوكول MCP',
    },
    purpose: {
      en: 'Ask questions across your real Life OS data, draft weekly schedules or reviews, and execute approved changes via audited MCP tools.',
      ar: 'طرح أسئلة مبنية على بياناتك الحقيقية، اقتراح خطط أو مراجعات، وتنفيذ تعديلات بعد موافقتك عبر أدوات MCP الموثقة.',
    },
    steps: {
      en: [
        'By default, Local Assistant runs 100% offline. Try prompts like "Create task: Finish report", "Create habit: Read 20m", "Generate weekly plan", or "Generate weekly review".',
        'Every write proposal appears as a Pending Approval card — click Approve & Execute to run via MCP and log to Audit Logs, or Reject to discard.',
        'Optionally enable an OpenAI-compatible provider (HTTPS or localhost) with your API key encrypted locally using Windows safeStorage.',
      ],
      ar: [
        'افتراضياً يعمل المساعد المحلي 100% بدون إنترنت. جرّب كتابة أوامر مثل: "Create task: ..." أو "Create habit: ..." أو "Generate weekly plan" أو "Generate weekly review".',
        'كل تعديل مقترح يظهر في بطاقة موافقة؛ اضغط Approve & Execute لتنفيذه وتسجيله في سجل التدقيق (Audit Log) أو Reject لرفضه.',
        'يمكنك اختيارياً ربط مزود خارجي متوافق مع OpenAI عبر HTTPS مع تشفير مفتاح API محلياً عبر safeStorage.',
      ],
    },
    tips: {
      en: 'AI never silently mutates your database; every executed action leaves a permanent entry in the Audit Log.',
      ar: 'لا يقوم الذكاء الاصطناعي بأي تعديل خفي؛ كل عملية تُنفّذ بعد موافقتك وتُسجّل في Audit Logs.',
    },
  },
  {
    id: 'settings',
    badge: '12',
    title: {
      en: 'Settings, Language, Theme & Verified Backups',
      ar: 'الإعدادات، اللغة، المظهر، والنسخ الاحتياطي',
    },
    purpose: {
      en: 'Customize Light/Dark/System theme, switch Arabic/English (RTL/LTR), inspect database health, and create or restore verified SQLite backups.',
      ar: 'تخصيص المظهر (فاتح/داكن/تلقائي)، تغيير اللغة (عربي/إنجليزي)، فحص حالة قاعدة البيانات، وإنشاء أو استعادة نسخ احتياطية موثقة.',
    },
    steps: {
      en: [
        'Switch between Light, Dark, and System theme (follows Windows dark/light preference automatically).',
        'Switch between English (LTR) and العربية (RTL) in Settings or via the header language toggle button.',
        'Enter an absolute .db file path and click Create Backup anytime; before Restore, HAYAT validates schema integrity and requires confirmation.',
      ],
      ar: [
        'اختر بين الوضع الفاتح (light) أو الداكن (dark) أو التلقائي (system) المتوافق مع إعدادات ويندوز.',
        'بدّل بين العربية (RTL) والإنجليزية (LTR) من الإعدادات أو مباشرة من الزر العلوي.',
        'أنشئ نسخة احتياطية بملف .db في أي مسار؛ وعند الاستعادة يتحقق التطبيق من سلامة قاعدة البيانات والترحيلات قبل الاستبدال.',
      ],
    },
    tips: {
      en: 'Your SQLite database lives in your Windows userData folder outside the installation directory so updates preserve your data.',
      ar: 'قاعدة بياناتك محفوظة في مجلد بيانات المستخدم على ويندوز خارج مجلد التثبيت حتى لا تضيع مع التحديثات.',
    },
  },
];

export function HowToUseView(): React.JSX.Element {
  const { language, setActiveSection } = useHayatStore();
  const [filterQuery, setFilterQuery] = useState('');
  const isAr = language === 'ar';

  const normalizedQuery = filterQuery.trim().toLowerCase();
  const filtered = GUIDE_SECTIONS.filter((item) => {
    if (!normalizedQuery) return true;
    const haystack = [
      item.title.en,
      item.title.ar,
      item.purpose.en,
      item.purpose.ar,
      ...item.steps.en,
      ...item.steps.ar,
      item.tips.en,
      item.tips.ar,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {isAr ? 'إزاي تستخدم التطبيق كاملاً' : 'How to Use HAYAT (Complete Guide)'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAr
              ? 'شرح تفصيلي لكل قسم في نظام HAYAT وخطوات العمل اليومية والأسبوعية من الالتقاط حتى المراجعة.'
              : 'Complete step-by-step guide covering every module, daily/weekly workflow, privacy rule, and shortcut in HAYAT.'}
          </p>
        </div>

        <div className="w-full max-w-xs">
          <Input
            aria-label={isAr ? 'ابحث في دليل الاستخدام' : 'Search user guide'}
            placeholder={isAr ? 'ابحث داخل الدليل...' : 'Filter guide sections...'}
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
          />
        </div>
      </div>

      <Alert className="flex flex-col items-start gap-4 border-rose/50 bg-surface-subtle sm:flex-row sm:items-center">
        <img
          src={heroWorkspaceImg}
          alt=""
          className="h-20 w-28 shrink-0 rounded-lg border border-border object-cover"
        />
        <div className="space-y-1 text-xs">
          <p className="font-semibold">
            {isAr ? 'مسار التشغيل الموصى به (حلقة HAYAT الكاملة):' : 'Recommended HAYAT Loop:'}
          </p>
          <p className="text-muted-foreground">
            {isAr
              ? 'الالتقاط (Quick Capture) → التنظيم (Tasks & Goals) → الجدولة (Planner) → التنفيذ (Focus & Habits) → الوعي الرقمي (Digital Wellbeing) → التدوين والمراجعة (Journal & Analytics) → المساعدة الذكية (AI & MCP).'
              : 'Capture (Quick Inbox) → Organize (Life Areas, Goals & Projects) → Plan (Weekly Availability & Time Blocks) → Execute (Focus Timer & Habits) → Protect Attention (Digital Wellbeing) → Reflect & Adapt (Journal, Reviews & Analytics).'}
          </p>
        </div>
      </Alert>

      <div className="grid gap-5 lg:grid-cols-2">
        {filtered.map((section) => (
          <Card key={section.id} className="hayat-hover-row flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{section.badge}</Badge>
                    <CardTitle className="text-lg">{section.title[language]}</CardTitle>
                  </div>
                  <CardDescription>{section.purpose[language]}</CardDescription>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveSection(section.id)}
                >
                  {isAr ? 'افتح القسم' : 'Open'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <ol className="list-decimal space-y-1.5 ps-5 text-xs text-foreground">
                {section.steps[language].map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
              <div className="rounded-md bg-muted/60 p-2.5 text-xs text-muted-foreground">
                <strong className="text-foreground">{isAr ? 'ملاحظة مهمة: ' : 'Tip: '}</strong>
                {section.tips[language]}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
