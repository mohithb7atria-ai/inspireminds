export const ROUTES = {
  WELCOME: '/',
  SIGN_IN: '/signin',
  HOME: '/home',
  PROFILE: '/profile',
  ACTIVITIES: '/activities',
  PRACTICES: '/practices',
  PROGRESS: '/progress',
  ADMIN: '/admin',
};

export const PROTECTED_ROUTES = new Set([
  ROUTES.HOME,
  ROUTES.PROFILE,
  ROUTES.ACTIVITIES,
  ROUTES.PRACTICES,
  ROUTES.PROGRESS,
]);

export const KNOWN_ROUTES = new Set(Object.values(ROUTES));

/**
 * Normalizes a pathname by removing trailing slashes and lowercasing.
 * @param {string | undefined | null} pathname
 * @returns {string}
 */
export function normalizePathname(pathname) {
  if (!pathname || pathname === '/') {
    return ROUTES.WELCOME;
  }
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' ? ROUTES.WELCOME : trimmed.toLowerCase();
}

/**
 * Resolves a requested route against known routes and demo authentication state.
 * - Unknown routes redirect to Home (if authenticated) or Welcome (if not).
 * - Unauthenticated requests to participant-only routes redirect to Demo Sign-in.
 * @param {string | undefined | null} pathname
 * @param {boolean} authenticated
 * @returns {{ path: string, redirected: boolean }}
 */
export function resolveRoute(pathname, authenticated) {
  const normalized = normalizePathname(pathname);

  if (!KNOWN_ROUTES.has(normalized)) {
    return {
      path: authenticated ? ROUTES.HOME : ROUTES.WELCOME,
      redirected: true,
    };
  }

  if (PROTECTED_ROUTES.has(normalized) && !authenticated) {
    return {
      path: ROUTES.SIGN_IN,
      redirected: true,
    };
  }

  return {
    path: normalized,
    redirected: normalized !== pathname,
  };
}

/**
 * Maps a route path to the active bottom navigation tab id.
 * @param {string} pathname
 * @returns {'home' | 'activities' | 'practices' | 'progress' | null}
 */
export function getActiveNavTab(pathname) {
  const normalized = normalizePathname(pathname);
  switch (normalized) {
    case ROUTES.HOME:
      return 'home';
    case ROUTES.ACTIVITIES:
      return 'activities';
    case ROUTES.PRACTICES:
      return 'practices';
    case ROUTES.PROGRESS:
      return 'progress';
    default:
      return null;
  }
}

/**
 * Updates browser history safely without duplicating the current entry.
 * @param {string} path
 * @param {{ replace?: boolean }} [options]
 */
export function updateBrowserHistory(path, options = {}) {
  const { replace = false } = options;
  if (typeof window === 'undefined' || !window.history) {
    return;
  }
  const current = window.location.pathname;
  if (current === path) {
    return;
  }
  if (replace) {
    window.history.replaceState({ path }, '', path);
  } else {
    window.history.pushState({ path }, '', path);
  }
}
