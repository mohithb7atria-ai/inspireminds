import {
  PAUSE_BEFORE_SCROLL_ACTIVITY_ID,
  PAUSE_BEFORE_SCROLL_OPTIONS,
} from './discoverySession.js';
import { assertAdminAccess } from './adminAuth.js';

export const OUTCOME_MAPPINGS_STORAGE_KEY = 'inspireminds_outcome_mappings_v1';
export const OUTCOME_MAPPINGS_SEEDED_KEY = 'inspireminds_outcome_mappings_seeded_v1';
export const ACTIVE_OUTCOME_CONTEXT_KEY = 'inspireminds_active_outcome_context_v1';

export const PRACTICE_DURATION_BY_ID = {
  prac_grounding_breathing: '2–3 minutes',
  prac_three_line_journal: '3–5 minutes',
  prac_phone_checkin: '2 minutes',
};

export const DEFAULT_OUTCOME_MAPPINGS = [
  // Activity 1: Pause Before You Scroll (exact options A/B/C from discoverySession.js)
  {
    id: 'map_pause_a',
    activityId: 'act_pause_before_scroll',
    activityName: 'Pause Before You Scroll',
    outcomeId: 'A',
    outcomeLabel: 'Notification-led attention shift',
    recommendedPracticeId: 'prac_phone_checkin',
    recommendedPracticeName: 'Two-Minute Phone-Use Check-in',
    explanation:
      'A quick check-in helps you notice what drew you to the notification and choose one small adjustment for your next study block.',
  },
  {
    id: 'map_pause_b',
    activityId: 'act_pause_before_scroll',
    activityName: 'Pause Before You Scroll',
    outcomeId: 'B',
    outcomeLabel: 'Protecting study attention',
    recommendedPracticeId: 'prac_grounding_breathing',
    recommendedPracticeName: 'Brief Grounding and Breathing',
    explanation:
      'This short exercise can help you pause, refocus and become more aware of your attention.',
  },
  {
    id: 'map_pause_c',
    activityId: 'act_pause_before_scroll',
    activityName: 'Pause Before You Scroll',
    outcomeId: 'C',
    outcomeLabel: 'Intentional phone check-in',
    recommendedPracticeId: 'prac_phone_checkin',
    recommendedPracticeName: 'Two-Minute Phone-Use Check-in',
    explanation:
      'Noting what pulled your attention and how you planned your break makes intentional phone habits easier to repeat.',
  },

  // Activity 2: The Exam Hall Moment (exact choicePoints 0–2 from seedContent.js)
  {
    id: 'map_exam_0',
    activityId: 'act_exam_hall_moment',
    activityName: 'The Exam Hall Moment',
    outcomeId: 'exam_choice_0',
    outcomeLabel: 'Responding under exam pressure',
    recommendedPracticeId: 'prac_grounding_breathing',
    recommendedPracticeName: 'Brief Grounding and Breathing',
    explanation:
      'A gentle pause with a few comfortable breaths can help you settle briefly when exam pressure feels rushed.',
  },
  {
    id: 'map_exam_1',
    activityId: 'act_exam_hall_moment',
    activityName: 'The Exam Hall Moment',
    outcomeId: 'exam_choice_1',
    outcomeLabel: 'Pausing before answering',
    recommendedPracticeId: 'prac_grounding_breathing',
    recommendedPracticeName: 'Brief Grounding and Breathing',
    explanation:
      'Practising this short grounding reset makes pausing feel familiar and easier to use in high-pressure moments.',
  },
  {
    id: 'map_exam_2',
    activityId: 'act_exam_hall_moment',
    activityName: 'The Exam Hall Moment',
    outcomeId: 'exam_choice_2',
    outcomeLabel: 'Strategic pacing during exams',
    recommendedPracticeId: 'prac_three_line_journal',
    recommendedPracticeName: 'Three-Line Reflection Journal',
    explanation:
      'Jotting down what helped you pace yourself helps turn one thoughtful decision into a reliable exam strategy.',
  },

  // Activity 3: The 10-Minute Focus Experiment (exact choicePoints 0–1 from seedContent.js)
  {
    id: 'map_focus_0',
    activityId: 'act_focus_experiment',
    activityName: 'The 10-Minute Focus Experiment',
    outcomeId: 'focus_choice_0',
    outcomeLabel: 'Engaging with simulated notifications enabled',
    recommendedPracticeId: 'prac_phone_checkin',
    recommendedPracticeName: 'Two-Minute Phone-Use Check-in',
    explanation:
      'Checking in on what caught your eye during notifications helps you decide whether alerts support or interrupt your study goal.',
  },
  {
    id: 'map_focus_1',
    activityId: 'act_focus_experiment',
    activityName: 'The 10-Minute Focus Experiment',
    outcomeId: 'focus_choice_1',
    outcomeLabel: 'Engaging with simulated notifications silenced',
    recommendedPracticeId: 'prac_three_line_journal',
    recommendedPracticeName: 'Three-Line Reflection Journal',
    explanation:
      'Capturing what felt different in a quieter study round helps you remember one small change to try next time.',
  },

  // Activity 4: Understanding Fear of Failure (exact 4 quizItems from seedContent.js)
  {
    id: 'map_quiz_0',
    activityId: 'act_fear_of_failure_quiz',
    activityName: 'Understanding Fear of Failure',
    outcomeId: 'quiz_item_0',
    outcomeLabel: 'Facing an unfamiliar assignment',
    recommendedPracticeId: 'prac_three_line_journal',
    recommendedPracticeName: 'Three-Line Reflection Journal',
    explanation:
      'Putting one small next step into three short lines can make starting a difficult assignment feel more manageable.',
  },
  {
    id: 'map_quiz_1',
    activityId: 'act_fear_of_failure_quiz',
    activityName: 'Understanding Fear of Failure',
    outcomeId: 'quiz_item_1',
    outcomeLabel: 'Responding after a mistake',
    recommendedPracticeId: 'prac_three_line_journal',
    recommendedPracticeName: 'Three-Line Reflection Journal',
    explanation:
      'Writing down what happened without judgement helps turn an unexpected slip into a calm learning note.',
  },
  {
    id: 'map_quiz_2',
    activityId: 'act_fear_of_failure_quiz',
    activityName: 'Understanding Fear of Failure',
    outcomeId: 'quiz_item_2',
    outcomeLabel: 'Asking a question in class',
    recommendedPracticeId: 'prac_grounding_breathing',
    recommendedPracticeName: 'Brief Grounding and Breathing',
    explanation:
      'A brief grounding pause can help you feel steadier before raising your hand or following up after class.',
  },
  {
    id: 'map_quiz_3',
    activityId: 'act_fear_of_failure_quiz',
    activityName: 'Understanding Fear of Failure',
    outcomeId: 'quiz_item_3',
    outcomeLabel: 'Receiving feedback for improvement',
    recommendedPracticeId: 'prac_three_line_journal',
    recommendedPracticeName: 'Three-Line Reflection Journal',
    explanation:
      'Reflecting briefly on feedback helps separate helpful suggestions from self-doubt so you can pick one clear revision.',
  },
];

