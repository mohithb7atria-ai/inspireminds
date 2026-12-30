import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
} from 'lucide-react';
import {
  PAUSE_BEFORE_SCROLL_ACTIVITY_ID,
  PAUSE_BEFORE_SCROLL_OPTIONS,
  PAUSE_BEFORE_SCROLL_SITUATION,
  getPauseScrollOptionById,
} from '../discoverySession.js';
import { DEFAULT_ACTIVITIES } from '../seedContent.js';
import { resolveOutcomeMapping } from '../outcomeMappings.js';
import {
  PracticeRecommendationScreen,
  type ActiveOutcomeContext,
} from './PracticeRecommendationScreen';
import type { ActivityRecord, PracticeRecord } from './AdminActivityForm';

const DEFAULT_PAUSE_ACTIVITY = DEFAULT_ACTIVITIES.find(
  (item) => item.id === PAUSE_BEFORE_SCROLL_ACTIVITY_ID
);

export type DiscoveryStep = 'situation' | 'outcome' | 'reflection' | 'practice';

export interface PauseScrollDiscoveryState {
  active: boolean;
  step: DiscoveryStep;
  selectedOptionId: string | null;
  reflectionInfluence: string;
  reflectionAdjustment: string;
  skippedReflection: boolean;
}

interface PauseBeforeYouScrollFlowProps {
  activity: ActivityRecord;
  practices: PracticeRecord[];
  state: PauseScrollDiscoveryState;
  onUpdateState: (
    updater: (prev: PauseScrollDiscoveryState) => PauseScrollDiscoveryState
  ) => void;
  onExitActivity: () => void;
  onStartPractice: (practiceId: string, context: ActiveOutcomeContext) => void;
  onExploreOtherPractices: () => void;
}

const STEP_ORDER: Array<{ id: DiscoveryStep; label: string }> = [
  { id: 'situation', label: 'Situation' },
  { id: 'outcome', label: 'Outcome' },
  { id: 'reflection', label: 'Reflect' },
  { id: 'practice', label: 'Next Step' },
];

