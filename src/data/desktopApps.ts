import {
  Bot,
  FolderKanban,
  Gamepad2,
  Mail,
  Music2,
  Settings,
  Terminal,
  User,
  type LucideIcon,
} from 'lucide-react';

export type AppId =
  | 'about'
  | 'projects'
  | 'bots'
  | 'terminal'
  | 'mail'
  | 'game'
  | 'music'
  | 'settings';

export interface DesktopAppMeta {
  id: AppId;
  icon: LucideIcon;
  accent: string;
  defaultSize: { width: number; height: number };
}

export const DESKTOP_APPS: DesktopAppMeta[] = [
  { id: 'about', icon: User, accent: '#7667FF', defaultSize: { width: 560, height: 400 } },
  { id: 'projects', icon: FolderKanban, accent: '#20C8E5', defaultSize: { width: 640, height: 440 } },
  { id: 'bots', icon: Bot, accent: '#8B5CF6', defaultSize: { width: 560, height: 410 } },
  { id: 'terminal', icon: Terminal, accent: '#10B981', defaultSize: { width: 600, height: 390 } },
  { id: 'mail', icon: Mail, accent: '#38BDF8', defaultSize: { width: 560, height: 410 } },
  { id: 'game', icon: Gamepad2, accent: '#F472B6', defaultSize: { width: 580, height: 420 } },
  { id: 'music', icon: Music2, accent: '#A78BFA', defaultSize: { width: 520, height: 390 } },
  { id: 'settings', icon: Settings, accent: '#20C8E5', defaultSize: { width: 620, height: 500 } },
];

export interface IconPosition {
  x: number;
  y: number;
}

export function getDefaultIconPositions(): Record<AppId, IconPosition> {
  const colWidth = 104;
  const rowHeight = 104;
  const startX = 24;
  const startY = 24;
  const result = {} as Record<AppId, IconPosition>;

  DESKTOP_APPS.forEach((app, idx) => {
    const col = Math.floor(idx / 5);
    const row = idx % 5;
    result[app.id] = {
      x: startX + col * colWidth,
      y: startY + row * rowHeight,
    };
  });

  return result;
}
