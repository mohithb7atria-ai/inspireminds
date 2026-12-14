export const DEFAULT_PRACTICES = [
  {
    id: 'prac_grounding_breathing',
    recordType: 'practice',
    name: 'Brief Grounding and Breathing',
    description:
      'A gentle, unhurried grounding pause to help you settle into the present moment whenever things feel rushed or overwhelming.',
    practiceMode: 'grounding',
    steps: [
      'Sit comfortably in a way that feels natural to you.',
      'Take three gentle, comfortable breaths at your own pace—without forcing or holding your breath.',
      'Notice the steady feeling of the chair or floor supporting you.',
      'Quietly notice a few things you can see and hear around you.',
      'Finish whenever you wish and return to what you were doing.',
    ],
    whenToUse:
      'During stressful moments, before an exam, or whenever your thoughts feel crowded.',
    completionPrompt:
      'What did you notice around you or in your body after taking a brief pause?',
    reflectionPrompts: [],
    outcomeTags: ['grounding', 'calm', 'self-awareness'],
    publishStatus: 'Published',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'prac_three_line_journal',
    recordType: 'practice',
    name: 'Three-Line Reflection Journal',
    description:
      'A brief three-prompt reflection to notice patterns in your thoughts, feelings, and everyday choices without judgement.',
    practiceMode: 'journal',
    steps: [
      'Take a quiet minute at the end of a study block or day.',
      'Write one short line for each of the three reflection prompts below.',
      'Choose whether you want to save the entry locally on this device or simply reflect silently.',
    ],
    whenToUse:
      'After a challenging assignment, feedback conversation, or at the end of the day.',
    completionPrompt:
      'Save your three-line reflection locally only if you choose (avoid personal details).',
    reflectionPrompts: [
      'What happened today?',
      'What did I notice about my thoughts, feelings or actions?',
      'What is one small thing I could try next time?',
    ],
    outcomeTags: ['reflection', 'self-awareness', 'confidence'],
    publishStatus: 'Published',
    createdAt: '2026-12-01T09:05:00.000Z',
    updatedAt: '2026-12-01T09:05:00.000Z',
  },
  {
    id: 'prac_phone_checkin',
    recordType: 'practice',
    name: 'Two-Minute Phone-Use Check-in',
    description:
      'A quick, practical check-in to notice what pulls your attention away during study and decide one gentle adjustment.',
    practiceMode: 'checkin',
    steps: [
      'Pause briefly after noticing you picked up your phone mid-task.',
      'Note what you originally planned to work on.',
      'Name what distracted you and decide your next small step.',
    ],
    whenToUse:
      'Right after getting pulled into notifications or scrolling during a study session.',
    completionPrompt:
      'Record your quick phone-use check-in below if you would like to keep a local note.',
    reflectionPrompts: [
      'What were you planning to do?',
      'What distracted you?',
      'What did you do next, or what small adjustment could help next time?',
    ],
    outcomeTags: ['phone-use', 'focus', 'habits'],
    publishStatus: 'Published',
    createdAt: '2026-12-01T09:10:00.000Z',
    updatedAt: '2026-12-01T09:10:00.000Z',
  },
];

