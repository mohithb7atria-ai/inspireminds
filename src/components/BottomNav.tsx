import { BarChart2, Home, Leaf, TrendingUp } from 'lucide-react';
import { ROUTES } from '../navigation.js';

export type NavTabId = 'home' | 'activities' | 'practices' | 'progress' | null;

interface BottomNavProps {
  activeTab: NavTabId;
  onNavigate: (path: string) => void;
}

const NAV_ITEMS = [
  { id: 'home', label: 'Home', path: ROUTES.HOME, Icon: Home },
  { id: 'activities', label: 'Activities', path: ROUTES.ACTIVITIES, Icon: BarChart2 },
  { id: 'practices', label: 'Practices', path: ROUTES.PRACTICES, Icon: Leaf },
  { id: 'progress', label: 'Progress', path: ROUTES.PROGRESS, Icon: TrendingUp },
] as const;

export function BottomNav({ activeTab, onNavigate }: BottomNavProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-2.5 pb-[calc(0.6rem+env(safe-area-inset-bottom,0px))] sm:px-4 sm:pb-4">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto grid w-full max-w-xl grid-cols-4 items-center gap-1 rounded-[32px] border border-white/15 bg-[#12452a]/92 p-1 shadow-[0_12px_32px_rgba(7,31,18,0.42)] backdrop-blur-md"
      >
        {NAV_ITEMS.map(({ id, label, path, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(path)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[52px] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[26px] px-1 py-1.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                isActive
                  ? 'bg-gradient-to-b from-[#6fd17e] via-[#45ab5c] to-[#2c8144] text-white shadow-[0_4px_16px_rgba(92,216,120,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)]'
                  : 'text-[#d8f1df] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 ${
                  isActive && id === 'home' ? 'fill-white text-white' : ''
                }`}
                aria-hidden="true"
              />
              <span className="max-w-full truncate text-[11px] font-bold leading-tight whitespace-nowrap sm:text-xs">
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
