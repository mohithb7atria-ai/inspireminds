import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Flame,
  Leaf,
  Trash2,
} from 'lucide-react';
import { deletePracticeLog, getPracticeLogs } from '../contentStore.js';
import { DailyJournalSection } from './DailyJournalSection';

interface ProgressScreenProps {
  onBackHome: () => void;
  onOpenPractices: () => void;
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

interface StreakDaySummary {
  dayIndex: number;
  shortLabel: string;
  fullLabel: string;
  practiced: boolean;
  isToday: boolean;
}

export interface PracticeStreakSummary {
  currentStreak: number;
  longestStreak: number;
  totalDays: number;
  practicedToday: boolean;
  recentDays: StreakDaySummary[];
}

const MS_PER_DAY = 86_400_000;

function toLocalDayIndex(date: Date): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY
  );
}

function fromDayIndexToDate(dayIndex: number): Date {
  const utc = new Date(dayIndex * MS_PER_DAY);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
}

export function calculatePracticeStreak(
  logs: PracticeLogRecord[],
  now: Date = new Date()
): PracticeStreakSummary {
  const daySet = new Set<number>();
  for (const log of logs) {
    const parsed = new Date(log.timestamp);
    if (!Number.isNaN(parsed.getTime())) {
      daySet.add(toLocalDayIndex(parsed));
    }
  }

  const todayIndex = toLocalDayIndex(now);
  const practicedToday = daySet.has(todayIndex);

  // Current streak counts consecutive days ending today, or ending yesterday
  // if the user hasn't logged today yet.
  let currentStreak = 0;
  let cursor = practicedToday ? todayIndex : todayIndex - 1;
  while (daySet.has(cursor)) {
    currentStreak += 1;
    cursor -= 1;
  }

  const sortedDays = Array.from(daySet).sort((a, b) => a - b);
  let longestStreak = 0;
  let run = 0;
  let prevDay: number | null = null;
  for (const day of sortedDays) {
    if (prevDay !== null && day === prevDay + 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) {
      longestStreak = run;
    }
    prevDay = day;
  }

  const weekdayShort = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
  });
  const dateFull = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  const recentDays: StreakDaySummary[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const idx = todayIndex - offset;
    const date = fromDayIndexToDate(idx);
    recentDays.push({
      dayIndex: idx,
      shortLabel: weekdayShort.format(date).slice(0, 1),
      fullLabel: offset === 0 ? 'Today' : dateFull.format(date),
      practiced: daySet.has(idx),
      isToday: offset === 0,
    });
  }

  return {
    currentStreak,
    longestStreak,
    totalDays: daySet.size,
    practicedToday,
    recentDays,
  };
}

function getStreakMessage(streak: PracticeStreakSummary): string {
  if (streak.currentStreak === 0) {
    return streak.totalDays === 0
      ? 'Start at your own pace. Logging one small practice today begins your streak.'
      : 'Welcome back. Ready for a fresh start? One practice today restarts your streak.';
  }
  if (streak.practicedToday) {
    return streak.currentStreak === 1
      ? 'Day 1 started — taking a moment for yourself counts.'
      : `${streak.currentStreak} days in a row! Showing up consistently builds steady habits.`;
  }
  return `You're on a ${streak.currentStreak}-day streak. Log a practice today to keep it going.`;
}