export const DEFAULT_ACTIVITIES = [
  {
    id: 'act_pause_before_scroll',
    recordType: 'activity',
    title: 'Pause Before You Scroll',
    activityType: 'Game/Challenge',
    isFictionalScenario: false,
    description:
      'An interactive decision challenge exploring how we respond when a phone notification arrives mid-study.',
    instructions:
      'Scenario: A student is studying and receives a phone notification.\n\nChoose how you would respond in that moment, then take a minute to reflect on what shapes your habit.',
    choicePoints: [
      'Open the notification immediately.',
      'Silence the notification and continue studying.',
      'Take a planned short break and return.',
    ],
    reflectionQuestions: [
      'What influenced your decision?',
      'Did the notification interrupt your original plan?',
      'What could help you make a more intentional choice next time?',
    ],
    quizItems: [],
    experimentConfig: null,
    outcomeTags: ['phone-use', 'focus', 'habits'],
    suggestedPracticeId: 'prac_phone_checkin',
    publishStatus: 'Published',
    createdAt: '2026-12-01T09:15:00.000Z',
    updatedAt: '2026-12-01T09:15:00.000Z',
  },
  {
    id: 'act_exam_hall_moment',
    recordType: 'activity',
    title: 'The Exam Hall Moment',
    activityType: 'Story/Scenario',
    isFictionalScenario: true,
    description:
      'A fictional scenario following a college student named Ananya when she encounters a difficult question during an exam.',
    instructions:
      'Fictional Scenario: Ananya is halfway through her semester examination. She turns the page and sees an unexpected, multi-part question that looks unfamiliar. Her heart speeds up as she glances at the clock and hears other students writing.\n\nImagine stepping into Ananya’s shoes. Which response would you choose first?',
    choicePoints: [
      'Rush through the question.',
      'Pause, take a comfortable breath and think.',
      'Move to another question and return later.',
    ],
    reflectionQuestions: [
      'What happens to your clarity when pressure rises in an exam?',
      'How might pausing or switching questions change how you approach the rest of the paper?',
      'Which gentle grounding cue could you use if you face a moment like Ananya’s?',
    ],
    quizItems: [],
    experimentConfig: null,
    outcomeTags: ['exam-anxiety', 'pressure', 'self-awareness'],
    suggestedPracticeId: 'prac_grounding_breathing',
    publishStatus: 'Published',
    createdAt: '2026-12-01T09:20:00.000Z',
    updatedAt: '2026-12-01T09:20:00.000Z',
  },
  {
    id: 'act_focus_experiment',
    recordType: 'activity',
    title: 'The 10-Minute Focus Experiment',
    activityType: 'Experiment/Simulation',
    isFictionalScenario: false,
    description:
      'Compare how two study environments feel—one with simulated notifications enabled and one with notifications silenced.',
    instructions:
      'Try both interactive study conditions below for a short simulated round, notice how each environment feels, and compare your experience using the reflection prompts. Note: This simulation is for personal reflection only and does not measure actual concentration or produce scientific results.',
    choicePoints: [
      'Condition A felt easier to stay engaged with',
      'Condition B felt easier to stay engaged with',
    ],
    reflectionQuestions: [
      'Which condition felt easier to focus on?',
      'What distracted you?',
      'What small change could improve your next study session?',
    ],
    quizItems: [],
    experimentConfig: {
      conditionALabel: 'Condition A: Study with simulated notifications enabled',
      conditionBLabel: 'Condition B: Study with simulated notifications disabled',
      simulatedNotifications: [
        'Group chat: "Did anyone finish question 4?"',
        'Social feed: "3 friends shared a new reel"',
        'App update: "Flash sale ends in 15 mins"',
      ],
      disclaimer:
        'This interactive simulation is for self-reflection only. It does not measure actual concentration or produce scientific results.',
    },
    outcomeTags: ['attention', 'phone-use', 'experiment'],
    suggestedPracticeId: 'prac_phone_checkin',
    publishStatus: 'Published',
    createdAt: '2026-12-01T09:25:00.000Z',
    updatedAt: '2026-12-01T09:25:00.000Z',
  },
  {
    id: 'act_fear_of_failure_quiz',
    recordType: 'activity',
    title: 'Understanding Fear of Failure',
    activityType: 'Quiz',
    isFictionalScenario: false,
    description:
      'A short, non-judgemental scenario quiz exploring common moments around difficult assignments, mistakes, questions, and feedback.',
    instructions:
      'Read each everyday college scenario and choose the response closest to what you might notice in yourself. There are no grades, labels, or diagnoses—each option opens a gentle explanation and reflection prompt.',
    choicePoints: [],
    reflectionQuestions: [
      'What tends to feel hardest for you: starting, making mistakes, asking for help, or hearing feedback?',
      'What would a supportive friend say to you in one of these moments?',
    ],
    quizItems: [
      {
        question:
          'You open a new assignment and realise you do not understand the first two parts right away.',
        options: [
          {
            label: 'Put the tab away for later so you do not feel stuck.',
            explanation:
              'Delaying often protects us from uncomfortable uncertainty in the short term, though breaking the task into one tiny first question can make starting feel lighter.',
          },
          {
            label: 'Worry that everyone else already understands it.',
            explanation:
              'Difficult assignments are meant to stretch your thinking—feeling unsure at the start is a normal part of learning, not a sign of inability.',
          },
          {
            label: 'Underline the exact part that feels unclear and start there.',
            explanation:
              'Naming what is confusing turns a vague wall of difficulty into a specific step you can explore or ask about.',
          },
        ],
        reflectionQuestion:
          'When an assignment looks tough at first glance, what helps you take one small first step?',
      },
      {
        question:
          'You notice a mistake in work you felt confident about submitting.',
        options: [
          {
            label: 'Feel embarrassed and replay the error repeatedly.',
            explanation:
              'Self-criticism often shows up when we care about doing well. Separating one mistake from your overall worth creates space to learn.',
          },
          {
            label: 'Look closely at what caused the slip and note it for next time.',
            explanation:
              'Treating an error as useful information helps build steady competence without needing perfection.',
          },
          {
            label: 'Shrug it off quickly without checking why it happened.',
            explanation:
              'Moving on quickly can ease discomfort, while spending two calm minutes reviewing the slip can prevent repeating it later.',
          },
        ],
        reflectionQuestion:
          'How do you usually speak to yourself right after making a mistake?',
      },
      {
        question:
          'During class, you have a question about an explanation, and the room is quiet.',
        options: [
          {
            label: 'Stay silent because you do not want to sound unprepared.',
            explanation:
              'Many students hold back questions out of worry about how they appear—yet very often several classmates have the exact same question.',
          },
          {
            label: 'Jot the question down to ask a classmate or instructor after class.',
            explanation:
              'Writing it down keeps your curiosity alive while giving you a comfortable way to follow up.',
          },
          {
            label: 'Raise your hand and ask for a quick clarification.',
            explanation:
              'Asking directly is a practical skill that turns confusion into clarity for you and others in the room.',
          },
        ],
        reflectionQuestion:
          'What makes asking a question feel safer or easier for you?',
      },
      {
        question:
          'An instructor returns your draft with several suggestions for improvement.',
        options: [
          {
            label: 'Assume the suggestions mean your work was not good enough.',
            explanation:
              'Detailed feedback can sting at first, even when it is meant to help your ideas grow stronger.',
          },
          {
            label: 'Take a pause, then pick one or two points to revise first.',
            explanation:
              'Giving yourself a brief breather before sorting feedback into small actions makes revisions feel manageable.',
          },
          {
            label: 'Ask a clarifying follow-up about the comment you are unsure about.',
            explanation:
              'Checking what a comment means turns feedback into a collaborative conversation rather than a verdict.',
          },
        ],
        reflectionQuestion:
          'What helps you receive feedback without feeling discouraged?',
      },
    ],
    experimentConfig: null,
    outcomeTags: ['fear-of-failure', 'confidence', 'reflection'],
    suggestedPracticeId: 'prac_three_line_journal',
    publishStatus: 'Published',
    createdAt: '2026-12-01T09:30:00.000Z',
    updatedAt: '2026-12-01T09:30:00.000Z',
  },
];
