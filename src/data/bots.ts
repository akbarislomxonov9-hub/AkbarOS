import type { Language } from '../i18n';

export interface BotMessage {
  sender: 'user' | 'bot';
  text: Record<Language, string>;
}

export interface BotItem {
  id: string;
  handle: string;
  isSample: boolean;
  url: string;
  name: Record<Language, string>;
  description: Record<Language, string>;
  messages: BotMessage[];
}

export const BOTS_DATA: BotItem[] = [
  {
    id: 'sample-helper-bot',
    handle: '@namuna_helper_bot',
    isSample: true,
    url: 'https://t.me/',
    name: {
      uz: 'Yordamchi Bot (Namuna)',
      en: 'Helper Bot (Sample)',
      ru: 'Бот-помощник (Образец)',
    },
    description: {
      uz: 'Savol-javob va tezkor menyu uchun namuna bot ssenariysi.',
      en: 'Sample bot scenario for quick menus and answers.',
      ru: 'Образец сценария бота для быстрого меню и ответов.',
    },
    messages: [
      {
        sender: 'user',
        text: { uz: '/start', en: '/start', ru: '/start' },
      },
      {
        sender: 'bot',
        text: {
          uz: 'Salom! Bu namuna bot chati. Qaysi bo‘limni ko‘ramiz?',
          en: 'Hello! This is a sample bot chat. Which section would you like?',
          ru: 'Привет! Это образец чата бота. Какой раздел открыть?',
        },
      },
      {
        sender: 'user',
        text: { uz: 'Loyihalar', en: 'Projects', ru: 'Проекты' },
      },
      {
        sender: 'bot',
        text: {
          uz: 'Haqiqiy bot havolasini data faylidan almashtirishingiz mumkin.',
          en: 'You can replace the real bot link right inside the data file.',
          ru: 'Вы можете заменить ссылку на реального бота в файле данных.',
        },
      },
    ],
  },
  {
    id: 'sample-notes-bot',
    handle: '@namuna_eslatma_bot',
    isSample: true,
    url: 'https://t.me/',
    name: {
      uz: 'Eslatma Bot (Namuna)',
      en: 'Reminder Bot (Sample)',
      ru: 'Бот-напоминание (Образец)',
    },
    description: {
      uz: 'Kundalik vazifalarni yozib borish uchun namuna chat oqimi.',
      en: 'Sample chat flow for quick daily notes and tasks.',
      ru: 'Образец диалога для быстрых заметок и задач.',
    },
    messages: [
      {
        sender: 'user',
        text: {
          uz: 'React darsini takrorlash',
          en: 'Review React hooks',
          ru: 'Повторить хуки React',
        },
      },
      {
        sender: 'bot',
        text: {
          uz: 'Namuna: vazifa ro‘yxatga qo‘shildi.',
          en: 'Sample: task added to your list.',
          ru: 'Образец: задача добавлена в список.',
        },
      },
      {
        sender: 'user',
        text: {
          uz: 'Ro‘yxatni ko‘rsat',
          en: 'Show list',
          ru: 'Показать список',
        },
      },
      {
        sender: 'bot',
        text: {
          uz: '1) React darsini takrorlash',
          en: '1) Review React hooks',
          ru: '1) Повторить хуки React',
        },
      },
    ],
  },
];
