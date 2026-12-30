import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Trash2,
} from 'lucide-react';
import {
  deletePracticeEntry,
  getPracticeEntries,
  getPracticeLogs,
  getPublishedPractices,
  logPracticeCompletion,
  savePracticeEntry,
} from '../contentStore.js';
import {
  PHONE_CHECKIN_PRACTICE_ID,
  getPauseScrollOptionById,
  loadDiscoveryState,
} from '../discoverySession.js';
import { getEstimatedPracticeDuration } from '../outcomeMappings.js';
import type { ActiveOutcomeContext } from './PracticeRecommendationScreen';
import type { PracticeRecord } from './AdminActivityForm';

interface PracticesScreenProps {
  focusedPracticeId?: string | null;
  activeOutcomeContext?: ActiveOutcomeContext | null;
  onBackHome: () => void;
  onBackToActivity?: () => void;
  onExploreAllPractices?: () => void;
  onOpenProgress?: () => void;
}

interface PracticeEntryRecord {
  id: string;
  practiceId: string;
  responses: Array<{ prompt: string; answer: string }>;
  createdAt: string;
}

interface PracticeLogRecord {
  id: string;
  practiceId: string;
  practiceName: string;
  journeyName?: string;
  activityId?: string;
  activityName?: string;
  timestamp: string;
  checkIn?: string;
  followUpQuestion?: string;
  status?: 'completed' | 'skipped';
}

type PracticeSessionPhase = 'idle' | 'active' | 'finished' | 'skipped' | 'stopped';

function formatLogTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  const dateText = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
  const timeText = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${dateText}, ${timeText}`;
}

export function PracticesScreen({
  focusedPracticeId,
  activeOutcomeContext,
  onBackHome,
  onBackToActivity,
  onExploreAllPractices,
  onOpenProgress,
}: PracticesScreenProps) {
  const practices: PracticeRecord[] = getPublishedPractices();
  const discoveryState = loadDiscoveryState();
  const carriedOption = getPauseScrollOptionById(
    discoveryState.selectedOptionId
  );

  const [sessionPhase, setSessionPhase] = useState<
    Record<string, PracticeSessionPhase>
  >({});
  const [stepIndexById, setStepIndexById] = useState<Record<string, number>>(
    {}
  );
  const [followUpNotes, setFollowUpNotes] = useState<Record<string, string>>(
    {}
  );
  const [lastLoggedById, setLastLoggedById] = useState<
    Record<string, PracticeLogRecord | null>
  >({});
  const [promptAnswers, setPromptAnswers] = useState<Record<string, string[]>>(
    {}
  );
  const [savedNotice, setSavedNotice] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<Record<string, string>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [entriesVersion, setEntriesVersion] = useState(0);
  const [logsVersion, setLogsVersion] = useState(0);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  const targetPracticeId =
    focusedPracticeId ?? activeOutcomeContext?.recommendedPracticeId ?? null;
  const isContextDrivenView = Boolean(
    activeOutcomeContext && targetPracticeId
  );
  const matchedContextPractice = isContextDrivenView
    ? practices.find((p) => p.id === targetPracticeId) ?? null
    : null;
  const displayedPractices = isContextDrivenView
    ? matchedContextPractice
      ? [matchedContextPractice]
      : []
    : practices;

  useEffect(() => {
    if (!targetPracticeId) {
      return;
    }
    const target = cardRefs.current[targetPracticeId];
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [targetPracticeId]);

  const getPromptAnswers = (practice: PracticeRecord) => {
    const prompts = practice.reflectionPrompts ?? [];
    const existing = promptAnswers[practice.id];
    if (existing && existing.length === prompts.length) {
      return existing;
    }
    return prompts.map((_, idx) => existing?.[idx] ?? '');
  };

  const handlePromptAnswerChange = (
    practice: PracticeRecord,
    index: number,
    value: string
  ) => {
    const current = getPromptAnswers(practice);
    const next = current.map((ans, idx) => (idx === index ? value : ans));
    setPromptAnswers((prev) => ({
      ...prev,
      [practice.id]: next,
    }));
  };

  const handleStartPractice = (practiceId: string) => {
    setStepIndexById((prev) => ({ ...prev, [practiceId]: 0 }));
    setLastLoggedById((prev) => ({ ...prev, [practiceId]: null }));
    setSessionPhase((prev) => ({ ...prev, [practiceId]: 'active' }));
  };

  const handleSkipPractice = (practiceId: string) => {
    setLastLoggedById((prev) => ({ ...prev, [practiceId]: null }));
    setSessionPhase((prev) => ({ ...prev, [practiceId]: 'skipped' }));
  };

  const handleStopPractice = (practiceId: string) => {
    setStepIndexById((prev) => ({ ...prev, [practiceId]: 0 }));
    setLastLoggedById((prev) => ({ ...prev, [practiceId]: null }));
    setSessionPhase((prev) => ({ ...prev, [practiceId]: 'stopped' }));
  };

  const handleFinishPractice = (practiceId: string) => {
    setCheckedIds((prev) => ({ ...prev, [practiceId]: true }));
    setLastLoggedById((prev) => ({ ...prev, [practiceId]: null }));
    setSessionPhase((prev) => ({ ...prev, [practiceId]: 'finished' }));
  };

  const getJourneyMeta = (practice: PracticeRecord) => {
    const context =
      isContextDrivenView &&
      activeOutcomeContext &&
      activeOutcomeContext.recommendedPracticeId === practice.id
        ? activeOutcomeContext
        : null;
    if (context?.activityName) {
      return {
        journeyName: context.activityName,
        activityId: context.activityId || '',
        activityName: context.activityName,
      };
    }
    if (practice.id === PHONE_CHECKIN_PRACTICE_ID && carriedOption) {
      return {
        journeyName: 'Pause Before You Scroll',
        activityId: 'act_pause_before_scroll',
        activityName: 'Pause Before You Scroll',
      };
    }
    return {
      journeyName: '',
      activityId: '',
      activityName: '',
    };
  };

  const handleLogPractice = (practice: PracticeRecord) => {
    const phase = sessionPhase[practice.id] ?? 'finished';
    const followUp =
      practice.followUpQuestion || practice.completionPrompt || '';
    const checkIn = followUpNotes[practice.id] ?? '';
    const journey = getJourneyMeta(practice);

    let created = null;
    try {
      created = logPracticeCompletion({
        practiceId: practice.id,
        practiceName: practice.name,
        journeyName: journey.journeyName,
        activityId: journey.activityId,
        activityName: journey.activityName,
        checkIn,
        followUpQuestion: followUp,
        status: phase === 'skipped' ? 'skipped' : 'completed',
      });
    } catch {
      created = null;
    }

    if (!created) {
      setSavedNotice((prev) => ({ ...prev, [practice.id]: '' }));
      setSaveError((prev) => ({
        ...prev,
        [practice.id]:
          'Could not save this practice entry on your device. Check browser storage settings and try again.',
      }));
      return;
    }

    const typedRecord: PracticeLogRecord = {
      ...created,
      status: created.status === 'skipped' ? 'skipped' : 'completed',
    };
    setSaveError((prev) => ({ ...prev, [practice.id]: '' }));
    setLastLoggedById((prev) => ({ ...prev, [practice.id]: typedRecord }));
    setFollowUpNotes((prev) => ({ ...prev, [practice.id]: '' }));
    setCheckedIds((prev) => ({ ...prev, [practice.id]: true }));
    setSavedNotice((prev) => ({
      ...prev,
      [practice.id]: journey.journeyName
        ? `Entry saved locally on this device (${journey.journeyName}).`
        : 'Saved locally on this device only.',
    }));
    setLogsVersion((v) => v + 1);
  };

  const handleSaveEntry = (practice: PracticeRecord) => {
    const prompts = practice.reflectionPrompts ?? [];
    const answers = getPromptAnswers(practice);
    const hasPromptText = answers.some((val) => val.trim().length > 0);
    const followUp =
      practice.followUpQuestion || practice.completionPrompt || '';
    const optionalNote = (followUpNotes[practice.id] ?? '').trim();
    const journey = getJourneyMeta(practice);

    // Save structured local prompt notes when provided
    let promptSaveFailed = false;
    if (prompts.length > 0 && hasPromptText) {
      const payload = prompts.map((prompt, idx) => ({
        prompt,
        answer: answers[idx] ?? '',
      }));
      try {
        const savedPromptEntry = savePracticeEntry(practice.id, payload);
        if (!savedPromptEntry) {
          promptSaveFailed = true;
        }
      } catch {
        promptSaveFailed = true;
      }
      if (promptSaveFailed) {
        setSavedNotice((prev) => ({ ...prev, [practice.id]: '' }));
        setSaveError((prev) => ({
          ...prev,
          [practice.id]:
            'Could not save your reflection note on this device. Check browser storage settings and try again.',
        }));
        return;
      }
      setEntriesVersion((v) => v + 1);
    }

    // Build optional check-in summary for Practice History
    const promptSummary = answers
      .map((val) => val.trim())
      .filter(Boolean)
      .join(' | ');
    const checkIn = [promptSummary, optionalNote].filter(Boolean).join(' — ');

    // Always append a unique repeatable entry to Practice History (optional check-in may be blank)
    let createdLog = null;
    try {
      createdLog = logPracticeCompletion({
        practiceId: practice.id,
        practiceName: practice.name,
        journeyName: journey.journeyName,
        activityId: journey.activityId,
        activityName: journey.activityName,
        checkIn,
        followUpQuestion: followUp,
        status: 'completed',
      });
    } catch {
      createdLog = null;
    }

    if (!createdLog) {
      setSavedNotice((prev) => ({ ...prev, [practice.id]: '' }));
      setSaveError((prev) => ({
        ...prev,
        [practice.id]:
          'Could not save this practice entry on your device. Check browser storage settings and try again.',
      }));
      return;
    }

    if (prompts.length > 0 && hasPromptText) {
      setPromptAnswers((prev) => ({
        ...prev,
        [practice.id]: prompts.map(() => ''),
      }));
    }

    const typedRecord: PracticeLogRecord = {
      ...createdLog,
      status: createdLog.status === 'skipped' ? 'skipped' : 'completed',
    };
    setSaveError((prev) => ({ ...prev, [practice.id]: '' }));
    setLastLoggedById((prev) => ({ ...prev, [practice.id]: typedRecord }));
    setFollowUpNotes((prev) => ({ ...prev, [practice.id]: '' }));
    setLogsVersion((v) => v + 1);
    setCheckedIds((prev) => ({
      ...prev,
      [practice.id]: true,
    }));
    setSavedNotice((prev) => ({
      ...prev,
      [practice.id]: journey.journeyName
        ? `Saved locally on this device only (${journey.journeyName}).`
        : 'Saved locally on this device only.',
    }));
  };

  const handleDeleteEntry = (practiceId: string, entryId: string) => {
    try {
      deletePracticeEntry(entryId);
      setSaveError((prev) => ({ ...prev, [practiceId]: '' }));
      setEntriesVersion((v) => v + 1);
    } catch {
      setSaveError((prev) => ({
        ...prev,
        [practiceId]:
          'Could not delete this note on your device. Check browser storage settings and try again.',
      }));
    }
  };

  const entriesByPractice = (practiceId: string): PracticeEntryRecord[] => {
    void entriesVersion;
    return getPracticeEntries(practiceId);
  };

  const logCountByPractice = (practiceId: string): number => {
    void logsVersion;
    return getPracticeLogs(practiceId).length;
  };

  return (
    <section
      className="mx-auto flex w-full max-w-3xl flex-col gap-4"
      aria-labelledby="practices-page-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={
            isContextDrivenView && onBackToActivity
              ? onBackToActivity
              : onBackHome
          }
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 self-start rounded-full border border-white/80 bg-white/78 px-4 py-2 text-sm font-bold text-[#0e4b2c] shadow-[0_6px_16px_rgba(12,60,34,0.12)] backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {isContextDrivenView && onBackToActivity
              ? 'Back to recommendation'
              : 'Back to home'}
          </span>
        </button>

        {isContextDrivenView && onExploreAllPractices ? (
          <button
            type="button"
            onClick={onExploreAllPractices}
            className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-white/80 bg-white/78 px-4 py-2 text-xs font-bold text-[#0e4b2c] shadow-[0_6px_16px_rgba(12,60,34,0.08)] backdrop-blur-md transition-colors hover:bg-white"
          >
            Explore other practices
          </button>
        ) : null}
      </div>

      <div>
        <h1
          id="practices-page-heading"
          className="font-display text-3xl font-bold text-[#0b4b2c] sm:text-4xl"
        >
          Practices
        </h1>
        <div
          className="mt-2.5 h-1.5 w-14 rounded-full bg-[#3ca85a]"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm leading-relaxed font-medium text-[#133a25] sm:text-base">
          {isContextDrivenView
            ? 'Your recommended practice from the activity you just explored.'
            : 'Short, supportive self-discovery practices you can start, pause, skip, or stop whenever you wish.'}
        </p>
      </div>

      {practices.length === 0 ? (
        <div className="rounded-[26px] border border-white/85 bg-white/82 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-7">
          <div className="rounded-2xl border border-dashed border-emerald-800/30 bg-[#eef8ef]/85 px-4 py-6 text-center">
            <p className="text-sm font-semibold text-[#235437]">
              No practices have been added yet.
            </p>
          </div>

          <button
            type="button"
            onClick={onBackHome}
            className="mt-5 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-5 py-3 text-sm font-bold whitespace-nowrap text-white shadow-[0_10px_24px_rgba(14,61,35,0.3)] transition-transform duration-150 hover:-translate-y-0.5"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Back to home</span>
          </button>
        </div>
      ) : isContextDrivenView && !matchedContextPractice ? (
        <div
          role="status"
          className="rounded-[26px] border border-amber-700/25 bg-amber-50/92 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.1)] backdrop-blur-lg sm:p-7"
        >
          <div className="flex items-start gap-2.5 text-amber-950">
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-display text-lg font-bold">
                Recommended practice unavailable
              </h2>
              <p className="mt-1 text-sm leading-relaxed">
                The mapped practice is no longer available or published. You can
                browse all practices below or return to your activity.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {onBackToActivity ? (
              <button
                type="button"
                onClick={onBackToActivity}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-emerald-950/20 bg-white px-4 py-2 text-xs font-bold text-[#0e4b2c] hover:bg-[#eef8ef]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to activity</span>
              </button>
            ) : null}
            {onExploreAllPractices ? (
              <button
                type="button"
                onClick={onExploreAllPractices}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full bg-[#155231] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e6b42]"
              >
                Explore other practices
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {displayedPractices.map((practice) => {
            const isFocused = targetPracticeId === practice.id;
            const isChecked = Boolean(checkedIds[practice.id]);
            const reflectionPrompts = practice.reflectionPrompts ?? [];
            const answers = getPromptAnswers(practice);
            const savedEntries = entriesByPractice(practice.id);
            const loggedCount = logCountByPractice(practice.id);
            const phase: PracticeSessionPhase =
              sessionPhase[practice.id] ?? 'idle';
            const currentStepIdx = stepIndexById[practice.id] ?? 0;
            const totalSteps = practice.steps.length;
            const lastLogged = lastLoggedById[practice.id] ?? null;
            const followUpQuestion =
              practice.followUpQuestion || practice.completionPrompt || '';
            const estimatedDuration = getEstimatedPracticeDuration(practice);
            const matchingOutcomeContext =
              isContextDrivenView &&
              activeOutcomeContext &&
              activeOutcomeContext.recommendedPracticeId === practice.id
                ? activeOutcomeContext
                : null;

            return (
              <article
                key={practice.id}
                ref={(el) => {
                  cardRefs.current[practice.id] = el;
                }}
                data-focused-practice={isFocused ? 'true' : undefined}
                className={`scroll-mt-4 rounded-[26px] border bg-white/86 p-4 shadow-[0_14px_34px_rgba(12,62,36,0.12)] backdrop-blur-lg sm:p-6 ${
                  isFocused
                    ? 'border-[#2c8a53] ring-2 ring-[#49b36e]/55'
                    : 'border-white/85'
                }`}
              >
                {isFocused ||
                practice.outcomeTags.length > 0 ||
                estimatedDuration ||
                loggedCount > 0 ? (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-[#1f6a41]">
                    {isFocused ? <span>Suggested practice</span> : null}
                    {estimatedDuration ? (
                      <>
                        {isFocused ? <span aria-hidden="true">·</span> : null}
                        <span className="inline-flex items-center gap-1 font-semibold text-[#235437]">
                          <Clock
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>About {estimatedDuration}</span>
                        </span>
                      </>
                    ) : null}
                    {loggedCount > 0 ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#1d6b3f] tabular-nums">
                          Logged {loggedCount}{' '}
                          {loggedCount === 1 ? 'time' : 'times'}
                        </span>
                      </>
                    ) : null}
                    {practice.outcomeTags.length > 0 ? (
                      <>
                        {isFocused || estimatedDuration || loggedCount > 0 ? (
                          <span aria-hidden="true">·</span>
                        ) : null}
                        <span className="font-semibold text-[#315d43]">
                          {practice.outcomeTags.join(' · ')}
                        </span>
                      </>
                    ) : null}
                  </div>
                ) : null}

                <h2 className="font-display mt-1 break-words text-2xl font-bold text-[#0b4b2c]">
                  {practice.name}
                </h2>

                {practice.purpose ? (
                  <div className="mt-2.5 rounded-xl border border-emerald-900/12 bg-[#eef8ef] px-3.5 py-2.5">
                    <p className="text-xs font-bold tracking-wide text-[#1f6a41]">
                      Purpose
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed font-medium text-[#0e4b2c]">
                      {practice.purpose}
                    </p>
                  </div>
                ) : null}

                <p className="mt-2.5 text-sm leading-relaxed font-medium text-[#1c462e] sm:text-base">
                  {practice.description}
                </p>

                {practice.whenToUse ? (
                  <p className="mt-2 text-xs font-semibold text-[#2d5b41] sm:text-sm">
                    When to use: {practice.whenToUse}
                  </p>
                ) : null}

                {matchingOutcomeContext ? (
                  <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-[#2c8a53]/25 bg-[#e5f4ea]/90 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#1f6a41]">
                        Carried forward from {matchingOutcomeContext.activityName}
                      </p>
                      {onBackToActivity ? (
                        <button
                          type="button"
                          onClick={onBackToActivity}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/25 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e4b2c] hover:bg-[#f2faf3]"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Back to activity</span>
                        </button>
                      ) : null}
                    </div>
                    <p className="text-sm font-bold text-[#0b4b2c]">
                      {matchingOutcomeContext.selectedChoice} (
                      {matchingOutcomeContext.outcomeLabel})
                    </p>
                    {matchingOutcomeContext.explanation ? (
                      <p className="text-xs leading-relaxed text-[#133a25] sm:text-sm">
                        <strong>Why this practice:</strong>{' '}
                        {matchingOutcomeContext.explanation}
                      </p>
                    ) : null}
                    {!matchingOutcomeContext.skippedReflection &&
                    (matchingOutcomeContext.reflectionNote?.trim() ||
                      matchingOutcomeContext.reflectionInfluence?.trim() ||
                      matchingOutcomeContext.reflectionAdjustment?.trim()) ? (
                      <div className="space-y-1 border-t border-emerald-950/10 pt-2 text-xs leading-relaxed text-[#133a25]">
                        {matchingOutcomeContext.reflectionNote?.trim() ? (
                          <p>
                            <strong>Your reflection:</strong>{' '}
                            {matchingOutcomeContext.reflectionNote.trim()}
                          </p>
                        ) : null}
                        {matchingOutcomeContext.reflectionInfluence?.trim() ? (
                          <p>
                            <strong>What influenced your choice:</strong>{' '}
                            {matchingOutcomeContext.reflectionInfluence.trim()}
                          </p>
                        ) : null}
                        {matchingOutcomeContext.reflectionAdjustment?.trim() ? (
                          <p>
                            <strong>Next small adjustment:</strong>{' '}
                            {matchingOutcomeContext.reflectionAdjustment.trim()}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : practice.id === PHONE_CHECKIN_PRACTICE_ID &&
                  carriedOption ? (
                  <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-[#2c8a53]/25 bg-[#e5f4ea]/90 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#1f6a41]">
                        Carried forward from Pause Before You Scroll
                      </p>
                      {onBackToActivity ? (
                        <button
                          type="button"
                          onClick={onBackToActivity}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/25 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e4b2c] hover:bg-[#f2faf3]"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Back to activity</span>
                        </button>
                      ) : null}
                    </div>
                    <p className="text-sm font-bold text-[#0b4b2c]">
                      {carriedOption.optionLabel} ({carriedOption.outcomeHeading})
                    </p>
                    {!discoveryState.skippedReflection &&
                    (discoveryState.reflectionInfluence.trim() ||
                      discoveryState.reflectionAdjustment.trim()) ? (
                      <div className="space-y-1 text-xs leading-relaxed text-[#133a25]">
                        {discoveryState.reflectionInfluence.trim() ? (
                          <p>
                            <strong>What influenced your choice:</strong>{' '}
                            {discoveryState.reflectionInfluence.trim()}
                          </p>
                        ) : null}
                        {discoveryState.reflectionAdjustment.trim() ? (
                          <p>
                            <strong>Next small adjustment:</strong>{' '}
                            {discoveryState.reflectionAdjustment.trim()}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* Reusable Guided Practice Flow (TS2170 + TS2171) */}
                {totalSteps > 0 ? (
                  <div className="mt-4 rounded-2xl border border-emerald-950/12 bg-white/95 p-4">
                    {practice.practiceMode === 'grounding' ? (
                      <div className="mb-3 flex items-start gap-2 rounded-xl bg-[#eef8ef] p-3 text-xs font-medium text-[#1b4a30]">
                        <Info
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#1d6b3f]"
                          aria-hidden="true"
                        />
                        <p>
                          Gentle invitation: move at your own comfortable pace.
                          Never force your breathing or hold your breath, and
                          skip or stop whenever you wish.
                        </p>
                      </div>
                    ) : null}

                    {/* IDLE / STOPPED STATE: Overview + Start / Skip */}
                    {phase === 'idle' || phase === 'stopped' ? (
                      <div className="flex flex-col gap-3 rounded-xl border border-emerald-950/10 bg-[#f6fbf6] p-3.5 sm:p-4">
                        {phase === 'stopped' ? (
                          <p
                            role="status"
                            className="rounded-xl border border-emerald-900/15 bg-white px-3 py-2 text-xs font-semibold text-[#1f6a41]"
                          >
                            You stopped this practice. You can start again or
                            skip whenever you feel ready.
                          </p>
                        ) : null}

                        <div>
                          <h3 className="text-xs font-bold tracking-wide text-[#1f6a41]">
                            Instructions ({totalSteps}{' '}
                            {totalSteps === 1 ? 'step' : 'steps'})
                          </h3>
                          <ol className="mt-2 space-y-1.5 text-sm text-[#133a25]">
                            {practice.steps.map((step, sIdx) => (
                              <li
                                key={sIdx}
                                className="flex items-baseline gap-2.5"
                              >
                                <span className="font-bold text-[#1f6a41] tabular-nums">
                                  {String(sIdx + 1).padStart(2, '0')}.
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleStartPractice(practice.id)}
                            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-5 py-2 text-xs font-bold text-white shadow-[0_6px_16px_rgba(14,61,35,0.22)] transition-transform duration-150 hover:-translate-y-0.5 sm:text-sm"
                          >
                            <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Start</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSkipPractice(practice.id)}
                            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-emerald-950/20 bg-white px-4 py-2 text-xs font-bold text-[#0e4b2c] hover:bg-[#eef8ef]"
                          >
                            <SkipForward
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Skip</span>
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {/* ACTIVE STATE: Step-by-step runner with Previous / Next / Finish / Skip / Stop */}
                    {phase === 'active' ? (
                      <div className="flex flex-col gap-3 rounded-xl border border-[#2c8a53]/30 bg-[#f6fbf6] p-3.5 sm:p-4">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#1f6a41] tabular-nums">
                            Step {currentStepIdx + 1} of {totalSteps}
                          </p>
                          <div className="flex items-center gap-1">
                            {practice.steps.map((_, idx) => (
                              <span
                                key={idx}
                                aria-hidden="true"
                                className={`h-1.5 w-4 rounded-full ${
                                  idx <= currentStepIdx
                                    ? 'bg-[#1d6b3f]'
                                    : 'bg-emerald-950/15'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <p className="text-base leading-relaxed font-semibold text-[#0b4b2c]">
                          {practice.steps[currentStepIdx]}
                        </p>

                        <div className="flex flex-wrap gap-2 pt-1">
                          {totalSteps > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setStepIndexById((prev) => ({
                                  ...prev,
                                  [practice.id]: Math.max(0, currentStepIdx - 1),
                                }))
                              }
                              disabled={currentStepIdx === 0}
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full border border-emerald-950/15 bg-white px-3.5 py-2 text-xs font-bold text-[#1c462e] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <ChevronLeft
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Previous</span>
                            </button>
                          ) : null}

                          {currentStepIdx < totalSteps - 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setStepIndexById((prev) => ({
                                  ...prev,
                                  [practice.id]: Math.min(
                                    totalSteps - 1,
                                    currentStepIdx + 1
                                  ),
                                }))
                              }
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full bg-[#155231] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e6b42]"
                            >
                              <span>Next</span>
                              <ChevronRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          ) : null}

                          <button
                            type="button"
                            onClick={() => handleFinishPractice(practice.id)}
                            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/30 bg-[#d9f4df] px-4 py-2 text-xs font-bold text-[#0b4b2c] hover:bg-[#c8edd0]"
                          >
                            <CheckCircle2
                              className="h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {practice.practiceMode === 'grounding'
                                ? 'Finish whenever you wish'
                                : 'Finish'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSkipPractice(practice.id)}
                            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full border border-emerald-950/15 bg-white px-3.5 py-2 text-xs font-bold text-[#1c462e] hover:bg-[#eef8ef]"
                          >
                            <SkipForward
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Skip</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStopPractice(practice.id)}
                            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full border border-[#8f3a2e]/25 bg-[#fff8f6] px-3.5 py-2 text-xs font-bold text-[#7b2c22] hover:bg-[#fdebe7]"
                          >
                            <Square
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Stop</span>
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {/* FINISHED / SKIPPED STATE: Optional follow-up + Log This Practice */}
                    {phase === 'finished' || phase === 'skipped' ? (
                      <div className="flex flex-col gap-3 rounded-xl border border-[#2c8a53]/30 bg-[#e5f4ea]/90 p-3.5 sm:p-4">
                        <div
                          role="status"
                          className="flex items-start gap-2 text-sm font-semibold text-[#0b4b2c]"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-5 w-5 shrink-0 text-[#1d6b3f]"
                            aria-hidden="true"
                          />
                          <div>
                            <p>
                              {phase === 'skipped'
                                ? 'Practice skipped — that is completely fine.'
                                : practice.practiceMode === 'grounding'
                                  ? 'You finished at your own pace. Take a calm moment before continuing.'
                                  : 'Practice finished for this session. Thank you for taking a moment to check in.'}
                            </p>
                          </div>
                        </div>

                        {followUpQuestion ? (
                          <div>
                            <label
                              htmlFor={`practice-followup-${practice.id}`}
                              className="block text-xs font-bold text-[#0e4b2b] sm:text-sm"
                            >
                              Optional follow-up: {followUpQuestion}
                            </label>
                            <textarea
                              id={`practice-followup-${practice.id}`}
                              rows={2}
                              maxLength={280}
                              value={followUpNotes[practice.id] ?? ''}
                              onChange={(e) =>
                                setFollowUpNotes((prev) => ({
                                  ...prev,
                                  [practice.id]: e.target.value,
                                }))
                              }
                              placeholder="Optional short check-in (saved only on this device—avoid personal details)..."
                              className="mt-1.5 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
                            />
                          </div>
                        ) : null}

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleLogPractice(practice)}
                            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-5 py-2 text-xs font-bold text-white shadow-[0_6px_16px_rgba(14,61,35,0.24)] transition-transform duration-150 hover:-translate-y-0.5 sm:text-sm"
                          >
                            <CheckCircle2
                              className="h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Log This Practice</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStartPractice(practice.id)}
                            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#1d643d]/25 bg-white px-4 py-2 text-xs font-bold text-[#0e4b2c] hover:bg-[#f2faf3]"
                          >
                            <RotateCcw
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Practice Again</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStopPractice(practice.id)}
                            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-emerald-950/15 bg-white px-4 py-2 text-xs font-bold text-[#1c462e] hover:bg-[#eef8ef]"
                          >
                            Close
                          </button>
                        </div>

                        {lastLogged ? (
                          <div
                            role="status"
                            className="flex flex-col gap-2 rounded-xl border border-[#1d6b3f]/25 bg-white p-3 text-xs text-[#0e4b2c] sm:flex-row sm:items-center sm:justify-between sm:text-sm"
                          >
                            <div>
                              <p className="font-bold">
                                Logged: {lastLogged.practiceName}
                              </p>
                              {lastLogged.journeyName ? (
                                <p className="text-xs font-semibold text-[#1f6a41]">
                                  Journey: {lastLogged.journeyName}
                                </p>
                              ) : null}
                              <p className="text-xs text-[#2b583d]">
                                {formatLogTimestamp(lastLogged.timestamp)} —
                                Saved to Practice History on this device only.
                              </p>
                            </div>
                            {onOpenProgress ? (
                              <button
                                type="button"
                                onClick={onOpenProgress}
                                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#155231] px-4 py-2 text-xs font-bold whitespace-nowrap text-white hover:bg-[#1e6b42]"
                              >
                                View Practice History
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* Consistent Practice Logging Panel across ALL practices (including Brief Grounding and Breathing) */}
                <div className="mt-4 rounded-2xl border border-emerald-900/12 bg-[#eef8ef]/90 p-4">
                  <div className="flex items-start gap-2 rounded-xl bg-white/85 p-3 text-xs font-medium text-[#1b4a30]">
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#1d6b3f]"
                      aria-hidden="true"
                    />
                    <p>
                      Optional local log: record this practice whenever you wish.
                      Entries stay on this device only—check-in notes are optional
                      and earlier entries are never overwritten.
                    </p>
                  </div>

                  {reflectionPrompts.length > 0 ? (
                    <div className="mt-3 flex flex-col gap-3">
                      {reflectionPrompts.map((promptText, pIdx) => (
                        <div key={pIdx}>
                          <label
                            htmlFor={`practice-prompt-${practice.id}-${pIdx}`}
                            className="block text-sm font-bold text-[#0e4b2b]"
                          >
                            {pIdx + 1}. {promptText}
                          </label>
                          <input
                            id={`practice-prompt-${practice.id}-${pIdx}`}
                            type="text"
                            value={answers[pIdx] ?? ''}
                            onChange={(e) =>
                              handlePromptAnswerChange(
                                practice,
                                pIdx,
                                e.target.value
                              )
                            }
                            placeholder="Optional short line..."
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
                          />
                        </div>
                      ))}
                    </div>
                  ) : phase !== 'finished' && phase !== 'skipped' ? (
                    <div className="mt-3">
                      <label
                        htmlFor={`practice-checkin-${practice.id}`}
                        className="block text-sm font-bold text-[#0e4b2b]"
                      >
                        Optional check-in:{' '}
                        {followUpQuestion ||
                          'How did this brief pause feel?'}
                      </label>
                      <textarea
                        id={`practice-checkin-${practice.id}`}
                        rows={2}
                        maxLength={280}
                        value={followUpNotes[practice.id] ?? ''}
                        onChange={(e) =>
                          setFollowUpNotes((prev) => ({
                            ...prev,
                            [practice.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional short note (leave blank if you prefer)..."
                        className="mt-1.5 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
                      />
                    </div>
                  ) : null}

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveEntry(practice)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#155231] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1e6b42]"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Save Entry on This Device</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCheckedIds((prev) => ({
                          ...prev,
                          [practice.id]: !prev[practice.id],
                        }));
                        setSavedNotice((prev) => ({
                          ...prev,
                          [practice.id]: '',
                        }));
                        setSaveError((prev) => ({
                          ...prev,
                          [practice.id]: '',
                        }));
                      }}
                      aria-pressed={isChecked}
                      className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                        isChecked
                          ? 'bg-[#1f6a41] text-white'
                          : 'border border-[#1d643d]/30 bg-white text-[#0e4b2c] hover:bg-[#d9f4df]'
                      }`}
                    >
                      <span>
                        {isChecked
                          ? 'Completed in this session'
                          : 'Mark Completed Without Saving'}
                      </span>
                    </button>
                  </div>

                  {saveError[practice.id] ? (
                    <div
                      role="alert"
                      className="mt-2.5 rounded-xl border border-[#8f3a2e]/25 bg-[#fff5f3] px-3.5 py-2.5 text-xs font-semibold text-[#7b2c22]"
                    >
                      {saveError[practice.id]}
                    </div>
                  ) : null}

                  {savedNotice[practice.id] || isChecked ? (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <p
                        role="status"
                        className="text-xs font-semibold text-[#155231]"
                      >
                        {savedNotice[practice.id] ||
                          'Completed in this session without saving to device storage.'}
                      </p>
                      {savedNotice[practice.id] &&
                      onOpenProgress &&
                      !(
                        lastLogged &&
                        (phase === 'finished' || phase === 'skipped')
                      ) ? (
                        <button
                          type="button"
                          onClick={onOpenProgress}
                          className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[#1d643d]/25 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e4b2c] hover:bg-[#d9f4df]"
                        >
                          View Practice History
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  {savedEntries.length > 0 ? (
                    <div className="mt-4 flex flex-col gap-2.5 border-t border-emerald-950/10 pt-3">
                      <h3 className="text-xs font-bold text-[#1f6a41]">
                        Saved notes on this device ({savedEntries.length})
                      </h3>
                      {savedEntries.map((entry) => (
                        <div
                          key={entry.id}
                          className="rounded-xl border border-emerald-950/10 bg-white p-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2 sm:flex-nowrap">
                            <div className="flex min-w-0 flex-1 flex-col gap-1.5 break-words text-xs text-[#133a25]">
                              {entry.responses
                                .filter((r) => r.answer.length > 0)
                                .map((resp, rIdx) => (
                                  <p key={rIdx}>
                                    <strong className="text-[#0e4b2b]">
                                      {resp.prompt}:
                                    </strong>{' '}
                                    {resp.answer}
                                  </p>
                                ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteEntry(practice.id, entry.id)}
                              aria-label="Delete saved entry"
                              className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-full border border-red-700/20 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-800 hover:bg-red-100"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
