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
import {
  getDueReminders,
  getLocalMinuteKey,
  getReminderTargetCopy,
  markReminderFired,
  sendBrowserNotification,
} from './reminderStore.js';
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
  const [activeReminderBanner, setActiveReminderBanner] = useState(null);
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

  const showReminderAlert = useCallback((reminder, isTest = false) => {
    const copy = getReminderTargetCopy(reminder?.target);
    const body = reminder?.label?.trim() ? reminder.label.trim() : copy.body;
    const title = isTest ? `Reminder preview: ${copy.title}` : copy.title;
    sendBrowserNotification(title, body);
    setActiveReminderBanner({
      id: `${reminder?.id || 'preview'}_${Date.now()}`,
      target: reminder?.target || 'both',
      title,
      body,
      actionLabel: copy.actionLabel,
    });
  }, []);

  useEffect(() => {
    if (isAdminRoute || !isDemoAuthenticated()) {
      return undefined;
    }

    const checkDue = () => {
      const now = new Date();
      const due = getDueReminders(now);
      if (due.length === 0) {
        return;
      }
      const minuteKey = getLocalMinuteKey(now);
      for (const reminder of due) {
        markReminderFired(reminder.id, minuteKey);
      }
      showReminderAlert(due[0], false);
    };

    checkDue();
    const timer = window.setInterval(checkDue, 15000);
    return () => window.clearInterval(timer);
  }, [isAdminRoute, nickname, showReminderAlert]);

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
        onTestReminder: (reminder) => showReminderAlert(reminder, true),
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
      activeReminderBanner && !isAdminRoute
        ? createElement(
            'div',
            {
              role: 'status',
              'aria-live': 'polite',
              className:
                'mb-4 flex flex-col gap-3 rounded-2xl border border-[#2c8a53]/35 bg-white/94 p-4 shadow-[0_10px_28px_rgba(12,62,36,0.16)] backdrop-blur-lg sm:flex-row sm:items-center sm:justify-between',
            },
            createElement(
              'div',
              { className: 'min-w-0 flex-1' },
              createElement(
                'p',
                { className: 'text-sm font-bold text-[#0b4b2c]' },
                activeReminderBanner.title
              ),
              createElement(
                'p',
                { className: 'mt-0.5 text-xs leading-relaxed font-medium text-[#235437] sm:text-sm' },
                activeReminderBanner.body
              )
            ),
            createElement(
              'div',
              { className: 'flex flex-wrap items-center gap-2' },
              createElement(
                'button',
                {
                  type: 'button',
                  onClick: () => {
                    const targetRoute =
                      activeReminderBanner.target === 'practice'
                        ? ROUTES.PRACTICES
                        : ROUTES.PROGRESS;
                    setActiveReminderBanner(null);
                    navigate(targetRoute);
                  },
                  className:
                    'inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full bg-[#155231] px-4 py-2 text-xs font-bold whitespace-nowrap text-white hover:bg-[#1e6b42]',
                },
                activeReminderBanner.actionLabel
              ),
              createElement(
                'button',
                {
                  type: 'button',
                  onClick: () => setActiveReminderBanner(null),
                  className:
                    'inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-emerald-950/15 bg-[#f3faf4] px-4 py-2 text-xs font-bold whitespace-nowrap text-[#0e4b2c] hover:bg-[#e5f4ea]',
                },
                'Dismiss'
              )
            )
          )
        : null,
      screenElement,
      createElement(
        'footer',
        { className: 'mt-auto pt-6 text-center' },
        createElement(
          'div',
          {
            className:
              'mx-auto inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl border border-white/20 bg-[#0d3820]/78 px-3.5 py-2 text-xs leading-relaxed text-[#f0fbf2] shadow-sm backdrop-blur-md',
          },
          createElement(
            'span',
            null,
            'InspireMinds supports self-discovery and reflection and is not therapy or medical advice.'
          )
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
