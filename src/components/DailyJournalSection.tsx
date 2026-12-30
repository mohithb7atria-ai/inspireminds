import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  deleteJournalEntry,
  getJournalEntries,
  saveJournalEntry,
} from '../contentStore.js';

interface JournalPromptResponse {
  prompt: string;
  answer: string;
}

export interface JournalEntryRecord {
  id: string;
  dateKey?: string;
  theme?: string;
  mood?: string;
  responses: JournalPromptResponse[];
  createdAt: string;
}

interface PromptSet {
  id: string;
  title: string;
  prompts: readonly [string, string, string];
}

const DAILY_PROMPT_SETS: readonly PromptSet[] = [
  {
    id: 'notice-pause',
    title: 'Notice & Pause',
    prompts: [
      'What moment stood out to you today?',
      'What helped you slow down or refocus?',
      'One small insight you want to carry into tomorrow:',
    ],
  },
  {
    id: 'energy-focus',
    title: 'Energy & Focus',
    prompts: [
      'When did your attention feel steadiest today?',
      'What pulled your focus away, and how did you respond?',
      'One gentle adjustment you could try next time:',
    ],
  },
  {
    id: 'small-wins',
    title: 'Small Wins',
    prompts: [
      'One small choice or habit you felt good about today:',
      'What made that choice easier to follow through on?',
      'A kind reminder to keep in mind for tomorrow:',
    ],
  },
  {
    id: 'curiosity-reset',
    title: 'Curiosity & Reset',
    prompts: [
      'Something new you noticed about your routine today:',
      'A moment you handled differently than usual (or wish you had):',
      'One question you are curious to explore tomorrow:',
    ],
  },
  {
    id: 'looking-ahead',
    title: 'Looking Ahead',
    prompts: [
      'What took up the most headspace today?',
      'What is one thing within your control right now?',
      'One simple, doable step for tomorrow:',
    ],
  },
];

const CHECK_IN_WORDS = [
  'Calm',
  'Focused',
  'Curious',
  'Stretched',
  'Grateful',
  'Unsure',
] as const;

function getDefaultPromptSetIndex(now: Date = new Date()): number {
  const dayOrdinal = Math.floor(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000
  );
  return Math.abs(dayOrdinal) % DAILY_PROMPT_SETS.length;
}

function formatDateLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function formatTimeLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

