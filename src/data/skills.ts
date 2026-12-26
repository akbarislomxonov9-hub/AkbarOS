import type { Language } from '../i18n';

export interface SkillItem {
  id: 'react' | 'html' | 'css' | 'javascript';
  name: string;
  accent: string;
  description: Record<Language, string>;
}

export interface TimelineItem {
  id: string;
  title: Record<Language, string>;
  note: Record<Language, string>;
  isSample?: boolean;
}

export const SKILLS_DATA: SkillItem[] = [
  {
    id: 'react',
    name: 'React',
    accent: '#20C8E5',
    description: {
      uz: 'Komponentlarga asoslangan interaktiv interfeyslar va holat boshqaruvi.',
      en: 'Component-driven interactive interfaces and state management.',
      ru: 'Компонентные интерактивные интерфейсы и управление состоянием.',
    },
  },
  {
    id: 'html',
    name: 'HTML',
    accent: '#F97316',
    description: {
      uz: 'Semantik, tushunarli va barcha qurilmalarga mos sahifa tuzilmasi.',
      en: 'Semantic, accessible, and well-structured web markup.',
      ru: 'Семантическая, доступная и чистая разметка веб-страниц.',
    },
  },
  {
    id: 'css',
    name: 'CSS',
    accent: '#7667FF',
    description: {
      uz: 'Moslashuvchan joylashuv, Tailwind CSS, zamonaviy animatsiyalar va dizayn.',
      en: 'Responsive layouts, Tailwind CSS, smooth animations, and styling.',
      ru: 'Адаптивная вёрстка, Tailwind CSS, плавные анимации и стилизация.',
    },
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    accent: '#FACC15',
    description: {
      uz: 'Zamonaviy ES6+ mantiqi, hodisalar va dinamik veb-ilovalar.',
      en: 'Modern ES6+ logic, events, and dynamic web applications.',
      ru: 'Современная логика ES6+, обработка событий и динамичные веб-приложения.',
    },
  },
];

export const GROWTH_TIMELINE: TimelineItem[] = [
  {
    id: 'stage-1',
    title: {
      uz: 'HTML va CSS asoslari',
      en: 'HTML & CSS foundations',
      ru: 'Основы HTML и CSS',
    },
    note: {
      uz: 'Namuna bosqich — birinchi oddiy sahifalar va moslashuvchan dizayn.',
      en: 'Sample milestone — first static pages and responsive layouts.',
      ru: 'Образец этапа — первые страницы и адаптивная вёрстка.',
    },
    isSample: true,
  },
  {
    id: 'stage-2',
    title: {
      uz: 'JavaScript mantiqi',
      en: 'JavaScript fundamentals',
      ru: 'Основы JavaScript',
    },
    note: {
      uz: 'Namuna bosqich — interaktiv tugmalar, formalar va brauzer bilan ishlash.',
      en: 'Sample milestone — interactive controls, forms, and DOM logic.',
      ru: 'Образец этапа — интерактивные элементы, формы и работа с DOM.',
    },
    isSample: true,
  },
  {
    id: 'stage-3',
    title: {
      uz: 'React va zamonaviy vositalar',
      en: 'React & modern tooling',
      ru: 'React и современные инструменты',
    },
    note: {
      uz: 'Namuna bosqich — TypeScript, Tailwind CSS va Akbar OS kabi loyihalar.',
      en: 'Sample milestone — TypeScript, Tailwind CSS, and projects like Akbar OS.',
      ru: 'Образец этапа — TypeScript, Tailwind CSS и проекты вроде Akbar OS.',
    },
    isSample: true,
  },
];
