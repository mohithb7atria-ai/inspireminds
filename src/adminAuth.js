/**
 * In-memory administrator session helper.
 * Tokens are kept exclusively in JavaScript memory (never in localStorage or sessionStorage)
 * and are verified by the Express backend on /api/admin/*.
 */

let currentAdminToken = null;
let currentAdminSource = null;

/**
 * Returns the current in-memory admin bearer token, if signed in.
 * @returns {string | null}
 */
export function getAdminToken() {
  return currentAdminToken;
}

/**
 * @returns {string | null}
 */
export function getAdminSource() {
  return currentAdminSource;
}

/**
 * Stores a server-issued admin token in memory.
 * @param {string | null} token
 * @param {string | null} [source]
 */
export function setAdminToken(token, source = null) {
  if (typeof token === 'string' && token.trim().length > 0) {
    currentAdminToken = token.trim();
    currentAdminSource = source;
  } else {
    currentAdminToken = null;
    currentAdminSource = null;
  }
}

export function clearAdminToken() {
  currentAdminToken = null;
  currentAdminSource = null;
}

/**
 * Returns true when an administrator session token is currently active in memory.
 * @returns {boolean}
 */
export function isAdminAuthorized() {
  return typeof currentAdminToken === 'string' && currentAdminToken.length > 0;
}

/**
 * Guards local admin content mutations so ordinary participants and unauthenticated callers
 * cannot create, edit, or delete activities, practices, or outcome mappings.
 * @param {string} [actionDescription]
 */
export function assertAdminAccess(actionDescription = 'modify content') {
  if (!isAdminAuthorized()) {
    throw new Error(
      `Administrator authorization required to ${actionDescription}.`
    );
  }
}

function buildAuthHeaders(extra = {}) {
  const headers = { ...extra };
  if (currentAdminToken) {
    headers.Authorization = `Bearer ${currentAdminToken}`;
  }
  return headers;
}

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

/**
 * Fetches whether an admin passcode is configured and whether the current token is valid.
 */
export async function fetchAdminStatus() {
  const response = await fetch('/api/admin/status', {
    method: 'GET',
    headers: buildAuthHeaders(),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.error || 'Unable to check administrator status.');
  }
  if (!data.authenticated && currentAdminToken) {
    clearAdminToken();
  }
  return {
    configured: Boolean(data.configured),
    source: data.source || 'none',
    authenticated: Boolean(data.authenticated),
    role: data.role || null,
  };
}

/**
 * One-time first-run setup when ADMIN_PASSCODE is not set on the server.
 * @param {string} passcode
 * @param {string} confirmPasscode
 */
export async function setupAdminPasscode(passcode, confirmPasscode) {
  const response = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode, confirmPasscode }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok || !data.token) {
    throw new Error(
      data.error || 'Unable to set up administrator access. Please try again.'
    );
  }
  setAdminToken(data.token, data.source || 'setup');
  return data;
}

/**
 * Signs in as administrator using the configured passcode.
 * @param {string} passcode
 */
export async function loginAdmin(passcode) {
  const response = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok || !data.token) {
    throw new Error(data.error || 'Incorrect administrator passcode.');
  }
  setAdminToken(data.token, data.source || 'env');
  return data;
}

/**
 * Re-verifies the current in-memory token with the server.
 */
export async function verifyAdminSession() {
  if (!currentAdminToken) {
    return false;
  }
  try {
    const response = await fetch('/api/admin/verify', {
      method: 'GET',
      headers: buildAuthHeaders(),
    });
    if (!response.ok) {
      clearAdminToken();
      return false;
    }
    const data = await parseJsonSafe(response);
    if (!data.authenticated) {
      clearAdminToken();
      return false;
    }
    currentAdminSource = data.source || currentAdminSource;
    return true;
  } catch {
    return false;
  }
}

/**
 * Requests server-side authorization before running any admin create/edit/delete operation.
 * Clears the local token and throws if the server returns 401.
 * @param {'create' | 'update' | 'delete'} action
 * @param {'activity' | 'practice' | 'mapping'} resource
 */
export async function authorizeAdminAction(action, resource) {
  if (!currentAdminToken) {
    const err = new Error(
      'Administrator sign-in is required to save changes.'
    );
    err.status = 401;
    throw err;
  }
  const response = await fetch('/api/admin/authorize', {
    method: 'POST',
    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ action, resource }),
  });
  const data = await parseJsonSafe(response);
  if (response.status === 401) {
    clearAdminToken();
    const err = new Error(
      data.error || 'Your administrator session expired. Please sign in again.'
    );
    err.status = 401;
    throw err;
  }
  if (!response.ok || !data.authorized) {
    const err = new Error(
      data.error || 'Unable to authorize this administrator action.'
    );
    err.status = response.status;
    throw err;
  }
  return true;
}

/**
 * Revokes the server session token and clears in-memory state.
 */
export async function logoutAdmin() {
  const tokenToRevoke = currentAdminToken;
  clearAdminToken();
  if (!tokenToRevoke) {
    return;
  }
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenToRevoke}` },
    });
  } catch {
    // Token is already cleared from memory.
  }
}