let memoryMappings = null;
let memorySeeded = null;
let memoryOutcomeContext = null;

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

function getSessionStorage() {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function generateMappingId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `map_${crypto.randomUUID()}`;
  }
  return `map_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function readMappingsRaw() {
  const storage = getLocalStorage();
  try {
    const raw = storage
      ? storage.getItem(OUTCOME_MAPPINGS_STORAGE_KEY)
      : memoryMappings;
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeMappingsRaw(list) {
  const serialized = JSON.stringify(list);
  const storage = getLocalStorage();
  if (storage) {
    storage.setItem(OUTCOME_MAPPINGS_STORAGE_KEY, serialized);
  } else {
    memoryMappings = serialized;
  }
}

export function ensureMappingsSeeded() {
  const storage = getLocalStorage();
  const alreadySeeded = storage
    ? storage.getItem(OUTCOME_MAPPINGS_SEEDED_KEY)
    : memorySeeded;

  if (alreadySeeded) {
    return;
  }

  const existing = readMappingsRaw();
  const existingKeys = new Set(
    existing.map((m) => `${m?.activityId}::${m?.outcomeId}`)
  );
  const missing = DEFAULT_OUTCOME_MAPPINGS.filter(
    (m) => !existingKeys.has(`${m.activityId}::${m.outcomeId}`)
  );

  if (existing.length === 0 || missing.length > 0) {
    writeMappingsRaw([...existing, ...missing]);
  }

  if (storage) {
    storage.setItem(OUTCOME_MAPPINGS_SEEDED_KEY, '1');
  } else {
    memorySeeded = '1';
  }
}

export function getEstimatedPracticeDuration(practice) {
  if (!practice) {
    return null;
  }
  if (typeof practice.estimatedDuration === 'string' && practice.estimatedDuration.trim()) {
    return practice.estimatedDuration.trim();
  }
  return PRACTICE_DURATION_BY_ID[practice.id] ?? null;
}

const KNOWN_OUTCOME_LABELS_BY_ACTIVITY = {
  act_exam_hall_moment: [
    { outcomeId: 'exam_choice_0', outcomeLabel: 'Responding under exam pressure' },
    { outcomeId: 'exam_choice_1', outcomeLabel: 'Pausing before answering' },
    { outcomeId: 'exam_choice_2', outcomeLabel: 'Strategic pacing during exams' },
  ],
  act_focus_experiment: [
    {
      outcomeId: 'focus_choice_0',
      outcomeLabel: 'Engaging with simulated notifications enabled',
    },
    {
      outcomeId: 'focus_choice_1',
      outcomeLabel: 'Engaging with simulated notifications silenced',
    },
  ],
  act_fear_of_failure_quiz: [
    { outcomeId: 'quiz_item_0', outcomeLabel: 'Facing an unfamiliar assignment' },
    { outcomeId: 'quiz_item_1', outcomeLabel: 'Responding after a mistake' },
    { outcomeId: 'quiz_item_2', outcomeLabel: 'Asking a question in class' },
    { outcomeId: 'quiz_item_3', outcomeLabel: 'Receiving feedback for improvement' },
  ],
};

/**
 * Returns the actual, real outcomes derived from an activity's existing choices or quiz scenarios.
 */
export function getActivityOutcomes(activity) {
  if (!activity || typeof activity !== 'object') {
    return [];
  }

  if (activity.id === PAUSE_BEFORE_SCROLL_ACTIVITY_ID) {
    return PAUSE_BEFORE_SCROLL_OPTIONS.map((opt) => ({
      outcomeId: opt.id,
      outcomeLabel: opt.outcomeHeading.replace(/^Option [A-Z]\s*[–-]\s*/, ''),
      choiceText: opt.optionLabel,
    }));
  }

  const known = KNOWN_OUTCOME_LABELS_BY_ACTIVITY[activity.id];

  if (activity.activityType === 'Quiz' && Array.isArray(activity.quizItems) && activity.quizItems.length > 0) {
    return activity.quizItems.map((item, idx) => ({
      outcomeId: known?.[idx]?.outcomeId ?? `quiz_item_${idx}`,
      outcomeLabel:
        known?.[idx]?.outcomeLabel ??
        `Scenario ${idx + 1}: ${item.question.slice(0, 48)}${item.question.length > 48 ? '…' : ''}`,
      choiceText: item.question,
    }));
  }

  if (Array.isArray(activity.choicePoints) && activity.choicePoints.length > 0) {
    return activity.choicePoints.map((choiceText, idx) => ({
      outcomeId: known?.[idx]?.outcomeId ?? `${activity.id}_choice_${idx}`,
      outcomeLabel: known?.[idx]?.outcomeLabel ?? choiceText,
      choiceText,
    }));
  }

  return [];
}

export function getOutcomeForChoiceIndex(activity, choiceIndex) {
  const outcomes = getActivityOutcomes(activity);
  if (typeof choiceIndex !== 'number' || choiceIndex < 0) {
    return null;
  }
  return outcomes[choiceIndex] ?? null;
}

export function getOutcomeMappings() {
  ensureMappingsSeeded();
  return readMappingsRaw();
}

export function getMappingsForActivity(activityId) {
  if (!activityId) {
    return [];
  }
  return getOutcomeMappings().filter((item) => item.activityId === activityId);
}

/**
 * Resolves the exact practice mapping for an activity outcome, guarding against missing
 * mappings or deleted/nonexistent practices.
 */
export function resolveOutcomeMapping(activityId, outcomeId, availablePractices) {
  const mappings = getOutcomeMappings();
  const mapping =
    mappings.find(
      (item) => item.activityId === activityId && item.outcomeId === outcomeId
    ) ?? null;

  if (!mapping) {
    return {
      mapping: null,
      practice: null,
      isValid: false,
      reason: 'No practice recommendation has been mapped for this outcome yet.',
    };
  }

  const practiceList = Array.isArray(availablePractices) ? availablePractices : [];
  const practice =
    practiceList.find((item) => item.id === mapping.recommendedPracticeId) ?? null;

  if (!practice) {
    return {
      mapping,
      practice: null,
      isValid: false,
      reason:
        'The mapped practice is currently unavailable or unpublished. You can explore other practices below.',
    };
  }

  return {
    mapping,
    practice,
    isValid: true,
    reason: null,
  };
}

/**
 * @param {Record<string, unknown>} input
 * @param {Array<any>} existingMappings
 * @param {Array<any>} activities
 * @param {Array<any>} practices
 * @param {string | null} [editingId]
 */
export function validateOutcomeMapping(
  input,
  existingMappings,
  activities,
  practices,
  editingId = null
) {
  const errors = {};
  const activityId =
    typeof input?.activityId === 'string' ? input.activityId.trim() : '';
  const outcomeId =
    typeof input?.outcomeId === 'string' ? input.outcomeId.trim() : '';
  const recommendedPracticeId =
    typeof input?.recommendedPracticeId === 'string'
      ? input.recommendedPracticeId.trim()
      : '';
  const explanation =
    typeof input?.explanation === 'string' ? input.explanation.trim() : '';

  const activity = activityId
    ? activities.find((item) => item.id === activityId) ?? null
    : null;
  if (!activityId || !activity) {
    errors.activityId = 'Please select an existing activity.';
  }

  const outcomes = activity ? getActivityOutcomes(activity) : [];
  const outcome = outcomeId
    ? outcomes.find((item) => item.outcomeId === outcomeId) ?? null
    : null;
  if (!outcomeId || !outcome) {
    errors.outcomeId = 'Please select an outcome belonging to the selected activity.';
  }

  const practice = recommendedPracticeId
    ? practices.find((item) => item.id === recommendedPracticeId) ?? null
    : null;
  if (!recommendedPracticeId || !practice) {
    errors.recommendedPracticeId =
      'Please select an existing, available practice.';
  }

  if (!explanation) {
    errors.explanation = 'Please provide a short recommendation explanation.';
  }

  if (activityId && outcomeId) {
    const duplicate = existingMappings.find(
      (item) =>
        item.id !== editingId &&
        item.activityId === activityId &&
        item.outcomeId === outcomeId
    );
    if (duplicate) {
      errors.outcomeId =
        'A mapping already exists for this activity outcome. Edit the existing mapping instead.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    resolvedActivity: activity,
    resolvedOutcome: outcome,
    resolvedPractice: practice,
  };
}

export function saveOutcomeMapping(input, activities, practices) {
  assertAdminAccess('create outcome mappings');
  ensureMappingsSeeded();
  const current = readMappingsRaw();
  const validation = validateOutcomeMapping(input, current, activities, practices);
  if (!validation.valid) {
    throw new Error('Outcome mapping validation failed.');
  }

  const now = new Date().toISOString();
  const record = {
    id: generateMappingId(),
    activityId: validation.resolvedActivity.id,
    activityName: validation.resolvedActivity.title,
    outcomeId: validation.resolvedOutcome.outcomeId,
    outcomeLabel: validation.resolvedOutcome.outcomeLabel,
    recommendedPracticeId: validation.resolvedPractice.id,
    recommendedPracticeName: validation.resolvedPractice.name,
    explanation: input.explanation.trim(),
    updatedAt: now,
  };

  writeMappingsRaw([record, ...current]);
  return record;
}

export function updateOutcomeMapping(id, input, activities, practices) {
  assertAdminAccess('edit outcome mappings');
  ensureMappingsSeeded();
  const current = readMappingsRaw();
  const validation = validateOutcomeMapping(
    input,
    current,
    activities,
    practices,
    id
  );
  if (!validation.valid) {
    throw new Error('Outcome mapping validation failed.');
  }

  const now = new Date().toISOString();
  let updatedRecord = null;
  const next = current.map((item) => {
    if (item.id !== id) {
      return item;
    }
    updatedRecord = {
      ...item,
      activityId: validation.resolvedActivity.id,
      activityName: validation.resolvedActivity.title,
      outcomeId: validation.resolvedOutcome.outcomeId,
      outcomeLabel: validation.resolvedOutcome.outcomeLabel,
      recommendedPracticeId: validation.resolvedPractice.id,
      recommendedPracticeName: validation.resolvedPractice.name,
      explanation: input.explanation.trim(),
      updatedAt: now,
    };
    return updatedRecord;
  });

  writeMappingsRaw(next);
  return updatedRecord;
}

export function deleteOutcomeMapping(id) {
  assertAdminAccess('delete outcome mappings');
  ensureMappingsSeeded();
  const current = readMappingsRaw();
  writeMappingsRaw(current.filter((item) => item.id !== id));
}

export function removeMappingsForDeletedActivity(activityId) {
  ensureMappingsSeeded();
  const current = readMappingsRaw();
  const next = current.filter((item) => item.activityId !== activityId);
  if (next.length !== current.length) {
    writeMappingsRaw(next);
  }
}

export function removeMappingsForDeletedPractice(practiceId) {
  ensureMappingsSeeded();
  const current = readMappingsRaw();
  const next = current.filter((item) => item.recommendedPracticeId !== practiceId);
  if (next.length !== current.length) {
    writeMappingsRaw(next);
  }
}

export function syncMappingNamesForActivity(activity) {
  ensureMappingsSeeded();
  if (!activity) return;
  const current = readMappingsRaw();
  let changed = false;
  const next = current.map((item) => {
    if (item.activityId === activity.id && item.activityName !== activity.title) {
      changed = true;
      return { ...item, activityName: activity.title };
    }
    return item;
  });
  if (changed) {
    writeMappingsRaw(next);
  }
}

export function syncMappingNamesForPractice(practice) {
  ensureMappingsSeeded();
  if (!practice) return;
  const current = readMappingsRaw();
  let changed = false;
  const next = current.map((item) => {
    if (
      item.recommendedPracticeId === practice.id &&
      item.recommendedPracticeName !== practice.name
    ) {
      changed = true;
      return { ...item, recommendedPracticeName: practice.name };
    }
    return item;
  });
  if (changed) {
    writeMappingsRaw(next);
  }
}

/**
 * Persists the participant's active outcome context while navigating from a recommendation
 * screen directly into the mapped practice.
 */
export function saveActiveOutcomeContext(context) {
  const sanitized = context ? JSON.stringify(context) : null;
  const storage = getSessionStorage();
  if (storage) {
    if (sanitized) {
      storage.setItem(ACTIVE_OUTCOME_CONTEXT_KEY, sanitized);
    } else {
      storage.removeItem(ACTIVE_OUTCOME_CONTEXT_KEY);
    }
  } else {
    memoryOutcomeContext = sanitized;
  }
}

export function loadActiveOutcomeContext() {
  const storage = getSessionStorage();
  try {
    const raw = storage
      ? storage.getItem(ACTIVE_OUTCOME_CONTEXT_KEY)
      : memoryOutcomeContext;
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function clearActiveOutcomeContext() {
  memoryOutcomeContext = null;
  const storage = getSessionStorage();
  if (storage) {
    storage.removeItem(ACTIVE_OUTCOME_CONTEXT_KEY);
  }
}
