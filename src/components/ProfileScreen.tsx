import { ArrowLeft, Info, LogOut } from 'lucide-react';
import { getNicknameInitial } from '../session.js';
import {
  ReminderSchedulerCard,
  type ReminderRecord,
} from './ReminderSchedulerCard';

interface ProfileScreenProps {
  nickname: string;
  onBackHome: () => void;
  onLeaveDemo: () => void;
  onTestReminder?: (reminder: ReminderRecord) => void;
}

export function ProfileScreen({
  nickname,
  onBackHome,
  onLeaveDemo,
  onTestReminder,
}: ProfileScreenProps) {
  const initial = getNicknameInitial(nickname);

  return (
    <section className="flex flex-col gap-4" aria-labelledby="profile-heading">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 self-start rounded-full border border-white/80 bg-white/78 px-4 py-2 text-sm font-bold whitespace-nowrap text-[#0e4b2c] shadow-[0_6px_16px_rgba(12,60,34,0.12)] backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Back to home</span>
      </button>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-[26px] border border-white/85 bg-white/82 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-6">
          <div className="flex items-center gap-4">
            <div
              className="font-display flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#45ab5c] to-[#124d2c] text-2xl font-bold text-white shadow-[0_8px_20px_rgba(18,77,44,0.32)]"
              aria-hidden="true"
            >
              {initial}
            </div>
            <div className="min-w-0">
              <h1
                id="profile-heading"
                className="font-display text-2xl font-bold text-[#0b4b2c] sm:text-3xl"
              >
                My profile
              </h1>
              <div
                className="mt-2 h-1.5 w-12 rounded-full bg-[#3ca85a]"
                aria-hidden="true"
              />
            </div>
          </div>

          <div
            className="mt-4 flex items-center gap-2.5 rounded-2xl border border-emerald-900/10 bg-[#d8f3de]/80 px-3.5 py-2.5 text-sm font-semibold text-[#11482a]"
            role="note"
          >
            <Info className="h-4 w-4 shrink-0 text-[#19633a]" aria-hidden="true" />
            <span>Demo profile. This is not a real account.</span>
          </div>

          <dl className="mt-4 divide-y divide-emerald-950/10 rounded-2xl border border-emerald-950/10 bg-white/75 px-4">
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-sm font-semibold text-[#315d43]">Nickname</dt>
              <dd className="text-right text-sm font-bold break-words text-[#0b4b2c] sm:text-base">
                {nickname}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-sm font-semibold text-[#315d43]">Account type</dt>
              <dd className="text-right text-sm font-bold text-[#0b4b2c] sm:text-base">
                Demo participant
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col justify-between rounded-[26px] border border-white/85 bg-white/82 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0b4b2c]">
              What is collected
            </h2>
            <ul className="mt-3 list-disc space-y-2.5 pl-5 text-sm leading-relaxed font-medium text-[#1c462e]">
              <li>Only the nickname above (or &ldquo;Participant&rdquo; if left blank).</li>
              <li>
                It stays in this browser tab and is cleared when you leave the demo
                or close the tab.
              </li>
              <li>
                No email, phone number, health or other sensitive information is
                asked for.
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={onLeaveDemo}
            className="mt-6 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#8f3a2e]/45 bg-[#fff8f6] px-5 py-3 text-sm font-bold whitespace-nowrap text-[#7b2c22] shadow-xs transition-colors hover:bg-[#fdebe7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7b2c22]"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Leave demo</span>
          </button>
        </div>
      </div>

      <ReminderSchedulerCard onTestReminder={onTestReminder} />
    </section>
  );
}
