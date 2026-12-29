import { createElement, useCallback, useEffect, useState } from 'react';
import {
  ROUTES,
  getActiveNavTab,
  resolveRoute,
  updateBrowserHistory,
} from './navigation.js';
import {
  clearDemoSession,
  getSessionNickname,
  isDemoAuthenticated,
  startDemoSession,
} from './session.js';
import {
  clearActiveOutcomeContext,
  loadActiveOutcomeContext,
  saveActiveOutcomeContext,
} from './outcomeMappings.js';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { WelcomeScreen } from './components/WelcomeScreen';
import { SignInScreen } from './components/SignInScreen';
import { HomeScreen } from './components/HomeScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { ProgressScreen } from './components/ProgressScreen';
import { ActivitiesScreen } from './components/ActivitiesScreen';
import { PracticesScreen } from './components/PracticesScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminAccessGate } from './components/AdminAccessGate';
import {
  isAdminAuthorized,
  logoutAdmin,
  verifyAdminSession,
} from './adminAuth.js';
import { MountainBackdrop } from './components/NatureArtwork';

/**
 * Main application layout and client-side router.
 * @param {{ initialPath?: string }} [props]
 */
export function App({ initialPath } = {}) {
  const [nickname, setNickname] = useState(() => getSessionNickname());
  const [adminAuthenticated, setAdminAuthenticated] = useState(() =>
    isAdminAuthorized()
  );
  const [adminNotice, setAdminNotice] = useState(null);
  const [focusedPracticeId, setFocusedPracticeId] = useState(null);
  const [activeOutcomeContext, setActiveOutcomeContext] = useState(() =>
    loadActiveOutcomeContext()
  );
  const [currentPath, setCurrentPath] = useState(() => {
    const rawPath =
      initialPath ||
      (typeof window !== 'undefined' ? window.location.pathname : ROUTES.WELCOME);
    const resolved = resolveRoute(rawPath, isDemoAuthenticated());
    if (typeof window !== 'undefined' && resolved.redirected) {
      updateBrowserHistory(resolved.path, { replace: true });
    }
    return resolved.path;
  });

  const navigate = useCallback((targetPath, options = {}) => {
    const {
      replace = false,
      authOverride,
      practiceId = null,
      outcomeContext = null,
      preserveOutcomeContext = false,
    } = options;
    const authenticated =
      typeof authOverride === 'boolean' ? authOverride : isDemoAuthenticated();
    const resolved = resolveRoute(targetPath, authenticated);
    updateBrowserHistory(resolved.path, {
      replace: replace || resolved.redirected,
    });
    setFocusedPracticeId(practiceId);
    if (outcomeContext) {
      saveActiveOutcomeContext(outcomeContext);
      setActiveOutcomeContext(outcomeContext);
    } else if (!preserveOutcomeContext) {
      clearActiveOutcomeContext();
      setActiveOutcomeContext(null);
    }
    setCurrentPath(resolved.path);
    if (
      !practiceId &&
      typeof window !== 'undefined' &&
      typeof window.scrollTo === 'function'
    ) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const activeNickname = getSessionNickname();
      setNickname(activeNickname);
      const resolved = resolveRoute(
        window.location.pathname,
        activeNickname !== null
      );
      if (resolved.redirected) {
        updateBrowserHistory(resolved.path, { replace: true });
      }
      setFocusedPracticeId(null);
      if (resolved.path !== ROUTES.PRACTICES) {
        clearActiveOutcomeContext();
        setActiveOutcomeContext(null);
      }
      setCurrentPath(resolved.path);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleEnterDemo = useCallback(() => {
    navigate(ROUTES.SIGN_IN);
  }, [navigate]);

  const handleSignInSubmit = useCallback(
    (rawNickname) => {
      const savedNickname = startDemoSession(rawNickname);
      setNickname(savedNickname);
      navigate(ROUTES.HOME, { authOverride: true });
    },
    [navigate]
  );

  const handleLeaveDemo = useCallback(() => {
    clearDemoSession();
    setNickname(null);
    setActiveOutcomeContext(null);
    navigate(ROUTES.WELCOME, { authOverride: false });
  }, [navigate]);

  const handleOpenPracticeFromActivity = useCallback(
    (practiceId) => {
      navigate(ROUTES.PRACTICES, { practiceId });
    },
    [navigate]
  );

  const handleStartMappedPractice = useCallback(
    (practiceId, context) => {
      navigate(ROUTES.PRACTICES, { practiceId, outcomeContext: context });
    },
    [navigate]
  );

  const handleExploreOtherPractices = useCallback(() => {
    navigate(ROUTES.PRACTICES, { practiceId: null });
  }, [navigate]);

  const handleAdminAuthenticated = useCallback(() => {
    setAdminNotice(null);
    setAdminAuthenticated(true);
  }, []);

  const handleAdminSignOut = useCallback(async () => {
    await logoutAdmin();
    setAdminAuthenticated(false);
    setAdminNotice(null);
    navigate(isDemoAuthenticated() ? ROUTES.HOME : ROUTES.WELCOME);
  }, [navigate]);

  const handleAdminSessionExpired = useCallback((message) => {
    setAdminAuthenticated(false);
    setAdminNotice(
      message || 'Your administrator session expired. Please sign in again.'
    );
  }, []);

  const isAdminRoute = currentPath === ROUTES.ADMIN;
  const activeTab = getActiveNavTab(currentPath);

  useEffect(() => {
    if (!isAdminRoute || !adminAuthenticated) {
      return;
    }
    let active = true;
    verifyAdminSession().then((valid) => {
      if (active && !valid) {
        setAdminAuthenticated(false);
        setAdminNotice(
          'Your administrator session expired. Please sign in again.'
        );
      }
    });
    return () => {
      active = false;
    };
  }, [isAdminRoute, adminAuthenticated]);

  let screenElement = null;

  switch (currentPath) {
    case ROUTES.WELCOME:
      screenElement = createElement(WelcomeScreen, {
        onEnterDemo: handleEnterDemo,
      });
      break;

    case ROUTES.SIGN_IN:
      screenElement = createElement(SignInScreen, {
        onBack: () => navigate(ROUTES.WELCOME),
        onSubmitNickname: handleSignInSubmit,
      });
      break;

    case ROUTES.HOME:
      screenElement = createElement(HomeScreen, {
        nickname: nickname || 'Participant',
        onNavigate: navigate,
      });
      break;

    case ROUTES.PROFILE:
      screenElement = createElement(ProfileScreen, {
        nickname: nickname || 'Participant',
        onBackHome: () => navigate(ROUTES.HOME),
        onLeaveDemo: handleLeaveDemo,
      });
      break;

    case ROUTES.ACTIVITIES:
      screenElement = createElement(ActivitiesScreen, {
        onBackHome: () => navigate(ROUTES.HOME),
        onOpenPractice: handleOpenPracticeFromActivity,
        onStartMappedPractice: handleStartMappedPractice,
        onExplorePractices: handleExploreOtherPractices,
      });
      break;

    case ROUTES.PRACTICES:
      screenElement = createElement(PracticesScreen, {
        focusedPracticeId,
        activeOutcomeContext,
        onBackHome: () => navigate(ROUTES.HOME),
        onBackToActivity: () => navigate(ROUTES.ACTIVITIES),
        onExploreAllPractices: handleExploreOtherPractices,
        onOpenProgress: () => navigate(ROUTES.PROGRESS),
      });
      break;

    case ROUTES.PROGRESS:
      screenElement = createElement(ProgressScreen, {
        onBackHome: () => navigate(ROUTES.HOME),
        onOpenPractices: handleExploreOtherPractices,
      });
      break;

    case ROUTES.ADMIN:
      screenElement = adminAuthenticated
        ? createElement(AdminDashboard, {
            onNavigate: navigate,
            onSignOutAdmin: handleAdminSignOut,
            onAdminSessionExpired: handleAdminSessionExpired,
          })
        : createElement(AdminAccessGate, {
            onAuthenticated: handleAdminAuthenticated,
            onReturnToSite: () =>
              navigate(isDemoAuthenticated() ? ROUTES.HOME : ROUTES.WELCOME),
            initialNotice: adminNotice,
          });
      break;

    default:
      screenElement = createElement(WelcomeScreen, {
        onEnterDemo: handleEnterDemo,
      });
  }

  return createElement(
    'div',
    { className: 'relative flex min-h-dvh w-full flex-col overflow-x-hidden' },
    createElement(MountainBackdrop),
    createElement(Header, {
      isAdmin: isAdminRoute,
      onLogoClick: () =>
        navigate(
          isAdminRoute
            ? ROUTES.ADMIN
            : isDemoAuthenticated()
              ? ROUTES.HOME
              : ROUTES.WELCOME
        ),
      onAdminClick: () => navigate(ROUTES.ADMIN),
    }),
    createElement(
      'main',
      {
        id: 'main-content',
        className: isAdminRoute
          ? 'relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-2 pb-10 sm:px-6 sm:pt-4'
          : 'relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-2 pb-[calc(6.75rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-4 sm:pb-28',
      },
      screenElement,
      createElement(
        'footer',
        { className: 'mt-auto pt-6 text-center' },
        createElement(
          'div',
          {
            className:
              'mx-auto flex max-w-2xl flex-col items-center gap-2.5',
          },
          createElement(
            'div',
            {
              className:
                'inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl border border-white/20 bg-[#0d3820]/78 px-3.5 py-2 text-xs leading-relaxed text-[#f0fbf2] shadow-sm backdrop-blur-md',
            },
            createElement(
              'span',
              null,
              'InspireMinds supports self-discovery and reflection and is not therapy or medical advice.'
            )
          ),
          !isAdminRoute
            ? createElement(
                'a',
                {
                  href: ROUTES.ADMIN,
                  onClick: (event) => {
                    event.preventDefault();
                    navigate(ROUTES.ADMIN);
                  },
                  className:
                    'inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#155231]/25 bg-white/92 px-5 py-2 text-sm font-bold text-[#0b4b2c] shadow-[0_6px_18px_rgba(12,60,34,0.16)] backdrop-blur-md transition-colors hover:bg-[#e5f4ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900',
                },
                'Admin Login'
              )
            : null
        )
      )
    ),
    !isAdminRoute
      ? createElement(BottomNav, {
          activeTab,
          onNavigate: navigate,
        })
      : null
  );
}

export default App;