export function PauseBeforeYouScrollFlow({
  activity,
  practices,
  state,
  onUpdateState,
  onExitActivity,
  onStartPractice,
  onExploreOtherPractices,
}: PauseBeforeYouScrollFlowProps) {
  const selectedOption = getPauseScrollOptionById(state.selectedOptionId);
  const currentStepIndex = Math.max(
    0,
    STEP_ORDER.findIndex((item) => item.id === state.step)
  );

  // Sync live admin edits from the stored activity record (avoid stale hardcoded copy)
  const rawInstructions = (activity.instructions || '').trim();
  const defaultInstructions = (DEFAULT_PAUSE_ACTIVITY?.instructions || '').trim();
  const situationText =
    rawInstructions && rawInstructions !== defaultInstructions
      ? activity.instructions
      : PAUSE_BEFORE_SCROLL_SITUATION;

  const getDisplayChoiceDescription = (idx: number, fallback: string) => {
    const liveChoice = (activity.choicePoints?.[idx] || '').trim();
    const defaultChoice = (DEFAULT_PAUSE_ACTIVITY?.choicePoints?.[idx] || '').trim();
    return liveChoice && liveChoice !== defaultChoice ? liveChoice : fallback;
  };

  const rawRef0 = (activity.reflectionQuestions?.[0] || '').trim();
  const defaultRef0 = (DEFAULT_PAUSE_ACTIVITY?.reflectionQuestions?.[0] || '').trim();
  const reflectionLabel1 =
    rawRef0 && rawRef0 !== defaultRef0
      ? rawRef0
      : 'What influenced the choice you made?';

  const rawRef1 = (activity.reflectionQuestions?.[1] || '').trim();
  const defaultRef1 = (DEFAULT_PAUSE_ACTIVITY?.reflectionQuestions?.[1] || '').trim();
  const reflectionLabel2 =
    rawRef1 && rawRef1 !== defaultRef1
      ? rawRef1
      : 'What small adjustment could support your next study session?';

  const handleSelectOption = (optionId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      active: true,
      selectedOptionId: optionId,
      step: 'outcome',
    }));
  };

  const handleBackStep = () => {
    if (state.step === 'situation') {
      onExitActivity();
      return;
    }
    const previousStep = STEP_ORDER[Math.max(0, currentStepIndex - 1)].id;
    onUpdateState((prev) => ({
      ...prev,
      step: previousStep,
    }));
  };

  return (
    <section
      className="mx-auto flex w-full max-w-2xl flex-col gap-4"
      aria-labelledby="pause-scroll-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleBackStep}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-white/80 bg-white/78 px-4 py-2 text-sm font-bold whitespace-nowrap text-[#0e4b2c] shadow-[0_6px_16px_rgba(12,60,34,0.12)] backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {state.step === 'situation' ? 'Back to activities' : 'Back'}
          </span>
        </button>

        {state.step !== 'situation' ? (
          <button
            type="button"
            onClick={onExitActivity}
            className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-white/75 bg-white/70 px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#1b4e33] transition-colors hover:bg-white"
          >
            All activities
          </button>
        ) : null}
      </div>

      {/* Main glassmorphic discovery card */}
      <div className="rounded-[26px] border border-white/85 bg-white/86 p-4 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#1f6a41]">
          <span>Journey 1: Phone Usage &amp; Study Focus</span>
          <span aria-hidden="true">·</span>
          <span>{activity.activityType}</span>
          {activity.outcomeTags.length > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#315d43]">
                {activity.outcomeTags.join(' · ')}
              </span>
            </>
          ) : null}
        </div>

        <h1
          id="pause-scroll-heading"
          className="font-display mt-1 break-words text-2xl font-bold text-[#0b4b2c] sm:text-3xl"
        >
          {activity.title}
        </h1>
        <div
          className="mt-2.5 h-1.5 w-14 rounded-full bg-[#3ca85a]"
          aria-hidden="true"
        />
        <p className="mt-2 text-xs font-semibold text-[#2b583d]">
          Sample fictional scenario for self-discovery and reflection.
        </p>

        {/* Step progress bar */}
        <nav
          aria-label="Activity progress"
          className="mt-4 grid grid-cols-4 gap-1.5 rounded-2xl border border-emerald-950/10 bg-[#eef8ef]/90 p-1.5"
        >
          {STEP_ORDER.map((item, idx) => {
            const isCurrent = item.id === state.step;
            const isCompleted = idx < currentStepIndex;
            return (
              <div
                key={item.id}
                aria-current={isCurrent ? 'step' : undefined}
                className={`min-w-0 rounded-xl px-1.5 py-2 text-center text-[11px] font-bold transition-colors sm:text-xs ${
                  isCurrent
                    ? 'bg-[#155231] text-white shadow-xs'
                    : isCompleted
                      ? 'bg-[#d9f4df] text-[#0e4b2c]'
                      : 'text-[#3a634b]'
                }`}
              >
                <span className="block truncate tabular-nums">
                  {idx + 1}. {item.label}
                </span>
              </div>
            );
          })}
        </nav>

        {/* STEP 1: Read Situation & Select Choice */}
        {state.step === 'situation' ? (
          <div className="mt-5 flex flex-col gap-4">
            <div className="rounded-2xl border border-emerald-950/10 bg-[#f6fbf6] p-4 sm:p-5">
              <p className="text-xs font-bold tracking-wide text-[#1f6a41]">
                Starting situation
              </p>
              <p className="mt-2 whitespace-pre-line text-base leading-relaxed font-semibold text-[#0b4b2c]">
                {situationText}
              </p>
            </div>

            <div>
              <h2 className="text-sm font-bold text-[#0e4b2b]">
                Choose your response
              </h2>
              <div className="mt-2.5 flex flex-col gap-3">
                {PAUSE_BEFORE_SCROLL_OPTIONS.map((option, optIdx) => {
                  const isSelected = state.selectedOptionId === option.id;
                  const displayChoiceText = getDisplayChoiceDescription(
                    optIdx,
                    option.choiceDescription
                  );
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelectOption(option.id)}
                      aria-pressed={isSelected}
                      className={`flex min-h-[76px] w-full cursor-pointer flex-col items-start justify-center gap-1 rounded-2xl border p-4 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900 ${
                        isSelected
                          ? 'border-[#155231] bg-[#d9f4df] ring-2 ring-[#49b36e]/50'
                          : 'border-emerald-950/15 bg-white hover:border-[#1f6a41]/45 hover:bg-[#f2faf3]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-base font-bold text-[#0b4b2c]">
                          {option.optionLabel}
                        </span>
                        {isSelected ? (
                          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#155231]">
                            <CheckCircle2
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            <span>Selected</span>
                          </span>
                        ) : (
                          <ArrowRight
                            className="h-4 w-4 shrink-0 text-[#1d6b3f]"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <span className="text-sm leading-snug font-medium text-[#214f34]">
                        {displayChoiceText}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedOption ? (
              <div className="flex flex-col gap-2.5 rounded-2xl border border-[#2c8a53]/25 bg-[#e5f4ea]/90 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-semibold text-[#0e4b2c] sm:text-sm">
                  Previously selected: <strong>{selectedOption.optionLabel}</strong>
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState((prev) => ({ ...prev, step: 'outcome' }))
                  }
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#155231] px-4 py-2 text-xs font-bold whitespace-nowrap text-white hover:bg-[#1e6b42]"
                >
                  <span>Continue with selected choice</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* STEP 2: Choice-Based Outcome */}
        {state.step === 'outcome' && selectedOption ? (
          <div className="mt-5 flex flex-col gap-4">
            <div className="rounded-2xl border border-emerald-900/15 bg-[#eef8ef] p-4">
              <p className="text-xs font-bold text-[#1f6a41]">
                Your selected choice
              </p>
              <p className="mt-1 text-sm font-bold text-[#0b4b2c]">
                {selectedOption.optionLabel}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#26563a]">
                {getDisplayChoiceDescription(
                  PAUSE_BEFORE_SCROLL_OPTIONS.findIndex(
                    (item) => item.id === selectedOption.id
                  ),
                  selectedOption.choiceDescription
                )}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-950/12 bg-white p-4 sm:p-5">
              <p className="text-xs font-bold tracking-wide text-[#1f6a41]">
                Outcome
              </p>
              <h2 className="font-display mt-1 text-xl font-bold text-[#0b4b2c] sm:text-2xl">
                {selectedOption.outcomeHeading}
              </h2>
              <p className="mt-2.5 text-base leading-relaxed font-medium text-[#133a25]">
                {selectedOption.outcomeMessage}
              </p>
              {selectedOption.reflectionQuestion ? (
                <p className="mt-3 border-t border-emerald-950/10 pt-3 text-sm font-semibold text-[#0b4b2c]">
                  Reflection prompt: {selectedOption.reflectionQuestion}
                </p>
              ) : null}
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-[#f6fbf6] p-3 text-xs font-medium text-[#26563a]">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-[#1d6b3f]"
                aria-hidden="true"
              />
              <p>
                Every option highlights a real study pattern—there is no right or wrong choice here.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={handleBackStep}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full border border-emerald-950/20 bg-white px-5 py-2.5 text-sm font-bold text-[#0e4b2c] hover:bg-[#eef8ef]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    step: 'reflection',
                  }))
                }
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-6 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(14,61,35,0.28)] transition-transform duration-150 hover:-translate-y-0.5"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        {/* STEP 3: Immediate Reflection */}
        {state.step === 'reflection' && selectedOption ? (
          <div className="mt-5 flex flex-col gap-4">
            <div className="rounded-2xl border border-[#2c8a53]/25 bg-[#e5f4ea]/90 p-4">
              <p className="text-xs font-bold text-[#1f6a41]">
                Connected to your choice
              </p>
              <p className="mt-1 text-sm font-bold text-[#0b4b2c]">
                {selectedOption.outcomeHeading}
              </p>
              <p className="mt-1 text-xs leading-relaxed font-medium text-[#1b4a30] sm:text-sm">
                {selectedOption.outcomeMessage}
              </p>
              {selectedOption.reflectionQuestion ? (
                <p className="mt-1.5 text-xs font-semibold text-[#0b4b2c] sm:text-sm">
                  {selectedOption.reflectionQuestion}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-4 rounded-2xl border border-emerald-950/10 bg-[#f6fbf6] p-4 sm:p-5">
              <div>
                <label
                  htmlFor="pause-scroll-reflection-influence"
                  className="block text-sm font-bold text-[#0e4b2b]"
                >
                  1. {reflectionLabel1}
                </label>
                <textarea
                  id="pause-scroll-reflection-influence"
                  rows={2}
                  maxLength={280}
                  value={state.reflectionInfluence}
                  onChange={(e) =>
                    onUpdateState((prev) => ({
                      ...prev,
                      reflectionInfluence: e.target.value,
                    }))
                  }
                  placeholder="Optional short note (for example: curiosity, tiredness, or wanting to finish a page)..."
                  className="mt-1.5 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
                />
              </div>

              <div>
                <label
                  htmlFor="pause-scroll-reflection-adjustment"
                  className="block text-sm font-bold text-[#0e4b2b]"
                >
                  2. {reflectionLabel2}
                </label>
                <textarea
                  id="pause-scroll-reflection-adjustment"
                  rows={2}
                  maxLength={280}
                  value={state.reflectionAdjustment}
                  onChange={(e) =>
                    onUpdateState((prev) => ({
                      ...prev,
                      reflectionAdjustment: e.target.value,
                    }))
                  }
                  placeholder="Optional short note (for example: keep phone face-down for 20 minutes)..."
                  className="mt-1.5 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
                />
              </div>

              <p className="text-xs font-medium text-[#315d43]">
                Your notes stay in this browser session only. Please do not enter personal or sensitive information.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={handleBackStep}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full border border-emerald-950/20 bg-white px-5 py-2.5 text-sm font-bold text-[#0e4b2c] hover:bg-[#eef8ef]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      skippedReflection: true,
                      step: 'practice',
                    }))
                  }
                  className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-full border border-[#1d643d]/25 bg-white px-5 py-2.5 text-sm font-bold text-[#0e4b2c] hover:bg-[#eef8ef]"
                >
                  Skip reflection
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      skippedReflection: false,
                      step: 'practice',
                    }))
                  }
                  className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-6 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(14,61,35,0.28)] transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* STEP 4: Dedicated Practice Recommendation ("Your Next Step") */}
        {state.step === 'practice' && selectedOption ? (
          (() => {
            const resolution = resolveOutcomeMapping(
              activity.id,
              selectedOption.id,
              practices
            );
            const outcomeLabel =
              resolution.mapping?.outcomeLabel ??
              selectedOption.outcomeHeading.replace(/^Option [A-Z]\s*[–-]\s*/, '');
            const explanation = resolution.mapping?.explanation ?? null;

            const phoneCheckinPractice =
              practices.find((p) => p.id === 'prac_phone_checkin') ?? null;
            const relatedPractice =
              resolution.practice &&
              phoneCheckinPractice &&
              resolution.practice.id !== phoneCheckinPractice.id
                ? phoneCheckinPractice
                : null;

            return (
              <PracticeRecommendationScreen
                embedded
                activityName={activity.title}
                selectedChoice={selectedOption.optionLabel}
                outcomeLabel={outcomeLabel}
                reflectionSummary={[
                  {
                    label: 'What influenced your choice',
                    value: state.reflectionInfluence,
                  },
                  {
                    label: 'Next small adjustment',
                    value: state.reflectionAdjustment,
                  },
                ]}
                skippedReflection={state.skippedReflection}
                practice={resolution.practice}
                explanation={explanation}
                fallbackReason={resolution.reason}
                relatedPractice={relatedPractice}
                relatedPracticeLabel="Related phone-use practice"
                relatedPracticeExplanation={
                  selectedOption.id === 'B'
                    ? 'A brief check-in can help you notice what helped you protect your study time and repeat what works.'
                    : undefined
                }
                onOpenRelatedPractice={(relPractice) => {
                  const context: ActiveOutcomeContext = {
                    activityId: activity.id,
                    activityName: activity.title,
                    selectedChoice: selectedOption.optionLabel,
                    outcomeId: selectedOption.id,
                    outcomeLabel,
                    explanation:
                      selectedOption.id === 'B'
                        ? 'A brief check-in can help you notice what helped you protect your study time and repeat what works.'
                        : relPractice.purpose || relPractice.description || '',
                    recommendedPracticeId: relPractice.id,
                    recommendedPracticeName: relPractice.name,
                    reflectionInfluence: state.reflectionInfluence.trim(),
                    reflectionAdjustment: state.reflectionAdjustment.trim(),
                    skippedReflection: state.skippedReflection,
                    returnToPauseScroll: true,
                  };
                  onStartPractice(relPractice.id, context);
                }}
                onMaybeLater={onExitActivity}
                onBack={handleBackStep}
                onExploreOtherPractices={onExploreOtherPractices}
                onStartPractice={(practiceId) => {
                  const context: ActiveOutcomeContext = {
                    activityId: activity.id,
                    activityName: activity.title,
                    selectedChoice: selectedOption.optionLabel,
                    outcomeId: selectedOption.id,
                    outcomeLabel,
                    explanation:
                      explanation || resolution.practice?.description || '',
                    recommendedPracticeId: practiceId,
                    recommendedPracticeName: resolution.practice?.name ?? null,
                    reflectionInfluence: state.reflectionInfluence.trim(),
                    reflectionAdjustment: state.reflectionAdjustment.trim(),
                    skippedReflection: state.skippedReflection,
                    returnToPauseScroll: true,
                  };
                  onStartPractice(practiceId, context);
                }}
              />
            );
          })()
        ) : null}
      </div>
    </section>
  );
}
