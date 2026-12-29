export const DISCOVERY_SESSION_STORAGE_KEY = 'inspireminds_pause_scroll_state_v1';

export const PAUSE_BEFORE_SCROLL_ACTIVITY_ID = 'act_pause_before_scroll';
export const PHONE_CHECKIN_PRACTICE_ID = 'prac_phone_checkin';

export const PAUSE_BEFORE_SCROLL_SITUATION =
  'You are studying for an important exam. Suddenly, a notification appears on your phone. You were concentrating on your work. What would you do?';

export const PAUSE_BEFORE_SCROLL_OPTIONS = [
  {
    id: 'A',
    optionLabel: 'Option A – Open the notification',
    choiceDescription: 'Open the notification immediately.',
    outcomeHeading: 'Option A – Notification-led attention shift',
    outcomeMessage:
      'Your attention moved towards the notification. Noticing what attracted your attention can help you decide how to approach your next study session.',
    reflectionQuestion:
      'What made you want to open the notification at that moment?',
  },
  {
    id: 'B',
    optionLabel: 'Option B – Silence the notification',
    choiceDescription: 'Silence the notification and continue studying.',
    outcomeHeading: 'Option B – Protecting study attention',
    outcomeMessage:
      'You chose to protect your study time. A brief check-in can help you notice what supported that decision.',
    reflectionQuestion:
      'What helped you stay focused on your study task?',
  },
  {
    id: 'C',
    optionLabel: 'Option C – Take a planned break',
    choiceDescription: 'Take a planned short phone-checking break.',
    outcomeHeading: 'Option C – Intentional phone check-in',
    outcomeMessage:
      'You chose an intentional break. Noticing how you planned and returned from it can help you make future breaks more purposeful.',
    reflectionQuestion:
      'How might planning your phone check-in affect your study routine?',
  },
];

export const VALID_DISCOVERY_STEPS = new Set([
  'situation',
  'outcome',
  'reflection',
  'practice',
]);

let memoryState = null;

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

export function createDefaultDiscoveryState() {
  return {
    active: false,
    step: 'situation',
    selectedOptionId: null,
    reflectionInfluence: '',
    reflectionAdjustment: '',
    skippedReflection: false,
  };
}

export function getPauseScrollOptionById(optionId) {
  return (
    PAUSE_BEFORE_SCROLL_OPTIONS.find((item) => item.id === optionId) ?? null
  );
}

export function loadDiscoveryState() {
  const storage = getSessionStorage();
  try {
    const raw = storage
      ? storage.getItem(DISCOVERY_SESSION_STORAGE_KEY)
      : memoryState;
    if (!raw) {
      return createDefaultDiscoveryState();
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return createDefaultDiscoveryState();
    }
    const validOption = getPauseScrollOptionById(parsed.selectedOptionId);
    const step = VALID_DISCOVERY_STEPS.has(parsed.step)
      ? parsed.step
      : 'situation';
    return {
      active: Boolean(parsed.active),
      step: !validOption && step !== 'situation' ? 'situation' : step,
      selectedOptionId: validOption ? validOption.id : null,
      reflectionInfluence:
        typeof parsed.reflectionInfluence === 'string'
          ? parsed.reflectionInfluence
          : '',
      reflectionAdjustment:
        typeof parsed.reflectionAdjustment === 'string'
          ? parsed.reflectionAdjustment
          : '',
      skippedReflection: Boolean(parsed.skippedReflection),
    };
  } catch {
    return createDefaultDiscoveryState();
  }
}

export function saveDiscoveryState(nextState) {
  const validOption = getPauseScrollOptionById(nextState?.selectedOptionId);
  const sanitized = {
    active: Boolean(nextState?.active),
    step: VALID_DISCOVERY_STEPS.has(nextState?.step)
      ? nextState.step
      : 'situation',
    selectedOptionId: validOption ? validOption.id : null,
    reflectionInfluence:
      typeof nextState?.reflectionInfluence === 'string'
        ? nextState.reflectionInfluence
        : '',
    reflectionAdjustment:
      typeof nextState?.reflectionAdjustment === 'string'
        ? nextState.reflectionAdjustment
        : '',
    skippedReflection: Boolean(nextState?.skippedReflection),
  };

  if (!sanitized.selectedOptionId && sanitized.step !== 'situation') {
    sanitized.step = 'situation';
  }

  const serialized = JSON.stringify(sanitized);
  const storage = getSessionStorage();
  if (storage) {
    storage.setItem(DISCOVERY_SESSION_STORAGE_KEY, serialized);
  } else {
    memoryState = serialized;
  }
  return sanitized;
}

export function clearDiscoveryState() {
  memoryState = null;
  const storage = getSessionStorage();
  if (storage) {
    storage.removeItem(DISCOVERY_SESSION_STORAGE_KEY);
  }
}
