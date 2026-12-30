/**
 * Device-only Daily Reminder Notification Scheduler store.
 * Reminders live strictly in localStorage and trigger in-app banners and
 * optional Browser Notifications while InspireMinds is open.
 */

export const REMINDERS_STORAGE_KEY = 'inspireminds_daily_reminders_v1';
export const REMINDERS_LAST_FIRED_KEY = 'inspireminds_reminders_last_fired_v1';

export const REMINDER_TARGETS = ['both', 'reflection', 'practice'];

export const WEEKDAY_OPTIONS = [
  { value: 0, short: 'Sun', full: 'Sunday' },
  { value: 1, short: 'Mon', full: 'Monday' },
  { value: 2, short: 'Tue', full: 'Tuesday' },
  { value: 3, short: 'Wed', full: 'Wednesday' },
  { value: 4, short: 'Thu', full: 'Thursday' },
  { value: 5, short: 'Fri', full: 'Friday' },
  { value: 6, short: 'Sat', full: 'Saturday' },
];

const memoryFallback = {
  reminders: null,
  lastFired: null,
};

function getLocalStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function generateId(prefix) {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function readJson(key, fallbackKey, defaultValue) {
  const storage = getLocalStorage();
  try {
    const raw = storage ? storage.getItem(key) : memoryFallback[fallbackKey];
    if (!raw) {
      return defaultValue;
    }
    const parsed = JSON.parse(raw);
    return parsed ?? defaultValue;
  } catch {
    return defaultValue;
  }
}

function writeJson(key, fallbackKey, value) {
  const serialized = JSON.stringify(value);
  memoryFallback[fallbackKey] = serialized;
  const storage = getLocalStorage();
  if (storage) {
    try {
      storage.setItem(key, serialized);
    } catch {
      // Ignore quota errors gracefully.
    }
  }
}

function isValidTime24(value) {
  if (typeof value !== 'string') {
    return false;
  }
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim());
}

/**
 * Returns saved reminders sorted by time ascending.
 */
export function getReminders() {
  const raw = readJson(REMINDERS_STORAGE_KEY, 'reminders', []);
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter((item) => item && typeof item.id === 'string' && isValidTime24(item.time))
    .sort((a, b) => a.time.localeCompare(b.time));
}

/**
 * Creates or updates a reminder schedule. Returns { reminder } or { error }.
 * @param {{ id?: string, label?: string, time: string, days: number[], target: 'both' | 'reflection' | 'practice', enabled?: boolean }} payload
 */