function formatDatePart(iso: string): string {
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

function formatTimePart(iso: string): string {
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

export function ProgressScreen({
  onBackHome,
  onOpenPractices,
}: ProgressScreenProps) {
  const [logs, setLogs] = useState<PracticeLogRecord[]>(() =>
    getPracticeLogs()
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setLogs(getPracticeLogs());
    const handleStorage = () => {
      setLogs(getPracticeLogs());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const streak = useMemo(() => calculatePracticeStreak(logs), [logs]);
  const streakMessage = getStreakMessage(streak);

  const handleConfirmDelete = (logId: string) => {
    try {
      deletePracticeLog(logId);
      setDeleteError(null);
      setConfirmDeleteId(null);
      setLogs(getPracticeLogs());
    } catch {
      setDeleteError(
        'Could not remove this entry from device storage. Check browser storage settings and try again.'
      );
    }
  };

  return (
    <section
      className="mx-auto flex w-full max-w-3xl flex-col gap-4"
      aria-labelledby="progress-page-heading"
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
          id="progress-page-heading"
          className="font-display text-3xl font-bold text-[#0b4b2c] sm:text-4xl"
        >
          Progress
        </h1>
        <div
          className="mt-2.5 h-1.5 w-14 rounded-full bg-[#3ca85a]"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm leading-relaxed font-medium text-[#133a25] sm:text-base">
          A private record of the practices you choose to log. Records are stored
          only on this device in your browser and are not synced to the cloud.
        </p>
      </div>

      {/* Daily Practice Streak Card */}
      <article
        aria-labelledby="practice-streak-heading"
        className="rounded-[26px] border border-white/85 bg-white/86 p-4 shadow-[0_14px_34px_rgba(12,62,36,0.12)] backdrop-blur-lg sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                streak.currentStreak > 0
                  ? 'bg-[#fff0e2] text-[#c96118]'
                  : 'bg-[#eef8ef] text-[#2b583d]'
              }`}
              aria-hidden="true"
            >
              <Flame className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p
                id="practice-streak-heading"
                className="text-xs font-bold tracking-wide text-[#1f6a41] uppercase"
              >
                Daily Practice Streak
              </p>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                <span
                  data-testid="current-streak-count"
                  className="font-display text-3xl font-bold text-[#0b4b2c] tabular-nums sm:text-4xl"
                >
                  {streak.currentStreak}
                </span>
                <span className="text-sm font-bold text-[#235437] sm:text-base">
                  {streak.currentStreak === 1 ? 'day' : 'days'}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed font-medium text-[#2b583d] sm:text-sm">
                {streakMessage}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-emerald-950/10 pt-3 sm:shrink-0 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
            <div className="rounded-xl bg-[#f3faf4] px-3 py-2 text-center">
              <p className="text-[11px] font-bold text-[#2b583d]">Best</p>
              <p
                data-testid="longest-streak-count"
                className="font-display text-lg font-bold text-[#0b4b2c] tabular-nums"
              >
                {streak.longestStreak} {streak.longestStreak === 1 ? 'day' : 'days'}
              </p>
            </div>
            <div className="rounded-xl bg-[#f3faf4] px-3 py-2 text-center">
              <p className="text-[11px] font-bold text-[#2b583d]">Active days</p>
              <p
                data-testid="total-practice-days"
                className="font-display text-lg font-bold text-[#0b4b2c] tabular-nums"
              >
                {streak.totalDays} {streak.totalDays === 1 ? 'day' : 'days'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 border-t border-emerald-950/10 pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#1f6a41]">Last 7 days</p>
            {streak.practicedToday ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#155231]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Practiced today</span>
              </span>
            ) : (
              <span className="text-xs font-semibold text-[#2b583d]">
                No log yet today
              </span>
            )}
          </div>
          <div
            role="group"
            aria-label="Practice activity over the last 7 days"
            className="mt-2.5 grid grid-cols-7 gap-1.5 sm:gap-2"
          >
            {streak.recentDays.map((day) => (
              <div
                key={day.dayIndex}
                title={`${day.fullLabel}: ${day.practiced ? 'Practiced' : 'No entry'}`}
                className="flex flex-col items-center gap-1"
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold transition-colors sm:h-10 sm:w-10 ${
                    day.practiced
                      ? 'border-[#2c8a53] bg-[#d9f4df] text-[#0b4b2c]'
                      : day.isToday
                        ? 'border-dashed border-[#c96118]/65 bg-[#fff8f2] text-[#8a4512]'
                        : 'border-emerald-950/12 bg-[#f5faf6] text-[#4b6f59]'
                  }`}
                >
                  {day.practiced ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <span aria-hidden="true">{day.shortLabel}</span>
                  )}
                  <span className="sr-only">
                    {day.fullLabel}: {day.practiced ? 'Practiced' : 'No practice logged'}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className={`text-[11px] font-bold ${
                    day.isToday ? 'text-[#0b4b2c]' : 'text-[#315d43]'
                  }`}
                >
                  {day.isToday ? 'Today' : day.shortLabel}
                </span>
              </div>
            ))}
          </div>
        </div>
      </article>

      {/* Daily Guided Reflection Journal */}
      <DailyJournalSection />

      {/* Practice History Section */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="practice-history-heading"
            className="font-display text-xl font-bold text-[#0b4b2c] sm:text-2xl"
          >
            Practice History
          </h2>
          {logs.length > 0 ? (
            <span className="text-xs font-bold text-[#1f6a41] tabular-nums sm:text-sm">
              {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
            </span>
          ) : null}
        </div>

        {deleteError ? (
          <div
            role="alert"
            className="rounded-xl border border-[#8f3a2e]/25 bg-[#fff5f3] px-4 py-3 text-xs font-semibold text-[#7b2c22] sm:text-sm"
          >
            {deleteError}
          </div>
        ) : null}

        {logs.length === 0 ? (
          <div className="rounded-[26px] border border-white/85 bg-white/84 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-7">
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-emerald-800/30 bg-[#eef8ef]/85 px-4 py-6 text-center">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#c9f1d1] text-[#125331]"
                aria-hidden="true"
              >
                <Leaf className="h-6 w-6" />
              </div>
              <p className="max-w-md text-sm leading-relaxed font-semibold text-[#235437] sm:text-base">
                You haven&apos;t logged a practice yet. Complete a practice and
                log it to see your progress here.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenPractices}
              className="mt-5 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-5 py-3 text-sm font-bold whitespace-nowrap text-white shadow-[0_10px_24px_rgba(14,61,35,0.3)] transition-transform duration-150 hover:-translate-y-0.5"
            >
              <span>Explore Practices</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <ul
            aria-labelledby="practice-history-heading"
            className="flex flex-col gap-3"
          >
            {logs.map((entry) => {
              const dateLabel = formatDatePart(entry.timestamp);
              const timeLabel = formatTimePart(entry.timestamp);
              return (
                <li
                  key={entry.id}
                  data-practice-log-id={entry.id}
                  className="rounded-[22px] border border-white/85 bg-white/86 p-4 shadow-[0_10px_26px_rgba(12,62,36,0.1)] backdrop-blur-lg sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-[#1f6a41]">
                        <span>Logged practice</span>
                        {entry.journeyName ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="rounded-md bg-[#d9f4df] px-2 py-0.5 text-[#0b4b2c]">
                              Journey: {entry.journeyName}
                            </span>
                          </>
                        ) : null}
                        {entry.status === 'skipped' ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#315d43]">
                              Skipped steps
                            </span>
                          </>
                        ) : null}
                      </div>

                      <h3 className="font-display mt-1 break-words text-lg font-bold text-[#0b4b2c] sm:text-xl">
                        {entry.practiceName}
                      </h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[#2b583d] sm:text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0 text-[#1d6b3f]"
                            aria-hidden="true"
                          />
                          <span>{dateLabel}</span>
                        </span>
                        {timeLabel ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock
                              className="h-3.5 w-3.5 shrink-0 text-[#1d6b3f]"
                              aria-hidden="true"
                            />
                            <span>{timeLabel}</span>
                          </span>
                        ) : null}
                      </div>

                      {entry.checkIn ? (
                        <div className="mt-2.5 rounded-xl border border-emerald-950/10 bg-[#f6fbf6] px-3.5 py-2.5 text-xs leading-relaxed text-[#133a25] sm:text-sm">
                          <strong className="text-[#0e4b2b]">Check-in:</strong>{' '}
                          {entry.checkIn}
                        </div>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(entry.id)}
                      aria-label={`Remove ${entry.practiceName} entry from ${dateLabel}`}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-full border border-[#8f3a2e]/25 bg-[#fff8f6] px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#7b2c22] hover:bg-[#fdebe7]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>

                  {confirmDeleteId === entry.id ? (
                    <div
                      role="alertdialog"
                      aria-label={`Confirm removing ${entry.practiceName} entry`}
                      className="mt-3 flex flex-col gap-2.5 rounded-2xl border border-[#8f3a2e]/25 bg-[#fff5f3] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <p className="text-xs font-semibold text-[#7b2c22] sm:text-sm">
                        Remove this saved log entry from Practice History?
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
                          className="min-h-[44px] cursor-pointer rounded-full bg-[#8f2d22] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#76241b]"
                        >
                          Confirm remove
                        </button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
