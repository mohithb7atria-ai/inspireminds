import { clearDiscoveryState } from './discoverySession.js';
import { clearActiveOutcomeContext } from './outcomeMappings.js';

export const SESSION_STORAGE_KEY = 'inspireminds_demo_nickname';
export const DEFAULT_NICKNAME = 'Participant';
export const MAX_NICKNAME_LENGTH = 20;

let memoryFallback = null;

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Strips control characters, trims whitespace, enforces the 20-character limit,
 * and falls back to "Participant" if blank.
 * @param {unknown} rawValue
 * @returns {string}
 */
export function normalizeNickname(rawValue) {
  const stringValue = typeof rawValue === 'string' ? rawValue : '';
  const withoutControls = stringValue.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  const limited = Array.from(withoutControls)
    .slice(0, MAX_NICKNAME_LENGTH)
    .join('')
    .trim();
  return limited.length > 0 ? limited : DEFAULT_NICKNAME;
}

/**
 * Returns the active session nickname, or null when not signed into the demo.
 * @returns {string | null}
 */
export function getSessionNickname() {
  const storage = getStorage();
  const stored = storage ? storage.getItem(SESSION_STORAGE_KEY) : memoryFallback;
  if (stored === null || stored === undefined) {
    return null;
  }
  return normalizeNickname(stored);
}

/**
 * @returns {boolean}
 */
export function isDemoAuthenticated() {
  return getSessionNickname() !== null;
}

/**
 * Saves a sanitized demo nickname in sessionStorage.
 * @param {string} rawNickname
 * @returns {string}
 */
export function startDemoSession(rawNickname) {
  const nickname = normalizeNickname(rawNickname);
  const storage = getStorage();
  if (storage) {
    storage.setItem(SESSION_STORAGE_KEY, nickname);
  } else {
    memoryFallback = nickname;
  }
  return nickname;
}

/**
 * Clears the sessionStorage nickname when leaving the demo.
 */
export function clearDemoSession() {
  const storage = getStorage();
  if (storage) {
    storage.removeItem(SESSION_STORAGE_KEY);
  }
  memoryFallback = null;
  clearDiscoveryState();
  clearActiveOutcomeContext();
}

/**
 * Returns the uppercase first grapheme for the avatar circle.
 * @param {string} nickname
 * @returns {string}
 */
export function getNicknameInitial(nickname) {
  const safe = normalizeNickname(nickname);
  const firstChar = Array.from(safe)[0] || 'P';
  return firstChar.toUpperCase();
}
