import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteOutcomeMapping,
  getActivityOutcomes,
  saveOutcomeMapping,
  updateOutcomeMapping,
  validateOutcomeMapping,
} from '../outcomeMappings.js';
import { authorizeAdminAction } from '../adminAuth.js';
import type { ActivityRecord, PracticeRecord } from './AdminActivityForm';

export interface OutcomeMappingRecord {
  id: string;
  activityId: string;
  activityName: string;
  outcomeId: string;
  outcomeLabel: string;
  recommendedPracticeId: string;
  recommendedPracticeName: string;
  explanation: string;
  updatedAt?: string;
}

interface AdminOutcomeMappingsProps {
  activities: ActivityRecord[];
  practices: PracticeRecord[];
  mappings: OutcomeMappingRecord[];
  onMappingsChanged: () => void;
  onAdminSessionExpired?: (message?: string) => void;
}

interface OutcomeOption {
  outcomeId: string;
  outcomeLabel: string;
  choiceText: string;
}

interface FormState {
  activityId: string;
  outcomeId: string;
  recommendedPracticeId: string;
  explanation: string;
}

function createEmptyForm(
  activities: ActivityRecord[],
  practices: PracticeRecord[]
): FormState {
  const firstActivity = activities[0] ?? null;
  const firstOutcomes: OutcomeOption[] = firstActivity
    ? getActivityOutcomes(firstActivity)
    : [];
  return {
    activityId: firstActivity?.id ?? '',
    outcomeId: firstOutcomes[0]?.outcomeId ?? '',
    recommendedPracticeId: practices[0]?.id ?? '',
    explanation: '',
  };
}

