import { ArrowRight } from 'lucide-react';
import { GlowingBrainHero } from './NatureArtwork';

interface WelcomeScreenProps {
  onEnterDemo: () => void;
}

export function WelcomeScreen({ onEnterDemo }: WelcomeScreenProps) {
  return (
    <section
      className="grid gap-4 md:grid-cols-12 md:items-center md:gap-10"
      aria-labelledby="welcome-heading"
    >
      {/* Floating glowing 3D brain in upper-right sky */}
      <div className="order-1 -mt-4 -mr-2 -mb-5 flex justify-end md:order-2 md:col-span-6 md:m-0 md:justify-center">
        <div className="w-[82%] max-w-[300px] sm:w-[74%] md:w-full md:max-w-[400px]">
          <GlowingBrainHero />
        </div>
      </div>

      {/* Left-aligned Welcome copy, Demo card & glossy CTA */}
      <div className="order-2 flex flex-col gap-4 md:order-1 md:col-span-6 md:gap-5">
        <div>
          <h1
            id="welcome-heading"
            className="font-display text-[2.45rem] leading-none font-bold text-[#0b4b2c] sm:text-5xl"
          >
            Welcome
          </h1>
          <div
            className="mt-3 h-1.5 w-16 rounded-full bg-[#3ca85a]"
            aria-hidden="true"
          />
          <p className="mt-3.5 text-[15.5px] leading-relaxed font-medium text-[#133a25] sm:text-lg">
            The Personal Growth Framework helps participants explore activities, build
            practices and see their progress over time.
          </p>
        </div>

        {/* Frosted Demo Info Card */}
        <div
          className="relative flex items-center gap-4 overflow-hidden rounded-[24px] border border-white/85 bg-white/78 p-4 shadow-[0_12px_32px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-5"
          role="note"
          aria-label="Demo information"
        >
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#c9f1d1]/90 shadow-[0_0_20px_rgba(125,235,152,0.75)]"
            aria-hidden="true"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#125331] font-serif text-lg font-bold text-[#125331]">
              i
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-sans text-base font-bold text-[#0e4b2b]">
              This is a demo.
            </h2>
            <p className="mt-0.5 text-sm leading-snug font-medium text-[#1c462e]">
              There is no real account. Nothing you enter leaves this device.
              Scenarios, sample names, and simulated entries are fictional
              examples—this prototype does not provide professional
              mental-health treatment.
            </p>
          </div>
        </div>

        {/* Glossy Forest-Green Pill CTA */}
        <button
          type="button"
          onClick={onEnterDemo}
          className="relative inline-flex min-h-[56px] w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-8 py-3.5 text-lg font-bold whitespace-nowrap text-white shadow-[0_12px_28px_rgba(14,61,35,0.38),0_0_22px_rgba(120,235,165,0.28)] transition-transform duration-150 hover:-translate-y-0.5 hover:from-[#247a4c] hover:to-[#134c2c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-950 active:scale-[0.99] sm:w-auto sm:min-w-[280px] sm:self-start"
        >
          <span>Enter the demo</span>
          <ArrowRight
            className="absolute right-6 h-5 w-5 shrink-0"
            aria-hidden="true"
          />
        </button>
      </div>
    </section>
  );
}
