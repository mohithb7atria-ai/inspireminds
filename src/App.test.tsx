import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { App } from './App.js';
import { SESSION_STORAGE_KEY } from './session.js';
import {
  ACTIVITIES_STORAGE_KEY,
  CONTENT_SEEDED_KEY,
  PRACTICES_STORAGE_KEY,
  PRACTICE_ENTRIES_STORAGE_KEY,
  PRACTICE_LOGS_STORAGE_KEY,
} from './contentStore.js';
import {
  OUTCOME_MAPPINGS_SEEDED_KEY,
  OUTCOME_MAPPINGS_STORAGE_KEY,
  deleteOutcomeMapping,
  getOutcomeMappings,
  saveOutcomeMapping,
  updateOutcomeMapping,
} from './outcomeMappings.js';
import {
  clearAdminToken,
  setAdminToken,
} from './adminAuth.js';
import {
  deleteActivity,
  deletePractice,
  getActivities,
  getPractices,
  saveActivity,
  savePractice,
  updateActivity,
  updatePractice,
} from './contentStore.js';

function createAdminFetchStub(initialPasscode: string | null = 'TestAdmin!23') {
  let storedPasscode: string | null = initialPasscode;
  const activeTokens = new Set<string>();
  let tokenCounter = 0;

  const makeJsonResponse = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });

  const getBearer = (init?: RequestInit) => {
    const headers = init?.headers as Record<string, string> | undefined;
    const raw = headers?.Authorization ?? headers?.authorization ?? '';
    return raw.startsWith('Bearer ') ? raw.slice('Bearer '.length).trim() : '';
  };

  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    const method = (init?.method || 'GET').toUpperCase();
    const body =
      typeof init?.body === 'string' && init.body
        ? (JSON.parse(init.body) as Record<string, unknown>)
        : {};
    const token = getBearer(init);
    const isAuthed = Boolean(token && activeTokens.has(token));

    if (url === '/api/admin/status' && method === 'GET') {
      return makeJsonResponse(200, {
        configured: storedPasscode !== null,
        source: storedPasscode !== null ? 'env' : 'none',
        authenticated: isAuthed,
        role: isAuthed ? 'admin' : null,
      });
    }
    if (url === '/api/admin/setup' && method === 'POST') {
      if (storedPasscode !== null) {
        return makeJsonResponse(409, {
          error: 'Administrator access is already configured. Please sign in instead.',
        });
      }
      const p = typeof body.passcode === 'string' ? body.passcode.trim() : '';
      const c =
        typeof body.confirmPasscode === 'string' ? body.confirmPasscode.trim() : '';
      if (p.length < 8) {
        return makeJsonResponse(400, {
          error: 'Please choose a passcode of at least 8 characters.',
        });
      }
      if (p !== c) {
        return makeJsonResponse(400, {
          error: 'Passcode confirmation does not match.',
        });
      }
      storedPasscode = p;
      const newToken = `test_admin_tok_${++tokenCounter}`;
      activeTokens.add(newToken);
      return makeJsonResponse(201, {
        token: newToken,
        source: 'setup',
        role: 'admin',
      });
    }
    if (url === '/api/admin/login' && method === 'POST') {
      const p = typeof body.passcode === 'string' ? body.passcode.trim() : '';
      if (storedPasscode === null) {
        return makeJsonResponse(409, {
          error: 'Administrator passcode has not been set up yet.',
        });
      }
      if (p !== storedPasscode) {
        return makeJsonResponse(401, {
          error: 'Incorrect administrator passcode.',
        });
      }
      const newToken = `test_admin_tok_${++tokenCounter}`;
      activeTokens.add(newToken);
      return makeJsonResponse(200, {
        token: newToken,
        source: 'env',
        role: 'admin',
      });
    }
    if (url === '/api/admin/verify' && method === 'GET') {
      if (!isAuthed) {
        return makeJsonResponse(401, {
          error: 'Administrator sign-in is required to access or modify content.',
        });
      }
      return makeJsonResponse(200, {
        authenticated: true,
        role: 'admin',
        source: 'env',
      });
    }
    if (url === '/api/admin/authorize' && method === 'POST') {
      if (!isAuthed) {
        return makeJsonResponse(401, {
          error: 'Administrator sign-in is required to access or modify content.',
        });
      }
      return makeJsonResponse(200, {
        authorized: true,
        role: 'admin',
        action: body.action,
        resource: body.resource,
      });
    }
    if (url === '/api/admin/logout' && method === 'POST') {
      if (token) {
        activeTokens.delete(token);
      }
      return makeJsonResponse(200, { ok: true });
    }
    return makeJsonResponse(404, { error: 'Not found.' });
  });
}

