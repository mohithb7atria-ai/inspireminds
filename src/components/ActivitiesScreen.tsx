import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellOff,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  ACTIVITY_TYPES,
  getPublishedActivities,
  getPublishedPractices,
} from '../contentStore.js';
import type {
  ActivityRecord,
  ExperimentConfig,
  PracticeRecord,
} from './AdminActivityForm';

interface ActivitiesScreenProps {
  onBackHome: () => void;
  onOpenPractice: (practiceId: string) => void;
}

interface ExperimentRoundState {
  condition: 'A' | 'B';
  running: boolean;
  secondsElapsed: number;
  exploredA: boolean;
  exploredB: boolean;
  notificationIndex: number;
  notificationsShown: string[];
}

const DEFAULT_EXPERIMENT_CONFIG: ExperimentConfig = {
  conditionALabel: 'Condition A: Study with simulated notifications enabled',
  conditionBLabel: 'Condition B: Study with simulated notifications disabled',
  simulatedNotifications: [
    'Group chat: "Did anyone finish question 4?"',
    'Social feed: "3 friends shared a new reel"',
    'App update: "Flash sale ends in 15 mins"',
  ],
  disclaimer:
    'This interactive simulation is for self-reflection only. It does not measure actual concentration or produce scientific results.',
};

const STUDY_PASSAGE =
  'Notice how your eyes move along this short paragraph: small interruptions often pull attention away for longer than the notification itself, because returning to a train of thought takes a brief mental reset.';

function createDefaultRoundState(): ExperimentRoundState {
  return {
    condition: 'A',
    running: false,
    secondsElapsed: 0,
    exploredA: true,
    exploredB: false,
    notificationIndex: 0,
    notificationsShown: [],
  };
}

