const REFERENCE_ARTWORK_SRC =
  '/assets/aistudio/c87b0f5d1291fba7f3a90259a33d47ecf0e7516ba66feb6d49eec79e7dda0b7d_afa4a04a.png';

export function BrandLogo() {
  return (
    <svg
      className="h-10 w-10 shrink-0 drop-shadow-[0_2px_6px_rgba(12,74,43,0.25)]"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="inspireCenterLeaf"
          x1="24"
          y1="5"
          x2="24"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6cd485" />
          <stop offset="100%" stopColor="#145633" />
        </linearGradient>
        <linearGradient
          id="inspireSideLeaf"
          x1="8"
          y1="14"
          x2="40"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#329459" />
          <stop offset="100%" stopColor="#0f4729" />
        </linearGradient>
      </defs>
      <path
        d="M24 5C29 12.5 30.5 22 24 38C17.5 22 19 12.5 24 5Z"
        fill="url(#inspireCenterLeaf)"
      />
      <path
        d="M24 11V35"
        stroke="#c8f7d4"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />
      <path
        d="M24 38C14 33.5 8.5 24 8.5 14C16.5 16.5 21 24 24 38Z"
        fill="url(#inspireSideLeaf)"
      />
      <path
        d="M24 38C34 33.5 39.5 24 39.5 14C31.5 16.5 27 24 24 38Z"
        fill="url(#inspireSideLeaf)"
      />
      <path
        d="M24 41.5C14.5 41.5 8 36 5.5 27.5C13 29.5 19 34.5 24 41.5Z"
        fill="#10492b"
      />
      <path
        d="M24 41.5C33.5 41.5 40 36 42.5 27.5C35 29.5 29 34.5 24 41.5Z"
        fill="#10492b"
      />
    </svg>
  );
}

export function MountainBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Exact vibrant teal-emerald upper sky melting into misty sage-cream center */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 76% 16%, #1c8d7f 0%, #38aa95 25%, #9ad6c4 52%, #e8f3e9 74%, #cbe4cf 100%)',
        }}
      />

      {/* Sunlit misty glow behind the primary copy */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 72% 46% at 24% 40%, rgba(244, 250, 243, 0.85) 0%, rgba(232, 245, 234, 0.42) 55%, rgba(232, 245, 234, 0) 100%)',
        }}
      />

      {/* Exact floating green leaves & cloud atmosphere from upper-left of the reference artwork */}
      <svg
        className="leaf-drift-slow absolute top-[11%] left-0 h-[24%] w-[42%] max-w-[260px] opacity-95"
        viewBox="0 198 250 320"
        preserveAspectRatio="xMinYMid slice"
        fill="none"
      >
        <defs>
          <radialGradient id="leftSkyFeather" cx="42%" cy="50%" r="54%">
            <stop offset="52%" stopColor="white" stopOpacity="1" />
            <stop offset="85%" stopColor="white" stopOpacity="0.45" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="leftSkyMask">
            <rect x="0" y="198" width="250" height="320" fill="url(#leftSkyFeather)" />
          </mask>
        </defs>
        <image
          href={REFERENCE_ARTWORK_SRC}
          x="0"
          y="0"
          width="841"
          height="1870"
          mask="url(#leftSkyMask)"
        />
      </svg>

      {/* Exact mountain sunrise valley, seated person & foreground foliage from reference artwork */}
      <div
        className="absolute inset-x-0 bottom-0 h-[38%] min-h-[240px] sm:h-[42%] md:h-[46%]"
        style={{
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.6) 18%, black 38%, black 100%)',
          maskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.6) 18%, black 38%, black 100%)',
        }}
      >
        <svg
          className="h-full w-full"
          viewBox="0 1245 841 420"
          preserveAspectRatio="xMidYMax slice"
          fill="none"
        >
          <image
            href={REFERENCE_ARTWORK_SRC}
            x="0"
            y="0"
            width="841"
            height="1870"
          />
        </svg>
      </div>
    </div>
  );
}

export function GlowingBrainHero() {
  return (
    <div
      className="brain-float relative mx-auto flex w-full max-w-[330px] items-center justify-center sm:max-w-[400px]"
      aria-label="3D glowing emerald human brain illustration with luminous orbital rings"
      role="img"
    >
      <svg
        className="h-auto w-full overflow-visible drop-shadow-[0_0_24px_rgba(64,255,198,0.42)]"
        viewBox="235 198 600 338"
        fill="none"
      >
        <defs>
          <radialGradient id="brainEdgeFeather" cx="55%" cy="50%" r="52%">
            <stop offset="56%" stopColor="white" stopOpacity="1" />
            <stop offset="82%" stopColor="white" stopOpacity="0.65" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="brainFeatherMask">
            <rect x="235" y="198" width="600" height="338" fill="url(#brainEdgeFeather)" />
          </mask>
        </defs>
        <image
          href={REFERENCE_ARTWORK_SRC}
          x="0"
          y="0"
          width="841"
          height="1870"
          mask="url(#brainFeatherMask)"
        />
      </svg>
    </div>
  );
}
