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
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { WelcomeScreen } from './components/WelcomeScreen';
import { SignInScreen } from './components/SignInScreen';
import { HomeScreen } from './components/HomeScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { ComingSoonScreen } from './components/ComingSoonScreen';
import { ActivitiesScreen } from './components/ActivitiesScreen';
import { PracticesScreen } from './components/PracticesScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { MountainBackdrop } from './components/NatureArtwork';

/**
 * Main application layout and client-side router.
 * @param {{ initialPath?: string }} [props]
 */
export function App({ initialPath } = {}) {
  const [nickname, setNickname] = useState(() => getSessionNickname());
  const [focusedPracticeId, setFocusedPracticeId] = useState(null);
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
    const { replace = false, authOverride, practiceId = null } = options;
    const authenticated =
      typeof authOverride === 'boolean' ? authOverride : isDemoAuthenticated();
    const resolved = resolveRoute(targetPath, authenticated);
    updateBrowserHistory(resolved.path, {
      replace: replace || resolved.redirected,
    });
    setFocusedPracticeId(practiceId);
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
    navigate(ROUTES.WELCOME, { authOverride: false });
  }, [navigate]);

  const handleOpenPracticeFromActivity = useCallback(
    (practiceId) => {
      navigate(ROUTES.PRACTICES, { practiceId });
    },
    [navigate]
  );

  const isAdminRoute = currentPath === ROUTES.ADMIN;
  const activeTab = getActiveNavTab(currentPath);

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
      });
      break;

    case ROUTES.PRACTICES:
      screenElement = createElement(PracticesScreen, {
        focusedPracticeId,
        onBackHome: () => navigate(ROUTES.HOME),
      });
      break;

    case ROUTES.PROGRESS:
      screenElement = createElement(ComingSoonScreen, {
        title: 'Progress',
        description:
          'Progress will appear here in a later task. It will show how a participant is getting on.',
        emptyState: 'There is no progress to show yet.',
        onBackHome: () => navigate(ROUTES.HOME),
      });
      break;

    case ROUTES.ADMIN:
      screenElement = createElement(AdminDashboard, {
        onNavigate: navigate,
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
              'mx-auto inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl border border-white/20 bg-[#0d3820]/78 px-3.5 py-2 text-xs leading-relaxed text-[#f0fbf2] shadow-sm backdrop-blur-md',
          },
          createElement(
            'span',
            null,
            'InspireMinds supports self-discovery and reflection and is not therapy or medical advice.'
          ),
          !isAdminRoute
            ? createElement(
                'button',
                {
                  type: 'button',
                  onClick: () => navigate(ROUTES.ADMIN),
                  className:
                    'cursor-pointer font-semibold text-[#b8f4c8] underline underline-offset-2 hover:text-white',
                },
                'Content Admin'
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
