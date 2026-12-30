import { useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { MAX_NICKNAME_LENGTH } from '../session.js';

interface SignInScreenProps {
  onBack: () => void;
  onSubmitNickname: (rawNickname: string) => void;
}

export function SignInScreen({ onBack, onSubmitNickname }: SignInScreenProps) {
  const [nicknameInput, setNicknameInput] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmitNickname(nicknameInput);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = Array.from(event.target.value)
      .slice(0, MAX_NICKNAME_LENGTH)
      .join('');
    setNicknameInput(nextValue);
  };

  const charCount = Array.from(nicknameInput).length;

  return (
    <section
      className="mx-auto flex w-full max-w-xl flex-col gap-4"
      aria-labelledby="signin-heading"
    >
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 self-start rounded-full border border-white/80 bg-white/78 px-4 py-2 text-sm font-bold whitespace-nowrap text-[#0e4b2c] shadow-[0_6px_16px_rgba(12,60,34,0.12)] backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Back</span>
      </button>

      <div className="rounded-[26px] border border-white/85 bg-white/80 p-5 shadow-[0_14px_34px_rgba(12,62,36,0.14)] backdrop-blur-lg sm:p-7">
        <h1
          id="signin-heading"
          className="font-display text-3xl font-bold text-[#0b4b2c]"
        >
          Demo sign-in
        </h1>
        <div
          className="mt-2.5 h-1.5 w-14 rounded-full bg-[#3ca85a]"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm leading-relaxed font-medium text-[#1c462e] sm:text-base">
          Choose a nickname, or leave it blank to continue as &ldquo;Participant&rdquo;.
        </p>

        <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="nickname-input"
              className="text-sm font-bold text-[#0e4b2b]"
            >
              Nickname (optional)
            </label>
            <input
              id="nickname-input"
              name="nickname"
              type="text"
              value={nicknameInput}
              onChange={handleChange}
              maxLength={MAX_NICKNAME_LENGTH}
              autoComplete="off"
              placeholder="e.g. Asha"
              aria-describedby="nickname-helper"
              className="min-h-[48px] w-full rounded-2xl border border-emerald-900/20 bg-white/95 px-4 py-2.5 text-base text-[#0e4b2b] placeholder:text-[#5b7d69] focus:border-[#236f45] focus:outline-2 focus:outline-[#4ca368]/45"
            />
            <div className="flex items-baseline justify-between gap-3">
              <p id="nickname-helper" className="text-xs font-medium text-[#2c5a3f] sm:text-sm">
                Up to 20 characters. Sample name shown—not a real name.
              </p>
              <span
                className="shrink-0 text-xs font-bold text-[#2c5a3f] tabular-nums"
                aria-live="polite"
              >
                {charCount}/{MAX_NICKNAME_LENGTH}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="relative mt-1 inline-flex min-h-[54px] w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#1e6b42] via-[#155231] to-[#0f3f24] px-8 py-3.5 text-base font-bold whitespace-nowrap text-white shadow-[0_12px_26px_rgba(14,61,35,0.34),0_0_18px_rgba(120,235,165,0.22)] transition-transform duration-150 hover:-translate-y-0.5 hover:from-[#247a4c] hover:to-[#134c2c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-950 active:scale-[0.99]"
          >
            <span>Continue to demo</span>
            <ArrowRight className="absolute right-6 h-5 w-5 shrink-0" aria-hidden="true" />
          </button>
        </form>
      </div>

      <div
        className="flex items-center gap-3.5 rounded-[22px] border border-white/85 bg-white/78 p-4 shadow-[0_12px_30px_rgba(12,62,36,0.12)] backdrop-blur-lg"
        role="note"
        aria-label="Privacy information"
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#c9f1d1]/90 text-[#125331] shadow-[0_0_16px_rgba(125,235,152,0.65)]"
          aria-hidden="true"
        >
          <ShieldCheck className="h-5 w-5" />
        </div>
        <p className="text-sm leading-snug font-medium text-[#1c462e]">
          We do not ask for an email, phone number, health details or any other personal
          information.
        </p>
      </div>
    </section>
  );
}
