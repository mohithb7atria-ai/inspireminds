import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  LogOut,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { authorizeAdminAction } from '../adminAuth.js';
import {
  deleteActivity,
  deletePractice,
  getActivities,
  getPractices,
  saveActivity,
  savePractice,
  updateActivity,
  updatePractice,
} from '../contentStore.js';
import {
  getOutcomeMappings,
} from '../outcomeMappings.js';
import { ROUTES } from '../navigation.js';
import {
  AdminActivityForm,
  type ActivityRecord,
  type ActivitySavePayload,
  type PracticeRecord,
} from './AdminActivityForm';
import {
  AdminPracticeForm,
  type PracticeSavePayload,
} from './AdminPracticeForm';
import {
  AdminOutcomeMappings,
  type OutcomeMappingRecord,
} from './AdminOutcomeMappings';

interface AdminDashboardProps {
  onNavigate: (path: string) => void;
  onSignOutAdmin: () => void;
  onAdminSessionExpired: (message?: string) => void;
}

type AdminTab = 'all' | 'activities' | 'practices' | 'mappings';
type EditorMode =
  | { kind: 'none' }
  | { kind: 'activity'; record: ActivityRecord | null }
  | { kind: 'practice'; record: PracticeRecord | null };

export function AdminDashboard({
  onNavigate,
  onSignOutAdmin,
  onAdminSessionExpired,
}: AdminDashboardProps) {
  const [activities, setActivities] = useState<ActivityRecord[]>(() =>
    getActivities()
  );
  const [practices, setPractices] = useState<PracticeRecord[]>(() =>
    getPractices()
  );
  const [mappings, setMappings] = useState<OutcomeMappingRecord[]>(() =>
    getOutcomeMappings()
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('all');
  const [editor, setEditor] = useState<EditorMode>({ kind: 'none' });
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reloadContent = () => {
    setActivities(getActivities());
    setPractices(getPractices());
    setMappings(getOutcomeMappings());
  };

  const practiceNameById = new Map<string, string>(
    practices.map((item) => [item.id, item.name])
  );

  const handleActionError = (err: unknown) => {
    const status =
      typeof err === 'object' && err !== null && 'status' in err
        ? (err as { status?: number }).status
        : undefined;
    const message =
      err instanceof Error ? err.message : 'Unable to save changes right now.';
    if (status === 401 || message.toLowerCase().includes('authorization required')) {
      onAdminSessionExpired(message);
      return;
    }
    setFeedbackMessage(null);
    setErrorMessage(message);
  };

  const handleSaveActivity = async (payload: ActivitySavePayload) => {
    setErrorMessage(null);
    const isUpdate = editor.kind === 'activity' && Boolean(editor.record);
    try {
      await authorizeAdminAction(isUpdate ? 'update' : 'create', 'activity');
      if (isUpdate && editor.kind === 'activity' && editor.record) {
        updateActivity(editor.record.id, payload);
        setFeedbackMessage(`Updated activity "${payload.title.trim()}".`);
      } else {
        saveActivity(payload);
        setFeedbackMessage(`Saved activity "${payload.title.trim()}".`);
      }
      reloadContent();
      setEditor({ kind: 'none' });
    } catch (err) {
      handleActionError(err);
    }
  };

  const handleSavePractice = async (payload: PracticeSavePayload) => {
    setErrorMessage(null);
    const isUpdate = editor.kind === 'practice' && Boolean(editor.record);
    try {
      await authorizeAdminAction(isUpdate ? 'update' : 'create', 'practice');
      if (isUpdate && editor.kind === 'practice' && editor.record) {
        updatePractice(editor.record.id, payload);
        setFeedbackMessage(`Updated practice "${payload.name.trim()}".`);
      } else {
        savePractice(payload);
        setFeedbackMessage(`Saved practice "${payload.name.trim()}".`);
      }
      reloadContent();
      setEditor({ kind: 'none' });
    } catch (err) {
      handleActionError(err);
    }
  };

  const handleConfirmDelete = async (
    type: 'activity' | 'practice',
    id: string,
    label: string
  ) => {
    setErrorMessage(null);
    try {
      await authorizeAdminAction('delete', type);
      if (type === 'activity') {
        deleteActivity(id);
        setFeedbackMessage(`Deleted activity "${label}".`);
      } else {
        deletePractice(id);
        setFeedbackMessage(`Deleted practice "${label}".`);
      }
      setConfirmDeleteKey(null);
      reloadContent();
    } catch (err) {
      handleActionError(err);
    }
  };

  const showActivities = activeTab === 'all' || activeTab === 'activities';
  const showPractices = activeTab === 'all' || activeTab === 'practices';
  const showMappings = activeTab === 'all' || activeTab === 'mappings';

  return (
    <section
      className="flex flex-col gap-5"
      aria-labelledby="admin-dashboard-heading"
    >
      {/* Top navigation & action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate(ROUTES.WELCOME)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-white/80 bg-white/78 px-4 py-2 text-sm font-bold whitespace-nowrap text-[#0e4b2c] shadow-[0_6px_16px_rgba(12,60,34,0.12)] backdrop-blur-md transition-colors hover:bg-white"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Participant site</span>
          </button>

          <button
            type="button"
            onClick={onSignOutAdmin}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#8f3a2e]/25 bg-[#fff8f6]/92 px-4 py-2 text-sm font-bold whitespace-nowrap text-[#7b2c22] shadow-xs backdrop-blur-md transition-colors hover:bg-[#fdebe7]"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFeedbackMessage(null);
              setErrorMessage(null);
              setConfirmDeleteKey(null);
              setEditor({ kind: 'activity', record: null });
            }}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-4 py-2 text-sm font-bold whitespace-nowrap text-white shadow-[0_8px_20px_rgba(14,61,35,0.28)] transition-transform duration-150 hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add Activity</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFeedbackMessage(null);
              setErrorMessage(null);
              setConfirmDeleteKey(null);
              setEditor({ kind: 'practice', record: null });
            }}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1a5c38]/30 bg-white/88 px-4 py-2 text-sm font-bold whitespace-nowrap text-[#0e4b2c] shadow-xs backdrop-blur-md transition-colors hover:bg-white"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add Practice</span>
          </button>
        </div>
      </div>

      {/* Heading */}
      <div>
        <p className="text-xs font-bold tracking-wide text-[#134e2f]">
          Admin workspace
        </p>
        <h1
          id="admin-dashboard-heading"
          className="font-display mt-0.5 text-3xl font-bold text-[#0b4b2c] sm:text-4xl"
        >
          Content Management
        </h1>
        <div
          className="mt-2.5 h-1.5 w-16 rounded-full bg-[#3ca85a]"
          aria-hidden="true"
        />
        <p className="mt-2.5 text-sm font-medium text-[#133a25] sm:text-base">
          Create, edit, and organize activities and practices saved locally in
          this browser.
        </p>
      </div>

      {/* Error banner */}
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-[#8f3a2e]/25 bg-[#fff5f3]/95 px-4 py-3 text-sm font-semibold text-[#7b2c22] shadow-xs backdrop-blur-md"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-[#8f2d22]" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {/* Success / feedback banner */}
      {feedbackMessage ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-emerald-900/15 bg-[#d9f4df]/95 px-4 py-3 text-sm font-semibold text-[#0e4b2c] shadow-xs backdrop-blur-md"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1d6b3f]" aria-hidden="true" />
          <span>{feedbackMessage}</span>
        </div>
      ) : null}

      {/* Active Form */}
      {editor.kind === 'activity' ? (
        <AdminActivityForm
          key={editor.record?.id ?? 'new-activity'}
          initialRecord={editor.record}
          practices={practices}
          onSave={handleSaveActivity}
          onCancel={() => setEditor({ kind: 'none' })}
        />
      ) : null}

      {editor.kind === 'practice' ? (
        <AdminPracticeForm
          key={editor.record?.id ?? 'new-practice'}
          initialRecord={editor.record}
          onSave={handleSavePractice}
          onCancel={() => setEditor({ kind: 'none' })}
        />
      ) : null}

      {/* Section tabs */}
      <div
        role="tablist"
        aria-label="Content sections"
        className="grid w-full max-w-2xl grid-cols-2 items-center gap-1 rounded-2xl border border-white/75 bg-white/70 p-1 backdrop-blur-md sm:grid-cols-4"
      >
        {(
          [
            {
              id: 'all',
              label: `All (${activities.length + practices.length})`,
            },
            { id: 'activities', label: `Activities (${activities.length})` },
            { id: 'practices', label: `Practices (${practices.length})` },
            { id: 'mappings', label: `Mappings (${mappings.length})` },
          ] as const
        ).map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] min-w-0 cursor-pointer truncate rounded-xl px-2 py-2 text-xs font-bold whitespace-nowrap transition-all sm:px-3 sm:text-sm ${
                isSelected
                  ? 'bg-[#155231] text-white shadow-xs'
                  : 'text-[#124b2c] hover:bg-white/80'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Activities Section */}
      {showActivities ? (
        <section
          className="flex flex-col gap-3"
          aria-labelledby="admin-activities-heading"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2
              id="admin-activities-heading"
              className="font-display text-xl font-bold text-[#0b4b2c] sm:text-2xl"
            >
              Activities
            </h2>
            <span className="text-xs font-semibold text-[#235437] tabular-nums">
              {activities.length} saved
            </span>
          </div>

          {activities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-900/25 bg-white/75 p-6 text-center backdrop-blur-md">
              <p className="text-sm font-semibold text-[#235437]">
                No activities saved yet. Use Add Activity to create one.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {activities.map((activity) => {
                const deleteKey = `activity:${activity.id}`;
                const linkedPracticeName = activity.suggestedPracticeId
                  ? practiceNameById.get(activity.suggestedPracticeId)
                  : null;
                const quizCount = activity.quizItems?.length ?? 0;

                return (
                  <article
                    key={activity.id}
                    className="rounded-[22px] border border-white/85 bg-white/84 p-4 shadow-[0_10px_26px_rgba(12,62,36,0.1)] backdrop-blur-lg sm:p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-[#1f6a41]">
                          <span>Activity</span>
                          <span aria-hidden="true">·</span>
                          <span>{activity.activityType}</span>
                          {activity.isFictionalScenario ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Fictional scenario</span>
                            </>
                          ) : null}
                          <span aria-hidden="true">·</span>
                          <span>{activity.publishStatus}</span>
                        </div>
                        <h3 className="mt-1 text-lg font-bold text-[#0b4b2c]">
                          {activity.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[#1c462e]">
                          {activity.description}
                        </p>
                        <p className="mt-2 text-xs font-medium text-[#346147]">
                          {activity.activityType === 'Quiz' && quizCount > 0
                            ? `${quizCount} ${quizCount === 1 ? 'quiz scenario' : 'quiz scenarios'}`
                            : `${activity.choicePoints.length} choice ${activity.choicePoints.length === 1 ? 'point' : 'points'}`}{' '}
                          · {activity.reflectionQuestions.length} reflection{' '}
                          {activity.reflectionQuestions.length === 1
                            ? 'question'
                            : 'questions'}
                          {activity.outcomeTags.length > 0
                            ? ` · Tags: ${activity.outcomeTags.join(', ')}`
                            : ''}
                          {linkedPracticeName
                            ? ` · Suggested practice: ${linkedPracticeName}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFeedbackMessage(null);
                            setConfirmDeleteKey(null);
                            setEditor({ kind: 'activity', record: activity });
                          }}
                          aria-label={`Edit ${activity.title}`}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/25 bg-white px-4 py-2 text-xs font-bold whitespace-nowrap text-[#0e4b2c] transition-colors hover:bg-[#e5f4ea]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(deleteKey)}
                          aria-label={`Delete ${activity.title}`}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#8f3a2e]/30 bg-[#fff8f6] px-4 py-2 text-xs font-bold whitespace-nowrap text-[#7b2c22] transition-colors hover:bg-[#fdebe7]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>

                    {confirmDeleteKey === deleteKey ? (
                      <div
                        role="alertdialog"
                        aria-label={`Confirm deleting ${activity.title}`}
                        className="mt-3 flex flex-col gap-2.5 rounded-2xl border border-[#8f3a2e]/25 bg-[#fff5f3] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <p className="text-xs font-semibold text-[#7b2c22] sm:text-sm">
                          Delete &ldquo;{activity.title}&rdquo;? This cannot be
                          undone.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="min-h-[44px] cursor-pointer rounded-full border border-emerald-950/15 bg-white px-4 py-2 text-xs font-bold text-[#0e4b2c]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleConfirmDelete(
                                'activity',
                                activity.id,
                                activity.title
                              )
                            }
                            className="min-h-[44px] cursor-pointer rounded-full bg-[#8f2d22] px-4 py-2 text-xs font-bold text-white hover:bg-[#76241b]"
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
      ) : null}

      {/* Practices Section */}
      {showPractices ? (
        <section
          className="flex flex-col gap-3"
          aria-labelledby="admin-practices-heading"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2
              id="admin-practices-heading"
              className="font-display text-xl font-bold text-[#0b4b2c] sm:text-2xl"
            >
              Practices
            </h2>
            <span className="text-xs font-semibold text-[#235437] tabular-nums">
              {practices.length} saved
            </span>
          </div>

          {practices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-900/25 bg-white/75 p-6 text-center backdrop-blur-md">
              <p className="text-sm font-semibold text-[#235437]">
                No practices saved yet. Use Add Practice to create one.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {practices.map((practice) => {
                const deleteKey = `practice:${practice.id}`;
                return (
                  <article
                    key={practice.id}
                    className="rounded-[22px] border border-white/85 bg-white/84 p-4 shadow-[0_10px_26px_rgba(12,62,36,0.1)] backdrop-blur-lg sm:p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-[#1f6a41]">
                          <span>Practice</span>
                          <span aria-hidden="true">·</span>
                          <span>{practice.publishStatus}</span>
                        </div>
                        <h3 className="mt-1 text-lg font-bold text-[#0b4b2c]">
                          {practice.name}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[#1c462e]">
                          {practice.description}
                        </p>
                        <p className="mt-2 text-xs font-medium text-[#346147]">
                          {practice.steps.length}{' '}
                          {practice.steps.length === 1 ? 'step' : 'steps'}
                          {practice.outcomeTags.length > 0
                            ? ` · Tags: ${practice.outcomeTags.join(', ')}`
                            : ''}
                          {practice.whenToUse
                            ? ` · When to use: ${practice.whenToUse}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFeedbackMessage(null);
                            setConfirmDeleteKey(null);
                            setEditor({ kind: 'practice', record: practice });
                          }}
                          aria-label={`Edit ${practice.name}`}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#1d643d]/25 bg-white px-4 py-2 text-xs font-bold whitespace-nowrap text-[#0e4b2c] transition-colors hover:bg-[#e5f4ea]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(deleteKey)}
                          aria-label={`Delete ${practice.name}`}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#8f3a2e]/30 bg-[#fff8f6] px-4 py-2 text-xs font-bold whitespace-nowrap text-[#7b2c22] transition-colors hover:bg-[#fdebe7]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>

                    {confirmDeleteKey === deleteKey ? (
                      <div
                        role="alertdialog"
                        aria-label={`Confirm deleting ${practice.name}`}
                        className="mt-3 flex flex-col gap-2.5 rounded-2xl border border-[#8f3a2e]/25 bg-[#fff5f3] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <p className="text-xs font-semibold text-[#7b2c22] sm:text-sm">
                          Delete &ldquo;{practice.name}&rdquo;? This cannot be
                          undone.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="min-h-[44px] cursor-pointer rounded-full border border-emerald-950/15 bg-white px-4 py-2 text-xs font-bold text-[#0e4b2c]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleConfirmDelete(
                                'practice',
                                practice.id,
                                practice.name
                              )
                            }
                            className="min-h-[44px] cursor-pointer rounded-full bg-[#8f2d22] px-4 py-2 text-xs font-bold text-white hover:bg-[#76241b]"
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
      ) : null}
      {/* Outcome-to-Practice Mapping Section */}
      {showMappings ? (
        <AdminOutcomeMappings
          activities={activities}
          practices={practices}
          mappings={mappings}
          onMappingsChanged={reloadContent}
          onAdminSessionExpired={onAdminSessionExpired}
        />
      ) : null}
    </section>
  );
}
