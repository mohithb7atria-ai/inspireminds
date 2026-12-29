import { useState, type FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  ACTIVITY_TYPES,
  PUBLISH_STATUSES,
  validateActivityInput,
} from '../contentStore.js';

export interface QuizOption {
  label: string;
  explanation: string;
}

export interface QuizItem {
  question: string;
  options: QuizOption[];
  reflectionQuestion: string;
}

export interface ExperimentConfig {
  conditionALabel: string;
  conditionBLabel: string;
  simulatedNotifications: string[];
  disclaimer: string;
}

export interface PracticeRecord {
  id: string;
  recordType: 'practice';
  instructionsVersion?: number;
  name: string;
  purpose?: string;
  description: string;
  practiceMode?: string;
  steps: string[];
  whenToUse: string;
  followUpQuestion?: string;
  completionPrompt: string;
  reflectionPrompts?: string[];
  outcomeTags: string[];
  publishStatus: string;
}

export interface ActivityRecord {
  id: string;
  recordType: 'activity';
  title: string;
  activityType: string;
  isFictionalScenario?: boolean;
  description: string;
  instructions: string;
  choicePoints: string[];
  reflectionQuestions: string[];
  quizItems?: QuizItem[];
  experimentConfig?: ExperimentConfig | null;
  outcomeTags: string[];
  suggestedPracticeId: string | null;
  publishStatus: string;
}

export interface ActivitySavePayload {
  title: string;
  activityType: string;
  isFictionalScenario: boolean;
  description: string;
  instructions: string;
  choicePoints: string[];
  reflectionQuestions: string[];
  quizItems: QuizItem[];
  experimentConfig: ExperimentConfig | null;
  outcomeTags: string;
  suggestedPracticeId: string;
  publishStatus: string;
}

interface AdminActivityFormProps {
  initialRecord?: ActivityRecord | null;
  practices: PracticeRecord[];
  onSave: (payload: ActivitySavePayload) => void;
  onCancel: () => void;
}

function createEmptyQuizItem(): QuizItem {
  return {
    question: '',
    options: [
      { label: '', explanation: '' },
      { label: '', explanation: '' },
    ],
    reflectionQuestion: '',
  };
}

