import { ArrowLeft } from 'lucide-react';

interface ComingSoonScreenProps {
  title: string;
  description: string;
  emptyState: string;
  onBackHome: () => void;
}

export function ComingSoonScreen({
  title,
  description,
  emptyState,
  onBackHome,
}: ComingSoonScreenProps) {
  return (
    <section
      className="mx-auto flex w-full max-w-xl flex-col gap-4"
      aria-labelledby="section-page-heading"
    >
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 self-start rounded-full border border-white/80 bg-white/78 px-4 py-2 text-sm font-bold whitespace-nowrap text-[#0e4b2c] shadow-[0_6px_16px_rgba(12,60,34,0.12)] backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Back to home</span>
      </button>

      <div className="rounded-[26px] border border-white/85 bg-white/82 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-7">
        <p className="text-xs font-bold tracking-wide text-[#1f6a41]">
          Coming soon
        </p>
        <h1
          id="section-page-heading"
          className="font-display mt-1 text-3xl font-bold text-[#0b4b2c]"
        >
          {title}
        </h1>
        <div
          className="mt-2.5 h-1.5 w-14 rounded-full bg-[#3ca85a]"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm leading-relaxed font-medium text-[#1c462e] sm:text-base">
          {description}
        </p>

        <div className="mt-5 rounded-2xl border border-dashed border-emerald-800/30 bg-[#eef8ef]/85 px-4 py-5 text-center">
          <p className="text-sm font-semibold text-[#235437]">{emptyState}</p>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="mt-5 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-5 py-3 text-sm font-bold whitespace-nowrap text-white shadow-[0_10px_24px_rgba(14,61,35,0.3)] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-950"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Back to home</span>
        </button>
      </div>
    </section>
  );
}
