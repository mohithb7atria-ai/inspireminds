import { DEFAULT_ACTIVITIES, DEFAULT_PRACTICES } from './seedContent.js';

export const ACTIVITIES_STORAGE_KEY = 'inspireminds_content_activities_v1';
export const PRACTICES_STORAGE_KEY = 'inspireminds_content_practices_v1';
export const CONTENT_SEEDED_KEY = 'inspireminds_content_seeded_v1';
export const PRACTICE_ENTRIES_STORAGE_KEY = 'inspireminds_practice_entries_v1';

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
  return updatedRecord;
}

export function deleteActivity(id) {
  ensureInitialContentSeeded();
  const current = getActivities();
  const nextList = current.filter((item) => item.id !== id);
  writeList(ACTIVITIES_STORAGE_KEY, 'activities', nextList);
}

export function getPractices() {
  ensureInitialContentSeeded();
  return readList(PRACTICES_STORAGE_KEY, 'practices');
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
  ensureInitialContentSeeded();
  const validation = validatePracticeInput(input);
  if (!validation.valid) {
    throw new Error('Practice validation failed.');
  }

  const now = new Date().toISOString();
  const record = {
    id: generateId('prac'),
    recordType: 'practice',
    name: input.name.trim(),
    description: input.description.trim(),
    practiceMode:
      typeof input.practiceMode === 'string' && input.practiceMode.trim()
        ? input.practiceMode.trim()
        : 'standard',
    steps: sanitizeStringList(input.steps),
    whenToUse:
      typeof input.whenToUse === 'string' ? input.whenToUse.trim() : '',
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
      name: input.name.trim(),
      description: input.description.trim(),
      practiceMode:
        typeof input.practiceMode === 'string' && input.practiceMode.trim()
          ? input.practiceMode.trim()
          : item.practiceMode || 'standard',
      steps: sanitizeStringList(input.steps),
      whenToUse:
        typeof input.whenToUse === 'string' ? input.whenToUse.trim() : '',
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
  return updatedRecord;
}

export function deletePractice(id) {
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