function isTodayIso(iso: string): boolean {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return false;
  }
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export function DailyJournalSection() {
  const [entries, setEntries] = useState<JournalEntryRecord[]>(() =>
    getJournalEntries()
  );
  const [promptSetIndex, setPromptSetIndex] = useState<number>(() =>
    getDefaultPromptSetIndex()
  );
  const [selectedMood, setSelectedMood] = useState<string>('');
  const [answers, setAnswers] = useState<[string, string, string]>(['', '', '']);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setEntries(getJournalEntries());
    const handleStorage = () => {
      setEntries(getJournalEntries());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const activeSet = DAILY_PROMPT_SETS[promptSetIndex] ?? DAILY_PROMPT_SETS[0];
  const todayCount = useMemo(
    () => entries.filter((entry) => isTodayIso(entry.createdAt)).length,
    [entries]
  );

  const handleCyclePromptSet = () => {
    setPromptSetIndex((prev) => (prev + 1) % DAILY_PROMPT_SETS.length);
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handleAnswerChange = (index: 0 | 1 | 2, value: string) => {
    setAnswers((prev) => {
      const next: [string, string, string] = [...prev];
      next[index] = value;
      return next;
    });
    if (errorMessage) {
      setErrorMessage(null);
    }
    if (statusMessage) {
      setStatusMessage(null);
    }
  };

  const handleClearDraft = () => {
    setSelectedMood('');
    setAnswers(['', '', '']);
    setErrorMessage(null);
    setStatusMessage(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = activeSet.prompts.map((prompt, idx) => ({
      prompt,
      answer: answers[idx] ?? '',
    }));

    let saved = null;
    let storageFailed = false;
    try {
      saved = saveJournalEntry({
        theme: activeSet.title,
        mood: selectedMood,
        responses: payload,
      });
    } catch {
      storageFailed = true;
    }

    if (storageFailed) {
      setErrorMessage(
        'Could not save your journal entry on this device. Check browser storage settings and try again.'
      );
      setStatusMessage(null);
      return;
    }

    if (!saved) {
      setErrorMessage(
        'Write a short reflection in at least one prompt before saving.'
      );
      setStatusMessage(null);
      return;
    }

    setEntries(getJournalEntries());
    setSelectedMood('');
    setAnswers(['', '', '']);
    setErrorMessage(null);
    setStatusMessage('Saved to your Daily Journal on this device only.');
  };

  const handleConfirmDelete = (entryId: string) => {
    deleteJournalEntry(entryId);
    setConfirmDeleteId(null);
    setEntries(getJournalEntries());
  };

  const hasDraftContent =
    selectedMood.length > 0 || answers.some((val) => val.trim().length > 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="daily-journal-heading"
          className="font-display text-xl font-bold text-[#0b4b2c] sm:text-2xl"
        >
          Daily Guided Reflection Journal
        </h2>
        {entries.length > 0 ? (
          <span className="text-xs font-bold text-[#1f6a41] tabular-nums sm:text-sm">
            {todayCount > 0
              ? `${todayCount} today · ${entries.length} total`
              : `${entries.length} ${entries.length === 1 ? 'note' : 'notes'}`}
          </span>
        ) : null}
      </div>

      <article
        aria-labelledby="daily-journal-heading"
        className="rounded-[26px] border border-white/85 bg-white/86 p-4 shadow-[0_14px_34px_rgba(12,62,36,0.12)] backdrop-blur-lg sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#d9f4df] text-[#155231]"
              aria-hidden="true"
            >
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-wide text-[#1f6a41] uppercase">
                Today&apos;s theme: {activeSet.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed font-medium text-[#2b583d] sm:text-sm">
                Capture daily insights alongside your practices. All prompts are
                optional, and entries stay private on this device only.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCyclePromptSet}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-full border border-emerald-950/15 bg-[#f3faf4] px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#0e4b2c] transition-colors hover:bg-[#e5f4ea]"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Try another prompt</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
          <div role="group" aria-labelledby="journal-mood-label">
            <p
              id="journal-mood-label"
              className="text-xs font-bold text-[#0e4b2b] sm:text-sm"
            >
              Quick check-in word{' '}
              <span className="font-medium text-[#315d43]">(optional)</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {CHECK_IN_WORDS.map((word) => {
                const isSelected = selectedMood === word;
                return (
                  <button
                    key={word}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedMood((prev) => (prev === word ? '' : word))
                    }
                    className={`min-h-[44px] cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                      isSelected
                        ? 'border-[#155231] bg-[#155231] text-white'
                        : 'border-emerald-950/15 bg-white text-[#0e4b2c] hover:bg-[#eef8ef]'
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {activeSet.prompts.map((promptText, idx) => {
              const promptIdx = idx as 0 | 1 | 2;
              const inputId = `daily-journal-prompt-${promptIdx}`;
              return (
                <div key={`${activeSet.id}-${promptIdx}`} className="flex flex-col gap-1.5">
                  <label
                    htmlFor={inputId}
                    className="text-sm font-bold text-[#0e4b2b]"
                  >
                    {idx + 1}. {promptText}
                  </label>
                  <textarea
                    id={inputId}
                    rows={2}
                    maxLength={400}
                    value={answers[promptIdx]}
                    onChange={(event) =>
                      handleAnswerChange(promptIdx, event.target.value)
                    }
                    placeholder="Optional short note..."
                    className="w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
                  />
                </div>
              );
            })}
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="rounded-xl border border-[#8f3a2e]/25 bg-[#fff5f3] px-3.5 py-2.5 text-xs font-semibold text-[#7b2c22] sm:text-sm"
            >
              {errorMessage}
            </div>
          ) : null}

          {statusMessage ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-[#2c8a53]/30 bg-[#e5f4ea] px-3.5 py-2.5 text-xs font-semibold text-[#0b4b2c] sm:text-sm"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[#1d6b3f]"
                aria-hidden="true"
              />
              <span>{statusMessage}</span>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(14,61,35,0.24)] transition-transform duration-150 hover:-translate-y-0.5 sm:w-auto"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Save Journal Entry</span>
            </button>

            {hasDraftContent ? (
              <button
                type="button"
                onClick={handleClearDraft}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-emerald-950/15 bg-white px-4 py-2 text-xs font-bold text-[#1c462e] hover:bg-[#eef8ef]"
              >
                Clear draft
              </button>
            ) : null}
          </div>
        </form>

        {entries.length > 0 ? (
          <div
            className="mt-5 flex flex-col gap-3 border-t border-emerald-950/10 pt-4"
            aria-label="Saved journal entries"
          >
            <h3 className="text-xs font-bold tracking-wide text-[#1f6a41] uppercase">
              Saved Journal Entries ({entries.length})
            </h3>
            <div className="flex flex-col gap-3">
              {entries.map((entry) => {
                const dateLabel = formatDateLabel(entry.createdAt);
                const timeLabel = formatTimeLabel(entry.createdAt);
                return (
                  <article
                    key={entry.id}
                    data-journal-entry-id={entry.id}
                    className="rounded-2xl border border-emerald-950/10 bg-[#f6fbf6] p-3.5 sm:p-4"
                  >
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-[#1f6a41]">
                          {entry.theme ? <span>{entry.theme}</span> : <span>Daily Reflection</span>}
                          {entry.mood ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="rounded-md bg-[#d9f4df] px-2 py-0.5 text-[#0b4b2c]">
                                {entry.mood}
                              </span>
                            </>
                          ) : null}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#2b583d]">
                          <span className="inline-flex items-center gap-1">
                            <Calendar
                              className="h-3.5 w-3.5 shrink-0 text-[#1d6b3f]"
                              aria-hidden="true"
                            />
                            <span>{dateLabel}</span>
                          </span>
                          {timeLabel ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock
                                className="h-3.5 w-3.5 shrink-0 text-[#1d6b3f]"
                                aria-hidden="true"
                              />
                              <span>{timeLabel}</span>
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(entry.id)}
                        aria-label={`Delete journal entry from ${dateLabel}`}
                        className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-full border border-[#8f3a2e]/25 bg-[#fff8f6] px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#7b2c22] hover:bg-[#fdebe7]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <div className="mt-3 flex flex-col gap-2 text-xs leading-relaxed text-[#133a25] sm:text-sm">
                      {entry.responses.map((item, rIdx) => (
                        <div key={rIdx} className="break-words">
                          <p className="font-bold text-[#0e4b2b]">{item.prompt}</p>
                          <p className="mt-0.5">{item.answer}</p>
                        </div>
                      ))}
                    </div>

                    {confirmDeleteId === entry.id ? (
                      <div
                        role="alertdialog"
                        aria-label={`Confirm deleting journal entry from ${dateLabel}`}
                        className="mt-3 flex flex-col gap-2.5 rounded-xl border border-[#8f3a2e]/25 bg-[#fff5f3] p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <p className="text-xs font-semibold text-[#7b2c22] sm:text-sm">
                          Delete this journal entry from this device?
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[44px] cursor-pointer rounded-full border border-emerald-950/15 bg-white px-4 py-2 text-xs font-bold text-[#0e4b2c]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(entry.id)}
                            className="min-h-[44px] cursor-pointer rounded-full bg-[#8f2d22] px-4 py-2 text-xs font-bold text-white hover:bg-[#76241b]"
                          >
                            Confirm delete
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </div>
        ) : null}
      </article>
    </div>
  );
}
