import { DEFAULT_ACTIVITIES, DEFAULT_PRACTICES } from './seedContent.js';
import {
  removeMappingsForDeletedActivity,
  removeMappingsForDeletedPractice,
  syncMappingNamesForActivity,
  syncMappingNamesForPractice,
} from './outcomeMappings.js';
import { assertAdminAccess } from './adminAuth.js';

export const ACTIVITIES_STORAGE_KEY = 'inspireminds_content_activities_v1';
export const PRACTICES_STORAGE_KEY = 'inspireminds_content_practices_v1';
export const CONTENT_SEEDED_KEY = 'inspireminds_content_seeded_v1';
export const PRACTICE_ENTRIES_STORAGE_KEY = 'inspireminds_practice_entries_v1';
export const PRACTICE_LOGS_STORAGE_KEY = 'inspireminds_practice_logs_v1';
export const JOURNAL_ENTRIES_STORAGE_KEY = 'inspireminds_daily_journal_v1';

export const ACTIVITY_TYPES = [
  'Game/Challenge',
  'Story/Scenario',
  'Experiment/Simulation',
  'Quiz',
];

export const PUBLISH_STATUSES = ['Published', 'Draft'];

const memoryFallback = {
  activities: null,
  practices: null,
  seeded: null,
  practiceEntries: null,
  practiceLogs: null,
  journalEntries: null,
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

function readList(storageKey, fallbackKey) {
  const storage = getLocalStorage();
  try {
    const raw = storage ? storage.getItem(storageKey) : memoryFallback[fallbackKey];
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList(storageKey, fallbackKey, items) {
  const serialized = JSON.stringify(items);
  const storage = getLocalStorage();
  if (storage) {
    storage.setItem(storageKey, serialized);
  } else {
    memoryFallback[fallbackKey] = serialized;
  }
}

/**
 * Seeds the default ASIP sample activities and practices once per browser
 * when localStorage has not been initialized yet.
 */
export function ensureInitialContentSeeded() {
  const storage = getLocalStorage();
  const alreadySeeded = storage
    ? storage.getItem(CONTENT_SEEDED_KEY)
    : memoryFallback.seeded;

  if (alreadySeeded) {
    return;
  }

  const existingPractices = readList(PRACTICES_STORAGE_KEY, 'practices');
  const existingPracticeIds = new Set(existingPractices.map((item) => item?.id));
  const missingPractices = DEFAULT_PRACTICES.filter(
    (item) => !existingPracticeIds.has(item.id)
  );
  if (existingPractices.length === 0 || missingPractices.length > 0) {
    writeList(PRACTICES_STORAGE_KEY, 'practices', [
      ...existingPractices,
      ...missingPractices,
    ]);
  }

  const existingActivities = readList(ACTIVITIES_STORAGE_KEY, 'activities');
  const existingActivityIds = new Set(existingActivities.map((item) => item?.id));
  const missingActivities = DEFAULT_ACTIVITIES.filter(
    (item) => !existingActivityIds.has(item.id)
  );
  if (existingActivities.length === 0 || missingActivities.length > 0) {
    writeList(ACTIVITIES_STORAGE_KEY, 'activities', [
      ...existingActivities,
      ...missingActivities,
    ]);
  }

  if (storage) {
    storage.setItem(CONTENT_SEEDED_KEY, '1');
  } else {
    memoryFallback.seeded = '1';
  }
}

/**
 * Non-destructively upgrades the 3 built-in default practices when a browser
 * already has v1 seeded records without Task 4 purpose, 5-step instructions,
 * or optional follow-up questions. Never overwrites custom practices.
 */
function ensureDefaultPracticeInstructionsUpgraded() {
  const existingPractices = readList(PRACTICES_STORAGE_KEY, 'practices');
  if (existingPractices.length === 0) {
    return existingPractices;
  }

  const defaultById = new Map(DEFAULT_PRACTICES.map((item) => [item.id, item]));
  let changed = false;

  const upgraded = existingPractices.map((item) => {
    const template = defaultById.get(item?.id);
    if (!template) {
      return item;
    }
    const currentVersion =
      typeof item.instructionsVersion === 'number'
        ? item.instructionsVersion
        : 1;
    if (currentVersion >= (template.instructionsVersion || 2)) {
      return item;
    }
    changed = true;
    return {
      ...item,
      instructionsVersion: template.instructionsVersion,
      purpose: item.purpose || template.purpose,
      steps: template.steps,
      followUpQuestion: item.followUpQuestion || template.followUpQuestion,
      completionPrompt: template.completionPrompt,
      updatedAt: template.updatedAt,
    };
  });

  if (changed) {
    writeList(PRACTICES_STORAGE_KEY, 'practices', upgraded);
  }
  return upgraded;
}

export function parseOutcomeTags(rawTags) {
  if (Array.isArray(rawTags)) {
    return rawTags
      .map((tag) => String(tag).trim())
      .filter((tag) => tag.length > 0);
  }
  if (typeof rawTags !== 'string') {
    return [];
  }
  return rawTags
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
}

function sanitizeStringList(list) {
  if (!Array.isArray(list)) {
    return [];
  }
  return list
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
}

function sanitizeQuizItems(quizItems) {
  if (!Array.isArray(quizItems)) {
    return [];
  }
  return quizItems
    .map((item) => {
      if (!item || typeof item !== 'object') {
        return null;
      }
      const question =
        typeof item.question === 'string' ? item.question.trim() : '';
      const reflectionQuestion =
        typeof item.reflectionQuestion === 'string'
          ? item.reflectionQuestion.trim()
          : '';
      const options = Array.isArray(item.options)
        ? item.options
            .map((opt) => ({
              label: typeof opt?.label === 'string' ? opt.label.trim() : '',
              explanation:
                typeof opt?.explanation === 'string'
                  ? opt.explanation.trim()
                  : '',
            }))
            .filter((opt) => opt.label.length > 0)
        : [];
      if (!question || options.length === 0) {
        return null;
      }
      return {
        question,
        options,
        reflectionQuestion,
      };
    })
    .filter(Boolean);
}

function sanitizeExperimentConfig(activityType, rawConfig) {
  if (activityType !== 'Experiment/Simulation') {
    return null;
  }
  const conditionALabel =
    typeof rawConfig?.conditionALabel === 'string' &&
    rawConfig.conditionALabel.trim()
      ? rawConfig.conditionALabel.trim()
      : 'Condition A: Study with simulated notifications enabled';
  const conditionBLabel =
    typeof rawConfig?.conditionBLabel === 'string' &&
    rawConfig.conditionBLabel.trim()
      ? rawConfig.conditionBLabel.trim()
      : 'Condition B: Study with simulated notifications disabled';
  const simulatedNotifications = sanitizeStringList(
    rawConfig?.simulatedNotifications
  );
  const disclaimer =
    typeof rawConfig?.disclaimer === 'string' && rawConfig.disclaimer.trim()
      ? rawConfig.disclaimer.trim()
      : 'This interactive simulation is for self-reflection only. It does not measure actual concentration or produce scientific results.';

  return {
    conditionALabel,
    conditionBLabel,
    simulatedNotifications:
      simulatedNotifications.length > 0
        ? simulatedNotifications
        : [
            'Group chat: "Did anyone finish question 4?"',
            'Social alert: "New notification"',
          ],
    disclaimer,
  };
}

/**
 * Validates activity form values.
 * @param {Record<string, unknown>} input
 * @returns {{ valid: boolean, errors: Record<string, string> }}
 */
export function validateActivityInput(input) {
  const errors = {};
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const activityType =
    typeof input.activityType === 'string' ? input.activityType.trim() : '';
  const description =
    typeof input.description === 'string' ? input.description.trim() : '';
  const instructions =
    typeof input.instructions === 'string' ? input.instructions.trim() : '';

  if (!title) {
    errors.title = 'Activity title cannot be empty.';
  }
  if (!activityType || !ACTIVITY_TYPES.includes(activityType)) {
    errors.activityType = 'Please select an activity type.';
  }
  if (!description) {
    errors.description = 'Short description cannot be empty.';
  }
  if (!instructions) {
    errors.instructions = 'Instructions/content cannot be empty.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates practice form values.
 * @param {Record<string, unknown>} input
 * @returns {{ valid: boolean, errors: Record<string, string> }}
 */
export function validatePracticeInput(input) {
  const errors = {};
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const description =
    typeof input.description === 'string' ? input.description.trim() : '';
  const steps = sanitizeStringList(input.steps);

  if (!name) {
    errors.name = 'Practice name cannot be empty.';
  }
  if (!description) {
    errors.description = 'Description cannot be empty.';
  }
  if (steps.length === 0) {
    errors.steps = 'Practice steps must contain at least one valid step.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function getActivities() {
  ensureInitialContentSeeded();
  return readList(ACTIVITIES_STORAGE_KEY, 'activities');
}

export function getPublishedActivities() {
  return getActivities().filter((item) => item.publishStatus === 'Published');
}

export function saveActivity(input) {
  assertAdminAccess('create activities');
  ensureInitialContentSeeded();
  const validation = validateActivityInput(input);
  if (!validation.valid) {
    throw new Error('Activity validation failed.');
  }

  const now = new Date().toISOString();
  const record = {
    id: generateId('act'),
    recordType: 'activity',
    title: input.title.trim(),
    activityType: input.activityType,
    isFictionalScenario: Boolean(input.isFictionalScenario),
    description: input.description.trim(),
    instructions: input.instructions.trim(),
    choicePoints: sanitizeStringList(input.choicePoints),
    reflectionQuestions: sanitizeStringList(input.reflectionQuestions),
    quizItems:
      input.activityType === 'Quiz' ? sanitizeQuizItems(input.quizItems) : [],
    experimentConfig: sanitizeExperimentConfig(
      input.activityType,
      input.experimentConfig
    ),
    outcomeTags: parseOutcomeTags(input.outcomeTags),
    suggestedPracticeId:
      typeof input.suggestedPracticeId === 'string' &&
      input.suggestedPracticeId.trim()
        ? input.suggestedPracticeId.trim()
        : null,
    publishStatus: PUBLISH_STATUSES.includes(input.publishStatus)
      ? input.publishStatus
      : 'Published',
    createdAt: now,
    updatedAt: now,
  };

  const current = getActivities();
  writeList(ACTIVITIES_STORAGE_KEY, 'activities', [record, ...current]);
  return record;
}

export function updateActivity(id, input) {
  assertAdminAccess('edit activities');
  ensureInitialContentSeeded();
  const validation = validateActivityInput(input);
  if (!validation.valid) {
    throw new Error('Activity validation failed.');
  }

  const current = getActivities();
  const now = new Date().toISOString();
  let updatedRecord = null;

  const nextList = current.map((item) => {
    if (item.id !== id) {
      return item;
    }
    updatedRecord = {
      ...item,
      recordType: 'activity',
      title: input.title.trim(),
      activityType: input.activityType,
      isFictionalScenario: Boolean(input.isFictionalScenario),
      description: input.description.trim(),
      instructions: input.instructions.trim(),
      choicePoints: sanitizeStringList(input.choicePoints),
      reflectionQuestions: sanitizeStringList(input.reflectionQuestions),
      quizItems:
        input.activityType === 'Quiz'
          ? sanitizeQuizItems(input.quizItems)
          : [],
      experimentConfig: sanitizeExperimentConfig(
        input.activityType,
        input.experimentConfig
      ),
      outcomeTags: parseOutcomeTags(input.outcomeTags),
      suggestedPracticeId:
        typeof input.suggestedPracticeId === 'string' &&
        input.suggestedPracticeId.trim()
          ? input.suggestedPracticeId.trim()
          : null,
      publishStatus: PUBLISH_STATUSES.includes(input.publishStatus)
        ? input.publishStatus
        : 'Published',
      updatedAt: now,
    };
    return updatedRecord;
  });

  writeList(ACTIVITIES_STORAGE_KEY, 'activities', nextList);
  if (updatedRecord) {
    syncMappingNamesForActivity(updatedRecord);
  }
  return updatedRecord;
}

export function deleteActivity(id) {
  assertAdminAccess('delete activities');
  ensureInitialContentSeeded();
  const current = getActivities();
  const nextList = current.filter((item) => item.id !== id);
  writeList(ACTIVITIES_STORAGE_KEY, 'activities', nextList);
  removeMappingsForDeletedActivity(id);
}

export function getPractices() {
  ensureInitialContentSeeded();
  return ensureDefaultPracticeInstructionsUpgraded();
}

export function getPublishedPractices() {
  return getPractices().filter((item) => item.publishStatus === 'Published');
}

export function getPracticeById(id) {
  if (!id) {
    return null;
  }
  return getPractices().find((item) => item.id === id) || null;
}

export function savePractice(input) {
  assertAdminAccess('create practices');
  ensureInitialContentSeeded();
  const validation = validatePracticeInput(input);
  if (!validation.valid) {
    throw new Error('Practice validation failed.');
  }

  const now = new Date().toISOString();
  const record = {
    id: generateId('prac'),
    recordType: 'practice',
    instructionsVersion: 2,
    name: input.name.trim(),
    purpose: typeof input.purpose === 'string' ? input.purpose.trim() : '',
    description: input.description.trim(),
    practiceMode:
      typeof input.practiceMode === 'string' && input.practiceMode.trim()
        ? input.practiceMode.trim()
        : 'standard',
    steps: sanitizeStringList(input.steps),
    whenToUse:
      typeof input.whenToUse === 'string' ? input.whenToUse.trim() : '',
    followUpQuestion:
      typeof input.followUpQuestion === 'string'
        ? input.followUpQuestion.trim()
        : '',
    completionPrompt:
      typeof input.completionPrompt === 'string'
        ? input.completionPrompt.trim()
        : '',
    reflectionPrompts: sanitizeStringList(input.reflectionPrompts),
    outcomeTags: parseOutcomeTags(input.outcomeTags),
    publishStatus: PUBLISH_STATUSES.includes(input.publishStatus)
      ? input.publishStatus
      : 'Published',
    createdAt: now,
    updatedAt: now,
  };

  const current = getPractices();
  writeList(PRACTICES_STORAGE_KEY, 'practices', [record, ...current]);
  return record;
}

export function updatePractice(id, input) {
  assertAdminAccess('edit practices');
  ensureInitialContentSeeded();
  const validation = validatePracticeInput(input);
  if (!validation.valid) {
    throw new Error('Practice validation failed.');
  }

  const current = getPractices();
  const now = new Date().toISOString();
  let updatedRecord = null;

  const nextList = current.map((item) => {
    if (item.id !== id) {
      return item;
    }
    updatedRecord = {
      ...item,
      recordType: 'practice',
      instructionsVersion: 2,
      name: input.name.trim(),
      purpose:
        typeof input.purpose === 'string'
          ? input.purpose.trim()
          : item.purpose || '',
      description: input.description.trim(),
      practiceMode:
        typeof input.practiceMode === 'string' && input.practiceMode.trim()
          ? input.practiceMode.trim()
          : item.practiceMode || 'standard',
      steps: sanitizeStringList(input.steps),
      whenToUse:
        typeof input.whenToUse === 'string' ? input.whenToUse.trim() : '',
      followUpQuestion:
        typeof input.followUpQuestion === 'string'
          ? input.followUpQuestion.trim()
          : item.followUpQuestion || '',
      completionPrompt:
        typeof input.completionPrompt === 'string'
          ? input.completionPrompt.trim()
          : '',
      reflectionPrompts: sanitizeStringList(input.reflectionPrompts),
      outcomeTags: parseOutcomeTags(input.outcomeTags),
      publishStatus: PUBLISH_STATUSES.includes(input.publishStatus)
        ? input.publishStatus
        : 'Published',
      updatedAt: now,
    };
    return updatedRecord;
  });

  writeList(PRACTICES_STORAGE_KEY, 'practices', nextList);
  if (updatedRecord) {
    syncMappingNamesForPractice(updatedRecord);
  }
  return updatedRecord;
}

export function deletePractice(id) {
  assertAdminAccess('delete practices');
  ensureInitialContentSeeded();
  const currentPractices = getPractices();
  const nextPractices = currentPractices.filter((item) => item.id !== id);
  writeList(PRACTICES_STORAGE_KEY, 'practices', nextPractices);

  // Clear orphaned suggestedPracticeId links on existing activities
  const currentActivities = getActivities();
  const updatedActivities = currentActivities.map((act) =>
    act.suggestedPracticeId === id
      ? { ...act, suggestedPracticeId: null }
      : act
  );
  writeList(ACTIVITIES_STORAGE_KEY, 'activities', updatedActivities);
  removeMappingsForDeletedPractice(id);
}

/**
 * Optional device-only practice journal/check-in entries.
 */
export function getPracticeEntries(practiceId) {
  const all = readList(PRACTICE_ENTRIES_STORAGE_KEY, 'practiceEntries');
  if (!practiceId) {
    return all;
  }
  return all.filter((entry) => entry.practiceId === practiceId);
}

export function savePracticeEntry(practiceId, responses) {
  const cleanedResponses = Array.isArray(responses)
    ? responses.map((item) => ({
        prompt: typeof item?.prompt === 'string' ? item.prompt.trim() : '',
        answer: typeof item?.answer === 'string' ? item.answer.trim() : '',
      }))
    : [];

  if (!cleanedResponses.some((r) => r.answer.length > 0)) {
    return null;
  }

  const entry = {
    id: generateId('entry'),
    practiceId,
    responses: cleanedResponses,
    createdAt: new Date().toISOString(),
  };

  const current = readList(PRACTICE_ENTRIES_STORAGE_KEY, 'practiceEntries');
  writeList(PRACTICE_ENTRIES_STORAGE_KEY, 'practiceEntries', [entry, ...current]);
  return entry;
}

export function deletePracticeEntry(entryId) {
  const current = readList(PRACTICE_ENTRIES_STORAGE_KEY, 'practiceEntries');
  const next = current.filter((item) => item.id !== entryId);
  writeList(PRACTICE_ENTRIES_STORAGE_KEY, 'practiceEntries', next);
}

/**
 * Repeatable Practice History log (TS2171).
 * Every log appends a new record with a unique ID and never overwrites prior entries.
 * Returns entries sorted newest first.
 * @param {string} [practiceId]
 */
export function getPracticeLogs(practiceId) {
  const all = readList(PRACTICE_LOGS_STORAGE_KEY, 'practiceLogs');
  const sorted = [...all].sort((a, b) => {
    const timeA = Date.parse(a?.timestamp || a?.createdAt || '') || 0;
    const timeB = Date.parse(b?.timestamp || b?.createdAt || '') || 0;
    return timeB - timeA;
  });
  if (!practiceId) {
    return sorted;
  }
  return sorted.filter((entry) => entry.practiceId === practiceId);
}

/**
 * Appends a unique practice log entry to localStorage without overwriting any existing entry.
 * @param {{ practiceId: string, practiceName: string, journeyName?: string, activityId?: string, activityName?: string, checkIn?: string, followUpQuestion?: string, status?: 'completed' | 'skipped', timestamp?: string }} payload
 */
export function logPracticeCompletion(payload) {
  const practiceId =
    typeof payload?.practiceId === 'string' ? payload.practiceId.trim() : '';
  const practiceName =
    typeof payload?.practiceName === 'string' ? payload.practiceName.trim() : '';
  if (!practiceId || !practiceName) {
    return null;
  }

  const journeyName =
    typeof payload?.journeyName === 'string' ? payload.journeyName.trim() : '';
  const activityId =
    typeof payload?.activityId === 'string' ? payload.activityId.trim() : '';
  const activityName =
    typeof payload?.activityName === 'string' ? payload.activityName.trim() : '';
  const checkIn =
    typeof payload?.checkIn === 'string' ? payload.checkIn.trim() : '';
  const followUpQuestion =
    typeof payload?.followUpQuestion === 'string'
      ? payload.followUpQuestion.trim()
      : '';
  const status = payload?.status === 'skipped' ? 'skipped' : 'completed';
  const timestamp =
    typeof payload?.timestamp === 'string' && !Number.isNaN(Date.parse(payload.timestamp))
      ? payload.timestamp
      : new Date().toISOString();

  const entry = {
    id: generateId('log'),
    practiceId,
    practiceName,
    journeyName,
    activityId,
    activityName,
    timestamp,
    checkIn,
    followUpQuestion,
    status,
  };

  const current = readList(PRACTICE_LOGS_STORAGE_KEY, 'practiceLogs');
  writeList(PRACTICE_LOGS_STORAGE_KEY, 'practiceLogs', [entry, ...current]);
  return entry;
}

/**
 * @param {string} logId
 */
export function deletePracticeLog(logId) {
  const current = readList(PRACTICE_LOGS_STORAGE_KEY, 'practiceLogs');
  const next = current.filter((item) => item.id !== logId);
  writeList(PRACTICE_LOGS_STORAGE_KEY, 'practiceLogs', next);
}

/**
 * Daily Guided Reflection Journal (stored strictly on this device).
 * Multiple entries per day are preserved and returned newest first.
 */
export function getJournalEntries() {
  const all = readList(JOURNAL_ENTRIES_STORAGE_KEY, 'journalEntries');
  return [...all].sort((a, b) => {
    const timeA = Date.parse(a?.createdAt || '') || 0;
    const timeB = Date.parse(b?.createdAt || '') || 0;
    return timeB - timeA;
  });
}

/**
 * Saves a guided daily journal reflection entry locally on this device.
 * Returns null if all prompt responses are empty.
 * @param {{ theme?: string, mood?: string, responses: Array<{ prompt: string, answer: string }>, createdAt?: string }} payload
 */
export function saveJournalEntry(payload) {
  const cleanedResponses = Array.isArray(payload?.responses)
    ? payload.responses
        .map((item) => ({
          prompt: typeof item?.prompt === 'string' ? item.prompt.trim() : '',
          answer: typeof item?.answer === 'string' ? item.answer.trim() : '',
        }))
        .filter((item) => item.prompt.length > 0 && item.answer.length > 0)
    : [];

  if (cleanedResponses.length === 0) {
    return null;
  }

  const now =
    typeof payload?.createdAt === 'string' &&
    !Number.isNaN(Date.parse(payload.createdAt))
      ? new Date(payload.createdAt)
      : new Date();
  const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const entry = {
    id: generateId('journal'),
    dateKey,
    theme: typeof payload?.theme === 'string' ? payload.theme.trim() : '',
    mood: typeof payload?.mood === 'string' ? payload.mood.trim() : '',
    responses: cleanedResponses,
    createdAt: now.toISOString(),
  };

  const current = readList(JOURNAL_ENTRIES_STORAGE_KEY, 'journalEntries');
  writeList(JOURNAL_ENTRIES_STORAGE_KEY, 'journalEntries', [entry, ...current]);
  return entry;
}

/**
 * @param {string} entryId
 */
export function deleteJournalEntry(entryId) {
  const current = readList(JOURNAL_ENTRIES_STORAGE_KEY, 'journalEntries');
  const next = current.filter((item) => item.id !== entryId);
  writeList(JOURNAL_ENTRIES_STORAGE_KEY, 'journalEntries', next);
}
