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
} from './contentStore.js';

describe('InspireMinds – Personal Growth Framework', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
    window.scrollTo = vi.fn();
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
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
    expect(screen.getByText(/There is no progress to show yet\./i)).toBeInTheDocument();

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
    it('shows validation errors for empty required Activity and Practice fields and does not save incomplete records', async () => {
      const user = userEvent.setup();
      window.localStorage.setItem(CONTENT_SEEDED_KEY, '1');
      render(<App initialPath="/admin" />);

      expect(screen.getByRole('heading', { name: 'Content Management' })).toBeInTheDocument();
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

      // Navigate away to participant site and return to /admin
      await user.click(screen.getByRole('button', { name: /Participant site/i }));
      expect(screen.getByRole('heading', { name: 'Welcome' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Content Admin/i }));
      expect(screen.getByRole('heading', { name: 'Content Management' })).toBeInTheDocument();
      expect(screen.getByText('Pause Scenario')).toBeInTheDocument();
      expect(screen.getByText('Calm Box Breathing')).toBeInTheDocument();

      // Edit the Activity
      await user.click(screen.getByRole('button', { name: /Edit Pause Scenario/i }));
      const titleInput = screen.getByLabelText(/Activity title/i);
      expect(titleInput).toHaveValue('Pause Scenario');
      await user.clear(titleInput);
      await user.type(titleInput, 'Mindful Pause Scenario');
      await user.click(screen.getByRole('button', { name: /Update Activity/i }));
      expect(screen.getByText('Mindful Pause Scenario')).toBeInTheDocument();

      // Simulate browser refresh by unmounting and remounting from localStorage
      firstMount.unmount();

      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'Asha');
      render(<App initialPath="/admin" />);
      expect(screen.getByText('Mindful Pause Scenario')).toBeInTheDocument();
      expect(screen.getByText('Calm Box Breathing')).toBeInTheDocument();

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
      expect(screen.getByText('Inhale for 4 seconds.')).toBeInTheDocument();
      expect(screen.getByText('Hold gently for 4 seconds.')).toBeInTheDocument();
      expect(screen.getByLabelText('How calm do you feel now?')).toBeInTheDocument();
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
      render(<App initialPath="/admin" />);

      expect(screen.getByText('Pause Before You Scroll')).toBeInTheDocument();
      expect(screen.getByText('The Exam Hall Moment')).toBeInTheDocument();
      expect(screen.getByText('The 10-Minute Focus Experiment')).toBeInTheDocument();
      expect(screen.getByText('Understanding Fear of Failure')).toBeInTheDocument();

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

      // 1. Brief Grounding and Breathing: non-forcing guidance and finish anytime
      expect(screen.getByText('Brief Grounding and Breathing')).toBeInTheDocument();
      expect(
        screen.getByText(/Never force your breathing or hold your breath/i)
      ).toBeInTheDocument();
      await user.click(
        screen.getByRole('button', { name: /Finish whenever you wish/i })
      );
      expect(
        screen.getByText(/You finished at your own pace/i)
      ).toBeInTheDocument();

      // 2. Three-Line Reflection Journal: 3 prompts + optional local save & delete
      expect(screen.getByText('Three-Line Reflection Journal')).toBeInTheDocument();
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

      const saveButtons = screen.getAllByRole('button', {
        name: /Save entry on this device/i,
      });
      await user.click(saveButtons[0]);

      expect(screen.getByText('Finished reading chapter 2.')).toBeInTheDocument();
      expect(window.localStorage.getItem(PRACTICE_ENTRIES_STORAGE_KEY)).toContain(
        'Finished reading chapter 2.'
      );

      // Two-Minute Phone-Use Check-in prompts present
      expect(screen.getByText('Two-Minute Phone-Use Check-in')).toBeInTheDocument();
      expect(
        screen.getByLabelText(/1\. What were you planning to do\?/i)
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

    it('merges missing default sample activities and practices when prior localStorage records exist without seed flag', () => {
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

      render(<App initialPath="/admin" />);

      expect(screen.getByText('Legacy QA Activity')).toBeInTheDocument();
      expect(screen.getByText('Pause Before You Scroll')).toBeInTheDocument();
      expect(screen.getByText('The Exam Hall Moment')).toBeInTheDocument();
      expect(screen.getByText('The 10-Minute Focus Experiment')).toBeInTheDocument();
      expect(screen.getByText('Understanding Fear of Failure')).toBeInTheDocument();
      expect(screen.getByText(/4 quiz scenarios/i)).toBeInTheDocument();
      expect(screen.getByText(/Tags: fear-of-failure, confidence, reflection/i)).toBeInTheDocument();
    });
  });
});
