import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import {
  fetchAdminStatus,
  loginAdmin,
  setupAdminPasscode,
} from '../adminAuth.js';

interface AdminAccessGateProps {
  onAuthenticated: () => void;
  onReturnToSite: () => void;
  initialNotice?: string | null;
}

type GateState =
  | { phase: 'loading' }
  | { phase: 'setup' }
  | { phase: 'login'; source: 'env' | 'setup' }
  | { phase: 'unavailable'; message: string };

export function AdminAccessGate({
  onAuthenticated,
  onReturnToSite,
  initialNotice = null,
}: AdminAccessGateProps) {
  const [gateState, setGateState] = useState<GateState>({ phase: 'loading' });
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialNotice);

  useEffect(() => {
    let active = true;

    async function checkStatus() {
      try {
        const status = await fetchAdminStatus();
        if (!active) return;
        if (status.authenticated) {
          onAuthenticated();
          return;
        }
        if (status.configured) {
          setGateState({
            phase: 'login',
            source: status.source === 'env' ? 'env' : 'setup',
          });
        } else {
          setGateState({ phase: 'setup' });
        }
      } catch (err) {
        if (!active) return;
        setGateState({
          phase: 'unavailable',
          message:
            err instanceof Error
              ? err.message
              : 'Administrator sign-in is temporarily unavailable.',
        });
      }
    }

    checkStatus();
    return () => {
      active = false;
    };
  }, [onAuthenticated]);

  useEffect(() => {
    if (initialNotice) {
      setErrorMessage(initialNotice);
    }
  }, [initialNotice]);

  const handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = passcode.trim();
    if (!trimmed) {
      setErrorMessage('Please enter the administrator passcode.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    try {
      await loginAdmin(trimmed);
      setPasscode('');
      onAuthenticated();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Incorrect administrator passcode.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = passcode.trim();
    const trimmedConfirm = confirmPasscode.trim();

    if (trimmed.length < 8) {
      setErrorMessage('Please choose a passcode of at least 8 characters.');
      return;
    }
    if (trimmed !== trimmedConfirm) {
      setErrorMessage('Passcode confirmation does not match.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    try {
      await setupAdminPasscode(trimmed, trimmedConfirm);
      setPasscode('');
      setConfirmPasscode('');
      onAuthenticated();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to complete administrator setup.';
      setErrorMessage(msg);
      if (msg.toLowerCase().includes('already configured')) {
        setGateState({ phase: 'login', source: 'setup' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className="mx-auto flex w-full max-w-lg flex-col gap-5 py-4 sm:py-8"
      aria-labelledby="admin-gate-heading"
    >
      <div>
        <button
          type="button"
          onClick={onReturnToSite}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-white/80 bg-white/82 px-4 py-2 text-sm font-bold whitespace-nowrap text-[#0e4b2c] shadow-[0_6px_16px_rgba(12,60,34,0.12)] backdrop-blur-md transition-colors hover:bg-white"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Return to participant site</span>
        </button>
      </div>

      <div className="rounded-[26px] border border-white/85 bg-white/88 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-7">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#d9f4df] text-[#155231]">
            {gateState.phase === 'setup' ? (
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Lock className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-wide text-[#1f6a41]">
              Restricted area
            </p>
            <h1
              id="admin-gate-heading"
              className="font-display mt-0.5 text-2xl font-bold text-[#0b4b2c] sm:text-3xl"
            >
              {gateState.phase === 'setup'
                ? 'Set Up Administrator Access'
                : 'Administrator Sign-in'}
            </h1>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#1c462e]">
          Administrator access is required to view or edit activities, practices,
          and outcome mappings. Ordinary participant sessions cannot open content
          management tools or modify records.
        </p>

        {gateState.phase === 'loading' ? (
          <div
            role="status"
            className="mt-5 rounded-2xl border border-emerald-950/10 bg-[#f6fbf6]/90 px-4 py-5 text-center text-sm font-semibold text-[#1c462e]"
          >
            Checking administrator access…
          </div>
        ) : null}

        {gateState.phase === 'unavailable' ? (
          <div
            role="alert"
            className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#8f3a2e]/25 bg-[#fff5f3] p-4 text-sm text-[#7b2c22]"
          >
            <p className="font-semibold">{gateState.message}</p>
            <p className="text-xs leading-relaxed">
              Make sure the InspireMinds server is running and try again.
            </p>
          </div>
        ) : null}

        {gateState.phase === 'setup' ? (
          <form
            onSubmit={handleSetupSubmit}
            className="mt-5 flex flex-col gap-4"
            noValidate
          >
            <div className="rounded-2xl border border-emerald-900/15 bg-[#f2fbf4] p-3.5 text-xs leading-relaxed text-[#1a4a30]">
              No administrator passcode has been set yet. Create one below for
              this running server, or configure <strong className="font-bold">ADMIN_PASSCODE</strong>{' '}
              in your app&apos;s Settings &rarr; Secrets panel before sharing or
              deploying.
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="rounded-xl border border-[#8f3a2e]/25 bg-[#fff5f3] px-3.5 py-2.5 text-xs font-semibold text-[#7b2c22] sm:text-sm"
              >
                {errorMessage}
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-setup-passcode"
                className="text-sm font-bold text-[#0e4b2b]"
              >
                Create passcode
              </label>
              <div className="relative">
                <input
                  id="admin-setup-passcode"
                  type={showPasscode ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="At least 8 characters"
                  className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white pr-12 pl-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  className="absolute top-1/2 right-0.5 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#1c462e] hover:bg-[#e5f4ea]"
                >
                  {showPasscode ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-setup-confirm"
                className="text-sm font-bold text-[#0e4b2b]"
              >
                Confirm passcode
              </label>
              <input
                id="admin-setup-confirm"
                type={showPasscode ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="Re-enter your passcode"
                className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-6 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(14,61,35,0.28)] transition-transform duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? 'Saving passcode…' : 'Set Passcode & Open Admin'}
            </button>
          </form>
        ) : null}

        {gateState.phase === 'login' ? (
          <form
            onSubmit={handleLoginSubmit}
            className="mt-5 flex flex-col gap-4"
            noValidate
          >
            {errorMessage ? (
              <div
                role="alert"
                className="rounded-xl border border-[#8f3a2e]/25 bg-[#fff5f3] px-3.5 py-2.5 text-xs font-semibold text-[#7b2c22] sm:text-sm"
              >
                {errorMessage}
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-passcode"
                className="text-sm font-bold text-[#0e4b2b]"
              >
                Administrator passcode
              </label>
              <div className="relative">
                <input
                  id="admin-passcode"
                  type={showPasscode ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter administrator passcode"
                  className="min-h-[46px] w-full rounded-xl border border-emerald-900/20 bg-white pr-12 pl-3.5 py-2 text-sm text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/40 sm:text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  className="absolute top-1/2 right-0.5 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#1c462e] hover:bg-[#e5f4ea]"
                >
                  {showPasscode ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-6 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(14,61,35,0.28)] transition-transform duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? 'Signing in…' : 'Sign in to Admin'}
            </button>
          </form>
        ) : null}
      </div>
    </section>
  );
}