export function saveReminder(payload) {
  const time = typeof payload?.time === 'string' ? payload.time.trim() : '';
  if (!isValidTime24(time)) {
    return { reminder: null, error: 'Please choose a valid reminder time.' };
  }

  const rawDays = Array.isArray(payload?.days) ? payload.days : [];
  const days = Array.from(
    new Set(
      rawDays
        .map((d) => Number(d))
        .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
    )
  ).sort((a, b) => a - b);

  if (days.length === 0) {
    return {
      reminder: null,
      error: 'Please select at least one day of the week.',
    };
  }

  const target = REMINDER_TARGETS.includes(payload?.target)
    ? payload.target
    : 'both';
  const label =
    typeof payload?.label === 'string' ? payload.label.trim().slice(0, 120) : '';
  const enabled = typeof payload?.enabled === 'boolean' ? payload.enabled : true;

  const current = getReminders();
  const existingIndex =
    typeof payload?.id === 'string' && payload.id.trim().length > 0
      ? current.findIndex((item) => item.id === payload.id.trim())
      : -1;

  let saved;
  let next;
  if (existingIndex >= 0) {
    const existing = current[existingIndex];
    saved = {
      ...existing,
      label,
      time,
      days,
      target,
      enabled,
      updatedAt: new Date().toISOString(),
    };
    next = [...current];
    next[existingIndex] = saved;
  } else {
    saved = {
      id: generateId('rem'),
      label,
      time,
      days,
      target,
      enabled,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    next = [...current, saved];
  }

  writeJson(REMINDERS_STORAGE_KEY, 'reminders', next);
  return { reminder: saved, error: null };
}

/**
 * Toggles enabled state for a single reminder.
 * @param {string} reminderId
 * @returns {any}
 */
export function toggleReminderEnabled(reminderId) {
  const current = getReminders();
  /** @type {any} */
  let updated = null;
  const next = current.map((item) => {
    if (item.id !== reminderId) {
      return item;
    }
    updated = {
      ...item,
      enabled: !item.enabled,
      updatedAt: new Date().toISOString(),
    };
    return updated;
  });
  writeJson(REMINDERS_STORAGE_KEY, 'reminders', next);
  return updated;
}

/**
 * Deletes a reminder by ID.
 * @param {string} reminderId
 */
export function deleteReminder(reminderId) {
  const current = getReminders();
  const next = current.filter((item) => item.id !== reminderId);
  writeJson(REMINDERS_STORAGE_KEY, 'reminders', next);
}

/**
 * Returns local calendar minute key (YYYY-MM-DD HH:MM).
 * @param {Date} date
 */
export function getLocalMinuteKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function getLastFiredMap() {
  const raw = readJson(REMINDERS_LAST_FIRED_KEY, 'lastFired', {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

export function markReminderFired(reminderId, minuteKey) {
  const current = getLastFiredMap();
  const next = { ...current, [reminderId]: minuteKey };
  writeJson(REMINDERS_LAST_FIRED_KEY, 'lastFired', next);
}

/**
 * Returns reminders due at the given local minute that have not fired yet.
 * @param {Date} now
 * @param {Array<any>} [reminders]
 * @param {Record<string, string>} [lastFired]
 */
export function getDueReminders(
  now = new Date(),
  reminders = getReminders(),
  lastFired = getLastFiredMap()
) {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const currentTime = `${hh}:${mm}`;
  const currentDay = now.getDay();
  const minuteKey = getLocalMinuteKey(now);

  return reminders.filter((reminder) => {
    if (!reminder?.enabled) {
      return false;
    }
    if (reminder.time !== currentTime) {
      return false;
    }
    if (!Array.isArray(reminder.days) || !reminder.days.includes(currentDay)) {
      return false;
    }
    return lastFired[reminder.id] !== minuteKey;
  });
}

export function formatTime12h(time24) {
  if (!isValidTime24(time24)) {
    return time24 || '';
  }
  const [hStr, mStr] = time24.split(':');
  const hour24 = Number(hStr);
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${mStr} ${period}`;
}

export function formatDaysSummary(days) {
  if (!Array.isArray(days) || days.length === 0) {
    return 'No days selected';
  }
  const sorted = Array.from(new Set(days)).sort((a, b) => a - b);
  if (sorted.length === 7) {
    return 'Every day';
  }
  if (
    sorted.length === 5 &&
    sorted.every((d, idx) => d === idx + 1)
  ) {
    return 'Weekdays';
  }
  if (sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6) {
    return 'Weekends';
  }
  return sorted
    .map((d) => WEEKDAY_OPTIONS.find((opt) => opt.value === d)?.short ?? '')
    .filter(Boolean)
    .join(', ');
}

export function getReminderTargetCopy(target) {
  if (target === 'reflection') {
    return {
      label: 'Daily Reflection',
      title: 'Time for a quiet reflection',
      body: 'Take a minute to capture one insight in your Daily Guided Reflection Journal.',
      actionLabel: 'Open Journal',
    };
  }
  if (target === 'practice') {
    return {
      label: 'Growth Practice',
      title: 'Time for your growth practice',
      body: 'Pause for a short grounding or phone-use check-in practice whenever you are ready.',
      actionLabel: 'Open Practices',
    };
  }
  return {
    label: 'Reflection & Practice',
    title: 'Daily reflection & practice reminder',
    body: 'Check in with a brief growth practice and log a quick insight on your Progress page.',
    actionLabel: 'Open Progress',
  };
}

export function getNotificationPermissionState() {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return 'unsupported';
  }
  return window.Notification.permission || 'default';
}

export async function requestBrowserNotificationPermission() {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    return await window.Notification.requestPermission();
  } catch {
    return getNotificationPermissionState();
  }
}

export function sendBrowserNotification(title, body) {
  if (getNotificationPermissionState() !== 'granted') {
    return false;
  }
  try {
    new window.Notification(title, { body });
    return true;
  } catch {
    return false;
  }
}
