import type { Language } from '../i18n';

export type ProjectCategory = 'all' | 'web' | 'ui' | 'tools';

export interface ProjectItem {
  id: string;
  category: Exclude<ProjectCategory, 'all'>;
  isSample: boolean;
  image: string;
  title: Record<Language, string>;
  shortDesc: Record<Language, string>;
  fullDesc: Record<Language, string>;
  technologies: string[];
  liveUrl: string;
  repoUrl: string;
}

export const PROJECTS_DATA: ProjectItem[] = [
  {
    id: 'akbar-os',
    category: 'web',
    isSample: true,
    image: '/src/assets/images/project_akbar_os_preview_1798271434363.jpg',
    title: {
      uz: 'Akbar OS (Namuna)',
      en: 'Akbar OS (Sample)',
      ru: 'Akbar OS (Образец)',
    },
    shortDesc: {
      uz: 'Brauzer ichidagi operatsion tizim ko‘rinishidagi portfolio.',
      en: 'Browser-based operating system style portfolio.',
      ru: 'Портфолио в стиле операционной системы в браузере.',
    },
    fullDesc: {
      uz: 'Bu namuna loyiha yozuvi. 3D xona, oynalar tizimi, ko‘p tillilik va tungi neon dizayn bilan qurilgan interaktiv portfolio konsepsiyasi.',
      en: 'This is a sample project entry. Interactive portfolio concept featuring a 3D room, window manager, localization, and night neon styling.',
      ru: 'Это образец карточки проекта. Интерактивное портфолио с 3D-комнатой, системой окон, мультиязычностью и неоновым дизайном.',
    },
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Three.js', 'Framer Motion'],
    liveUrl: '#sample-live-akbar-os',
    repoUrl: '#sample-code-akbar-os',
  },
  {
    id: 'ui-workspace',
    category: 'ui',
    isSample: true,
    image: '/src/assets/images/project_taskflow_preview_1798271434860.jpg',
    title: {
      uz: 'Interfeys paneli (Namuna)',
      en: 'Interface Panel (Sample)',
      ru: 'Панель интерфейса (Образец)',
    },
    shortDesc: {
      uz: 'Tungi shisha effektli boshqaruv paneli maketi.',
      en: 'Dark glassmorphism dashboard layout mockup.',
      ru: 'Макет панели управления с эффектом стекла.',
    },
    fullDesc: {
      uz: 'Bu namuna loyiha yozuvi. Kelajakda haqiqiy veb-loyiha tavsifi, skrinshoti va havolalari bilan almashtirilishi uchun qoldirilgan.',
      en: 'This is a sample project entry reserved to be replaced later with a real web project, screenshot, and repository links.',
      ru: 'Это образец карточки проекта, оставленный для замены на реальный проект, описание и ссылки.',
    },
    technologies: ['React', 'CSS', 'JavaScript'],
    liveUrl: '#sample-live-ui-panel',
    repoUrl: '#sample-code-ui-panel',
  },
  {
    id: 'bot-assistant-ui',
    category: 'tools',
    isSample: true,
    image: '/src/assets/images/project_bot_studio_preview_1798271435203.jpg',
    title: {
      uz: 'Bot yordamchi maketi (Namuna)',
      en: 'Bot Assistant Mockup (Sample)',
      ru: 'Макет бота-помощника (Образец)',
    },
    shortDesc: {
      uz: 'Avtomatlashtirilgan suhbat oqimi uchun namuna interfeys.',
      en: 'Sample interface for automated chat flows.',
      ru: 'Образец интерфейса для автоматических чат-сценариев.',
    },
    fullDesc: {
      uz: 'Bu namuna loyiha yozuvi. Telegram yoki veb-chat botlar uchun tayyorlangan shablon bo‘limi — keyinroq o‘z botlaringizni qo‘shishingiz mumkin.',
      en: 'This is a sample project entry. Template slot for Telegram or web bots where real projects can be added later.',
      ru: 'Это образец карточки проекта. Шаблон для Telegram или веб-ботов, который можно заменить реальными работами.',
    },
    technologies: ['HTML', 'CSS', 'JavaScript', 'React'],
    liveUrl: '#sample-live-bot-ui',
    repoUrl: '#sample-code-bot-ui',
  },
];