export function ActivitiesScreen({
  onBackHome,
  onOpenPractice,
}: ActivitiesScreenProps) {
  const activities: ActivityRecord[] = getPublishedActivities();
  const practices: PracticeRecord[] = getPublishedPractices();
  const practiceById = new Map<string, PracticeRecord>(
    practices.map((item) => [item.id, item])
  );

  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [selectedChoices, setSelectedChoices] = useState<Record<string, string>>(
    {}
  );
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [quizSelections, setQuizSelections] = useState<Record<string, number>>(
    {}
  );
  const [experimentStates, setExperimentStates] = useState<
    Record<string, ExperimentRoundState>
  >({});

  const activeExperimentId = Object.keys(experimentStates).find(
    (id) => experimentStates[id]?.running
  );

  useEffect(() => {
    if (!activeExperimentId) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setExperimentStates((prev) => {
        const next = { ...prev };
        let changed = false;

        for (const [id, state] of Object.entries(prev)) {
          if (!state.running) {
            continue;
          }
          changed = true;
          const nextSeconds = state.secondsElapsed + 1;
          const activity = activities.find((item) => item.id === id);
          const notifications =
            activity?.experimentConfig?.simulatedNotifications ??
            DEFAULT_EXPERIMENT_CONFIG.simulatedNotifications;

          let nextNotifIndex = state.notificationIndex;
          let nextShown = state.notificationsShown;
          if (
            state.condition === 'A' &&
            notifications.length > 0 &&
            nextSeconds % 4 === 0 &&
            nextNotifIndex < notifications.length
          ) {
            nextShown = [notifications[nextNotifIndex], ...state.notificationsShown];
            nextNotifIndex += 1;
          }

          next[id] = {
            ...state,
            secondsElapsed: nextSeconds,
            running: nextSeconds < 20,
            notificationIndex: nextNotifIndex,
            notificationsShown: nextShown,
          };
        }

        return changed ? next : prev;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeExperimentId, activities]);

  const filteredActivities =
    typeFilter === 'All'
      ? activities
      : activities.filter((item) => item.activityType === typeFilter);

  const isExpanded = (id: string, index: number) =>
    expandedIds[id] !== undefined ? expandedIds[id] : index === 0;

  const toggleExpand = (id: string, index: number) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !isExpanded(id, index),
    }));
  };

  const getExperimentState = (id: string): ExperimentRoundState =>
    experimentStates[id] ?? createDefaultRoundState();

  const switchCondition = (id: string, condition: 'A' | 'B') => {
    setExperimentStates((prev) => {
      const current = prev[id] ?? createDefaultRoundState();
      return {
        ...prev,
        [id]: {
          ...current,
          condition,
          running: false,
          secondsElapsed: 0,
          exploredA: current.exploredA || condition === 'A',
          exploredB: current.exploredB || condition === 'B',
          notificationsShown: condition === 'B' ? [] : current.notificationsShown,
        },
      };
    });
  };

  const toggleRunRound = (id: string) => {
    setExperimentStates((prev) => {
      const current = prev[id] ?? createDefaultRoundState();
      const restarting = current.secondsElapsed >= 20;
      return {
        ...prev,
        [id]: {
          ...current,
          running: !current.running,
          secondsElapsed: restarting ? 0 : current.secondsElapsed,
        },
      };
    });
  };

  const resetRound = (id: string) => {
    setExperimentStates((prev) => {
      const current = prev[id] ?? createDefaultRoundState();
      return {
        ...prev,
        [id]: {
          ...current,
          running: false,
          secondsElapsed: 0,
          notificationIndex: 0,
          notificationsShown: [],
        },
      };
    });
  };

  const triggerSimulatedNotification = (
    id: string,
    notifications: string[]
  ) => {
    if (notifications.length === 0) {
      return;
    }
    setExperimentStates((prev) => {
      const current = prev[id] ?? createDefaultRoundState();
      const message =
        notifications[current.notificationIndex % notifications.length];
      return {
        ...prev,
        [id]: {
          ...current,
          condition: 'A',
          exploredA: true,
          notificationIndex: current.notificationIndex + 1,
          notificationsShown: [message, ...current.notificationsShown],
        },
      };
    });
  };

  return (
    <section
      className="mx-auto flex w-full max-w-3xl flex-col gap-4"
      aria-labelledby="activities-page-heading"
    >
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 self-start rounded-full border border-white/80 bg-white/78 px-4 py-2 text-sm font-bold whitespace-nowrap text-[#0e4b2c] shadow-[0_6px_16px_rgba(12,60,34,0.12)] backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Back to home</span>
      </button>

      <div>
        <h1
          id="activities-page-heading"
          className="font-display text-3xl font-bold text-[#0b4b2c] sm:text-4xl"
        >
          Activities
        </h1>
        <div
          className="mt-2.5 h-1.5 w-14 rounded-full bg-[#3ca85a]"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm leading-relaxed font-medium text-[#133a25] sm:text-base">
          Short guided experiences to explore choices and reflect on what matters.
        </p>
      </div>

      {activities.length > 0 ? (
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter activities by type"
        >
          {['All', ...ACTIVITY_TYPES].map((filterOption) => {
            const active = typeFilter === filterOption;
            return (
              <button
                key={filterOption}
                type="button"
                onClick={() => setTypeFilter(filterOption)}
                aria-pressed={active}
                className={`min-h-[44px] cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#155231] text-white shadow-[0_6px_14px_rgba(14,61,35,0.22)]'
                    : 'border border-white/85 bg-white/78 text-[#0e4b2c] hover:bg-white'
                }`}
              >
                {filterOption}
              </button>
            );
          })}
        </div>
      ) : null}

      {activities.length === 0 ? (
        <div className="rounded-[26px] border border-white/85 bg-white/82 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-7">
          <div className="rounded-2xl border border-dashed border-emerald-800/30 bg-[#eef8ef]/85 px-4 py-6 text-center">
            <p className="text-sm font-semibold text-[#235437]">
              No activities have been added yet.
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
      ) : filteredActivities.length === 0 ? (
        <div className="rounded-[26px] border border-white/85 bg-white/84 p-5 text-center shadow-[0_14px_34px_rgba(12,62,36,0.12)] backdrop-blur-lg sm:p-6">
          <p className="text-sm font-semibold text-[#235437]">
            No published activities match “{typeFilter}”.
          </p>
          <button
            type="button"
            onClick={() => setTypeFilter('All')}
            className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-[#1d643d]/25 bg-[#eef8ef] px-4 py-2 text-xs font-bold text-[#0e4b2c]"
          >
            Show all activities
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredActivities.map((activity, index) => {
            const expanded = isExpanded(activity.id, index);
            const matchedPractice = activity.suggestedPracticeId
              ? practiceById.get(activity.suggestedPracticeId) ?? null
              : null;
            const chosenOption = selectedChoices[activity.id] ?? '';
            const quizItems = activity.quizItems ?? [];
            const experimentConfig =
              activity.experimentConfig ?? DEFAULT_EXPERIMENT_CONFIG;
            const roundState = getExperimentState(activity.id);

            return (
              <article
                key={activity.id}
                className="rounded-[26px] border border-white/85 bg-white/84 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.12)] backdrop-blur-lg sm:p-6"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#1f6a41]">
                  <span>{activity.activityType}</span>
                  {activity.isFictionalScenario ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="rounded-md bg-[#e5f4ea] px-2 py-0.5 text-[#0e4b2c]">
                        Fictional scenario
                      </span>
                    </>
                  ) : null}
                  {activity.outcomeTags.length > 0 ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#315d43]">
                        {activity.outcomeTags.join(' · ')}
                      </span>
                    </>
                  ) : null}
                </div>

                <h2 className="font-display mt-1.5 text-2xl font-bold text-[#0b4b2c]">
                  {activity.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed font-medium text-[#1c462e] sm:text-base">
                  {activity.description}
                </p>

                <div className="mt-4 rounded-2xl border border-emerald-950/10 bg-[#f6fbf6]/90 p-4">
                  <h3 className="text-xs font-bold tracking-wide text-[#1f6a41]">
                    Instructions
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-[#133a25]">
                    {activity.instructions}
                  </p>
                </div>

                {/* Experiment / Simulation interactive block */}
                {activity.activityType === 'Experiment/Simulation' ? (
                  <div className="mt-4 rounded-2xl border border-emerald-950/12 bg-white/95 p-4">
                    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-900/12 bg-[#eef8ef] p-3 text-xs leading-relaxed font-medium text-[#1b4a30]">
                      <Info
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#1d6b3f]"
                        aria-hidden="true"
                      />
                      <p>{experimentConfig.disclaimer}</p>
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => switchCondition(activity.id, 'A')}
                        aria-pressed={roundState.condition === 'A'}
                        className={`flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition-colors ${
                          roundState.condition === 'A'
                            ? 'border-[#155231] bg-[#d9f4df] text-[#0b4b2c]'
                            : 'border-emerald-950/12 bg-white text-[#1c462e] hover:bg-[#eef8ef]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{experimentConfig.conditionALabel}</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => switchCondition(activity.id, 'B')}
                        aria-pressed={roundState.condition === 'B'}
                        className={`flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition-colors ${
                          roundState.condition === 'B'
                            ? 'border-[#155231] bg-[#d9f4df] text-[#0b4b2c]'
                            : 'border-emerald-950/12 bg-white text-[#1c462e] hover:bg-[#eef8ef]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <BellOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{experimentConfig.conditionBLabel}</span>
                        </span>
                      </button>
                    </div>

                    <div className="mt-3 rounded-xl border border-emerald-950/10 bg-[#f6fbf6] p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#0e4b2c]">
                          {roundState.condition === 'A'
                            ? 'Active condition: Simulated notifications enabled'
                            : 'Active condition: Simulated notifications disabled'}
                        </p>
                        <span className="text-xs font-semibold text-[#315d43] tabular-nums">
                          {roundState.secondsElapsed}s / 20s sample round
                        </span>
                      </div>

                      <p className="mt-2 rounded-lg bg-white p-3 text-sm leading-relaxed text-[#133a25]">
                        {STUDY_PASSAGE}
                      </p>

                      {roundState.condition === 'A' &&
                      roundState.notificationsShown.length > 0 ? (
                        <div
                          className="mt-3 flex flex-col gap-2"
                          aria-live="polite"
                        >
                          {roundState.notificationsShown.map((notif, nIdx) => (
                            <div
                              key={`${notif}-${nIdx}`}
                              className="flex items-center gap-2 rounded-xl border border-amber-700/20 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950"
                            >
                              <Bell
                                className="h-3.5 w-3.5 shrink-0 text-amber-700"
                                aria-hidden="true"
                              />
                              <span>Simulated notification: {notif}</span>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      {roundState.condition === 'B' ? (
                        <p className="mt-2.5 text-xs font-semibold text-[#1f6a41]">
                          Notifications are silenced in Condition B so you can notice how an uninterrupted reading space feels.
                        </p>
                      ) : null}

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => toggleRunRound(activity.id)}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-[#155231] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1e6b42]"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {roundState.running
                              ? 'Pause round'
                              : roundState.secondsElapsed > 0
                                ? 'Resume round'
                                : 'Start sample study round'}
                          </span>
                        </button>

                        {roundState.condition === 'A' ? (
                          <button
                            type="button"
                            onClick={() =>
                              triggerSimulatedNotification(
                                activity.id,
                                experimentConfig.simulatedNotifications
                              )
                            }
                            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/25 bg-white px-4 py-2 text-xs font-bold text-[#0e4b2c] hover:bg-[#eef8ef]"
                          >
                            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Trigger simulated notification</span>
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => resetRound(activity.id)}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-emerald-950/15 bg-white px-3.5 py-2 text-xs font-bold text-[#1c462e] hover:bg-[#eef8ef]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reset</span>
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-[#2d5b41]">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2
                            className={`h-3.5 w-3.5 ${
                              roundState.exploredA
                                ? 'text-[#1d6b3f]'
                                : 'text-[#89a594]'
                            }`}
                            aria-hidden="true"
                          />
                          Condition A {roundState.exploredA ? 'explored' : 'not yet explored'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2
                            className={`h-3.5 w-3.5 ${
                              roundState.exploredB
                                ? 'text-[#1d6b3f]'
                                : 'text-[#89a594]'
                            }`}
                            aria-hidden="true"
                          />
                          Condition B {roundState.exploredB ? 'explored' : 'not yet explored'}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Interactive Quiz module */}
                {activity.activityType === 'Quiz' && quizItems.length > 0 ? (
                  <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-emerald-950/12 bg-white/95 p-4">
                    <div className="flex items-start gap-2 rounded-xl bg-[#eef8ef] p-3 text-xs font-medium text-[#1b4a30]">
                      <Info
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#1d6b3f]"
                        aria-hidden="true"
                      />
                      <p>
                        For personal reflection only — there are no scores, labels, or diagnoses.
                      </p>
                    </div>

                    {quizItems.map((quizItem, qIdx) => {
                      const selectionKey = `${activity.id}:${qIdx}`;
                      const chosenIndex = quizSelections[selectionKey];
                      const chosenQuizOption =
                        typeof chosenIndex === 'number'
                          ? quizItem.options[chosenIndex]
                          : undefined;

                      return (
                        <div
                          key={qIdx}
                          className="rounded-xl border border-emerald-950/10 bg-[#f6fbf6]/90 p-3.5"
                        >
                          <p className="text-xs font-bold text-[#1f6a41]">
                            Scenario {qIdx + 1} of {quizItems.length}
                          </p>
                          <p className="mt-1 text-sm font-bold text-[#0e4b2b]">
                            {quizItem.question}
                          </p>

                          <div className="mt-2.5 flex flex-col gap-2">
                            {quizItem.options.map((opt, oIdx) => {
                              const selected = chosenIndex === oIdx;
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  onClick={() =>
                                    setQuizSelections((prev) => ({
                                      ...prev,
                                      [selectionKey]: oIdx,
                                    }))
                                  }
                                  aria-pressed={selected}
                                  className={`min-h-[44px] w-full cursor-pointer rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                                    selected
                                      ? 'border-[#155231] bg-[#d9f4df] font-semibold text-[#0b4b2c]'
                                      : 'border-emerald-950/12 bg-white text-[#1c462e] hover:bg-[#eef8ef]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>

                          {chosenQuizOption ? (
                            <div className="mt-3 rounded-xl border border-emerald-900/12 bg-white p-3 text-sm text-[#133a25]">
                              {chosenQuizOption.explanation ? (
                                <p className="leading-relaxed">
                                  <strong className="text-[#0e4b2c]">
                                    Gentle perspective:
                                  </strong>{' '}
                                  {chosenQuizOption.explanation}
                                </p>
                              ) : null}
                              {quizItem.reflectionQuestion ? (
                                <p className="mt-2 text-xs font-semibold text-[#1f6a41] sm:text-sm">
                                  Reflection: {quizItem.reflectionQuestion}
                                </p>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {(activity.choicePoints.length > 0 ||
                  activity.reflectionQuestions.length > 0) && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => toggleExpand(activity.id, index)}
                      aria-expanded={expanded}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[#1d643d]/25 bg-white px-4 py-2 text-xs font-bold text-[#0e4b2c] transition-colors hover:bg-[#e5f4ea]"
                    >
                      <span>
                        {expanded
                          ? 'Hide choices & reflection'
                          : 'Open choices & reflection'}
                      </span>
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>

                    {expanded ? (
                      <div className="mt-3 flex flex-col gap-4">
                        {activity.choicePoints.length > 0 ? (
                          <div>
                            <h3 className="text-sm font-bold text-[#0e4b2b]">
                              Choice points
                            </h3>
                            <div className="mt-2 flex flex-col gap-2">
                              {activity.choicePoints.map((choice, cIdx) => {
                                const isChosen = chosenOption === choice;
                                return (
                                  <button
                                    key={cIdx}
                                    type="button"
                                    onClick={() =>
                                      setSelectedChoices((prev) => ({
                                        ...prev,
                                        [activity.id]: choice,
                                      }))
                                    }
                                    aria-pressed={isChosen}
                                    className={`min-h-[44px] w-full cursor-pointer rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                                      isChosen
                                        ? 'border-[#155231] bg-[#d9f4df] font-semibold text-[#0b4b2c]'
                                        : 'border-emerald-950/12 bg-white text-[#1c462e] hover:bg-[#eef8ef]'
                                    }`}
                                  >
                                    {choice}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : null}

                        {chosenOption && activity.reflectionQuestions.length > 0 ? (
                          <div className="rounded-2xl border border-[#2c8a53]/25 bg-[#e5f4ea]/90 p-3.5">
                            <p className="text-xs font-bold text-[#0e4b2c]">
                              You selected: {chosenOption}
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#133a25]">
                              Take a moment to reflect: {activity.reflectionQuestions[0]}
                            </p>
                          </div>
                        ) : null}

                        {activity.reflectionQuestions.length > 0 ? (
                          <div>
                            <h3 className="text-sm font-bold text-[#0e4b2b]">
                              Reflection questions
                            </h3>
                            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#1c462e]">
                              {activity.reflectionQuestions.map(
                                (question, qIdx) => (
                                  <li key={qIdx}>{question}</li>
                                )
                              )}
                            </ul>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                )}

                {matchedPractice ? (
                  <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-emerald-900/12 bg-[#e5f4ea]/85 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#0e4b2c]">
                      <Sparkles
                        className="h-4 w-4 shrink-0 text-[#1d6b3f]"
                        aria-hidden="true"
                      />
                      <span>
                        Suggested matching practice:{' '}
                        <strong>{matchedPractice.name}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenPractice(matchedPractice.id)}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#155231] px-4 py-2 text-xs font-bold whitespace-nowrap text-white transition-colors hover:bg-[#1e6b42]"
                    >
                      <span>Open practice</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
