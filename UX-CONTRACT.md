# UX Contract

## Product context
Adult learners. English navigation and English practice with Persian help. The local study day determines streaks. Target WCAG 2.2 AA.
## Business-context sources
README.md describes local profiles and server privacy. learning.js owns validation and progress. Server access and conflicts follow server.mjs.
## Visual contract
DESIGN.md maps the palette, controls and responsive layout to styles.css.
## Canonical UI Map
| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
|---|---|---|---|---|
| Select/Listbox | native select | personal.js and studio.js | system popup and keyboard | settings and topic |
| Form | forms dispatcher | start.js | preferences, notes and study | validation tests |
| Scrollbar | global CSS | styles.css | browser and forced colours | narrow viewport |
| Toast | toast | app.js | acknowledgement | status region |
| CRUD | editNote | personal.js | add or edit with return to context | tests.mjs |
| Playback | shared story player | library.js | reader speech, timed film media | tests.mjs |
## Component behavior
Use btn, round and heading with real buttons and names. Actions have visible focus, pointer feedback and disabled styles. Use an inline error to retry interrupted work.
## Dataset navigation
Bounded shelves filter locally by level. Search and play state remain private to the tab. Only stable section identifiers enter the hash.
## Flow ledger
Choose a work, follow the active line, save a note, return to that line and take a comprehension check. A saved bilingual note enters spaced review. Award each story once. Games allow unlimited retries with a daily XP cap.
## Navigation and responsive behavior
go owns history and releases active players. Document scrolling and safe area insets keep the last control visible. More exposes destinations omitted from the mobile rail.
## Overlays and feedback
Use showDialog and closeDialog. Focus stays in the native modal, Escape cancels. Confirm removal and import before changing data.
## Async and resilience
Keep profile data separate from cached app assets. Failed account writes remain pending. A rejected speech or media request leaves the readable transcript available.
## Validation
Validate the complete saved profile before replacing one. Treat all imported strings as untrusted text.
## Permission and clipboard
Audio starts on request. The browser asks for microphone access. Never capture other apps in the background. Server mode is opt-in. User clips stay local.
## Verification
Run npm test, build the private and standalone clients, inspect desktop and phone layouts, then check interaction paths and repeat awards.
