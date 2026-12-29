import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Info,
  Sparkles,
} from 'lucide-react';
import { getEstimatedPracticeDuration } from '../outcomeMappings.js';
import type { PracticeRecord } from './AdminActivityForm';

export interface ActiveOutcomeContext {
  activityId: string;
  activityName: string;
  selectedChoice: string;
  outcomeId: string;
  outcomeLabel: string;
  explanation: string;
  recommendedPracticeId: string | null;
  recommendedPracticeName: string | null;
  reflectionNote?: string;
  reflectionInfluence?: string;
  reflectionAdjustment?: string;
  skippedReflection?: boolean;
  returnToPauseScroll?: boolean;
}

interface PracticeRecommendationScreenProps {
  activityName: string;
  selectedChoice: string;
  outcomeLabel: string;
  reflectionSummary?: Array<{ label: string; value: string }>;
  skippedReflection?: boolean;
  practice: PracticeRecord | null;
  explanation: string | null;
  fallbackReason?: string | null;
  relatedPractice?: PracticeRecord | null;
  relatedPracticeLabel?: string;
  relatedPracticeExplanation?: string;
  onStartPractice: (practiceId: string) => void;
  onOpenRelatedPractice?: (practice: PracticeRecord) => void;
  onMaybeLater?: () => void;
  onExploreOtherPractices: () => void;
  onBack: () => void;
  embedded?: boolean;
}

export function PracticeRecommendationScreen({
  activityName,
  selectedChoice,
  outcomeLabel,
  reflectionSummary = [],
  skippedReflection = false,
  practice,
  explanation,
  fallbackReason,
  relatedPractice = null,
  relatedPracticeLabel = 'Related practice',
  relatedPracticeExplanation,
  onStartPractice,
  onOpenRelatedPractice,
  onMaybeLater,
  onExploreOtherPractices,
  onBack,
  embedded = false,
}: PracticeRecommendationScreenProps) {
  const duration = practice ? getEstimatedPracticeDuration(practice) : null;
  const visibleNotes = reflectionSummary.filter(
    (entry) => entry.value.trim().length > 0
  );

  const content = (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-emerald-900/12 bg-[#f6fbf6] p-4">
        <p className="text-xs font-bold tracking-wide text-[#1f6a41]">
          {activityName}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed font-medium text-[#1c462e]">
          You chose:{' '}
          <strong className="font-bold text-[#0b4b2c]">{selectedChoice}</strong>
        </p>
        <p className="mt-1 text-sm leading-relaxed font-medium text-[#1c462e]">
          Your outcome:{' '}
          <strong className="font-bold text-[#0b4b2c]">{outcomeLabel}</strong>
        </p>

        {visibleNotes.length > 0 && !skippedReflection ? (
          <div className="mt-2.5 space-y-1 border-t border-emerald-950/10 pt-2.5 text-xs leading-relaxed text-[#1c462e]">
            {visibleNotes.map((note, idx) => (
              <p key={idx}>
                <strong className="text-[#0e4b2b]">{note.label}:</strong>{' '}
                {note.value.trim()}
              </p>
            ))}
          </div>
        ) : skippedReflection ? (
          <p className="mt-2 text-xs font-medium text-[#315d43]">
            Reflection skipped. You can go back anytime to add a short note.
          </p>
        ) : null}
      </div>

      {practice ? (
        <div className="rounded-2xl border border-[#2c8a53]/30 bg-[#e5f4ea]/90 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1f6a41]">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Recommended practice</span>
            </span>
            {duration ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#235437]">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>About {duration}</span>
              </span>
            ) : null}
          </div>

          <h2 className="font-display mt-1.5 text-xl font-bold text-[#0b4b2c] sm:text-2xl">
            {practice.name}
          </h2>

          <div className="mt-3 rounded-xl border border-emerald-950/10 bg-white/90 p-3.5">
            <p className="text-xs font-bold text-[#1f6a41]">
              Why this practice?
            </p>
            <p className="mt-1 text-sm leading-relaxed font-medium text-[#133a25]">
              {explanation || practice.description}
            </p>
          </div>

          <p className="mt-3 text-xs leading-relaxed font-medium text-[#2b583d]">
            Optional self-discovery practice. You can pause, skip, or finish whenever you wish.
          </p>

          <div className="mt-3.5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => onStartPractice(practice.id)}
              className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-6 py-2.5 text-sm font-bold whitespace-nowrap text-white shadow-[0_10px_24px_rgba(14,61,35,0.28)] transition-transform duration-150 hover:-translate-y-0.5"
            >
              <span>Try This Practice</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onMaybeLater ?? onBack}
              className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-full border border-[#1d643d]/25 bg-white px-5 py-2.5 text-sm font-bold whitespace-nowrap text-[#0e4b2c] hover:bg-[#eef8ef]"
            >
              Maybe Later
            </button>
          </div>
        </div>
      ) : (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-700/25 bg-amber-50/90 p-4 text-sm text-amber-950"
        >
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
          <div>
            <p className="font-bold">Practice recommendation unavailable</p>
            <p className="mt-1 text-xs leading-relaxed sm:text-sm">
              {fallbackReason ||
                'No matching practice is currently available for this outcome. You can explore other practices in the library.'}
            </p>
          </div>
        </div>
      )}

      {relatedPractice &&
      relatedPractice.id !== practice?.id &&
      onOpenRelatedPractice ? (
        <div className="flex flex-col gap-2.5 rounded-2xl border border-emerald-900/12 bg-white/92 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#1f6a41]">
              {relatedPracticeLabel}
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#0b4b2c]">
              {relatedPractice.name}
            </p>
            {relatedPracticeExplanation || relatedPractice.purpose ? (
              <p className="mt-0.5 text-xs leading-relaxed text-[#2c573d]">
                {relatedPracticeExplanation || relatedPractice.purpose}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => onOpenRelatedPractice(relatedPractice)}
            className="inline-flex min-h-[44px] w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#1d643d]/25 bg-[#eef8ef] px-4 py-2 text-center text-xs font-bold text-[#0e4b2c] hover:bg-[#d9f4df] sm:w-auto"
          >
            <span>Open {relatedPractice.name}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full border border-emerald-950/20 bg-white px-5 py-2.5 text-sm font-bold text-[#0e4b2c] hover:bg-[#eef8ef]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={onExploreOtherPractices}
          className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-full border border-[#1d643d]/25 bg-white px-5 py-2.5 text-sm font-bold whitespace-nowrap text-[#0e4b2c] hover:bg-[#eef8ef]"
        >
          Explore Other Practices
        </button>
      </div>
    </div>
  );

  if (embedded) {
    return (
      <div className="mt-5 flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold text-[#0b4b2c] sm:text-2xl">
          Your Next Step
        </h2>
        {content}
      </div>
    );
  }

  return (
    <section
      className="mx-auto flex w-full max-w-2xl flex-col gap-4"
      aria-labelledby="next-step-heading"
    >
      <div className="rounded-[26px] border border-white/85 bg-white/88 p-4 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-7">
        <p className="text-xs font-bold tracking-wide text-[#1f6a41]">
          Practice recommendation
        </p>
        <h1
          id="next-step-heading"
          className="font-display mt-1 text-2xl font-bold text-[#0b4b2c] sm:text-3xl"
        >
          Your Next Step
        </h1>
        <div
          className="mt-2.5 mb-5 h-1.5 w-14 rounded-full bg-[#3ca85a]"
          aria-hidden="true"
        />
        {content}
      </div>
    </section>
  );
}
