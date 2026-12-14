import {
  BookOpenCheck,
  Compass,
  HeartPulse,
  Navigation,
  Utensils,
} from 'lucide-react';
import { TabId } from '../types/vitaltrack';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const NAV_ITEMS: {
  id: TabId;
  label: string;
  icon: typeof Compass;
}[] = [
  { id: 'inicio', label: 'Início', icon: Compass },
  { id: 'cardapio', label: 'Cardápio', icon: Utensils },
  { id: 'diario', label: 'Diário', icon: BookOpenCheck },
  { id: 'treino', label: 'Treino & GPS', icon: Navigation },
  { id: 'saude', label: 'Saúde', icon: HeartPulse },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Menu inferior"
      className="border-t border-zinc-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95"
    >
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-5 items-center px-1 sm:px-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                isActive
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <Icon
                className={`h-[21px] w-[21px] transition-transform duration-150 ${
                  isActive ? 'scale-105 stroke-[2.25]' : 'stroke-[1.75]'
                }`}
                aria-hidden="true"
              />
              <span
                className={`mt-1 whitespace-nowrap text-[10px] leading-none tracking-tight sm:text-[11px] ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
