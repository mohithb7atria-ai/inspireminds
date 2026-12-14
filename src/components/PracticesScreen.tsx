import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Trash2,
} from 'lucide-react';
import {
  deletePracticeEntry,
  getPracticeEntries,
  getPublishedPractices,
  savePracticeEntry,
} from '../contentStore.js';
import type { PracticeRecord } from './AdminActivityForm';

interface PracticesScreenProps {
  focusedPracticeId?: string | null;
  onBackHome: () => void;
}

interface PracticeEntryRecord {
  id: string;
  practiceId: string;
  responses: Array<{ prompt: string; answer: string }>;
  createdAt: string;
}

export function PracticesScreen({
  focusedPracticeId,
  onBackHome,
}: PracticesScreenProps) {
  const practices: PracticeRecord[] = getPublishedPractices();
  const [completedNotes, setCompletedNotes] = useState<Record<string, string>>(
    {}
  );
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [groundingStepIndex, setGroundingStepIndex] = useState<
    Record<string, number>
  >({});
  const [groundingFinished, setGroundingFinished] = useState<
    Record<string, boolean>
  >({});
  const [promptAnswers, setPromptAnswers] = useState<Record<string, string[]>>(
    {}
  );
  const [savedNotice, setSavedNotice] = useState<Record<string, string>>({});
  const [entriesVersion, setEntriesVersion] = useState(0);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (!focusedPracticeId) {
      return;
    }
    const target = cardRefs.current[focusedPracticeId];
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusedPracticeId]);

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

  const handleSaveEntry = (practice: PracticeRecord) => {
    const prompts = practice.reflectionPrompts ?? [];
    const answers = getPromptAnswers(practice);
    const payload = prompts.map((prompt, idx) => ({
      prompt,
      answer: answers[idx] ?? '',
    }));

    const created = savePracticeEntry(practice.id, payload);
    if (!created) {
      setSavedNotice((prev) => ({
        ...prev,
        [practice.id]: 'Write at least one short line if you want to save locally.',
      }));
      return;
    }

    setPromptAnswers((prev) => ({
      ...prev,
      [practice.id]: prompts.map(() => ''),
    }));
    setCheckedIds((prev) => ({
      ...prev,
      [practice.id]: true,
    }));
    setSavedNotice((prev) => ({
      ...prev,
      [practice.id]: 'Saved locally on this device only.',
    }));
    setEntriesVersion((v) => v + 1);
  };

  const handleDeleteEntry = (entryId: string) => {
    deletePracticeEntry(entryId);
    setEntriesVersion((v) => v + 1);
  };

  // Ensure re-read of localStorage entries whenever entriesVersion increments
  const entriesByPractice = (practiceId: string): PracticeEntryRecord[] => {
    void entriesVersion;
    return getPracticeEntries(practiceId);
  };

  return (
    <section
      className="mx-auto flex w-full max-w-3xl flex-col gap-4"
      aria-labelledby="practices-page-heading"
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
          Steady habits you can return to whenever you need grounding or clarity.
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
      ) : (
        <div className="flex flex-col gap-4">
          {practices.map((practice) => {
            const isFocused = focusedPracticeId === practice.id;
            const isChecked = Boolean(checkedIds[practice.id]);
            const reflectionPrompts = practice.reflectionPrompts ?? [];
            const answers = getPromptAnswers(practice);
            const savedEntries = entriesByPractice(practice.id);
            const currentGroundingIdx = groundingStepIndex[practice.id] ?? 0;
            const isGroundingDone = Boolean(groundingFinished[practice.id]);

            return (
              <article
                key={practice.id}
                ref={(el) => {
                  cardRefs.current[practice.id] = el;
                }}
                data-focused-practice={isFocused ? 'true' : undefined}
                className={`scroll-mt-4 rounded-[26px] border bg-white/84 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.12)] backdrop-blur-lg sm:p-6 ${
                  isFocused
                    ? 'border-[#2c8a53] ring-2 ring-[#49b36e]/55'
                    : 'border-white/85'
                }`}
              >
                {isFocused || practice.outcomeTags.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#1f6a41]">
                    {isFocused ? <span>Suggested practice</span> : null}
                    {isFocused && practice.outcomeTags.length > 0 ? (
                      <span aria-hidden="true">·</span>
                    ) : null}
                    {practice.outcomeTags.length > 0 ? (
                      <span className="font-semibold text-[#315d43]">
                        {practice.outcomeTags.join(' · ')}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <h2 className="font-display mt-1 text-2xl font-bold text-[#0b4b2c]">
                  {practice.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed font-medium text-[#1c462e] sm:text-base">
                  {practice.description}
                </p>

                {practice.whenToUse ? (
                  <p className="mt-2.5 text-xs font-semibold text-[#2d5b41] sm:text-sm">
                    When to use: {practice.whenToUse}
                  </p>
                ) : null}

                {practice.practiceMode === 'grounding' &&
                practice.steps.length > 0 ? (
                  <div className="mt-4 rounded-2xl border border-emerald-950/12 bg-white/95 p-4">
                    <div className="flex items-start gap-2 rounded-xl bg-[#eef8ef] p-3 text-xs font-medium text-[#1b4a30]">
                      <Info
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#1d6b3f]"
                        aria-hidden="true"
                      />
                      <p>
                        Gentle invitation: move at your own comfortable pace. Never force your breathing or hold your breath, and finish whenever you wish.
                      </p>
                    </div>

                    <div className="mt-3 rounded-xl border border-emerald-950/10 bg-[#f6fbf6] p-3.5">
                      <p className="text-xs font-bold text-[#1f6a41]">
                        Step {currentGroundingIdx + 1} of {practice.steps.length}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed font-semibold text-[#0b4b2c]">
                        {practice.steps[currentGroundingIdx]}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setGroundingFinished((prev) => ({
                              ...prev,
                              [practice.id]: false,
                            }));
                            setGroundingStepIndex((prev) => ({
                              ...prev,
                              [practice.id]: Math.max(0, currentGroundingIdx - 1),
                            }));
                          }}
                          disabled={currentGroundingIdx === 0}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full border border-emerald-950/15 bg-white px-3.5 py-2 text-xs font-bold text-[#1c462e] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Previous</span>
                        </button>

                        {currentGroundingIdx < practice.steps.length - 1 ? (
                          <button
                            type="button"
                            onClick={() => {
                              setGroundingFinished((prev) => ({
                                ...prev,
                                [practice.id]: false,
                              }));
                              setGroundingStepIndex((prev) => ({
                                ...prev,
                                [practice.id]: Math.min(
                                  practice.steps.length - 1,
                                  currentGroundingIdx + 1
                                ),
                              }));
                            }}
                            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full bg-[#155231] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e6b42]"
                          >
                            <span>Next step</span>
                            <ChevronRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => {
                            setGroundingFinished((prev) => ({
                              ...prev,
                              [practice.id]: true,
                            }));
                            setCheckedIds((prev) => ({
                              ...prev,
                              [practice.id]: true,
                            }));
                          }}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/25 bg-[#eef8ef] px-4 py-2 text-xs font-bold text-[#0e4b2c] hover:bg-[#d9f4df]"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>Finish whenever you wish</span>
                        </button>
                      </div>

                      {isGroundingDone ? (
                        <p className="mt-3 text-xs font-semibold text-[#1d6b3f]">
                          You finished at your own pace. Take a calm moment before continuing.
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {practice.steps.length > 0 ? (
                  <div className="mt-4 rounded-2xl border border-emerald-950/10 bg-[#f6fbf6]/90 p-4">
                    <h3 className="text-xs font-bold tracking-wide text-[#1f6a41]">
                      Steps
                    </h3>
                    <ol className="mt-2 space-y-2 text-sm text-[#133a25]">
                      {practice.steps.map((step, sIdx) => (
                        <li key={sIdx} className="flex items-baseline gap-2.5">
                          <span className="font-bold text-[#1f6a41] tabular-nums">
                            {String(sIdx + 1).padStart(2, '0')}.
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : null}

                {reflectionPrompts.length > 0 ? (
                  <div className="mt-4 rounded-2xl border border-emerald-900/12 bg-[#eef8ef]/90 p-4">
                    <div className="flex items-start gap-2 rounded-xl bg-white/85 p-3 text-xs font-medium text-[#1b4a30]">
                      <Info
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#1d6b3f]"
                        aria-hidden="true"
                      />
                      <p>
                        Optional local save: save only if you choose. Notes stay on this device only—avoid entering personal or sensitive details.
                      </p>
                    </div>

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

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEntry(practice)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#155231] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1e6b42]"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Save entry on this device</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setCheckedIds((prev) => ({
                            ...prev,
                            [practice.id]: !prev[practice.id],
                          }))
                        }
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
                            : 'Mark completed without saving'}
                        </span>
                      </button>
                    </div>

                    {savedNotice[practice.id] ? (
                      <p
                        role="status"
                        className="mt-2.5 text-xs font-semibold text-[#155231]"
                      >
                        {savedNotice[practice.id]}
                      </p>
                    ) : null}

                    {savedEntries.length > 0 ? (
                      <div className="mt-4 flex flex-col gap-2.5 border-t border-emerald-950/10 pt-3">
                        <h3 className="text-xs font-bold text-[#1f6a41]">
                          Saved entries on this device ({savedEntries.length})
                        </h3>
                        {savedEntries.map((entry) => (
                          <div
                            key={entry.id}
                            className="rounded-xl border border-emerald-950/10 bg-white p-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-col gap-1.5 text-xs text-[#133a25]">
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
                                onClick={() => handleDeleteEntry(entry.id)}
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
                ) : practice.completionPrompt ? (
                  <div className="mt-4 rounded-2xl border border-emerald-900/12 bg-[#eef8ef]/90 p-4">
                    <label
                      htmlFor={`practice-note-${practice.id}`}
                      className="block text-sm font-bold text-[#0e4b2b]"
                    >
                      {practice.completionPrompt}
                    </label>
                    <input
                      id={`practice-note-${practice.id}`}
                      type="text"
                      value={completedNotes[practice.id] ?? ''}
                      onChange={(e) =>
                        setCompletedNotes((prev) => ({
                          ...prev,
                          [practice.id]: e.target.value,
                        }))
                      }
                      placeholder="Optional note for yourself..."
                      className="mt-2 min-h-[44px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCheckedIds((prev) => ({
                          ...prev,
                          [practice.id]: !prev[practice.id],
                        }))
                      }
                      aria-pressed={isChecked}
                      className={`mt-3 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                        isChecked
                          ? 'bg-[#155231] text-white'
                          : 'border border-[#1d643d]/30 bg-white text-[#0e4b2c] hover:bg-[#d9f4df]'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isChecked ? 'Completed in this session' : 'Mark completed'}
                      </span>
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
