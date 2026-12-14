import { ArrowRight, BarChart2, Leaf, TrendingUp } from 'lucide-react';
import { ROUTES } from '../navigation.js';
import { getNicknameInitial } from '../session.js';

interface HomeScreenProps {
  nickname: string;
  onNavigate: (path: string) => void;
}

export function HomeScreen({ nickname, onNavigate }: HomeScreenProps) {
  const initial = getNicknameInitial(nickname);

  const cards = [
    {
      id: 'profile',
      title: 'My profile',
      description: 'Your demo nickname.',
      meta: nickname,
      path: ROUTES.PROFILE,
    },
    {
      id: 'activities',
      title: 'Activities',
      description: 'Things to try.',
      meta: null,
      path: ROUTES.ACTIVITIES,
    },
    {
      id: 'practices',
      title: 'Practices',
      description: 'Habits to build.',
      meta: null,
      path: ROUTES.PRACTICES,
    },
    {
      id: 'progress',
      title: 'Progress',
      description: 'How you are doing.',
      meta: null,
      path: ROUTES.PROGRESS,
    },
  ] as const;

  return (
    <section className="flex flex-col gap-5" aria-labelledby="home-heading">
      <div>
        <h1
          id="home-heading"
          className="font-display text-3xl font-bold text-[#0b4b2c] sm:text-4xl"
        >
          Hello, {nickname}!
        </h1>
        <div
          className="mt-2.5 h-1.5 w-14 rounded-full bg-[#3ca85a]"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm leading-relaxed font-medium text-[#133a25] sm:text-base">
          Choose a section to open. You can come back here at any time.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onNavigate(card.path)}
            className="group flex min-h-[82px] w-full cursor-pointer items-center gap-3.5 rounded-[22px] border border-white/85 bg-white/80 p-4 text-left shadow-[0_12px_30px_rgba(12,62,36,0.12)] backdrop-blur-lg transition-all duration-150 hover:-translate-y-0.5 hover:bg-white/92 hover:shadow-[0_16px_34px_rgba(12,62,36,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
          >
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#c9f1d1]/90 text-[#125331] shadow-[0_0_16px_rgba(125,235,152,0.55)]"
              aria-hidden="true"
            >
              {card.id === 'profile' ? (
                <span className="font-display text-lg font-bold">{initial}</span>
              ) : card.id === 'activities' ? (
                <BarChart2 className="h-5 w-5" />
              ) : card.id === 'practices' ? (
                <Leaf className="h-5 w-5" />
              ) : (
                <TrendingUp className="h-5 w-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-base font-bold text-[#0e4b2b]">
                  {card.title}
                </span>
                {card.meta ? (
                  <span className="truncate text-xs font-bold text-[#1f6a41]">
                    {card.meta}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 text-sm font-medium text-[#2c573d]">
                {card.description}
              </p>
            </div>

            <ArrowRight
              className="h-4 w-4 shrink-0 text-[#1c663e] transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </section>
  );
}
