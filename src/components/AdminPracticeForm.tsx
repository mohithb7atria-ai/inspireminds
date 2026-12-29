import { useState, type FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  PUBLISH_STATUSES,
  validatePracticeInput,
} from '../contentStore.js';
import type { PracticeRecord } from './AdminActivityForm';

export interface PracticeSavePayload {
  name: string;
  purpose: string;
  description: string;
  practiceMode: string;
  steps: string[];
  whenToUse: string;
  followUpQuestion: string;
  completionPrompt: string;
  reflectionPrompts: string[];
  outcomeTags: string;
  publishStatus: string;
}

interface AdminPracticeFormProps {
  initialRecord?: PracticeRecord | null;
  onSave: (payload: PracticeSavePayload) => void;
  onCancel: () => void;
}

export function AdminPracticeForm({
  initialRecord,
  onSave,
  onCancel,
}: AdminPracticeFormProps) {
  const isEditing = Boolean(initialRecord);

  const [name, setName] = useState(initialRecord?.name ?? '');
  const [purpose, setPurpose] = useState(initialRecord?.purpose ?? '');
  const [description, setDescription] = useState(
    initialRecord?.description ?? ''
  );
  const [practiceMode, setPracticeMode] = useState(
    initialRecord?.practiceMode ?? 'standard'
  );
  const [steps, setSteps] = useState<string[]>(
    initialRecord?.steps?.length ? initialRecord.steps : ['']
  );
  const [whenToUse, setWhenToUse] = useState(initialRecord?.whenToUse ?? '');
  const [followUpQuestion, setFollowUpQuestion] = useState(
    initialRecord?.followUpQuestion ?? initialRecord?.completionPrompt ?? ''
  );
  const [completionPrompt, setCompletionPrompt] = useState(
    initialRecord?.completionPrompt ?? ''
  );
  const [reflectionPrompts, setReflectionPrompts] = useState<string[]>(
    initialRecord?.reflectionPrompts?.length
      ? initialRecord.reflectionPrompts
      : []
  );
  const [outcomeTags, setOutcomeTags] = useState(
    initialRecord?.outcomeTags?.join(', ') ?? ''
  );
  const [publishStatus, setPublishStatus] = useState(
    initialRecord?.publishStatus ?? 'Published'
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleStepChange = (index: number, value: string) => {
    setSteps((prev) =>
      prev.map((item, idx) => (idx === index ? value : item))
    );
  };

  const handleAddStep = () => {
    setSteps((prev) => [...prev, '']);
  };

  const handleRemoveStep = (index: number) => {
    setSteps((prev) =>
      prev.length <= 1 ? [''] : prev.filter((_, idx) => idx !== index)
    );
  };

  const handlePromptChange = (index: number, value: string) => {
    setReflectionPrompts((prev) =>
      prev.map((item, idx) => (idx === index ? value : item))
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload: PracticeSavePayload = {
      name,
      purpose,
      description,
      practiceMode,
      steps,
      whenToUse,
      followUpQuestion,
      completionPrompt,
      reflectionPrompts,
      outcomeTags,
      publishStatus,
    };

    const validation = validatePracticeInput(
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
            Practice editor
          </p>
          <h2 className="font-display mt-0.5 text-2xl font-bold text-[#0b4b2c]">
            {isEditing ? 'Edit Practice' : 'Add Practice'}
          </h2>
          <p className="mt-1 text-xs font-medium text-[#28533b]">
            Saved changes update the participant Practices page on this device. Clicking Cancel discards unsaved edits.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close practice form"
          className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-emerald-950/12 bg-white/85 text-[#0e4b2c] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        {/* Practice name */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="practice-name"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Practice name <span className="text-[#8f2d22]">*</span>
          </label>
          <input
            id="practice-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Two-Minute Breath Reset"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'practice-name-error' : undefined}
            className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
          />
          {errors.name ? (
            <p
              id="practice-name-error"
              role="alert"
              className="text-xs font-semibold text-[#8f2d22]"
            >
              {errors.name}
            </p>
          ) : null}
        </div>

        {/* Purpose */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="practice-purpose"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Purpose (optional)
          </label>
          <input
            id="practice-purpose"
            type="text"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="e.g. Help participants pause and notice their surroundings."
            className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
          />
        </div>

        {/* Description */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="practice-description"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Description <span className="text-[#8f2d22]">*</span>
          </label>
          <textarea
            id="practice-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explain what this habit helps build over time."
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? 'practice-description-error' : undefined
            }
            className="w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
          />
          {errors.description ? (
            <p
              id="practice-description-error"
              role="alert"
              className="text-xs font-semibold text-[#8f2d22]"
            >
              {errors.description}
            </p>
          ) : null}
        </div>

        {/* Practice format */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="practice-mode"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Practice interaction style
          </label>
          <select
            id="practice-mode"
            value={practiceMode}
            onChange={(e) => setPracticeMode(e.target.value)}
            className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
          >
            <option value="standard">Standard guide</option>
            <option value="grounding">Gentle self-paced grounding</option>
            <option value="journal">Multi-prompt reflection journal</option>
            <option value="checkin">Quick habit check-in</option>
          </select>
        </div>

        {/* Steps */}
        <div className="flex flex-col gap-2 rounded-2xl border border-emerald-950/10 bg-[#f6fbf6]/90 p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#0e4b2b]">
              Steps <span className="text-[#8f2d22]">*</span>
            </span>
            <button
              type="button"
              onClick={handleAddStep}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/30 bg-white px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#125331] transition-colors hover:bg-[#e5f4ea]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add step</span>
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {steps.map((step, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={step}
                  onChange={(e) => handleStepChange(idx, e.target.value)}
                  aria-label={`Step ${idx + 1}`}
                  placeholder={`Step ${idx + 1}`}
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveStep(idx)}
                  aria-label={`Remove step ${idx + 1}`}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#8f3a2e]/30 bg-white text-[#7b2c22] transition-colors hover:bg-[#fdebe7]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          {errors.steps ? (
            <p role="alert" className="text-xs font-semibold text-[#8f2d22]">
              {errors.steps}
            </p>
          ) : null}
        </div>

        {/* Multi-prompt journal / check-in questions */}
        <div className="flex flex-col gap-2 rounded-2xl border border-emerald-950/10 bg-[#f6fbf6]/90 p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#0e4b2b]">
              Structured journal / check-in prompts (optional)
            </span>
            <button
              type="button"
              onClick={() => setReflectionPrompts((prev) => [...prev, ''])}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/30 bg-white px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#125331] transition-colors hover:bg-[#e5f4ea]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add prompt</span>
            </button>
          </div>

          {reflectionPrompts.length === 0 ? (
            <p className="text-xs text-[#3b604a]">
              Add multiple prompts if participants should fill out structured lines (e.g., 3-line journal or check-in).
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {reflectionPrompts.map((promptText, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={promptText}
                    onChange={(e) => handlePromptChange(idx, e.target.value)}
                    aria-label={`Journal prompt ${idx + 1}`}
                    placeholder={`Prompt ${idx + 1}`}
                    className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setReflectionPrompts((prev) =>
                        prev.filter((_, pIdx) => pIdx !== idx)
                      )
                    }
                    aria-label={`Remove prompt ${idx + 1}`}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#8f3a2e]/30 bg-white text-[#7b2c22]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* When to use the practice */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="practice-when-to-use"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            When to use the practice
          </label>
          <input
            id="practice-when-to-use"
            type="text"
            value={whenToUse}
            onChange={(e) => setWhenToUse(e.target.value)}
            placeholder="e.g. Before starting a challenging task or study block"
            className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
          />
        </div>

        {/* Optional follow-up question */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="practice-followup-question"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Optional follow-up question
          </label>
          <input
            id="practice-followup-question"
            type="text"
            value={followUpQuestion}
            onChange={(e) => setFollowUpQuestion(e.target.value)}
            placeholder="e.g. What did you notice during this short pause?"
            className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
          />
        </div>

        {/* Simple completion log prompt */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="practice-completion-prompt"
            className="text-sm font-bold text-[#0e4b2b]"
          >
            Simple completion log prompt
          </label>
          <input
            id="practice-completion-prompt"
            type="text"
            value={completionPrompt}
            onChange={(e) => setCompletionPrompt(e.target.value)}
            placeholder="e.g. What shifted in your attention after finishing?"
            className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
          />
        </div>

        {/* Outcome tags & Publish status */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="practice-tags"
              className="text-sm font-bold text-[#0e4b2b]"
            >
              Outcome tags
            </label>
            <input
              id="practice-tags"
              type="text"
              value={outcomeTags}
              onChange={(e) => setOutcomeTags(e.target.value)}
              placeholder="e.g. Calm, Consistency"
              className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="practice-publish-status"
              className="text-sm font-bold text-[#0e4b2b]"
            >
              Publish status
            </label>
            <select
              id="practice-publish-status"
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
            {isEditing ? 'Update Practice' : 'Save Practice'}
          </button>
        </div>
      </form>
    </div>
  );
}