export function AdminActivityForm({
  initialRecord,
  practices,
  onSave,
  onCancel,
}: AdminActivityFormProps) {
  const isEditing = Boolean(initialRecord);

  const [title, setTitle] = useState(initialRecord?.title ?? '');
  const [activityType, setActivityType] = useState(
    initialRecord?.activityType ?? ''
  );
  const [isFictionalScenario, setIsFictionalScenario] = useState(
    Boolean(initialRecord?.isFictionalScenario)
  );
  const [description, setDescription] = useState(
    initialRecord?.description ?? ''
  );
  const [instructions, setInstructions] = useState(
    initialRecord?.instructions ?? ''
  );
  const [choicePoints, setChoicePoints] = useState<string[]>(
    initialRecord?.choicePoints?.length ? initialRecord.choicePoints : ['']
  );
  const [reflectionQuestions, setReflectionQuestions] = useState<string[]>(
    initialRecord?.reflectionQuestions?.length
      ? initialRecord.reflectionQuestions
      : ['']
  );
  const [quizItems, setQuizItems] = useState<QuizItem[]>(
    initialRecord?.quizItems?.length
      ? initialRecord.quizItems
      : [createEmptyQuizItem()]
  );
  const [conditionALabel, setConditionALabel] = useState(
    initialRecord?.experimentConfig?.conditionALabel ??
      'Condition A: Study with simulated notifications enabled'
  );
  const [conditionBLabel, setConditionBLabel] = useState(
    initialRecord?.experimentConfig?.conditionBLabel ??
      'Condition B: Study with simulated notifications disabled'
  );
  const [simulatedNotificationsText, setSimulatedNotificationsText] = useState(
    initialRecord?.experimentConfig?.simulatedNotifications?.join('\n') ??
      'Group chat: "Did anyone finish question 4?"\nSocial feed: "3 friends shared a new reel"'
  );
  const [experimentDisclaimer, setExperimentDisclaimer] = useState(
    initialRecord?.experimentConfig?.disclaimer ??
      'This interactive simulation is for self-reflection only. It does not measure actual concentration or produce scientific results.'
  );
  const [outcomeTags, setOutcomeTags] = useState(
    initialRecord?.outcomeTags?.join(', ') ?? ''
  );
  const [suggestedPracticeId, setSuggestedPracticeId] = useState(
    initialRecord?.suggestedPracticeId ?? ''
  );
  const [publishStatus, setPublishStatus] = useState(
    initialRecord?.publishStatus ?? 'Published'
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChoiceChange = (index: number, value: string) => {
    setChoicePoints((prev) =>
      prev.map((item, idx) => (idx === index ? value : item))
    );
  };

  const handleAddChoice = () => {
    setChoicePoints((prev) => [...prev, '']);
  };

  const handleRemoveChoice = (index: number) => {
    setChoicePoints((prev) =>
      prev.length <= 1 ? [''] : prev.filter((_, idx) => idx !== index)
    );
  };

  const handleQuestionChange = (index: number, value: string) => {
    setReflectionQuestions((prev) =>
      prev.map((item, idx) => (idx === index ? value : item))
    );
  };

  const handleAddQuestion = () => {
    setReflectionQuestions((prev) => [...prev, '']);
  };

  const handleRemoveQuestion = (index: number) => {
    setReflectionQuestions((prev) =>
      prev.length <= 1 ? [''] : prev.filter((_, idx) => idx !== index)
    );
  };

  const handleQuizItemField = (
    qIdx: number,
    field: 'question' | 'reflectionQuestion',
    value: string
  ) => {
    setQuizItems((prev) =>
      prev.map((item, idx) =>
        idx === qIdx ? { ...item, [field]: value } : item
      )
    );
  };

  const handleQuizOptionChange = (
    qIdx: number,
    oIdx: number,
    field: 'label' | 'explanation',
    value: string
  ) => {
    setQuizItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== qIdx) return item;
        return {
          ...item,
          options: item.options.map((opt, optIdx) =>
            optIdx === oIdx ? { ...opt, [field]: value } : opt
          ),
        };
      })
    );
  };

  const handleAddQuizOption = (qIdx: number) => {
    setQuizItems((prev) =>
      prev.map((item, idx) =>
        idx === qIdx
          ? {
              ...item,
              options: [...item.options, { label: '', explanation: '' }],
            }
          : item
      )
    );
  };

  const handleRemoveQuizOption = (qIdx: number, oIdx: number) => {
    setQuizItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== qIdx) return item;
        const nextOpts =
          item.options.length <= 1
            ? [{ label: '', explanation: '' }]
            : item.options.filter((_, optIdx) => optIdx !== oIdx);
        return { ...item, options: nextOpts };
      })
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload: ActivitySavePayload = {
      title,
      activityType,
      isFictionalScenario,
      description,
      instructions,
      choicePoints,
      reflectionQuestions,
      quizItems: activityType === 'Quiz' ? quizItems : [],
      experimentConfig:
        activityType === 'Experiment/Simulation'
          ? {
              conditionALabel,
              conditionBLabel,
              simulatedNotifications: simulatedNotificationsText
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
              disclaimer: experimentDisclaimer,
            }
          : null,
      outcomeTags,
      suggestedPracticeId,
      publishStatus,
    };

    const validation = validateActivityInput(
      payload as unknown as Record<string, unknown>
    );
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    onSave(payload);
  };

  return (
    <div className="rounded-[26px] border border-white/85 bg-white/86 p-4 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-wide text-[#1f6a41]">
            Activity editor
          </p>
          <h2 className="font-display mt-0.5 text-2xl font-bold text-[#0b4b2c]">
            {isEditing ? 'Edit Activity' : 'Add Activity'}
          </h2>
          <p className="mt-1 text-xs font-medium text-[#28533b]">
            Saved changes update the participant Activities page on this device. Clicking Cancel discards unsaved edits.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close activity form"
          className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-emerald-950/12 bg-white/85 text-[#0e4b2c] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        {/* Activity title */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="activity-title"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Activity title <span className="text-[#8f2d22]">*</span>
          </label>
          <input
            id="activity-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Values Compass"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'activity-title-error' : undefined}
            className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
          />
          {errors.title ? (
            <p
              id="activity-title-error"
              role="alert"
              className="text-xs font-semibold text-[#8f2d22]"
            >
              {errors.title}
            </p>
          ) : null}
        </div>

        {/* Activity type */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="activity-type"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Activity type <span className="text-[#8f2d22]">*</span>
          </label>
          <select
            id="activity-type"
            value={activityType}
            onChange={(e) => setActivityType(e.target.value)}
            aria-invalid={Boolean(errors.activityType)}
            aria-describedby={
              errors.activityType ? 'activity-type-error' : undefined
            }
            className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
          >
            <option value="">Select activity type...</option>
            {ACTIVITY_TYPES.map((typeOption) => (
              <option key={typeOption} value={typeOption}>
                {typeOption}
              </option>
            ))}
          </select>
          {errors.activityType ? (
            <p
              id="activity-type-error"
              role="alert"
              className="text-xs font-semibold text-[#8f2d22]"
            >
              {errors.activityType}
            </p>
          ) : null}
        </div>

        {activityType === 'Story/Scenario' ? (
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-emerald-950/10 bg-[#f6fbf6]/90 px-3.5 py-2 text-sm font-semibold text-[#0e4b2b]">
            <input
              type="checkbox"
              checked={isFictionalScenario}
              onChange={(e) => setIsFictionalScenario(e.target.checked)}
              className="h-4 w-4 accent-[#155231]"
            />
            <span>Label as fictional scenario</span>
          </label>
        ) : null}

        {/* Short description */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="activity-description"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Short description <span className="text-[#8f2d22]">*</span>
          </label>
          <textarea
            id="activity-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Summarize what the participant will explore."
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? 'activity-description-error' : undefined
            }
            className="w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
          />
          {errors.description ? (
            <p
              id="activity-description-error"
              role="alert"
              className="text-xs font-semibold text-[#8f2d22]"
            >
              {errors.description}
            </p>
          ) : null}
        </div>

        {/* Instructions/content */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="activity-instructions"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Scenario / Instructions/content <span className="text-[#8f2d22]">*</span>
          </label>
          <textarea
            id="activity-instructions"
            rows={4}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Write the step-by-step scenario, challenge, or instructions."
            aria-invalid={Boolean(errors.instructions)}
            aria-describedby={
              errors.instructions ? 'activity-instructions-error' : undefined
            }
            className="w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
          />
          {errors.instructions ? (
            <p
              id="activity-instructions-error"
              role="alert"
              className="text-xs font-semibold text-[#8f2d22]"
            >
              {errors.instructions}
            </p>
          ) : null}
        </div>

        {/* Experiment Simulation Settings */}
        {activityType === 'Experiment/Simulation' ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-emerald-950/10 bg-[#f6fbf6]/90 p-3.5 sm:p-4">
            <span className="text-sm font-bold text-[#0e4b2b]">
              Experiment simulation conditions
            </span>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="exp-cond-a"
                className="text-xs font-bold text-[#1c462e]"
              >
                Condition A label
              </label>
              <input
                id="exp-cond-a"
                type="text"
                value={conditionALabel}
                onChange={(e) => setConditionALabel(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-[#0e4b2b]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="exp-cond-b"
                className="text-xs font-bold text-[#1c462e]"
              >
                Condition B label
              </label>
              <input
                id="exp-cond-b"
                type="text"
                value={conditionBLabel}
                onChange={(e) => setConditionBLabel(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-[#0e4b2b]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="exp-notifications"
                className="text-xs font-bold text-[#1c462e]"
              >
                Simulated notification messages (one per line)
              </label>
              <textarea
                id="exp-notifications"
                rows={3}
                value={simulatedNotificationsText}
                onChange={(e) => setSimulatedNotificationsText(e.target.value)}
                className="w-full rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-[#0e4b2b]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="exp-disclaimer"
                className="text-xs font-bold text-[#1c462e]"
              >
                Simulation disclaimer
              </label>
              <input
                id="exp-disclaimer"
                type="text"
                value={experimentDisclaimer}
                onChange={(e) => setExperimentDisclaimer(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-[#0e4b2b]"
              />
            </div>
          </div>
        ) : null}

        {/* Quiz Scenario Questions */}
        {activityType === 'Quiz' ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-emerald-950/10 bg-[#f6fbf6]/90 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#0e4b2b]">
                Scenario quiz questions
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuizItems((prev) => [...prev, createEmptyQuizItem()])
                }
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/30 bg-white px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#125331] transition-colors hover:bg-[#e5f4ea]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add quiz question</span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {quizItems.map((item, qIdx) => (
                <div
                  key={qIdx}
                  className="flex flex-col gap-2.5 rounded-2xl border border-emerald-950/10 bg-white p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1f6a41]">
                      Question {qIdx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuizItems((prev) =>
                          prev.length <= 1
                            ? [createEmptyQuizItem()]
                            : prev.filter((_, idx) => idx !== qIdx)
                        )
                      }
                      aria-label={`Remove quiz question ${qIdx + 1}`}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg border border-[#8f3a2e]/25 px-3 text-xs font-bold text-[#7b2c22] hover:bg-[#fdebe7]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <input
                    type="text"
                    value={item.question}
                    onChange={(e) =>
                      handleQuizItemField(qIdx, 'question', e.target.value)
                    }
                    placeholder="Scenario question prompt"
                    className="min-h-[44px] w-full rounded-xl border border-emerald-900/20 px-3 py-2 text-sm text-[#0e4b2b]"
                  />

                  <div className="flex flex-col gap-2">
                    {item.options.map((opt, oIdx) => (
                      <div
                        key={oIdx}
                        className="flex flex-col gap-1.5 rounded-xl border border-emerald-950/10 bg-[#f9fcf9] p-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={opt.label}
                            onChange={(e) =>
                              handleQuizOptionChange(
                                qIdx,
                                oIdx,
                                'label',
                                e.target.value
                              )
                            }
                            placeholder={`Option ${oIdx + 1}`}
                            className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-emerald-900/20 bg-white px-2.5 py-1.5 text-xs text-[#0e4b2b] sm:text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveQuizOption(qIdx, oIdx)}
                            aria-label={`Remove option ${oIdx + 1}`}
                            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#8f3a2e]/25 bg-white text-[#7b2c22]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={opt.explanation}
                          onChange={(e) =>
                            handleQuizOptionChange(
                              qIdx,
                              oIdx,
                              'explanation',
                              e.target.value
                            )
                          }
                          placeholder="Short, non-judgemental explanation after selecting"
                          className="min-h-[44px] w-full rounded-lg border border-emerald-900/15 bg-white px-2.5 py-1.5 text-xs text-[#1c462e]"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleAddQuizOption(qIdx)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 self-start rounded-full border border-[#1d643d]/25 bg-white px-3.5 py-1.5 text-xs font-bold text-[#125331] hover:bg-[#e5f4ea]"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      <span>Add option</span>
                    </button>
                  </div>

                  <input
                    type="text"
                    value={item.reflectionQuestion}
                    onChange={(e) =>
                      handleQuizItemField(
                        qIdx,
                        'reflectionQuestion',
                        e.target.value
                      )
                    }
                    placeholder="Reflection question shown after answering"
                    className="min-h-[44px] w-full rounded-xl border border-emerald-900/20 px-3 py-2 text-xs text-[#0e4b2b] sm:text-sm"
                  />
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Choice points */}
        <div className="flex flex-col gap-2 rounded-2xl border border-emerald-950/10 bg-[#f6fbf6]/90 p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#0e4b2b]">
              Choice points
            </span>
            <button
              type="button"
              onClick={handleAddChoice}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/30 bg-white px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#125331] transition-colors hover:bg-[#e5f4ea]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add choice point</span>
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {choicePoints.map((choice, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={choice}
                  onChange={(e) => handleChoiceChange(idx, e.target.value)}
                  aria-label={`Choice point ${idx + 1}`}
                  placeholder={`Choice point ${idx + 1}`}
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveChoice(idx)}
                  aria-label={`Remove choice point ${idx + 1}`}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#8f3a2e]/30 bg-white text-[#7b2c22] transition-colors hover:bg-[#fdebe7]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Reflection questions */}
        <div className="flex flex-col gap-2 rounded-2xl border border-emerald-950/10 bg-[#f6fbf6]/90 p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#0e4b2b]">
              Reflection questions
            </span>
            <button
              type="button"
              onClick={handleAddQuestion}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/30 bg-white px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#125331] transition-colors hover:bg-[#e5f4ea]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add reflection question</span>
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {reflectionQuestions.map((question, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => handleQuestionChange(idx, e.target.value)}
                  aria-label={`Reflection question ${idx + 1}`}
                  placeholder={`Reflection question ${idx + 1}`}
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveQuestion(idx)}
                  aria-label={`Remove reflection question ${idx + 1}`}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#8f3a2e]/30 bg-white text-[#7b2c22] transition-colors hover:bg-[#fdebe7]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Outcome tags */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="activity-tags"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Outcome tags
          </label>
          <input
            id="activity-tags"
            type="text"
            value={outcomeTags}
            onChange={(e) => setOutcomeTags(e.target.value)}
            placeholder="Comma-separated, e.g. Focus, Self-awareness"
            className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
          />
        </div>

        {/* Suggested matching practice & Publish status */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="activity-suggested-practice"
              className="text-sm font-bold text-[#0e4b2b]"
            >
              Suggested matching practice
            </label>
            <select
              id="activity-suggested-practice"
              value={suggestedPracticeId}
              onChange={(e) => setSuggestedPracticeId(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
            >
              <option value="">None</option>
              {practices.map((practice) => (
                <option key={practice.id} value={practice.id}>
                  {practice.name}
                </option>
              ))}
            </select>
            {practices.length === 0 ? (
              <p className="text-xs text-[#3b604a]">
                No saved practices yet. Create a practice first to link one.
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="activity-publish-status"
              className="text-sm font-bold text-[#0e4b2b]"
            >
              Publish status
            </label>
            <select
              id="activity-publish-status"
              value={publishStatus}
              onChange={(e) => setPublishStatus(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
            >
              {PUBLISH_STATUSES.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-2 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-full border border-emerald-950/20 bg-white px-6 py-2.5 text-sm font-bold whitespace-nowrap text-[#0e4b2c] transition-colors hover:bg-[#eef7ef]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-7 py-2.5 text-sm font-bold whitespace-nowrap text-white shadow-[0_10px_24px_rgba(14,61,35,0.28)] transition-transform duration-150 hover:-translate-y-0.5"
          >
            {isEditing ? 'Update Activity' : 'Save Activity'}
          </button>
        </div>
      </form>
    </div>
  );
}
