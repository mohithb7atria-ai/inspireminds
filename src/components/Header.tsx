import { Home, SlidersHorizontal } from 'lucide-react';
import { BrandLogo } from './NatureArtwork';

interface HeaderProps {
  onLogoClick: () => void;
  isAdmin?: boolean;
}

export function Header({ onLogoClick, isAdmin = false }: HeaderProps) {
  return (
    <header className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 pt-4 pb-2 sm:px-6">
      <button
        type="button"
        onClick={onLogoClick}
        aria-label="InspireMinds – Personal Growth Framework"
        className="flex min-h-[44px] min-w-0 cursor-pointer items-center gap-2.5 rounded-xl pr-2 text-left transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
      >
        <BrandLogo />
        <div className="flex min-w-0 flex-col">
          <span className="font-display truncate text-xl leading-none font-bold text-[#0c4a2b] sm:text-2xl">
            InspireMinds
          </span>
          <span className="mt-0.5 truncate text-[11px] font-semibold tracking-tight text-[#175536] sm:text-xs">
            Personal Growth Framework
          </span>
        </div>
      </button>

      <div
        className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/75 bg-white/78 px-3.5 py-2 text-sm font-bold text-[#0e4b2c] shadow-[0_6px_18px_rgba(12,60,34,0.12)] backdrop-blur-md"
        aria-label={isAdmin ? 'Admin badge' : 'Demo badge'}
      >
        {isAdmin ? (
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#0e4b2c]" aria-hidden="true" />
        ) : (
          <Home className="h-4 w-4 shrink-0 fill-[#0e4b2c] text-[#0e4b2c]" aria-hidden="true" />
        )}
        <span className="whitespace-nowrap">{isAdmin ? 'Admin' : 'Demo'}</span>
      </div>
    </header>
  );
}