describe('InspireMinds – Personal Growth Framework', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  let fetchStub: ReturnType<typeof createAdminFetchStub>;

  async function authenticateTestAdmin(passcode = 'TestAdmin!23') {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const data = (await res.json()) as { token: string; source: string };
    setAdminToken(data.token, data.source);
  }

  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    clearAdminToken();
    window.history.replaceState({}, '', '/');
    window.scrollTo = vi.fn();
    fetchStub = createAdminFetchStub('TestAdmin!23');
    vi.stubGlobal('fetch', fetchStub);
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    clearAdminToken();
    vi.unstubAllGlobals();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });

  it('1 & 2. opens Welcome screen and navigates to Demo sign-in when clicking Enter the demo', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Welcome' })).toBeInTheDocument();
    expect(screen.getByText(/This is a demo\./i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Enter the demo/i }));

    expect(screen.getByRole('heading', { name: 'Demo sign-in' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/signin');
  });

  it('3. allows blank nickname and continues as "Participant"', async () => {
    const user = userEvent.setup();
    render(<App initialPath="/signin" />);

    await user.click(screen.getByRole('button', { name: /Continue to demo/i }));

    expect(screen.getByRole('heading', { name: 'Hello, Participant!' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBe('Participant');
  });

  it('4 & 6. accepts nickname "Asha", displays it on Home and Profile with avatar initial "A"', async () => {
    const user = userEvent.setup();
    render(<App initialPath="/signin" />);

    const input = screen.getByLabelText(/Nickname \(optional\)/i);
    await user.type(input, 'Asha');
    await user.click(screen.getByRole('button', { name: /Continue to demo/i }));

    expect(screen.getByRole('heading', { name: 'Hello, Asha!' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /My profile/i }));

    expect(screen.getByRole('heading', { name: 'My profile' })).toBeInTheDocument();
    expect(screen.getByText('Asha')).toBeInTheDocument();
    expect(screen.getByText('Demo participant')).toBeInTheDocument();
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('5. limits nickname length to 20 characters', async () => {
    const user = userEvent.setup();
    render(<App initialPath="/signin" />);

    const input = screen.getByLabelText(/Nickname \(optional\)/i);
    await user.type(input, '1234567890123456789012345');

    expect(input).toHaveValue('12345678901234567890');
    expect(screen.getByText('20/20')).toBeInTheDocument();
  });

  it('7. Leave demo clears sessionStorage and redirects to Welcome', async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
    render(<App initialPath="/profile" />);

    await user.click(screen.getByRole('button', { name: /Leave demo/i }));

    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(screen.getByRole('heading', { name: 'Welcome' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });

  it('8, 9, 10 & 11. navigates through all four bottom navigation tabs and Back to home', async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
    window.localStorage.setItem(CONTENT_SEEDED_KEY, '1');
    render(<App initialPath="/home" />);

    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });

    await user.click(screen.getByRole('button', { name: 'Activities' }));
    expect(screen.getByRole('heading', { name: 'Activities' })).toBeInTheDocument();
    expect(screen.getByText(/No activities have been added yet\./i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Practices' }));
    expect(screen.getByRole('heading', { name: 'Practices' })).toBeInTheDocument();
    expect(screen.getByText(/No practices have been added yet\./i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Progress' }));
    expect(screen.getByRole('heading', { name: 'Progress' })).toBeInTheDocument();
    expect(
      screen.getByText(
        "You haven't logged a practice yet. Complete a practice and log it to see your progress here."
      )
    ).toBeInTheDocument();

    expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent('Progress');

    await user.click(screen.getByRole('button', { name: 'Home' }));
    expect(screen.getByRole('heading', { name: 'Hello, Asha!' })).toBeInTheDocument();
    expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent('Home');

    await user.click(screen.getByRole('button', { name: 'Activities' }));
    await user.click(screen.getAllByRole('button', { name: /Back to home/i })[0]);
    expect(screen.getByRole('heading', { name: 'Hello, Asha!' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Activities Things to try/i }));
    expect(screen.getByRole('heading', { name: 'Activities' })).toBeInTheDocument();
  });

  it('12. responds to browser Back and Forward (popstate) and protects unauthenticated routes', () => {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
    render(<App initialPath="/home" />);

    window.history.pushState({}, '', '/activities');
    fireEvent(window, new PopStateEvent('popstate'));
    expect(screen.getByRole('heading', { name: 'Activities' })).toBeInTheDocument();

    window.history.pushState({}, '', '/home');
    fireEvent(window, new PopStateEvent('popstate'));
    expect(screen.getByRole('heading', { name: 'Hello, Asha!' })).toBeInTheDocument();

    window.sessionStorage.clear();
    window.history.pushState({}, '', '/profile');
    fireEvent(window, new PopStateEvent('popstate'));
    expect(screen.getByRole('heading', { name: 'Demo sign-in' })).toBeInTheDocument();
  });

  it('13. recovers from unknown routes cleanly', () => {
    render(<App initialPath="/non-existent-route" />);
    expect(screen.getByRole('heading', { name: 'Welcome' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });

  it('safely renders HTML-like input in nickname without interpreting markup', async () => {
    const user = userEvent.setup();
    render(<App initialPath="/signin" />);

    const input = screen.getByLabelText(/Nickname \(optional\)/i);
    await user.type(input, '<img src=x>');
    await user.click(screen.getByRole('button', { name: /Continue to demo/i }));

    expect(screen.getByRole('heading', { name: 'Hello, <img src=x>!' })).toBeInTheDocument();
    expect(document.querySelectorAll('img[src="x"]').length).toBe(0);
  });

  describe('Admin Content Management & Participant Sync', () => {
    beforeEach(async () => {
      await authenticateTestAdmin();
    });

    it('shows validation errors for empty required Activity and Practice fields and does not save incomplete records', async () => {
      const user = userEvent.setup();
      window.localStorage.setItem(CONTENT_SEEDED_KEY, '1');
      render(<App initialPath="/admin" />);

      expect(await screen.findByRole('heading', { name: 'Content Management' })).toBeInTheDocument();
      expect(screen.queryByRole('navigation', { name: /Primary navigation/i })).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Add Activity/i }));
      await user.click(screen.getByRole('button', { name: /Save Activity/i }));

      expect(screen.getByText('Activity title cannot be empty.')).toBeInTheDocument();
      expect(screen.getByText('Please select an activity type.')).toBeInTheDocument();
      expect(screen.getByText('Short description cannot be empty.')).toBeInTheDocument();
      expect(screen.getByText('Instructions/content cannot be empty.')).toBeInTheDocument();
      expect(window.localStorage.getItem(ACTIVITIES_STORAGE_KEY)).toBeNull();

      await user.click(screen.getByRole('button', { name: /Add Practice/i }));
      await user.click(screen.getByRole('button', { name: /Save Practice/i }));

      expect(screen.getByText('Practice name cannot be empty.')).toBeInTheDocument();
      expect(screen.getByText('Description cannot be empty.')).toBeInTheDocument();
      expect(
        screen.getByText('Practice steps must contain at least one valid step.')
      ).toBeInTheDocument();
      expect(window.localStorage.getItem(PRACTICES_STORAGE_KEY)).toBeNull();
    });

    it('creates, persists across navigation & simulated refresh, edits, links suggested practice, and reflects on participant pages', async () => {
      const user = userEvent.setup();
      window.localStorage.setItem(CONTENT_SEEDED_KEY, '1');
      const firstMount = render(<App initialPath="/admin" />);

      // 1. Create and save a Practice first
      await user.click(screen.getByRole('button', { name: /Add Practice/i }));
      await user.type(screen.getByLabelText(/Practice name/i), 'Box Breathing');
      await user.type(
        screen.getByLabelText(/Description/i),
        'A calm four-count breath cycle.'
      );
      await user.type(screen.getByLabelText('Step 1'), 'Inhale for 4 seconds.');
      await user.click(screen.getByRole('button', { name: /Add step/i }));
      await user.type(screen.getByLabelText('Step 2'), 'Hold gently for 4 seconds.');
      await user.type(
        screen.getByLabelText(/When to use the practice/i),
        'Before focused study'
      );
      await user.type(
        screen.getByLabelText(/Simple completion log prompt/i),
        'How calm do you feel now?'
      );
      await user.type(screen.getByLabelText(/Outcome tags/i), 'Calm, Focus');
      await user.click(screen.getByRole('button', { name: /Save Practice/i }));

      expect(screen.getByRole('status')).toHaveTextContent(/Saved practice "Box Breathing"/i);

      // Edit the Practice and verify no duplicate is created
      await user.click(screen.getByRole('button', { name: /Edit Box Breathing/i }));
      const nameInput = screen.getByLabelText(/Practice name/i);
      expect(nameInput).toHaveValue('Box Breathing');
      await user.clear(nameInput);
      await user.type(nameInput, 'Calm Box Breathing');
      await user.click(screen.getByRole('button', { name: /Update Practice/i }));
      expect(screen.getByRole('status')).toHaveTextContent(/Updated practice "Calm Box Breathing"/i);

      // 2. Create and save an Activity linked to the saved Practice
      await user.click(screen.getByRole('button', { name: /Add Activity/i }));
      await user.type(screen.getByLabelText(/Activity title/i), 'Pause Scenario');
      await user.selectOptions(
        screen.getByLabelText(/Activity type/i),
        'Story/Scenario'
      );
      await user.type(
        screen.getByLabelText(/Short description/i),
        'Explore pausing before reacting.'
      );
      await user.type(
        screen.getByLabelText(/Instructions\/content/i),
        'Read the scenario and pick your response.'
      );
      await user.type(screen.getByLabelText('Choice point 1'), 'Take a slow breath');
      await user.click(screen.getByRole('button', { name: /Add choice point/i }));
      await user.type(screen.getByLabelText('Choice point 2'), 'Respond immediately');
      await user.type(
        screen.getByLabelText('Reflection question 1'),
        'What changed when you paused?'
      );
      await user.type(screen.getByLabelText(/Outcome tags/i), 'Awareness');
      await user.selectOptions(
        screen.getByLabelText(/Suggested matching practice/i),
        screen.getByRole('option', { name: 'Calm Box Breathing' })
      );
      await user.click(screen.getByRole('button', { name: /Save Activity/i }));

      expect(screen.getByRole('status')).toHaveTextContent(/Saved activity "Pause Scenario"/i);

      // Navigate away to participant site and confirm no Content Admin link is exposed
      await user.click(screen.getByRole('button', { name: /Participant site/i }));
      expect(screen.getByRole('heading', { name: 'Welcome' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Content Admin/i })).not.toBeInTheDocument();

      // Return directly to /admin while admin session remains active in memory
      firstMount.unmount();
      render(<App initialPath="/admin" />);
      expect(await screen.findByRole('heading', { name: 'Content Management' })).toBeInTheDocument();
      const activitiesSection = screen.getByRole('region', { name: 'Activities' });
      const practicesSection = screen.getByRole('region', { name: 'Practices' });
      expect(within(activitiesSection).getByText('Pause Scenario')).toBeInTheDocument();
      expect(within(practicesSection).getByText('Calm Box Breathing')).toBeInTheDocument();

      // Edit the Activity
      await user.click(screen.getByRole('button', { name: /Edit Pause Scenario/i }));
      const titleInput = screen.getByLabelText(/Activity title/i);
      expect(titleInput).toHaveValue('Pause Scenario');
      await user.clear(titleInput);
      await user.type(titleInput, 'Mindful Pause Scenario');
      await user.click(screen.getByRole('button', { name: /Update Activity/i }));
      expect(within(activitiesSection).getByText('Mindful Pause Scenario')).toBeInTheDocument();

      // Simulate browser refresh by unmounting and remounting from localStorage
      cleanup();

      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/admin" />);
      const remountedActivities = screen.getByRole('region', { name: 'Activities' });
      expect(within(remountedActivities).getByText('Mindful Pause Scenario')).toBeInTheDocument();
      expect(screen.getAllByText('Calm Box Breathing').length).toBeGreaterThanOrEqual(1);

      // Navigate to participant Activities page and verify updated Activity + suggested Practice link
      cleanup();
      render(<App initialPath="/activities" />);
      expect(screen.getByText('Mindful Pause Scenario')).toBeInTheDocument();
      expect(screen.getAllByText('Story/Scenario').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Explore pausing before reacting.')).toBeInTheDocument();
      expect(
        screen.getByText('Read the scenario and pick your response.')
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Take a slow breath' })
      ).toBeInTheDocument();
      expect(
        screen.getByText('What changed when you paused?')
      ).toBeInTheDocument();

      // Click suggested matching practice to navigate to Practices page
      await user.click(screen.getByRole('button', { name: /Open practice/i }));
      expect(screen.getByRole('heading', { name: 'Practices' })).toBeInTheDocument();
      expect(screen.getByText('Calm Box Breathing')).toBeInTheDocument();
      expect(screen.getAllByText('Inhale for 4 seconds.').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Hold gently for 4 seconds.')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /^Start$/i }));
      await user.click(screen.getByRole('button', { name: /^Finish$/i }));
      expect(
        screen.getByLabelText(/How calm do you feel now\?/i)
      ).toBeInTheDocument();
    });

    it('requires delete confirmation before deleting a record from localStorage', async () => {
      const user = userEvent.setup();
      window.localStorage.setItem(CONTENT_SEEDED_KEY, '1');
      render(<App initialPath="/admin" />);

      await user.click(screen.getByRole('button', { name: /Add Practice/i }));
      await user.type(screen.getByLabelText(/Practice name/i), 'Evening Walk');
      await user.type(screen.getByLabelText(/Description/i), 'A short walk.');
      await user.type(screen.getByLabelText('Step 1'), 'Walk outside for 10 minutes.');
      await user.click(screen.getByRole('button', { name: /Save Practice/i }));

      await user.click(screen.getByRole('button', { name: /Delete Evening Walk/i }));
      expect(
        screen.getByRole('alertdialog', { name: /Confirm deleting Evening Walk/i })
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Confirm delete/i }));
      expect(screen.queryByText('Evening Walk')).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent(/Deleted practice "Evening Walk"/i);
    });
  });

  describe('ASIP Awareness Framework & Practice Library', () => {
    it('seeds the 4 sample activities and 3 sample practices on initial load and manages them in Admin', async () => {
      const user = userEvent.setup();
      await authenticateTestAdmin();
      render(<App initialPath="/admin" />);

      const activitiesSection = screen.getByRole('region', { name: 'Activities' });
      expect(within(activitiesSection).getByText('Pause Before You Scroll')).toBeInTheDocument();
      expect(within(activitiesSection).getByText('The Exam Hall Moment')).toBeInTheDocument();
      expect(within(activitiesSection).getByText('The 10-Minute Focus Experiment')).toBeInTheDocument();
      expect(within(activitiesSection).getByText('Understanding Fear of Failure')).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Practices/i }));
      expect(screen.getByText('Brief Grounding and Breathing')).toBeInTheDocument();
      expect(screen.getByText('Three-Line Reflection Journal')).toBeInTheDocument();
      expect(screen.getByText('Two-Minute Phone-Use Check-in')).toBeInTheDocument();
    });

    it('supports Game (Pause Before You Scroll) and fictional Story (The Exam Hall Moment) with choices, reflection, and practice link', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/activities" />);

      // Sample Activity A: Game - Pause Before You Scroll
      expect(screen.getByText('Pause Before You Scroll')).toBeInTheDocument();
      await user.click(
        screen.getByRole('button', { name: 'Silence the notification and continue studying.' })
      );
      expect(
        screen.getByText(/You selected: Silence the notification and continue studying\./i)
      ).toBeInTheDocument();
      expect(screen.getAllByText(/What influenced your decision\?/i).length).toBeGreaterThanOrEqual(1);

      // Sample Activity B: Story - The Exam Hall Moment (labelled Fictional scenario)
      expect(screen.getByText('The Exam Hall Moment')).toBeInTheDocument();
      expect(screen.getByText('Fictional scenario')).toBeInTheDocument();

      // Open choices & reflection on the second card
      const toggleButtons = screen.getAllByRole('button', {
        name: /Open choices & reflection/i,
      });
      await user.click(toggleButtons[0]);
      await user.click(
        screen.getByRole('button', { name: 'Pause, take a comfortable breath and think.' })
      );
      expect(
        screen.getByText(/You selected: Pause, take a comfortable breath and think\./i)
      ).toBeInTheDocument();
    });

    it('supports Experiment/Simulation (The 10-Minute Focus Experiment) two-condition exploration with explicit non-scientific disclaimer', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/activities" />);

      expect(screen.getByText('The 10-Minute Focus Experiment')).toBeInTheDocument();
      expect(
        screen.getAllByText(
          /does not measure actual concentration or produce scientific results/i
        ).length
      ).toBeGreaterThanOrEqual(1);

      await user.click(
        screen.getByRole('button', { name: /Trigger simulated notification/i })
      );
      expect(screen.getByText(/Simulated notification:/i)).toBeInTheDocument();

      await user.click(
        screen.getByRole('button', {
          name: /Condition B: Study with simulated notifications disabled/i,
        })
      );
      expect(screen.getByText(/Notifications are silenced in Condition B/i)).toBeInTheDocument();
      expect(screen.getByText('Condition B explored')).toBeInTheDocument();
    });

    it('supports Quiz (Understanding Fear of Failure) non-judgemental feedback and reflection without scores or diagnostic labels', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/activities" />);

      expect(screen.getByText('Understanding Fear of Failure')).toBeInTheDocument();
      expect(
        screen.getByText(/no scores, labels, or diagnoses/i)
      ).toBeInTheDocument();

      await user.click(
        screen.getByRole('button', {
          name: 'Underline the exact part that feels unclear and start there.',
        })
      );
      expect(screen.getByText(/Gentle perspective:/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Naming what is confusing turns a vague wall of difficulty/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/When an assignment looks tough at first glance/i)
      ).toBeInTheDocument();
    });

    it('supports Practice Library self-paced grounding and optional local reflection/check-in entry saving & deleting', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/practices" />);

      // 1. Brief Grounding and Breathing: non-forcing guidance, Start, and finish anytime
      expect(screen.getByText('Brief Grounding and Breathing')).toBeInTheDocument();
      const groundingCard = screen
        .getByRole('heading', { name: 'Brief Grounding and Breathing' })
        .closest('article') as HTMLElement;
      expect(
        within(groundingCard).getByText(/Never force your breathing or hold your breath/i)
      ).toBeInTheDocument();
      await user.click(within(groundingCard).getByRole('button', { name: /^Start$/i }));
      await user.click(
        within(groundingCard).getByRole('button', { name: /Finish whenever you wish/i })
      );
      expect(
        within(groundingCard).getByText(/You finished at your own pace/i)
      ).toBeInTheDocument();

      // 2. Three-Line Reflection Journal: 5 steps + Start/Next/Previous + optional local save & delete
      const journalCard = screen
        .getByRole('heading', { name: 'Three-Line Reflection Journal' })
        .closest('article') as HTMLElement;
      expect(journalCard).not.toBeNull();
      await user.click(within(journalCard).getByRole('button', { name: /^Start$/i }));
      expect(within(journalCard).getByText('Step 1 of 5')).toBeInTheDocument();
      await user.click(within(journalCard).getByRole('button', { name: /^Next$/i }));
      expect(within(journalCard).getByText('Step 2 of 5')).toBeInTheDocument();
      await user.click(within(journalCard).getByRole('button', { name: /^Previous$/i }));
      expect(within(journalCard).getByText('Step 1 of 5')).toBeInTheDocument();

      await user.type(
        screen.getByLabelText(/1\. What happened today\?/i),
        'Finished reading chapter 2.'
      );
      await user.type(
        screen.getByLabelText(/2\. What did I notice about my thoughts, feelings or actions\?/i),
        'Felt calmer after silencing alerts.'
      );
      await user.type(
        screen.getByLabelText(/3\. What is one small thing I could try next time\?/i),
        'Put phone across the desk.'
      );

      await user.click(
        within(journalCard).getByRole('button', {
          name: /Save Entry on This Device/i,
        })
      );

      expect(screen.getByText('Finished reading chapter 2.')).toBeInTheDocument();
      expect(window.localStorage.getItem(PRACTICE_ENTRIES_STORAGE_KEY)).toContain(
        'Finished reading chapter 2.'
      );

      // 3. Two-Minute Phone-Use Check-in: prompts + Start/Previous/Next + Finish feedback
      const phoneCheckinCard = screen
        .getByRole('heading', { name: 'Two-Minute Phone-Use Check-in' })
        .closest('article') as HTMLElement;
      expect(phoneCheckinCard).not.toBeNull();
      expect(
        screen.getByLabelText(/1\. What were you planning to do\?/i)
      ).toBeInTheDocument();
      await user.click(
        within(phoneCheckinCard).getByRole('button', { name: /^Start$/i })
      );
      await user.click(
        within(phoneCheckinCard).getByRole('button', { name: /^Next$/i })
      );
      expect(within(phoneCheckinCard).getByText('Step 2 of 5')).toBeInTheDocument();
      await user.click(
        within(phoneCheckinCard).getByRole('button', { name: /^Finish$/i })
      );
      expect(
        within(phoneCheckinCard).getByText(/Practice finished for this session/i)
      ).toBeInTheDocument();

      // Delete saved entry
      await user.click(screen.getByRole('button', { name: /Delete saved entry/i }));
      expect(screen.queryByText('Finished reading chapter 2.')).not.toBeInTheDocument();
    });

    it('opens and scrolls directly to each suggested practice from its matching activity', async () => {
      const user = userEvent.setup();
      const scrollSpy = vi.fn();
      window.HTMLElement.prototype.scrollIntoView = scrollSpy;
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');

      const expectedLinks = [
        {
          activityTitle: 'Pause Before You Scroll',
          practiceName: 'Two-Minute Phone-Use Check-in',
        },
        {
          activityTitle: 'The Exam Hall Moment',
          practiceName: 'Brief Grounding and Breathing',
        },
        {
          activityTitle: 'Understanding Fear of Failure',
          practiceName: 'Three-Line Reflection Journal',
        },
      ];

      for (const { activityTitle, practiceName } of expectedLinks) {
        scrollSpy.mockClear();
        const { unmount } = render(<App initialPath="/activities" />);
        const activityHeading = screen.getByRole('heading', { name: activityTitle });
        const activityCard = activityHeading.closest('article');
        expect(activityCard).not.toBeNull();

        await user.click(
          within(activityCard as HTMLElement).getByRole('button', {
            name: /Open practice/i,
          })
        );

        expect(screen.getByRole('heading', { name: 'Practices' })).toBeInTheDocument();
        const focusedCard = document.querySelector('[data-focused-practice="true"]');
        expect(focusedCard).not.toBeNull();
        expect(
          within(focusedCard as HTMLElement).getByRole('heading', { name: practiceName })
        ).toBeInTheDocument();
        expect(
          within(focusedCard as HTMLElement).getByText('Suggested practice')
        ).toBeInTheDocument();
        expect(scrollSpy).toHaveBeenCalledTimes(1);

        unmount();
      }
    });

    it('merges missing default sample activities and practices when prior localStorage records exist without seed flag', async () => {
      window.localStorage.setItem(
        ACTIVITIES_STORAGE_KEY,
        JSON.stringify([
          {
            id: 'act_legacy_qa',
            recordType: 'activity',
            title: 'Legacy QA Activity',
            activityType: 'Game/Challenge',
            isFictionalScenario: false,
            description: 'Existing saved item.',
            instructions: 'Existing instructions.',
            choicePoints: ['Option 1'],
            reflectionQuestions: ['Question 1'],
            outcomeTags: ['qa'],
            suggestedPracticeId: null,
            publishStatus: 'Published',
          },
        ])
      );

      await authenticateTestAdmin();
      render(<App initialPath="/admin" />);

      const activitiesSection = screen.getByRole('region', { name: 'Activities' });
      expect(within(activitiesSection).getByText('Legacy QA Activity')).toBeInTheDocument();
      expect(within(activitiesSection).getByText('Pause Before You Scroll')).toBeInTheDocument();
      expect(within(activitiesSection).getByText('The Exam Hall Moment')).toBeInTheDocument();
      expect(within(activitiesSection).getByText('The 10-Minute Focus Experiment')).toBeInTheDocument();
      expect(within(activitiesSection).getByText('Understanding Fear of Failure')).toBeInTheDocument();
      expect(within(activitiesSection).getByText(/4 quiz scenarios/i)).toBeInTheDocument();
      expect(within(activitiesSection).getByText(/Tags: fear-of-failure, confidence, reflection/i)).toBeInTheDocument();
    });
  });

  describe('Task 3 (TS2166) – Pause Before You Scroll Choice-Based Discovery Flow', () => {
    const choiceCases = [
      {
        optionName: /Option A – Open the notification/i,
        expectedOptionLabel: 'Option A – Open the notification',
        outcomeHeading: 'Option A – Notification-led attention shift',
        outcomeLabel: 'Notification-led attention shift',
        outcomeMessage:
          'Your attention moved towards the notification. Noticing what attracted your attention can help you decide how to approach your next study session.',
        expectedPracticeName: 'Two-Minute Phone-Use Check-in',
        expectedDuration: 'About 2 minutes',
        skipReflection: false,
        influenceText: 'Curiosity about a group message.',
        adjustmentText: 'Keep phone in my bag while revising.',
      },
      {
        optionName: /Option B – Silence the notification/i,
        expectedOptionLabel: 'Option B – Silence the notification',
        outcomeHeading: 'Option B – Protecting study attention',
        outcomeLabel: 'Protecting study attention',
        outcomeMessage:
          'You chose to protect your study time. A brief check-in can help you notice what supported that decision.',
        expectedPracticeName: 'Brief Grounding and Breathing',
        expectedDuration: 'About 2–3 minutes',
        skipReflection: true,
        influenceText: '',
        adjustmentText: '',
      },
      {
        optionName: /Option C – Take a planned break/i,
        expectedOptionLabel: 'Option C – Take a planned break',
        outcomeHeading: 'Option C – Intentional phone check-in',
        outcomeLabel: 'Intentional phone check-in',
        outcomeMessage:
          'You chose an intentional break. Noticing how you planned and returned from it can help you make future breaks more purposeful.',
        expectedPracticeName: 'Two-Minute Phone-Use Check-in',
        expectedDuration: 'About 2 minutes',
        skipReflection: false,
        influenceText: 'Wanted to finish the chapter summary first.',
        adjustmentText: 'Check messages only after 25 minutes.',
      },
    ];

    it.each(choiceCases)(
      'completes full journey for $expectedOptionLabel including Back/Forward preservation and exact mapped practice',
      async ({
        optionName,
        expectedOptionLabel,
        outcomeHeading,
        outcomeLabel,
        outcomeMessage,
        expectedPracticeName,
        expectedDuration,
        skipReflection,
        influenceText,
        adjustmentText,
      }) => {
        const user = userEvent.setup();
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
        window.HTMLElement.prototype.scrollIntoView = vi.fn();

        // Simulate narrow 360px mobile viewport
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: 360,
        });

        render(<App initialPath="/activities" />);

        // 1. Start Activity -> Read Situation
        const pauseHeading = screen.getByRole('heading', {
          name: 'Pause Before You Scroll',
        });
        const pauseCard = pauseHeading.closest('article') as HTMLElement;
        await user.click(
          within(pauseCard).getByRole('button', { name: /Start Activity/i })
        );

        expect(
          screen.getByText(
            /You are studying for an important exam\. Suddenly, a notification appears on your phone\. You were concentrating on your work\. What would you do\?/i
          )
        ).toBeInTheDocument();

        // 2. Select Choice -> See Outcome
        await user.click(screen.getByRole('button', { name: optionName }));

        expect(
          screen.getByRole('heading', { name: outcomeHeading })
        ).toBeInTheDocument();
        expect(screen.getByText(outcomeMessage)).toBeInTheDocument();
        expect(screen.queryByText(/correct|incorrect/i)).not.toBeInTheDocument();

        // 3. Continue -> Reflect
        await user.click(screen.getByRole('button', { name: /^Continue$/i }));

        expect(screen.getByText(outcomeHeading)).toBeInTheDocument();
        expect(screen.getByText(outcomeMessage)).toBeInTheDocument();

        const influenceInput = screen.getByLabelText(
          /1\. What influenced the choice you made\?/i
        );
        const adjustmentInput = screen.getByLabelText(
          /2\. What small adjustment could support your next study session\?/i
        );

        if (skipReflection) {
          await user.click(
            screen.getByRole('button', { name: /Skip reflection/i })
          );
        } else {
          await user.type(influenceInput, influenceText);
          await user.type(adjustmentInput, adjustmentText);
          await user.click(screen.getByRole('button', { name: /^Continue$/i }));
        }

        // 4. Dedicated Recommendation Screen ("Your Next Step") preserves choice & reflection
        expect(
          screen.getByRole('heading', { name: 'Your Next Step' })
        ).toBeInTheDocument();
        expect(
          screen.getByRole('heading', { name: expectedPracticeName })
        ).toBeInTheDocument();
        expect(screen.getByText('Why this practice?')).toBeInTheDocument();
        expect(screen.getByText(expectedDuration)).toBeInTheDocument();
        expect(screen.getByText(expectedOptionLabel)).toBeInTheDocument();
        expect(screen.getByText(outcomeLabel)).toBeInTheDocument();
        expect(
          screen.getByRole('button', { name: /Explore Other Practices/i })
        ).toBeInTheDocument();

        if (!skipReflection) {
          expect(screen.getByText(influenceText)).toBeInTheDocument();
          expect(screen.getByText(adjustmentText)).toBeInTheDocument();
        }

        // 5. Navigate Backward through Practice -> Reflection -> Outcome -> Situation
        // and verify choice + reflection are retained without re-selecting
        await user.click(screen.getAllByRole('button', { name: /^Back$/i })[1]);
        expect(
          screen.getByLabelText(/1\. What influenced the choice you made\?/i)
        ).toHaveValue(influenceText);
        expect(
          screen.getByLabelText(
            /2\. What small adjustment could support your next study session\?/i
          )
        ).toHaveValue(adjustmentText);

        await user.click(screen.getAllByRole('button', { name: /^Back$/i })[1]);
        expect(
          screen.getByRole('heading', { name: outcomeHeading })
        ).toBeInTheDocument();

        await user.click(screen.getAllByRole('button', { name: /^Back$/i })[1]);
        expect(
          screen.getByRole('button', { name: optionName })
        ).toHaveAttribute('aria-pressed', 'true');
        await user.click(
          screen.getByRole('button', { name: /Continue with selected choice/i })
        );
        expect(
          screen.getByRole('heading', { name: outcomeHeading })
        ).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /^Continue$/i }));
        await user.click(
          screen.getByRole('button', {
            name: skipReflection ? /Skip reflection/i : /^Continue$/i,
          })
        );

        // 6. Try This Practice -> opens exact mapped practice directly with step controls
        await user.click(
          screen.getByRole('button', { name: /Try This Practice/i })
        );

        expect(
          screen.getByRole('heading', { name: 'Practices' })
        ).toBeInTheDocument();
        const focusedCard = document.querySelector(
          '[data-focused-practice="true"]'
        ) as HTMLElement;
        expect(focusedCard).not.toBeNull();
        expect(
          within(focusedCard).getByRole('heading', {
            name: expectedPracticeName,
          })
        ).toBeInTheDocument();
        expect(
          within(focusedCard).getByText(/Carried forward from Pause Before You Scroll/i)
        ).toBeInTheDocument();
        expect(
          within(focusedCard).getByText(
            new RegExp(`${expectedOptionLabel}.*${outcomeLabel}`)
          )
        ).toBeInTheDocument();
        expect(
          within(focusedCard).getByText(/Why this practice:/i)
        ).toBeInTheDocument();

        // Only the exact mapped practice card is displayed in the context-driven view
        expect(document.querySelectorAll('article').length).toBe(1);

        // Confirm Start and step navigation work on the opened practice
        await user.click(
          within(focusedCard).getByRole('button', { name: /^Start$/i })
        );
        await user.click(
          within(focusedCard).getByRole('button', { name: /^Next$/i })
        );
        expect(
          within(focusedCard).getByText(/Step 2 of 5/i)
        ).toBeInTheDocument();

        if (expectedPracticeName === 'Two-Minute Phone-Use Check-in') {
          await user.type(
            within(focusedCard).getByLabelText(/1\. What were you planning to do\?/i),
            'Revise biology notes.'
          );
          await user.click(
            within(focusedCard).getByRole('button', {
              name: /Save entry on this device/i,
            })
          );
          expect(
            within(focusedCard).getByText('Revise biology notes.')
          ).toBeInTheDocument();
        } else {
          await user.click(
            within(focusedCard).getByRole('button', {
              name: /Finish whenever you wish/i,
            })
          );
          expect(
            within(focusedCard).getByText(/You finished at your own pace/i)
          ).toBeInTheDocument();
        }

        // 7. Back to activity returns to preserved discovery flow recommendation screen
        await user.click(
          within(focusedCard).getByRole('button', { name: /Back to activity/i })
        );
        expect(
          screen.getByRole('heading', { name: 'Your Next Step' })
        ).toBeInTheDocument();
        expect(
          screen.getByRole('heading', { name: expectedPracticeName })
        ).toBeInTheDocument();
      }
    );

    it('preserves all four activity-type filters alongside the discovery activity', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/activities" />);

      await user.click(screen.getByRole('button', { name: 'Story/Scenario' }));
      expect(screen.getByText('The Exam Hall Moment')).toBeInTheDocument();
      expect(
        screen.queryByText('Pause Before You Scroll')
      ).not.toBeInTheDocument();

      await user.click(
        screen.getByRole('button', { name: 'Experiment/Simulation' })
      );
      expect(
        screen.getByText('The 10-Minute Focus Experiment')
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Quiz' }));
      expect(
        screen.getByText('Understanding Fear of Failure')
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Game/Challenge' }));
      expect(screen.getByText('Pause Before You Scroll')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'All' }));
      expect(screen.getByText('Pause Before You Scroll')).toBeInTheDocument();
      expect(screen.getByText('The Exam Hall Moment')).toBeInTheDocument();
      expect(
        screen.getByText('The 10-Minute Focus Experiment')
      ).toBeInTheDocument();
      expect(
        screen.getByText('Understanding Fear of Failure')
      ).toBeInTheDocument();

      // Quiz reflection questions expand cleanly
      await user.click(
        screen.getByRole('button', { name: /Open reflection questions/i })
      );
      expect(
        screen.getByText(
          /What tends to feel hardest for you: starting, making mistakes, asking for help, or hearing feedback\?/i
        )
      ).toBeInTheDocument();

      // Footer disclaimer remains verbatim
      expect(
        screen.getByText(
          'InspireMinds supports self-discovery and reflection and is not therapy or medical advice.'
        )
      ).toBeInTheDocument();
    });

    it('displays footer disclaimer and outcome tags on Admin Dashboard practice cards', async () => {
      const user = userEvent.setup();
      await authenticateTestAdmin();
      render(<App initialPath="/admin" />);

      expect(
        screen.getByText(
          'InspireMinds supports self-discovery and reflection and is not therapy or medical advice.'
        )
      ).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Practices/i }));
      expect(
        screen.getByText(/Tags: grounding, calm, self-awareness/i)
      ).toBeInTheDocument();
    });
  });

  describe('Task 3 (TS2168) – Outcome-to-Practice Mapping & Phone Flow', () => {
    it('seeds all 12 real outcome-to-practice mappings in Admin Content Management', async () => {
      const user = userEvent.setup();
      await authenticateTestAdmin();
      render(<App initialPath="/admin" />);

      const mappingsTab = screen.getByRole('tab', { name: /Mappings \(12\)/i });
      expect(mappingsTab).toBeInTheDocument();
      await user.click(mappingsTab);

      expect(
        screen.getByRole('heading', { name: 'Outcome-to-Practice Mapping' })
      ).toBeInTheDocument();
      expect(screen.getByText('12 mappings shown')).toBeInTheDocument();

      // Verify activity filter narrows accurately
      await user.selectOptions(
        screen.getByLabelText(/Filter by activity:/i),
        'act_fear_of_failure_quiz'
      );
      expect(screen.getByText('4 mappings shown')).toBeInTheDocument();
      expect(screen.getByText('Asking a question in class')).toBeInTheDocument();
    });

    it('connects The Exam Hall Moment choices to exact mapped practices via Your Next Step', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      const cases = [
        {
          choice: 'Rush through the question.',
          outcomeLabel: 'Responding under exam pressure',
          practiceName: 'Brief Grounding and Breathing',
          duration: 'About 2–3 minutes',
        },
        {
          choice: 'Pause, take a comfortable breath and think.',
          outcomeLabel: 'Pausing before answering',
          practiceName: 'Brief Grounding and Breathing',
          duration: 'About 2–3 minutes',
        },
        {
          choice: 'Move to another question and return later.',
          outcomeLabel: 'Strategic pacing during exams',
          practiceName: 'Three-Line Reflection Journal',
          duration: 'About 3–5 minutes',
        },
      ];

      for (const testCase of cases) {
        const { unmount } = render(<App initialPath="/activities" />);
        const card = screen
          .getByRole('heading', { name: 'The Exam Hall Moment' })
          .closest('article') as HTMLElement;

        await user.click(
          within(card).getByRole('button', { name: /Open choices & reflection/i })
        );
        await user.click(
          within(card).getByRole('button', { name: testCase.choice })
        );
        await user.type(
          within(card).getByLabelText(/Optional reflection note/i),
          'Helpful pause during exams.'
        );
        await user.click(
          within(card).getByRole('button', { name: /See Recommended Practice/i })
        );

        expect(
          screen.getByRole('heading', { name: 'Your Next Step' })
        ).toBeInTheDocument();
        expect(screen.getByText(testCase.outcomeLabel)).toBeInTheDocument();
        expect(
          screen.getByRole('heading', { name: testCase.practiceName })
        ).toBeInTheDocument();
        expect(screen.getByText(testCase.duration)).toBeInTheDocument();
        expect(
          screen.getByText('Helpful pause during exams.')
        ).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Try This Practice/i }));
        const focusedCard = document.querySelector(
          '[data-focused-practice="true"]'
        ) as HTMLElement;
        expect(focusedCard).not.toBeNull();
        expect(
          within(focusedCard).getByRole('heading', { name: testCase.practiceName })
        ).toBeInTheDocument();
        expect(
          within(focusedCard).getByText(/Carried forward from The Exam Hall Moment/i)
        ).toBeInTheDocument();

        // Confirm Explore other practices shows all 3 practices
        await user.click(
          screen.getByRole('button', { name: /Explore other practices/i })
        );
        expect(document.querySelectorAll('article').length).toBe(3);
        unmount();
      }
    });

    it('connects The 10-Minute Focus Experiment choices to exact mapped practices', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      const cases = [
        {
          choice: 'Condition A felt easier to stay engaged with',
          outcomeLabel: 'Engaging with simulated notifications enabled',
          practiceName: 'Two-Minute Phone-Use Check-in',
        },
        {
          choice: 'Condition B felt easier to stay engaged with',
          outcomeLabel: 'Engaging with simulated notifications silenced',
          practiceName: 'Three-Line Reflection Journal',
        },
      ];

      for (const testCase of cases) {
        const { unmount } = render(<App initialPath="/activities" />);
        const card = screen
          .getByRole('heading', { name: 'The 10-Minute Focus Experiment' })
          .closest('article') as HTMLElement;

        await user.click(
          within(card).getByRole('button', { name: /Open choices & reflection/i })
        );
        await user.click(
          within(card).getByRole('button', { name: testCase.choice })
        );
        await user.click(
          within(card).getByRole('button', { name: /See Recommended Practice/i })
        );

        expect(
          screen.getByRole('heading', { name: 'Your Next Step' })
        ).toBeInTheDocument();
        expect(screen.getByText(testCase.outcomeLabel)).toBeInTheDocument();
        expect(
          screen.getByRole('heading', { name: testCase.practiceName })
        ).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Try This Practice/i }));
        const focusedCard = document.querySelector(
          '[data-focused-practice="true"]'
        ) as HTMLElement;
        expect(
          within(focusedCard).getByRole('heading', { name: testCase.practiceName })
        ).toBeInTheDocument();
        unmount();
      }
    });

    it('connects all 4 Understanding Fear of Failure quiz scenarios to exact mapped practices', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      const quizCases = [
        {
          optionText: 'Underline the exact part that feels unclear and start there.',
          outcomeLabel: 'Facing an unfamiliar assignment',
          practiceName: 'Three-Line Reflection Journal',
        },
        {
          optionText: 'Look closely at what caused the slip and note it for next time.',
          outcomeLabel: 'Responding after a mistake',
          practiceName: 'Three-Line Reflection Journal',
        },
        {
          optionText: 'Jot the question down to ask a classmate or instructor after class.',
          outcomeLabel: 'Asking a question in class',
          practiceName: 'Brief Grounding and Breathing',
        },
        {
          optionText: 'Take a pause, then pick one or two points to revise first.',
          outcomeLabel: 'Receiving feedback for improvement',
          practiceName: 'Three-Line Reflection Journal',
        },
      ];

      for (const testCase of quizCases) {
        const { unmount } = render(<App initialPath="/activities" />);
        await user.click(
          screen.getByRole('button', { name: testCase.optionText })
        );
        await user.click(
          screen.getByRole('button', { name: /See Recommended Practice/i })
        );

        expect(
          screen.getByRole('heading', { name: 'Your Next Step' })
        ).toBeInTheDocument();
        expect(screen.getByText(testCase.outcomeLabel)).toBeInTheDocument();
        expect(
          screen.getByRole('heading', { name: testCase.practiceName })
        ).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Try This Practice/i }));
        const focusedCard = document.querySelector(
          '[data-focused-practice="true"]'
        ) as HTMLElement;
        expect(
          within(focusedCard).getByRole('heading', { name: testCase.practiceName })
        ).toBeInTheDocument();
        unmount();
      }
    });

    it('supports Admin mapping validation, edit, persistence, delete, and graceful participant fallback', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.HTMLElement.prototype.scrollIntoView = vi.fn();
      await authenticateTestAdmin();

      const adminMount = render(<App initialPath="/admin" />);
      await user.click(screen.getByRole('tab', { name: /Mappings \(12\)/i }));

      // 1. Reject duplicate mapping and missing explanation
      await user.click(screen.getByRole('button', { name: /Add Mapping/i }));
      await user.click(screen.getByRole('button', { name: /Save Mapping/i }));
      expect(
        screen.getByText(/Please provide a short recommendation explanation\./i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/A mapping already exists for this activity outcome/i)
      ).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /^Cancel$/i }));

      // 2. Edit Option B mapping to Three-Line Reflection Journal
      await user.click(
        screen.getByRole('button', {
          name: /Edit mapping for Protecting study attention/i,
        })
      );
      await user.selectOptions(
        screen.getByLabelText(/Recommended practice/i),
        'prac_three_line_journal'
      );
      const explanationBox = screen.getByLabelText(/Why this practice\?/i);
      await user.clear(explanationBox);
      await user.type(
        explanationBox,
        'Writing a quick note captures what helped you stay focused.'
      );
      await user.click(screen.getByRole('button', { name: /Update Mapping/i }));
      expect(
        screen.getByText(/Updated outcome-to-practice mapping\./i)
      ).toBeInTheDocument();
      expect(window.localStorage.getItem(OUTCOME_MAPPINGS_STORAGE_KEY)).toContain(
        'Writing a quick note captures what helped you stay focused.'
      );

      // 3. Unmount and verify participant immediately gets updated mapping
      adminMount.unmount();
      const participantMount = render(<App initialPath="/activities" />);
      const pauseCard = screen
        .getByRole('heading', { name: 'Pause Before You Scroll' })
        .closest('article') as HTMLElement;
      await user.click(
        within(pauseCard).getByRole('button', { name: /Start Activity/i })
      );
      await user.click(
        screen.getByRole('button', { name: /Option B – Silence the notification/i })
      );
      await user.click(screen.getByRole('button', { name: /^Continue$/i }));
      await user.click(screen.getByRole('button', { name: /Skip reflection/i }));

      expect(
        screen.getByRole('heading', { name: 'Three-Line Reflection Journal' })
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          'Writing a quick note captures what helped you stay focused.'
        )
      ).toBeInTheDocument();
      participantMount.unmount();

      // 4. Delete mapping in Admin and verify graceful missing-mapping fallback
      const adminDeleteMount = render(<App initialPath="/admin" />);
      await user.click(screen.getByRole('tab', { name: /Mappings \(12\)/i }));
      await user.click(
        screen.getByRole('button', {
          name: /Delete mapping for Protecting study attention/i,
        })
      );
      await user.click(screen.getByRole('button', { name: /Confirm delete/i }));
      expect(screen.getByText('11 mappings shown')).toBeInTheDocument();
      adminDeleteMount.unmount();

      // Participant sees graceful fallback message with Explore Other Practices
      render(<App initialPath="/activities" />);
      expect(
        screen.getByText(/Practice recommendation unavailable/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          /No practice recommendation has been mapped for this outcome yet\./i
        )
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Try This Practice/i })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /Explore Other Practices/i })
      ).toBeInTheDocument();

      // Ensure test helper constant is acknowledged
      expect(OUTCOME_MAPPINGS_SEEDED_KEY).toBeTruthy();
    });

    it('gracefully handles a mapping referencing a nonexistent practice', () => {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.localStorage.setItem(OUTCOME_MAPPINGS_SEEDED_KEY, '1');
      window.localStorage.setItem(
        OUTCOME_MAPPINGS_STORAGE_KEY,
        JSON.stringify([
          {
            id: 'map_broken',
            activityId: 'act_pause_before_scroll',
            activityName: 'Pause Before You Scroll',
            outcomeId: 'A',
            outcomeLabel: 'Notification-led attention shift',
            recommendedPracticeId: 'prac_deleted_999',
            recommendedPracticeName: 'Deleted Practice',
            explanation: 'Broken link test.',
          },
        ])
      );
      window.sessionStorage.setItem(
        'inspireminds_pause_scroll_state_v1',
        JSON.stringify({
          active: true,
          step: 'practice',
          selectedOptionId: 'A',
          reflectionInfluence: '',
          reflectionAdjustment: '',
          skippedReflection: true,
        })
      );

      render(<App initialPath="/activities" />);
      expect(
        screen.getByText(/Practice recommendation unavailable/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/currently unavailable or unpublished/i)
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Try This Practice/i })
      ).not.toBeInTheDocument();
    });
  });

  describe('Task 4 (TS2170 & TS2171) – Practice Instructions, Repeatable Logging & Two Example Journeys', () => {
    it('shows exact Task 4 purpose, 5 steps, follow-up question, and full controls for all 3 practices', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/practices" />);

      const expectedPractices = [
        {
          name: 'Brief Grounding and Breathing',
          purpose: 'Help participants pause and notice their present surroundings.',
          step1: 'Sit comfortably or remain in a relaxed position.',
          step5: 'Return your attention to the activity whenever you feel ready.',
          followUp: 'What did you notice during this short pause?',
          finishLabel: /Finish whenever you wish/i,
        },
        {
          name: 'Three-Line Reflection Journal',
          purpose: 'Help participants reflect on thoughts, choices and daily experiences.',
          step1: 'Open the reflection activity.',
          step5: 'Finish whenever you are ready.',
          followUp: 'What is one thing you would like to remember?',
          finishLabel: /^Finish$/i,
        },
        {
          name: 'Two-Minute Phone-Use Check-in',
          purpose: 'Help participants notice their phone-use habits and attention.',
          step1: 'Pause and notice your current phone-use situation.',
          step5: 'Finish the check-in whenever you are ready.',
          followUp: 'What might help you use your phone more intentionally?',
          finishLabel: /^Finish$/i,
        },
      ];

      for (const spec of expectedPractices) {
        const card = screen
          .getByRole('heading', { name: spec.name })
          .closest('article') as HTMLElement;
        expect(card).not.toBeNull();
        expect(within(card).getByText(spec.purpose)).toBeInTheDocument();
        expect(within(card).getByText(spec.step1)).toBeInTheDocument();
        expect(within(card).getByText(spec.step5)).toBeInTheDocument();

        // Start -> Step 1 (Previous disabled) -> Next -> Step 2 -> Previous -> Step 1 -> Stop -> Start -> Skip
        await user.click(within(card).getByRole('button', { name: /^Start$/i }));
        expect(within(card).getByText('Step 1 of 5')).toBeInTheDocument();
        expect(within(card).getByRole('button', { name: /^Previous$/i })).toBeDisabled();

        await user.click(within(card).getByRole('button', { name: /^Next$/i }));
        expect(within(card).getByText('Step 2 of 5')).toBeInTheDocument();
        expect(within(card).getByRole('button', { name: /^Previous$/i })).toBeEnabled();

        await user.click(within(card).getByRole('button', { name: /^Previous$/i }));
        expect(within(card).getByText('Step 1 of 5')).toBeInTheDocument();

        // Stop resets cleanly with supportive message
        await user.click(within(card).getByRole('button', { name: /^Stop$/i }));
        expect(within(card).getByText(/You stopped this practice/i)).toBeInTheDocument();

        // Start again and finish -> optional follow-up + Log This Practice shown
        await user.click(within(card).getByRole('button', { name: /^Start$/i }));
        await user.click(within(card).getByRole('button', { name: spec.finishLabel }));
        expect(
          within(card).getByLabelText(new RegExp(spec.followUp.replace(/[?]/g, '\\?'), 'i'))
        ).toBeInTheDocument();
        expect(
          within(card).getByRole('button', { name: /Log This Practice/i })
        ).toBeInTheDocument();

        // Close back to idle and verify Skip also reaches optional log view
        await user.click(within(card).getByRole('button', { name: /^Close$/i }));
        await user.click(within(card).getByRole('button', { name: /^Skip$/i }));
        expect(within(card).getByText(/Practice skipped/i)).toBeInTheDocument();
        expect(
          within(card).getByRole('button', { name: /Log This Practice/i })
        ).toBeInTheDocument();
      }
    });

    it('upgrades legacy v1 default practices to v2 without altering custom practices', () => {
      window.localStorage.setItem(CONTENT_SEEDED_KEY, '1');
      window.localStorage.setItem(
        PRACTICES_STORAGE_KEY,
        JSON.stringify([
          {
            id: 'prac_grounding_breathing',
            recordType: 'practice',
            name: 'Brief Grounding and Breathing',
            description: 'Legacy grounding.',
            practiceMode: 'grounding',
            steps: ['Old step 1', 'Old step 2'],
            whenToUse: 'Legacy time',
            completionPrompt: 'Old prompt',
            reflectionPrompts: [],
            outcomeTags: ['grounding'],
            publishStatus: 'Published',
          },
          {
            id: 'prac_custom_admin',
            recordType: 'practice',
            name: 'My Custom Practice',
            description: 'Custom description.',
            practiceMode: 'custom',
            steps: ['Custom step 1'],
            whenToUse: 'Anytime',
            completionPrompt: 'Custom prompt',
            reflectionPrompts: [],
            outcomeTags: ['custom'],
            publishStatus: 'Published',
          },
        ])
      );

      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/practices" />);

      expect(
        screen.getByText('Help participants pause and notice their present surroundings.')
      ).toBeInTheDocument();
      expect(
        screen.getByText('Sit comfortably or remain in a relaxed position.')
      ).toBeInTheDocument();
      expect(screen.getByText('My Custom Practice')).toBeInTheDocument();
      expect(screen.getByText('Custom step 1')).toBeInTheDocument();
    });

    it('supports repeatable practice logging with unique IDs, newest-first history, persistence across refresh, and inline delete', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      const firstMount = render(<App initialPath="/practices" />);

      const groundingCard = screen
        .getByRole('heading', { name: 'Brief Grounding and Breathing' })
        .closest('article') as HTMLElement;

      // 1st log of Brief Grounding and Breathing
      await user.click(within(groundingCard).getByRole('button', { name: /^Start$/i }));
      await user.click(
        within(groundingCard).getByRole('button', { name: /Finish whenever you wish/i })
      );
      await user.type(
        within(groundingCard).getByLabelText(/What did you notice during this short pause\?/i),
        'First calm pause before reading.'
      );
      await user.click(
        within(groundingCard).getByRole('button', { name: /Log This Practice/i })
      );
      expect(within(groundingCard).getByText('Logged 1 time')).toBeInTheDocument();

      // 2nd log of the SAME practice (must append, never overwrite)
      await user.click(within(groundingCard).getByRole('button', { name: /Practice Again/i }));
      await user.click(
        within(groundingCard).getByRole('button', { name: /Finish whenever you wish/i })
      );
      await user.type(
        within(groundingCard).getByLabelText(/What did you notice during this short pause\?/i),
        'Second calm pause after revision.'
      );
      await user.click(
        within(groundingCard).getByRole('button', { name: /Log This Practice/i })
      );
      expect(within(groundingCard).getByText('Logged 2 times')).toBeInTheDocument();

      // 3rd log: different practice (Two-Minute Phone-Use Check-in via Skip)
      const phoneCard = screen
        .getByRole('heading', { name: 'Two-Minute Phone-Use Check-in' })
        .closest('article') as HTMLElement;
      await user.click(within(phoneCard).getByRole('button', { name: /^Skip$/i }));
      await user.click(
        within(phoneCard).getByRole('button', { name: /Log This Practice/i })
      );

      // Verify 3 distinct unique IDs stored in localStorage
      const storedRaw = window.localStorage.getItem(PRACTICE_LOGS_STORAGE_KEY);
      expect(storedRaw).not.toBeNull();
      const storedLogs = JSON.parse(storedRaw as string);
      expect(storedLogs).toHaveLength(3);
      const uniqueIds = new Set(storedLogs.map((entry: { id: string }) => entry.id));
      expect(uniqueIds.size).toBe(3);

      // Navigate to Progress -> Practice History
      await user.click(
        within(phoneCard).getByRole('button', { name: /View Practice History/i })
      );
      expect(screen.getByRole('heading', { name: 'Progress' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Practice History' })).toBeInTheDocument();
      expect(screen.getByText('3 entries')).toBeInTheDocument();
      expect(screen.getByText('First calm pause before reading.')).toBeInTheDocument();
      expect(screen.getByText('Second calm pause after revision.')).toBeInTheDocument();
      expect(screen.getByText('Skipped steps')).toBeInTheDocument();

      // Navigate away to Home and back to Progress
      await user.click(screen.getByRole('button', { name: 'Home' }));
      await user.click(screen.getByRole('button', { name: 'Progress' }));
      expect(screen.getByText('3 entries')).toBeInTheDocument();

      // Simulate browser refresh by unmounting and remounting
      firstMount.unmount();
      render(<App initialPath="/progress" />);
      expect(screen.getByText('3 entries')).toBeInTheDocument();
      expect(screen.getByText('First calm pause before reading.')).toBeInTheDocument();
      expect(screen.getByText('Second calm pause after revision.')).toBeInTheDocument();

      // Delete one entry using inline alertdialog confirmation
      const listItems = screen.getAllByRole('listitem');
      expect(listItems).toHaveLength(3);
      await user.click(within(listItems[0]).getByRole('button', { name: /Remove/i }));
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /Confirm remove/i }));
      expect(screen.getByText('2 entries')).toBeInTheDocument();
    });

    it('completes Journey 1 (Phone Usage & Study Focus) end-to-end into Practice History', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      // Option B preserves TS2168 primary mapping AND surfaces Two-Minute Phone-Use Check-in as related
      const optBMount = render(<App initialPath="/activities" />);
      const pauseCardB = screen
        .getByRole('heading', { name: 'Pause Before You Scroll' })
        .closest('article') as HTMLElement;
      expect(
        within(pauseCardB).getByText('Journey 1: Phone Usage & Study Focus')
      ).toBeInTheDocument();
      await user.click(within(pauseCardB).getByRole('button', { name: /Start Activity/i }));
      expect(screen.getByText('Journey 1: Phone Usage & Study Focus')).toBeInTheDocument();
      await user.click(
        screen.getByRole('button', { name: /Option B – Silence the notification/i })
      );
      await user.click(screen.getByRole('button', { name: /^Continue$/i }));
      await user.click(screen.getByRole('button', { name: /Skip reflection/i }));
      expect(
        screen.getByRole('heading', { name: 'Brief Grounding and Breathing' })
      ).toBeInTheDocument();
      expect(screen.getByText(/Related phone-use practice/i)).toBeInTheDocument();
      await user.click(
        screen.getByRole('button', { name: /Open Two-Minute Phone-Use Check-in/i })
      );
      const relatedPhoneCard = document.querySelector(
        '[data-focused-practice="true"]'
      ) as HTMLElement;
      expect(
        within(relatedPhoneCard).getByRole('heading', {
          name: 'Two-Minute Phone-Use Check-in',
        })
      ).toBeInTheDocument();

      // Complete full guided flow -> Log This Practice -> View Practice History
      await user.click(within(relatedPhoneCard).getByRole('button', { name: /^Start$/i }));
      await user.click(within(relatedPhoneCard).getByRole('button', { name: /^Next$/i }));
      await user.click(within(relatedPhoneCard).getByRole('button', { name: /^Finish$/i }));
      await user.type(
        within(relatedPhoneCard).getByLabelText(
          /What might help you use your phone more intentionally\?/i
        ),
        'Leave my phone on silent during revision.'
      );
      await user.click(
        within(relatedPhoneCard).getByRole('button', { name: /Log This Practice/i })
      );
      await user.click(
        within(relatedPhoneCard).getByRole('button', { name: /View Practice History/i })
      );

      expect(screen.getByRole('heading', { name: 'Practice History' })).toBeInTheDocument();
      expect(screen.getByText('Two-Minute Phone-Use Check-in')).toBeInTheDocument();
      expect(
        screen.getByText('Leave my phone on silent during revision.')
      ).toBeInTheDocument();
      optBMount.unmount();
    });

    it('completes Journey 2 (Exam Anxiety & Confidence) end-to-end with tailored outcome, related practice, and Practice History', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      render(<App initialPath="/activities" />);
      const examCard = screen
        .getByRole('heading', { name: 'The Exam Hall Moment' })
        .closest('article') as HTMLElement;
      expect(
        within(examCard).getByText('Journey 2: Exam Anxiety & Confidence')
      ).toBeInTheDocument();

      await user.click(
        within(examCard).getByRole('button', { name: /Open choices & reflection/i })
      );
      await user.click(
        within(examCard).getByRole('button', {
          name: 'Pause, take a comfortable breath and think.',
        })
      );

      // Immediate supportive non-judgmental outcome & tailored reflection question
      expect(
        within(examCard).getByText(
          /Taking a brief, comfortable pause gives your attention a moment to settle/i
        )
      ).toBeInTheDocument();
      expect(
        within(examCard).getByText(
          /Take a moment to reflect:\s*Which gentle grounding cue could you use if you face a moment like Ananya’s\?/i
        )
      ).toBeInTheDocument();

      await user.click(
        within(examCard).getByRole('button', { name: /See Recommended Practice/i })
      );
      expect(screen.getByRole('heading', { name: 'Your Next Step' })).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { name: 'Brief Grounding and Breathing' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', {
          name: /Open Three-Line Reflection Journal/i,
        })
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Try This Practice/i }));
      const focusedCard = document.querySelector(
        '[data-focused-practice="true"]'
      ) as HTMLElement;
      await user.click(within(focusedCard).getByRole('button', { name: /^Start$/i }));
      await user.click(
        within(focusedCard).getByRole('button', { name: /Finish whenever you wish/i })
      );
      await user.type(
        within(focusedCard).getByLabelText(/What did you notice during this short pause\?/i),
        'My shoulders relaxed before starting question 3.'
      );
      await user.click(
        within(focusedCard).getByRole('button', { name: /Log This Practice/i })
      );
      await user.click(
        within(focusedCard).getByRole('button', { name: /View Practice History/i })
      );

      expect(screen.getByRole('heading', { name: 'Practice History' })).toBeInTheDocument();
      expect(screen.getByText('Brief Grounding and Breathing')).toBeInTheDocument();
      expect(
        screen.getByText('My shoulders relaxed before starting question 3.')
      ).toBeInTheDocument();
    });

    it('shows choice-specific outcomes, Two-Minute Phone-Use Check-in card, Try This Practice, and Maybe Later inline on Pause Before You Scroll', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      render(<App initialPath="/activities" />);
      const pauseCard = screen
        .getByRole('heading', { name: 'Pause Before You Scroll' })
        .closest('article') as HTMLElement;

      const inlineCases = [
        {
          choice: 'Open the notification immediately.',
          outcome:
            /Your attention moved towards the notification\. Noticing what attracted your attention/i,
        },
        {
          choice: 'Silence the notification and continue studying.',
          outcome:
            /You chose to protect your study time\. A brief check-in can help you notice what supported that decision/i,
        },
        {
          choice: 'Take a planned short break and return.',
          outcome:
            /You chose an intentional break\. Noticing how you planned and returned from it/i,
        },
      ];

      for (const spec of inlineCases) {
        await user.click(within(pauseCard).getByRole('button', { name: spec.choice }));
        expect(within(pauseCard).getByText(spec.outcome)).toBeInTheDocument();
        expect(
          within(pauseCard).getAllByText('Two-Minute Phone-Use Check-in').length
        ).toBeGreaterThanOrEqual(1);
        expect(
          within(pauseCard).getByRole('button', { name: /Try This Practice/i })
        ).toBeInTheDocument();
        expect(
          within(pauseCard).getByRole('button', { name: /Maybe Later/i })
        ).toBeInTheDocument();
      }

      // Maybe Later lets participant continue without being forced
      await user.click(within(pauseCard).getByRole('button', { name: /Maybe Later/i }));
      expect(
        within(pauseCard).getByText(/continue without starting a practice/i)
      ).toBeInTheDocument();

      // Switch choice -> Try This Practice opens Two-Minute Phone-Use Check-in directly
      await user.click(
        within(pauseCard).getByRole('button', {
          name: 'Open the notification immediately.',
        })
      );
      await user.click(
        within(pauseCard).getByRole('button', { name: /Try This Practice/i })
      );
      const focusedCard = document.querySelector(
        '[data-focused-practice="true"]'
      ) as HTMLElement;
      expect(
        within(focusedCard).getByRole('heading', {
          name: 'Two-Minute Phone-Use Check-in',
        })
      ).toBeInTheDocument();
    });

    it('shows inline Outcome, Try This Practice, and Maybe Later for Understanding Fear of Failure mapped scenarios', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      const cases = [
        {
          option: 'Underline the exact part that feels unclear and start there.',
          outcome: 'Facing an unfamiliar assignment',
          practice: 'Three-Line Reflection Journal',
        },
        {
          option: 'Jot the question down to ask a classmate or instructor after class.',
          outcome: 'Asking a question in class',
          practice: 'Brief Grounding and Breathing',
        },
      ];

      for (const spec of cases) {
        const { unmount } = render(<App initialPath="/activities" />);
        const quizCard = screen
          .getByRole('heading', { name: 'Understanding Fear of Failure' })
          .closest('article') as HTMLElement;

        await user.click(within(quizCard).getByRole('button', { name: spec.option }));
        expect(
          within(quizCard).getByText(new RegExp(spec.outcome))
        ).toBeInTheDocument();
        expect(
          within(quizCard).getByRole('button', { name: /Maybe Later/i })
        ).toBeInTheDocument();
        await user.click(
          within(quizCard).getByRole('button', { name: /Try This Practice/i })
        );
        const focusedCard = document.querySelector(
          '[data-focused-practice="true"]'
        ) as HTMLElement;
        expect(
          within(focusedCard).getByRole('heading', { name: spec.practice })
        ).toBeInTheDocument();
        unmount();
      }
    });

    it('provides Save Entry on This Device and Mark Completed Without Saving consistently on all 3 practices including Brief Grounding and Breathing, saving multiple entries separately to Practice History', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      const firstMount = render(<App initialPath="/practices" />);

      const allPracticeNames = [
        'Brief Grounding and Breathing',
        'Three-Line Reflection Journal',
        'Two-Minute Phone-Use Check-in',
      ];

      for (const name of allPracticeNames) {
        const card = screen
          .getByRole('heading', { name })
          .closest('article') as HTMLElement;
        expect(
          within(card).getByRole('button', { name: /Save Entry on This Device/i })
        ).toBeInTheDocument();
        expect(
          within(card).getByRole('button', { name: /Mark Completed Without Saving/i })
        ).toBeInTheDocument();
      }

      // Log Brief Grounding and Breathing TWICE (first with note, second blank optional check-in)
      const groundingCard = screen
        .getByRole('heading', { name: 'Brief Grounding and Breathing' })
        .closest('article') as HTMLElement;

      await user.type(
        within(groundingCard).getByLabelText(/Optional check-in:/i),
        'First grounding pause before studying.'
      );
      await user.click(
        within(groundingCard).getByRole('button', {
          name: /Save Entry on This Device/i,
        })
      );
      expect(within(groundingCard).getByText('Logged 1 time')).toBeInTheDocument();

      await user.click(
        within(groundingCard).getByRole('button', {
          name: /Save Entry on This Device/i,
        })
      );
      expect(within(groundingCard).getByText('Logged 2 times')).toBeInTheDocument();

      // Navigate to Progress and verify BOTH entries appear separately
      await user.click(
        within(groundingCard).getByRole('button', { name: /View Practice History/i })
      );
      expect(screen.getByText('2 entries')).toBeInTheDocument();
      expect(screen.getAllByText('Brief Grounding and Breathing')).toHaveLength(2);
      expect(
        screen.getByText('First grounding pause before studying.')
      ).toBeInTheDocument();

      // Verify persistence across simulated browser refresh
      firstMount.unmount();
      render(<App initialPath="/progress" />);
      expect(screen.getByText('2 entries')).toBeInTheDocument();
      expect(screen.getAllByText('Brief Grounding and Breathing')).toHaveLength(2);
    });
  });

  describe('Priority 1 & 2 – Admin Access Protection & Default Content Editing Verification', () => {
    it('hides Content Admin link from ordinary participants on all participant screens', () => {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      const routes = ['/', '/home', '/activities', '/practices', '/progress', '/profile'];

      for (const route of routes) {
        const { unmount } = render(<App initialPath={route} />);
        expect(screen.queryByRole('button', { name: /Content Admin/i })).not.toBeInTheDocument();
        expect(screen.queryByText(/Content Admin/i)).not.toBeInTheDocument();
        expect(
          screen.getByText(
            'InspireMinds supports self-discovery and reflection and is not therapy or medical advice.'
          )
        ).toBeInTheDocument();
        unmount();
      }
    });

    it('opens the protected Administrator Sign-in screen from the top header Admin link only (no bottom footer link)', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/home" />);

      const adminLinks = screen.getAllByRole('link', { name: /Admin Login/i });
      expect(adminLinks).toHaveLength(1);
      expect(adminLinks[0]).toHaveAttribute('href', '/admin');
      expect(adminLinks[0].closest('header')).not.toBeNull();
      const footer = document.querySelector('footer') as HTMLElement;
      expect(within(footer).queryByRole('link', { name: /Admin Login/i })).not.toBeInTheDocument();

      await user.click(adminLinks[0]);
      expect(
        await screen.findByRole('heading', { name: 'Administrator Sign-in' })
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: 'Content Management' })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Add Activity/i })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: /Admin Login/i })
      ).not.toBeInTheDocument();
    });

    it('blocks unauthenticated access to /admin and blocks direct content mutation helpers', async () => {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/admin" />);

      expect(
        await screen.findByRole('heading', { name: 'Administrator Sign-in' })
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: 'Content Management' })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Add Activity/i })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Add Practice/i })
      ).not.toBeInTheDocument();

      const existingActivities = getActivities();
      const existingPractices = getPractices();
      const existingMappings = getOutcomeMappings();

      expect(() =>
        saveActivity({
          title: 'Unauthorized',
          activityType: 'Game/Challenge',
          description: 'Desc',
          instructions: 'Instr',
        })
      ).toThrow(/Administrator authorization required/i);
      expect(() =>
        updateActivity(existingActivities[0].id, {
          title: 'Hijacked',
          activityType: existingActivities[0].activityType,
          description: existingActivities[0].description,
          instructions: existingActivities[0].instructions,
        })
      ).toThrow(/Administrator authorization required/i);
      expect(() => deleteActivity(existingActivities[0].id)).toThrow(
        /Administrator authorization required/i
      );
      expect(() =>
        savePractice({
          name: 'Unauthorized Practice',
          description: 'Desc',
          steps: ['Step 1'],
        })
      ).toThrow(/Administrator authorization required/i);
      expect(() =>
        updatePractice(existingPractices[0].id, {
          name: 'Hijacked Practice',
          description: existingPractices[0].description,
          steps: existingPractices[0].steps,
        })
      ).toThrow(/Administrator authorization required/i);
      expect(() => deletePractice(existingPractices[0].id)).toThrow(
        /Administrator authorization required/i
      );
      expect(() =>
        saveOutcomeMapping(
          {
            activityId: existingActivities[0].id,
            outcomeId: 'A',
            recommendedPracticeId: existingPractices[0].id,
            explanation: 'Unauthorized',
          },
          existingActivities,
          existingPractices
        )
      ).toThrow(/Administrator authorization required/i);
      expect(() =>
        updateOutcomeMapping(
          existingMappings[0].id,
          {
            activityId: existingMappings[0].activityId,
            outcomeId: existingMappings[0].outcomeId,
            recommendedPracticeId: existingMappings[0].recommendedPracticeId,
            explanation: 'Unauthorized edit',
          },
          existingActivities,
          existingPractices
        )
      ).toThrow(/Administrator authorization required/i);
      expect(() => deleteOutcomeMapping(existingMappings[0].id)).toThrow(
        /Administrator authorization required/i
      );

      // Confirm localStorage content was not altered
      expect(getActivities()[0].title).toBe(existingActivities[0].title);
      expect(getPractices()[0].name).toBe(existingPractices[0].name);
      expect(getOutcomeMappings()[0].explanation).toBe(
        existingMappings[0].explanation
      );
    });

    it('supports first-run admin setup, rejects wrong passcode on sign-in, and re-locks on sign out', async () => {
      const user = userEvent.setup();
      fetchStub = createAdminFetchStub(null);
      vi.stubGlobal('fetch', fetchStub);

      render(<App initialPath="/admin" />);
      expect(
        await screen.findByRole('heading', { name: 'Set Up Administrator Access' })
      ).toBeInTheDocument();

      // Short passcode rejected
      await user.type(screen.getByLabelText(/Create passcode/i), 'short');
      await user.type(screen.getByLabelText(/Confirm passcode/i), 'short');
      await user.click(screen.getByRole('button', { name: /Set Passcode & Open Admin/i }));
      expect(screen.getByRole('alert')).toHaveTextContent(/at least 8 characters/i);

      // Valid setup unlocks Admin
      await user.clear(screen.getByLabelText(/Create passcode/i));
      await user.clear(screen.getByLabelText(/Confirm passcode/i));
      await user.type(screen.getByLabelText(/Create passcode/i), 'MySecureAdmin99');
      await user.type(screen.getByLabelText(/Confirm passcode/i), 'MySecureAdmin99');
      await user.click(screen.getByRole('button', { name: /Set Passcode & Open Admin/i }));

      expect(
        await screen.findByRole('heading', { name: 'Content Management' })
      ).toBeInTheDocument();

      // Sign out re-locks /admin
      await user.click(screen.getByRole('button', { name: /Sign out/i }));
      expect(screen.getByRole('heading', { name: 'Welcome' })).toBeInTheDocument();

      cleanup();
      render(<App initialPath="/admin" />);
      expect(
        await screen.findByRole('heading', { name: 'Administrator Sign-in' })
      ).toBeInTheDocument();

      // Wrong passcode rejected
      await user.type(screen.getByLabelText(/Administrator passcode/i), 'WrongPass123');
      await user.click(screen.getByRole('button', { name: /Sign in to Admin/i }));
      expect(screen.getByRole('alert')).toHaveTextContent(/Incorrect administrator passcode/i);

      // Correct passcode unlocks
      await user.clear(screen.getByLabelText(/Administrator passcode/i));
      await user.type(screen.getByLabelText(/Administrator passcode/i), 'MySecureAdmin99');
      await user.click(screen.getByRole('button', { name: /Sign in to Admin/i }));
      expect(
        await screen.findByRole('heading', { name: 'Content Management' })
      ).toBeInTheDocument();
    });

    it('edits existing default activity and practice, preserves mappings, persists after refresh, and reflects updates on participant pages', async () => {
      const user = userEvent.setup();
      await authenticateTestAdmin();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');

      const adminMount = render(<App initialPath="/admin" />);
      expect(
        await screen.findByRole('heading', { name: 'Content Management' })
      ).toBeInTheDocument();

      // Edit existing activity: The Exam Hall Moment
      await user.click(
        screen.getByRole('button', { name: /Edit The Exam Hall Moment/i })
      );
      const actTitleInput = screen.getByLabelText(/Activity title/i);
      await user.clear(actTitleInput);
      await user.type(actTitleInput, 'The Exam Hall Moment (Updated)');
      const actDescInput = screen.getByLabelText(/Short description/i);
      await user.clear(actDescInput);
      await user.type(actDescInput, 'Updated fictional exam scenario description.');
      await user.click(screen.getByRole('button', { name: /Update Activity/i }));
      expect(screen.getByRole('status')).toHaveTextContent(
        /Updated activity "The Exam Hall Moment \(Updated\)"/i
      );

      // Edit existing practice: Brief Grounding and Breathing
      await user.click(
        screen.getByRole('button', { name: /Edit Brief Grounding and Breathing/i })
      );
      const pracNameInput = screen.getByLabelText(/Practice name/i);
      await user.clear(pracNameInput);
      await user.type(pracNameInput, 'Brief Grounding & Pause');
      await user.click(screen.getByRole('button', { name: /Update Practice/i }));
      expect(screen.getByRole('status')).toHaveTextContent(
        /Updated practice "Brief Grounding & Pause"/i
      );

      // Check mappings tab preserved all 12 mappings with synced names
      await user.click(screen.getByRole('tab', { name: /Mappings \(12\)/i }));
      expect(screen.getByText('12 mappings shown')).toBeInTheDocument();
      expect(
        screen.getAllByText(/The Exam Hall Moment \(Updated\)/i).length
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.getAllByText(/Brief Grounding & Pause/i).length
      ).toBeGreaterThanOrEqual(1);

      // Simulated refresh
      adminMount.unmount();
      const activitiesMount = render(<App initialPath="/activities" />);
      expect(
        screen.getByRole('heading', { name: 'The Exam Hall Moment (Updated)' })
      ).toBeInTheDocument();
      expect(
        screen.getByText('Updated fictional exam scenario description.')
      ).toBeInTheDocument();
      activitiesMount.unmount();

      render(<App initialPath="/practices" />);
      expect(
        screen.getByRole('heading', { name: 'Brief Grounding & Pause' })
      ).toBeInTheDocument();
    });

    it('syncs admin edits to Pause Before You Scroll scenario, choices, and reflection prompts directly into the participant discovery flow, and discards cancelled edits', async () => {
      const user = userEvent.setup();
      await authenticateTestAdmin();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');

      const adminMount = render(<App initialPath="/admin" />);
      expect(
        await screen.findByRole('heading', { name: 'Content Management' })
      ).toBeInTheDocument();

      // 1. Open edit form, type unsaved title, click Cancel -> must NOT save or show success banner
      await user.click(
        screen.getByRole('button', { name: /Edit Pause Before You Scroll/i })
      );
      const titleInput = screen.getByLabelText(/Activity title/i);
      await user.clear(titleInput);
      await user.type(titleInput, 'Unsaved Title Draft');
      await user.click(screen.getByRole('button', { name: /^Cancel$/i }));
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(screen.queryByText('Unsaved Title Draft')).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /Edit Pause Before You Scroll/i })
      ).toBeInTheDocument();

      // 2. Edit scenario, choice 1, and reflection question 1, then Save
      await user.click(
        screen.getByRole('button', { name: /Edit Pause Before You Scroll/i })
      );
      const scenarioInput = screen.getByLabelText(/Scenario \/ Instructions\/content/i);
      await user.clear(scenarioInput);
      await user.type(
        scenarioInput,
        'Updated study scenario: a group alert buzzes during final revision.'
      );
      const choice1Input = screen.getByLabelText('Choice point 1');
      await user.clear(choice1Input);
      await user.type(choice1Input, 'Check the alert right away (edited).');
      const ref1Input = screen.getByLabelText('Reflection question 1');
      await user.clear(ref1Input);
      await user.type(ref1Input, 'What pulled your attention in that moment (edited)?');
      await user.click(screen.getByRole('button', { name: /Update Activity/i }));
      expect(screen.getByRole('status')).toHaveTextContent(
        /Updated activity "Pause Before You Scroll"/i
      );

      adminMount.unmount();

      // 3. Open participant discovery flow and verify updated scenario, choice, and reflection prompt render
      render(<App initialPath="/activities" />);
      const pauseCard = screen
        .getByRole('heading', { name: 'Pause Before You Scroll' })
        .closest('article') as HTMLElement;
      await user.click(
        within(pauseCard).getByRole('button', { name: /Start Activity/i })
      );
      expect(
        screen.getByText(
          'Updated study scenario: a group alert buzzes during final revision.'
        )
      ).toBeInTheDocument();
      expect(
        screen.getByText('Check the alert right away (edited).')
      ).toBeInTheDocument();

      await user.click(
        screen.getByRole('button', { name: /Option A – Open the notification/i })
      );
      await user.click(screen.getByRole('button', { name: /^Continue$/i }));
      expect(
        screen.getByLabelText(
          /1\. What pulled your attention in that moment \(edited\)\?/i
        )
      ).toBeInTheDocument();
    });

    it('records journey name on Practice History entries for both journeys and clearly states device-only storage without cloud sync', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      // Journey A: The Exam Hall Moment -> Brief Grounding and Breathing -> Log -> Progress
      const examMount = render(<App initialPath="/activities" />);
      const examCard = screen
        .getByRole('heading', { name: 'The Exam Hall Moment' })
        .closest('article') as HTMLElement;
      await user.click(
        within(examCard).getByRole('button', { name: /Open choices & reflection/i })
      );
      await user.click(
        within(examCard).getByRole('button', {
          name: 'Pause, take a comfortable breath and think.',
        })
      );
      await user.click(
        within(examCard).getByRole('button', { name: /See Recommended Practice/i })
      );
      await user.click(screen.getByRole('button', { name: /Try This Practice/i }));
      const groundingCard = document.querySelector(
        '[data-focused-practice="true"]'
      ) as HTMLElement;
      await user.click(within(groundingCard).getByRole('button', { name: /^Start$/i }));
      await user.click(
        within(groundingCard).getByRole('button', { name: /Finish whenever you wish/i })
      );
      await user.click(
        within(groundingCard).getByRole('button', { name: /Log This Practice/i })
      );
      expect(
        within(groundingCard).getByText(/Journey: The Exam Hall Moment/i)
      ).toBeInTheDocument();
      examMount.unmount();

      // Journey B: Pause Before You Scroll -> Two-Minute Phone-Use Check-in -> Log -> Progress
      const pauseMount = render(<App initialPath="/activities" />);
      const pauseCard = screen
        .getByRole('heading', { name: 'Pause Before You Scroll' })
        .closest('article') as HTMLElement;
      await user.click(
        within(pauseCard).getByRole('button', { name: /Start Activity/i })
      );
      await user.click(
        screen.getByRole('button', { name: /Option A – Open the notification/i })
      );
      await user.click(screen.getByRole('button', { name: /^Continue$/i }));
      await user.click(screen.getByRole('button', { name: /Skip reflection/i }));
      await user.click(screen.getByRole('button', { name: /Try This Practice/i }));
      const phoneCard = document.querySelector(
        '[data-focused-practice="true"]'
      ) as HTMLElement;
      await user.click(within(phoneCard).getByRole('button', { name: /^Start$/i }));
      await user.click(within(phoneCard).getByRole('button', { name: /^Finish$/i }));
      await user.click(
        within(phoneCard).getByRole('button', { name: /Log This Practice/i })
      );
      expect(
        within(phoneCard).getByText(/Journey: Pause Before You Scroll/i)
      ).toBeInTheDocument();
      await user.click(
        within(phoneCard).getByRole('button', { name: /View Practice History/i })
      );

      expect(screen.getByText('2 entries')).toBeInTheDocument();
      expect(
        screen.getByText(/stored only on this device in your browser and are not synced to the cloud/i)
      ).toBeInTheDocument();
      expect(screen.getByText('Journey: The Exam Hall Moment')).toBeInTheDocument();
      expect(screen.getByText('Journey: Pause Before You Scroll')).toBeInTheDocument();
      pauseMount.unmount();

      // Refresh check
      render(<App initialPath="/progress" />);
      expect(screen.getByText('2 entries')).toBeInTheDocument();
      expect(screen.getByText('Journey: The Exam Hall Moment')).toBeInTheDocument();
      expect(screen.getByText('Journey: Pause Before You Scroll')).toBeInTheDocument();
    });
  });

  describe('Daily Practice Streak on Progress page', () => {
    const daysAgoIso = (daysAgo: number, hour = 10) => {
      const d = new Date();
      d.setHours(hour, 0, 0, 0);
      d.setDate(d.getDate() - daysAgo);
      return d.toISOString();
    };

    it('shows a 0-day streak with an encouraging message when no practices are logged', () => {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/progress" />);

      expect(screen.getByText(/Daily Practice Streak/i)).toBeInTheDocument();
      expect(screen.getByTestId('current-streak-count')).toHaveTextContent('0');
      expect(screen.getByTestId('longest-streak-count')).toHaveTextContent('0 days');
      expect(screen.getByTestId('total-practice-days')).toHaveTextContent('0 days');
      expect(
        screen.getByText(/Logging one small practice today begins your streak/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/No log yet today/i)).toBeInTheDocument();
    });

    it('counts consecutive local calendar days, deduplicates same-day entries, and updates immediately when removing today’s entry', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.localStorage.setItem(
        PRACTICE_LOGS_STORAGE_KEY,
        JSON.stringify([
          {
            id: 'log-today-1',
            practiceId: 'prac-grounding',
            practiceName: 'Brief Grounding and Breathing',
            timestamp: daysAgoIso(0, 9),
            status: 'completed',
          },
          {
            id: 'log-today-2',
            practiceId: 'prac-phone-checkin',
            practiceName: 'Two-Minute Phone-Use Check-in',
            timestamp: daysAgoIso(0, 11),
            status: 'completed',
          },
          {
            id: 'log-yest',
            practiceId: 'prac-grounding',
            practiceName: 'Brief Grounding and Breathing',
            timestamp: daysAgoIso(1, 10),
            status: 'completed',
          },
          {
            id: 'log-2d',
            practiceId: 'prac-journal',
            practiceName: 'Three-Line Reflection Journal',
            timestamp: daysAgoIso(2, 10),
            status: 'completed',
          },
          // Older separate 4-day streak to verify Best > Current
          {
            id: 'log-10d',
            practiceId: 'prac-journal',
            practiceName: 'Three-Line Reflection Journal',
            timestamp: daysAgoIso(10, 10),
            status: 'completed',
          },
          {
            id: 'log-11d',
            practiceId: 'prac-journal',
            practiceName: 'Three-Line Reflection Journal',
            timestamp: daysAgoIso(11, 10),
            status: 'completed',
          },
          {
            id: 'log-12d',
            practiceId: 'prac-journal',
            practiceName: 'Three-Line Reflection Journal',
            timestamp: daysAgoIso(12, 10),
            status: 'completed',
          },
          {
            id: 'log-13d',
            practiceId: 'prac-journal',
            practiceName: 'Three-Line Reflection Journal',
            timestamp: daysAgoIso(13, 10),
            status: 'completed',
          },
        ])
      );

      render(<App initialPath="/progress" />);
      expect(screen.getByTestId('current-streak-count')).toHaveTextContent('3');
      expect(screen.getByTestId('longest-streak-count')).toHaveTextContent('4 days');
      expect(screen.getByTestId('total-practice-days')).toHaveTextContent('7 days');
      expect(screen.getByText(/3 days in a row!/i)).toBeInTheDocument();
      expect(screen.getByText(/Practiced today/i)).toBeInTheDocument();

      // Remove both of today's entries -> streak stays alive at 2 days from yesterday
      for (const id of ['log-today-1', 'log-today-2']) {
        const row = document.querySelector(
          `[data-practice-log-id="${id}"]`
        ) as HTMLElement;
        await user.click(within(row).getByRole('button', { name: /Remove/i }));
        await user.click(
          within(row).getByRole('button', { name: /Confirm remove/i })
        );
      }

      expect(screen.getByTestId('current-streak-count')).toHaveTextContent('2');
      expect(screen.getByTestId('total-practice-days')).toHaveTextContent('6 days');
      expect(
        screen.getByText(/You're on a 2-day streak\. Log a practice today to keep it going/i)
      ).toBeInTheDocument();
    });

    it('resets current streak to 0 after missed days while preserving longest streak', () => {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      window.localStorage.setItem(
        PRACTICE_LOGS_STORAGE_KEY,
        JSON.stringify([
          {
            id: 'log-3d',
            practiceId: 'prac-grounding',
            practiceName: 'Brief Grounding and Breathing',
            timestamp: daysAgoIso(3, 10),
            status: 'completed',
          },
          {
            id: 'log-4d',
            practiceId: 'prac-grounding',
            practiceName: 'Brief Grounding and Breathing',
            timestamp: daysAgoIso(4, 10),
            status: 'completed',
          },
        ])
      );

      render(<App initialPath="/progress" />);
      expect(screen.getByTestId('current-streak-count')).toHaveTextContent('0');
      expect(screen.getByTestId('longest-streak-count')).toHaveTextContent('2 days');
      expect(screen.getByTestId('total-practice-days')).toHaveTextContent('2 days');
      expect(
        screen.getByText(/Ready for a fresh start\? One practice today restarts your streak/i)
      ).toBeInTheDocument();
    });
  });

  describe('Daily Guided Reflection Journal on Progress page', () => {
    it('prevents saving blank entries with a gentle inline validation message', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/progress" />);

      expect(
        screen.getByRole('heading', { name: 'Daily Guided Reflection Journal' })
      ).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /Save Journal Entry/i }));
      expect(screen.getByRole('alert')).toHaveTextContent(
        /Write a short reflection in at least one prompt before saving/i
      );
      expect(screen.queryByText(/Saved Journal Entries/i)).not.toBeInTheDocument();
    });

    it('rotates prompts, saves optional check-in word and reflections, persists across refresh, and supports inline delete', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      const firstMount = render(<App initialPath="/progress" />);

      const initialThemeText = screen.getByText(/Today's theme:/i).textContent;
      await user.click(screen.getByRole('button', { name: /Try another prompt/i }));
      expect(screen.getByText(/Today's theme:/i).textContent).not.toBe(
        initialThemeText
      );

      await user.click(screen.getByRole('button', { name: 'Focused' }));
      const firstPromptBox = document.getElementById(
        'daily-journal-prompt-0'
      ) as HTMLTextAreaElement;
      await user.type(
        firstPromptBox,
        'Paused for two breaths before starting revision.'
      );

      await user.click(screen.getByRole('button', { name: /Save Journal Entry/i }));
      expect(screen.getByRole('status')).toHaveTextContent(
        /Saved to your Daily Journal on this device only/i
      );
      expect(
        screen.getByText('Paused for two breaths before starting revision.')
      ).toBeInTheDocument();
      expect(screen.getByText('Saved Journal Entries (1)')).toBeInTheDocument();

      // Refresh check
      firstMount.unmount();
      render(<App initialPath="/progress" />);
      expect(screen.getByText('Saved Journal Entries (1)')).toBeInTheDocument();
      expect(
        screen.getByText('Paused for two breaths before starting revision.')
      ).toBeInTheDocument();
      const savedCard = document.querySelector(
        '[data-journal-entry-id]'
      ) as HTMLElement;
      expect(within(savedCard).getByText('Focused')).toBeInTheDocument();

      // Inline delete confirmation
      await user.click(within(savedCard).getByRole('button', { name: /Delete/i }));
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();
      await user.click(
        within(savedCard).getByRole('button', { name: /Confirm delete/i })
      );
      expect(screen.queryByText(/Saved Journal Entries/i)).not.toBeInTheDocument();
      expect(
        screen.queryByText('Paused for two breaths before starting revision.')
      ).not.toBeInTheDocument();
    });
  });

  describe('Daily Reminder Notification Scheduler on Profile page', () => {
    it('creates, persists, toggles, previews with in-app banner, and deletes a scheduled reminder', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      const firstMount = render(<App initialPath="/profile" />);

      expect(
        screen.getByRole('heading', { name: 'Daily Reminder Scheduler' })
      ).toBeInTheDocument();

      const timeInput = screen.getByLabelText(/Reminder time/i) as HTMLInputElement;
      await user.clear(timeInput);
      await user.type(timeInput, '19:30');
      await user.type(
        screen.getByLabelText(/Short note/i),
        'Take two breaths before evening study.'
      );
      await user.click(screen.getByRole('button', { name: 'Daily Reflection' }));
      await user.click(screen.getByRole('button', { name: 'Weekdays' }));
      await user.click(screen.getByRole('button', { name: /Save Reminder/i }));

      expect(
        screen.getByText(/Scheduled daily reminder for 7:30 PM \(Weekdays\)/i)
      ).toBeInTheDocument();
      expect(screen.getByText('Scheduled Reminders (1)')).toBeInTheDocument();
      expect(
        screen.getByText('Take two breaths before evening study.')
      ).toBeInTheDocument();

      // Refresh check
      firstMount.unmount();
      render(<App initialPath="/profile" />);
      expect(screen.getByText('Scheduled Reminders (1)')).toBeInTheDocument();
      const row = document.querySelector('[data-reminder-id]') as HTMLElement;
      expect(within(row).getByText('7:30 PM')).toBeInTheDocument();
      expect(within(row).getByText('Weekdays')).toBeInTheDocument();

      // Test alert shows the live in-app banner
      await user.click(within(row).getByRole('button', { name: /Test alert/i }));
      expect(
        screen.getByText(/Reminder preview: Time for a quiet reflection/i)
      ).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /^Dismiss$/i }));
      expect(
        screen.queryByText(/Reminder preview: Time for a quiet reflection/i)
      ).not.toBeInTheDocument();

      // Toggle Off -> Paused
      await user.click(within(row).getByRole('button', { name: /^On$/i }));
      expect(within(row).getByText('Paused')).toBeInTheDocument();

      // Inline delete confirmation
      await user.click(within(row).getByRole('button', { name: /Remove/i }));
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();
      await user.click(
        within(row).getByRole('button', { name: /Confirm remove/i })
      );
      expect(screen.getByText('Scheduled Reminders (0)')).toBeInTheDocument();
    });

    it('matches due reminders by local day/time and deduplicates within the same minute', async () => {
      const { getDueReminders, getLocalMinuteKey } = await import('./reminderStore.js');
      const sampleTime = new Date(2026, 11, 29, 8, 15, 0); // Tuesday, 08:15
      const reminders = [
        { id: 'r1', time: '08:15', days: [2], target: 'both', enabled: true },
        { id: 'r2', time: '08:15', days: [3], target: 'both', enabled: true },
        { id: 'r3', time: '08:15', days: [2], target: 'practice', enabled: false },
      ];

      expect(getDueReminders(sampleTime, reminders, {}).map((r) => r.id)).toEqual(['r1']);
      expect(
        getDueReminders(sampleTime, reminders, {
          r1: getLocalMinuteKey(sampleTime),
        })
      ).toEqual([]);
    });
  });

  describe('Save Failure Honesty & Prototype Safety Disclosures', () => {
    it('shows an error alert instead of a fake success message when localStorage fails during practice saving', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/practices" />);

      const groundingCard = screen
        .getByRole('heading', { name: 'Brief Grounding and Breathing' })
        .closest('article') as HTMLElement;

      const setItemSpy = vi
        .spyOn(Storage.prototype, 'setItem')
        .mockImplementation(() => {
          throw new Error('QuotaExceededError');
        });

      try {
        await user.click(
          within(groundingCard).getByRole('button', {
            name: /Save Entry on This Device/i,
          })
        );
        expect(within(groundingCard).getByRole('alert')).toHaveTextContent(
          /Could not save this practice entry on your device/i
        );
        expect(
          within(groundingCard).queryByText(/Saved locally on this device only/i)
        ).not.toBeInTheDocument();
      } finally {
        setItemSpy.mockRestore();
      }
    });

    it('clearly discloses prototype status, fictional/sample content, and the verbatim non-therapy disclaimer', () => {
      render(<App initialPath="/" />);
      expect(screen.getByText(/This is a demo\./i)).toBeInTheDocument();
      expect(
        screen.getByText(/does not provide professional mental-health treatment/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Scenarios, sample names, and simulated entries are fictional/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          'InspireMinds supports self-discovery and reflection and is not therapy or medical advice.'
        )
      ).toBeInTheDocument();
    });

    it('shows admin-edited reflection question on The Exam Hall Moment choice panel instead of stale hardcoded text', async () => {
      const user = userEvent.setup();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      const { setAdminToken } = await import('./adminAuth.js');
      const { getActivities, updateActivity } = await import('./contentStore.js');

      setAdminToken('test-admin-token', 'setup');
      const exam = getActivities().find((a) => a.id === 'act_exam_hall_moment');
      expect(exam).toBeDefined();
      updateActivity(exam.id, {
        ...exam,
        reflectionQuestions: [
          'What physical cue did you notice first (admin updated)?',
          ...(exam.reflectionQuestions?.slice(1) ?? []),
        ],
      });

      render(<App initialPath="/activities" />);
      const examCard = screen
        .getByRole('heading', { name: 'The Exam Hall Moment' })
        .closest('article') as HTMLElement;
      await user.click(
        within(examCard).getByRole('button', {
          name: /Open choices & reflection/i,
        })
      );
      await user.click(
        within(examCard).getByRole('button', {
          name: 'Pause, take a comfortable breath and think.',
        })
      );
      expect(
        within(examCard).getByText(
          /Take a moment to reflect:\s*What physical cue did you notice first \(admin updated\)\?/i
        )
      ).toBeInTheDocument();
    });
  });
});
