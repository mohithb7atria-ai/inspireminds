import { useEffect, useState, type FormEvent } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  WEEKDAY_OPTIONS,
  deleteReminder,
  formatDaysSummary,
  formatTime12h,
  getNotificationPermissionState,
  getReminderTargetCopy,
  getReminders,
  requestBrowserNotificationPermission,
  saveReminder,
  toggleReminderEnabled,
} from '../reminderStore.js';

export type ReminderTarget = 'both' | 'reflection' | 'practice';

export interface ReminderRecord {
  id: string;
  label?: string;
  time: string;
  days: number[];
  target: ReminderTarget;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface ReminderSchedulerCardProps {
  onTestReminder?: (reminder: ReminderRecord) => void;
}

const TARGET_OPTIONS: readonly { value: ReminderTarget; label: string }[] = [
  { value: 'both', label: 'Reflection & Practice' },
  { value: 'reflection', label: 'Daily Reflection' },
  { value: 'practice', label: 'Growth Practice' },
];

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

export function ReminderSchedulerCard({
  onTestReminder,
}: ReminderSchedulerCardProps) {
  const [reminders, setReminders] = useState<ReminderRecord[]>(() =>
    getReminders()
  );
  const [permission, setPermission] = useState<string>(() =>
    getNotificationPermissionState()
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [time, setTime] = useState('20:00');
  const [days, setDays] = useState<number[]>(ALL_DAYS);
  const [target, setTarget] = useState<ReminderTarget>('both');
  const [label, setLabel] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setReminders(getReminders());
    setPermission(getNotificationPermissionState());
    const handleStorage = () => {
      setReminders(getReminders());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTime('20:00');
    setDays(ALL_DAYS);
    setTarget('both');
    setLabel('');
    setErrorMessage(null);
  };

  const handleToggleDay = (dayValue: number) => {
    setDays((prev) =>
      prev.includes(dayValue)
        ? prev.filter((d) => d !== dayValue)
        : [...prev, dayValue].sort((a, b) => a - b)
    );
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleRequestPermission = async () => {
    const result = await requestBrowserNotificationPermission();
    setPermission(result);
    if (result === 'granted') {
      setStatusMessage(
        'Browser notifications enabled for scheduled reminders while this app is open.'
      );
      setErrorMessage(null);
    } else if (result === 'denied') {
      setStatusMessage(
        'Browser notifications are blocked. In-app reminder banners will still appear while this tab is open.'
      );
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { reminder, error } = saveReminder({
      id: editingId ?? undefined,
      time,
      days,
      target,
      label,
      enabled: true,
    });

    if (error || !reminder) {
      setErrorMessage(error || 'Unable to save reminder.');
      setStatusMessage(null);
      return;
    }

    setReminders(getReminders());
    const summaryText = `${formatTime12h(reminder.time)} (${formatDaysSummary(reminder.days)})`;
    setStatusMessage(
      editingId
        ? `Updated reminder for ${summaryText}.`
        : `Scheduled daily reminder for ${summaryText}.`
    );
    resetForm();
  };

  const handleStartEdit = (reminder: ReminderRecord) => {
    setEditingId(reminder.id);
    setTime(reminder.time);
    setDays(Array.isArray(reminder.days) ? [...reminder.days] : ALL_DAYS);
    setTarget(reminder.target || 'both');
    setLabel(reminder.label || '');
    setErrorMessage(null);
    setStatusMessage(null);
  };

  const handleToggleEnabled = (reminderId: string) => {
    const updated = toggleReminderEnabled(reminderId) as ReminderRecord | null;
    setReminders(getReminders());
    if (updated) {
      setStatusMessage(
        updated.enabled
          ? `Turned on reminder for ${formatTime12h(updated.time)}.`
          : `Paused reminder for ${formatTime12h(updated.time)}.`
      );
    }
  };

  const handleConfirmDelete = (reminderId: string) => {
    deleteReminder(reminderId);
    setConfirmDeleteId(null);
    if (editingId === reminderId) {
      resetForm();
    }
    setReminders(getReminders());
    setStatusMessage('Reminder removed from this device.');
  };

  return (
    <article
      aria-labelledby="reminder-scheduler-heading"
      className="rounded-[26px] border border-white/85 bg-white/84 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#d9f4df] text-[#155231]"
            aria-hidden="true"
          >
            <Bell className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2
              id="reminder-scheduler-heading"
              className="font-display text-xl font-bold text-[#0b4b2c] sm:text-2xl"
            >
              Daily Reminder Scheduler
            </h2>
            <p className="mt-1 text-xs leading-relaxed font-medium text-[#2b583d] sm:text-sm">
              Set gentle reminders for reflection and practice habits. Saved only
              on this device and delivered while InspireMinds is open in your
              browser.
            </p>
          </div>
        </div>

        {permission === 'default' ? (
          <button
            type="button"
            onClick={handleRequestPermission}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-full border border-[#155231]/25 bg-[#eef8ef] px-4 py-2 text-xs font-bold whitespace-nowrap text-[#0e4b2c] transition-colors hover:bg-[#d9f4df]"
          >
            <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Enable browser alerts</span>
          </button>
        ) : (
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-3.5 py-2 text-xs font-bold ${
              permission === 'granted'
                ? 'bg-[#d9f4df] text-[#0b4b2c]'
                : 'bg-[#f3f6f4] text-[#315d43]'
            }`}
          >
            {permission === 'granted' ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Browser alerts on</span>
              </>
            ) : permission === 'denied' ? (
              <>
                <BellOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>In-app alerts only</span>
              </>
            ) : (
              <>
                <Bell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>In-app alerts active</span>
              </>
            )}
          </span>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-5 flex flex-col gap-4 rounded-2xl border border-emerald-950/10 bg-[#f6fbf6]/90 p-4"
        noValidate
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold tracking-wide text-[#1f6a41] uppercase">
            {editingId ? 'Edit reminder' : 'Add a daily reminder'}
          </p>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[44px] cursor-pointer rounded-full border border-emerald-950/15 bg-white px-3.5 py-1.5 text-xs font-bold text-[#1c462e] hover:bg-[#eef8ef]"
            >
              Cancel edit
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reminder-time-input"
              className="text-sm font-bold text-[#0e4b2b]"
            >
              Reminder time
            </label>
            <input
              id="reminder-time-input"
              type="time"
              value={time}
              onChange={(event) => {
                setTime(event.target.value);
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              className="min-h-[44px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm font-semibold text-[#0e4b2b] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reminder-label-input"
              className="text-sm font-bold text-[#0e4b2b]"
            >
              Short note{' '}
              <span className="font-medium text-[#315d43]">(optional)</span>
            </label>
            <input
              id="reminder-label-input"
              type="text"
              maxLength={120}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="e.g. Two calm breaths before dinner"
              className="min-h-[44px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
            />
          </div>
        </div>

        <div role="group" aria-labelledby="reminder-focus-label">
          <p
            id="reminder-focus-label"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Remind me about
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {TARGET_OPTIONS.map((option) => {
              const selected = target === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTarget(option.value)}
                  className={`min-h-[44px] cursor-pointer rounded-full border px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
                    selected
                      ? 'border-[#155231] bg-[#155231] text-white'
                      : 'border-emerald-950/15 bg-white text-[#0e4b2c] hover:bg-[#eef8ef]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div role="group" aria-labelledby="reminder-days-label">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p
              id="reminder-days-label"
              className="text-sm font-bold text-[#0e4b2b]"
            >
              Repeat on
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setDays(ALL_DAYS)}
                className="min-h-[44px] cursor-pointer rounded-full border border-emerald-950/12 bg-white px-3 py-1 text-xs font-bold text-[#1f6a41] hover:bg-[#e5f4ea]"
              >
                Every day
              </button>
              <button
                type="button"
                onClick={() => setDays(WEEKDAYS)}
                className="min-h-[44px] cursor-pointer rounded-full border border-emerald-950/12 bg-white px-3 py-1 text-xs font-bold text-[#1f6a41] hover:bg-[#e5f4ea]"
              >
                Weekdays
              </button>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
            {WEEKDAY_OPTIONS.map((day) => {
              const selected = days.includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  aria-label={day.full}
                  aria-pressed={selected}
                  onClick={() => handleToggleDay(day.value)}
                  className={`min-h-[44px] cursor-pointer rounded-xl border text-xs font-bold transition-colors ${
                    selected
                      ? 'border-[#155231] bg-[#155231] text-white'
                      : 'border-emerald-950/15 bg-white text-[#0e4b2c] hover:bg-[#eef8ef]'
                  }`}
                >
                  {day.short}
                </button>
              );
            })}
          </div>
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

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(14,61,35,0.24)] transition-transform duration-150 hover:-translate-y-0.5 sm:w-auto"
          >
            {editingId ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{editingId ? 'Update Reminder' : 'Save Reminder'}</span>
          </button>
        </div>
      </form>

      <div className="mt-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-xs font-bold tracking-wide text-[#1f6a41] uppercase">
            Scheduled Reminders ({reminders.length})
          </h3>
        </div>

        {reminders.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-emerald-800/25 bg-[#eef8ef]/70 px-4 py-4 text-xs font-semibold text-[#2b583d] sm:text-sm">
            No reminders scheduled yet. Add one above whenever you&apos;d like a
            gentle nudge to pause and reflect.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {reminders.map((reminder) => {
              const targetCopy = getReminderTargetCopy(reminder.target);
              return (
                <div
                  key={reminder.id}
                  data-reminder-id={reminder.id}
                  className={`rounded-2xl border p-3.5 transition-colors sm:p-4 ${
                    reminder.enabled
                      ? 'border-emerald-950/12 bg-white'
                      : 'border-emerald-950/10 bg-[#f4f7f5] opacity-80'
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="inline-flex items-center gap-1.5 font-display text-lg font-bold text-[#0b4b2c] tabular-nums sm:text-xl">
                          <Clock
                            className="h-4 w-4 shrink-0 text-[#1d6b3f]"
                            aria-hidden="true"
                          />
                          <span>{formatTime12h(reminder.time)}</span>
                        </span>
                        <span className="rounded-md bg-[#d9f4df] px-2 py-0.5 text-xs font-bold text-[#0b4b2c]">
                          {targetCopy.label}
                        </span>
                        {!reminder.enabled ? (
                          <span className="text-xs font-bold text-[#4b6f59]">
                            Paused
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs font-semibold text-[#2b583d] sm:text-sm">
                        {formatDaysSummary(reminder.days)}
                      </p>
                      {reminder.label ? (
                        <p className="mt-1 break-words text-xs text-[#133a25] sm:text-sm">
                          {reminder.label}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        aria-pressed={reminder.enabled}
                        onClick={() => handleToggleEnabled(reminder.id)}
                        className={`min-h-[44px] cursor-pointer rounded-full border px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
                          reminder.enabled
                            ? 'border-[#155231] bg-[#155231] text-white'
                            : 'border-emerald-950/20 bg-white text-[#0e4b2c] hover:bg-[#eef8ef]'
                        }`}
                      >
                        {reminder.enabled ? 'On' : 'Off'}
                      </button>

                      {onTestReminder ? (
                        <button
                          type="button"
                          onClick={() => onTestReminder(reminder)}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-emerald-950/15 bg-[#f3faf4] px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#0e4b2c] hover:bg-[#e5f4ea]"
                        >
                          <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Test alert</span>
                        </button>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => handleStartEdit(reminder)}
                        aria-label={`Edit ${formatTime12h(reminder.time)} reminder`}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-emerald-950/15 bg-white px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#0e4b2c] hover:bg-[#eef8ef]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(reminder.id)}
                        aria-label={`Remove ${formatTime12h(reminder.time)} reminder`}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#8f3a2e]/25 bg-[#fff8f6] px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#7b2c22] hover:bg-[#fdebe7]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  {confirmDeleteId === reminder.id ? (
                    <div
                      role="alertdialog"
                      aria-label={`Confirm removing ${formatTime12h(reminder.time)} reminder`}
                      className="mt-3 flex flex-col gap-2.5 rounded-xl border border-[#8f3a2e]/25 bg-[#fff5f3] p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <p className="text-xs font-semibold text-[#7b2c22] sm:text-sm">
                        Remove this reminder from this device?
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
                          onClick={() => handleConfirmDelete(reminder.id)}
                          className="min-h-[44px] cursor-pointer rounded-full bg-[#8f2d22] px-4 py-2 text-xs font-bold text-white hover:bg-[#76241b]"
                        >
                          Confirm remove
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </article>
  );
}