export function AdminOutcomeMappings({
  activities,
  practices,
  mappings,
  onMappingsChanged,
  onAdminSessionExpired,
}: AdminOutcomeMappingsProps) {
  const [activityFilter, setActivityFilter] = useState<string>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() =>
    createEmptyForm(activities, practices)
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleMappingError = (err: unknown) => {
    const status =
      typeof err === 'object' && err !== null && 'status' in err
        ? (err as { status?: number }).status
        : undefined;
    const message =
      err instanceof Error ? err.message : 'Unable to save mapping right now.';
    if (status === 401 || message.toLowerCase().includes('authorization required')) {
      onAdminSessionExpired?.(message);
      return;
    }
    setFeedback(null);
    setActionError(message);
  };

  const practiceById = new Map<string, PracticeRecord>(
    practices.map((item) => [item.id, item])
  );
  const activityById = new Map<string, ActivityRecord>(
    activities.map((item) => [item.id, item])
  );

  const selectedActivity = form.activityId
    ? activityById.get(form.activityId) ?? null
    : null;
  const availableOutcomes: OutcomeOption[] = selectedActivity
    ? getActivityOutcomes(selectedActivity)
    : [];

  const filteredMappings =
    activityFilter === 'all'
      ? mappings
      : mappings.filter((item) => item.activityId === activityFilter);

  const openAddForm = () => {
    setFeedback(null);
    setConfirmDeleteId(null);
    setErrors({});
    setEditingId(null);
    setForm(createEmptyForm(activities, practices));
    setFormOpen(true);
  };

  const openEditForm = (record: OutcomeMappingRecord) => {
    setFeedback(null);
    setConfirmDeleteId(null);
    setErrors({});
    setEditingId(record.id);
    setForm({
      activityId: record.activityId,
      outcomeId: record.outcomeId,
      recommendedPracticeId: record.recommendedPracticeId,
      explanation: record.explanation,
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setErrors({});
  };

  const handleActivityChange = (nextActivityId: string) => {
    const nextActivity = activityById.get(nextActivityId) ?? null;
    const nextOutcomes: OutcomeOption[] = nextActivity
      ? getActivityOutcomes(nextActivity)
      : [];
    setForm((prev) => ({
      ...prev,
      activityId: nextActivityId,
      outcomeId: nextOutcomes[0]?.outcomeId ?? '',
    }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.activityId;
      delete copy.outcomeId;
      return copy;
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setActionError(null);
    const validation = validateOutcomeMapping(
      form as unknown as Record<string, unknown>,
      mappings,
      activities,
      practices,
      editingId
    );

    if (!validation.valid) {
      setErrors(validation.errors as Record<string, string>);
      return;
    }

    try {
      await authorizeAdminAction(editingId ? 'update' : 'create', 'mapping');
      if (editingId) {
        updateOutcomeMapping(
          editingId,
          form as unknown as Record<string, unknown>,
          activities,
          practices
        );
        setFeedback('Updated outcome-to-practice mapping.');
      } else {
        saveOutcomeMapping(
          form as unknown as Record<string, unknown>,
          activities,
          practices
        );
        setFeedback('Added outcome-to-practice mapping.');
      }

      closeForm();
      onMappingsChanged();
    } catch (err) {
      handleMappingError(err);
    }
  };

  const handleConfirmDelete = async (record: OutcomeMappingRecord) => {
    setActionError(null);
    try {
      await authorizeAdminAction('delete', 'mapping');
      deleteOutcomeMapping(record.id);
      setConfirmDeleteId(null);
      setFeedback(
        `Deleted mapping for "${record.outcomeLabel}" in "${record.activityName}".`
      );
      onMappingsChanged();
    } catch (err) {
      handleMappingError(err);
    }
  };

  return (
    <section
      className="flex flex-col gap-3"
      aria-labelledby="admin-mappings-heading"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="admin-mappings-heading"
            className="font-display text-xl font-bold text-[#0b4b2c] sm:text-2xl"
          >
            Outcome-to-Practice Mapping
          </h2>
          <p className="mt-1 text-xs font-medium text-[#28533b] sm:text-sm">
            Connect each real activity outcome to the practice participants see on Your Next Step.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex min-h-[44px] w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-4 py-2 text-sm font-bold whitespace-nowrap text-white shadow-[0_8px_20px_rgba(14,61,35,0.24)] transition-transform duration-150 hover:-translate-y-0.5 sm:w-auto"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Add Mapping</span>
        </button>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-[#8f3a2e]/25 bg-[#fff5f3]/95 px-4 py-3 text-sm font-semibold text-[#7b2c22] shadow-xs"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-[#8f2d22]" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {feedback ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-emerald-900/15 bg-[#d9f4df]/95 px-4 py-3 text-sm font-semibold text-[#0e4b2c] shadow-xs"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1d6b3f]" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {formOpen ? (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-4 rounded-[24px] border border-white/90 bg-white/92 p-4 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-6"
          aria-labelledby="mapping-form-heading"
        >
          <div className="flex items-center justify-between gap-2">
            <h3
              id="mapping-form-heading"
              className="font-display text-lg font-bold text-[#0b4b2c] sm:text-xl"
            >
              {editingId ? 'Edit Outcome Mapping' : 'Add Outcome Mapping'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close mapping form"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-emerald-950/15 bg-white text-[#0e4b2c] hover:bg-[#eef8ef]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="mapping-activity"
                className="block text-xs font-bold text-[#0e4b2b] sm:text-sm"
              >
                Activity
              </label>
              <select
                id="mapping-activity"
                value={form.activityId}
                onChange={(e) => handleActivityChange(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-[#0e4b2b] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
              >
                <option value="">Select an activity...</option>
                {activities.map((activity) => (
                  <option key={activity.id} value={activity.id}>
                    {activity.title}
                  </option>
                ))}
              </select>
              {errors.activityId ? (
                <p role="alert" className="mt-1 text-xs font-semibold text-[#8f2d22]">
                  {errors.activityId}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="mapping-outcome"
                className="block text-xs font-bold text-[#0e4b2b] sm:text-sm"
              >
                Outcome
              </label>
              <select
                id="mapping-outcome"
                value={form.outcomeId}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, outcomeId: e.target.value }));
                  setErrors((prev) => {
                    const copy = { ...prev };
                    delete copy.outcomeId;
                    return copy;
                  });
                }}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-[#0e4b2b] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
              >
                <option value="">Select an outcome...</option>
                {availableOutcomes.map((outcome) => (
                  <option key={outcome.outcomeId} value={outcome.outcomeId}>
                    {outcome.outcomeLabel}
                  </option>
                ))}
              </select>
              {errors.outcomeId ? (
                <p role="alert" className="mt-1 text-xs font-semibold text-[#8f2d22]">
                  {errors.outcomeId}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="mapping-practice"
              className="block text-xs font-bold text-[#0e4b2b] sm:text-sm"
            >
              Recommended practice
            </label>
            <select
              id="mapping-practice"
              value={form.recommendedPracticeId}
              onChange={(e) => {
                setForm((prev) => ({
                  ...prev,
                  recommendedPracticeId: e.target.value,
                }));
                setErrors((prev) => {
                  const copy = { ...prev };
                  delete copy.recommendedPracticeId;
                  return copy;
                });
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-[#0e4b2b] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
            >
              <option value="">Select a practice...</option>
              {practices.map((practice) => (
                <option key={practice.id} value={practice.id}>
                  {practice.name}
                  {practice.publishStatus !== 'Published'
                    ? ` (${practice.publishStatus})`
                    : ''}
                </option>
              ))}
            </select>
            {errors.recommendedPracticeId ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-[#8f2d22]">
                {errors.recommendedPracticeId}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="mapping-explanation"
              className="block text-xs font-bold text-[#0e4b2b] sm:text-sm"
            >
              Why this practice? (short explanation)
            </label>
            <textarea
              id="mapping-explanation"
              rows={3}
              value={form.explanation}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, explanation: e.target.value }));
                setErrors((prev) => {
                  const copy = { ...prev };
                  delete copy.explanation;
                  return copy;
                });
              }}
              placeholder="Explain neutrally how this practice supports the selected outcome..."
              className="mt-1.5 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40"
            />
            {errors.explanation ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-[#8f2d22]">
                {errors.explanation}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeForm}
              className="min-h-[44px] cursor-pointer rounded-full border border-emerald-950/20 bg-white px-5 py-2 text-sm font-bold text-[#0e4b2c] hover:bg-[#eef8ef]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] cursor-pointer rounded-full bg-[#155231] px-6 py-2 text-sm font-bold text-white hover:bg-[#1e6b42]"
            >
              {editingId ? 'Update Mapping' : 'Save Mapping'}
            </button>
          </div>
        </form>
      ) : null}

      {/* Filter bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <label
            htmlFor="mapping-activity-filter"
            className="shrink-0 text-xs font-bold text-[#0e4b2b]"
          >
            Filter by activity:
          </label>
          <select
            id="mapping-activity-filter"
            value={activityFilter}
            onChange={(e) => setActivityFilter(e.target.value)}
            className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-white/85 bg-white/88 px-3 py-1.5 text-xs font-semibold text-[#0e4b2b] shadow-xs sm:flex-initial sm:text-sm"
          >
            <option value="all">All activities ({mappings.length})</option>
            {activities.map((activity) => (
              <option key={activity.id} value={activity.id}>
                {activity.title}
              </option>
            ))}
          </select>
        </div>
        <span className="text-xs font-semibold text-[#235437] tabular-nums">
          {filteredMappings.length}{' '}
          {filteredMappings.length === 1 ? 'mapping' : 'mappings'} shown
        </span>
      </div>

      {filteredMappings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-emerald-900/25 bg-white/75 p-6 text-center backdrop-blur-md">
          <p className="text-sm font-semibold text-[#235437]">
            No outcome-to-practice mappings match this view.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredMappings.map((record) => {
            const linkedPractice =
              practiceById.get(record.recommendedPracticeId) ?? null;
            const isMissingPractice =
              !linkedPractice || linkedPractice.publishStatus !== 'Published';

            return (
              <article
                key={record.id}
                className="rounded-[22px] border border-white/85 bg-white/84 p-4 shadow-[0_10px_26px_rgba(12,62,36,0.1)] backdrop-blur-lg sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-[#1f6a41]">
                      <span>Mapping</span>
                      <span aria-hidden="true">·</span>
                      <span>{record.activityName}</span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm font-bold text-[#0b4b2c] sm:text-base">
                      <span>{record.outcomeLabel}</span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#2c8a53]"
                        aria-hidden="true"
                      />
                      <span>
                        {linkedPractice?.name ?? record.recommendedPracticeName}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs leading-relaxed text-[#1c462e] sm:text-sm">
                      {record.explanation}
                    </p>

                    {isMissingPractice ? (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-700/20 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-950">
                        <AlertTriangle
                          className="h-3.5 w-3.5 shrink-0 text-amber-700"
                          aria-hidden="true"
                        />
                        <span>
                          {!linkedPractice
                            ? 'Linked practice is missing.'
                            : 'Linked practice is currently unpublished (Draft).'}
                        </span>
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(record)}
                      aria-label={`Edit mapping for ${record.outcomeLabel}`}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/25 bg-white px-4 py-2 text-xs font-bold whitespace-nowrap text-[#0e4b2c] transition-colors hover:bg-[#e5f4ea]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(record.id)}
                      aria-label={`Delete mapping for ${record.outcomeLabel}`}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#8f3a2e]/30 bg-[#fff8f6] px-4 py-2 text-xs font-bold whitespace-nowrap text-[#7b2c22] transition-colors hover:bg-[#fdebe7]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                {confirmDeleteId === record.id ? (
                  <div
                    role="alertdialog"
                    aria-label={`Confirm deleting mapping for ${record.outcomeLabel}`}
                    className="mt-3 flex flex-col gap-2.5 rounded-2xl border border-[#8f3a2e]/25 bg-[#fff5f3] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <p className="text-xs font-semibold text-[#7b2c22] sm:text-sm">
                      Delete mapping &ldquo;{record.outcomeLabel}&rdquo; → &ldquo;
                      {record.recommendedPracticeName}&rdquo;?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[44px] cursor-pointer rounded-full border border-emerald-950/15 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e4b2c]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(record)}
                        className="min-h-[44px] cursor-pointer rounded-full bg-[#8f2d22] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#76241b]"
                      >
                        Confirm delete
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
