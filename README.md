# InspireMinds – Personal Growth Framework

A mobile-first React + Vite demo web application for the **InspireMinds – Personal Growth Framework**.

> **Disclaimer:** InspireMinds supports self-discovery and reflection and is not therapy or medical advice.

## Key Modules

- `src/App.js` – Application entry layout, screen routing, and session coordination.
- `src/navigation.js` – Route definitions, participant route protection, unknown route recovery, and browser history management.
- `src/session.js` – Optional nickname validation (max 20 characters, defaults to `"Participant"`), `sessionStorage` persistence, and avatar initial derivation.

## Setup & Run

```bash
npm install
npm run dev
```

## Build & Typecheck

```bash
npm run build
npm run lint
```

## Run Automated Tests

```bash
npm test
```

## Mobile Responsiveness Targets

Verified across mobile viewports (`320 × 720`, `360 × 800`, `390 × 844`) and expanded desktop layouts with zero horizontal scrolling, touch targets `>= 44px`, and non-overlapping persistent bottom navigation.
