# Pastoral welcome audit and implementation

## Existing application

This is a React 19 + TypeScript SPA built with Vite and Tailwind CSS 4. Lucide supplies icons. `src/main.tsx` mounts `App` in StrictMode and imports `index.css`. All imported runtime packages are present; production compilation and ESLint pass. No new dependencies are required.

`App.tsx` owns a manually coordinated conversation state machine, message history, pending response timers, input, choices, language, theme and session details. This is a scripted pastoral guide, not an AI or server chat. Bot messages store translation keys, so changing language translates history and choices without altering the participant's own words. Longer teachings are split into two delayed messages. Timers are cancelled on reset/unmount.

Existing sequence:

- NAME → ADDRESS → PHONE → MENU.
- Salvation: SALVATION_PRAYER → earnest confirmation → PRAYER_INPUT.
- Prayer: SALVATION_PROMPT → salvation prayer or PRAYER_INPUT.
- Knowing Jesus: KNOW_JESUS_1 → KNOW_JESUS_2 → SALVATION_PROMPT → SALVATION_PRAYER → PRAYER_INPUT.
- PRAYER_INPUT → MEMBER_PROMPT → FINISHED.
- Members receive the 1 Corinthians 15:58 blessing. Non-members receive example parishes, Maps search/directions and a farewell.

Supporting components:

- `PrayerAudio.tsx`: device speech synthesis, with installed-language voice detection. This is a system voice, not a recording of Pastor Adeboye.
- `PrayerCard.tsx`: scripture selection, Canvas-generated PNG, native sharing/download fallback.
- `Overlay.tsx`: native modal dialog, focus containment/restoration and Escape handling.
- `AuditDrawer.tsx`: a browser-local demo session list and CSV export. Previously opened with a triple-click on the logo; it is now disconnected from the public app.
- `features.ts`: message splitting, reference IDs, Maps URLs and download helpers.
- `i18n.ts` and four JSON dictionaries: EN, YO, HA and IG.

## Findings

1. The original first render immediately showed the intake chat and focused its input, without a welcome or track preview.
2. There is no server, database, pastoral delivery integration, secure admin authentication or location-ranked parish directory. Three fixed Lagos parish examples cannot truthfully be called the nearest parishes to every participant. Existing copy already acknowledged that requests were not forwarded.
3. The original absolute “100% Confidential” label was unsupported by an established privacy/security implementation. The hidden audit entry also exposed prior completed records to anyone using the same tab.
4. The conversation step was an unrestricted string; text fields relied on placeholders for their accessible names. Phone input accepted arbitrary text. Mobile input/message text could fall below the requested 16px scale, and long unbroken message text could overflow.
5. `App.css` is unused Vite starter styling and is not imported. React/Vite starter assets are also unused. They do not cause current visual defects.
6. Display fonts load through Google Fonts, with local serif/system fallbacks. Audio availability depends on the browser and installed voices.
7. This checkout has no `.git` directory; no commit or repository diff was available.

## Updated files

| File | Purpose |
| --- | --- |
| `src/App.tsx` | Adds separate home/session view state, typed conversation steps, preselected track dispatch after intake, home/resume navigation, phone validation and accessible field labels. Removes the public audit trigger and accumulated historical records. |
| `src/components/SanctuaryWelcome.tsx` | New pastoral hero, oversight badge, primary action, three semantic track buttons, trust values and session-storage notice. |
| `src/index.css` | Responsive sanctuary layout, ivory/forest design tokens, serif hierarchy, hover/fade/slide motion and reduced-motion support. |
| `src/locales/{en,yo,ha,ig}.json` | Localized landing/navigation/validation copy and consistent pastoral privacy wording. |
| `docs/SANCTUARY-AUDIT.md` | Audit, architecture, changed files and verification. |

The complete implementation is in these source files; no snippets need to be pasted or packages installed. `package.json`, prayer audio/card components, scripture texts and Maps helpers were retained.

## New navigation and flow

Home is the initial view and renders no chat input. A quick-start card records its track, clears any previous session, and opens name intake. After location and valid phone intake, the chosen branch starts without asking the participant to select it again. Starting with the general button retains the original three-option menu.

“Return to Sanctuary Home” preserves the current conversation and draft. Home then offers “Continue your session”. Selecting a track card starts a fresh session. Reset restarts intake with the same selected track. Theme and language are shared between views. Returning home unmounts audio and does not let background bot messages scroll or focus the hidden chat. The return action focuses the welcome heading.

All original scripture branches, salvation confirmation, membership outcomes and the final downloadable altar card remain available.

## Deliberate integration boundaries

The UI uses dignified confidentiality language but does not claim an absolute guarantee. It says requests are prepared for pastoral prayer and explicitly states that delivery is not connected. It retains a city-specific Google Maps search plus three clearly labelled example parishes with directions. Actual forwarding to Daddy G.O./the nearest Province and a verified three-nearest-parish result require a connected delivery service and a geocoded parish directory. Neither is simulated as a successful operation.

The RCCG seal and oversight attribution supplied by the existing app are preserved. New Yoruba, Hausa and Igbo copy should receive native-speaker editorial review before public launch.

## Verification

- `npm run build`: passed TypeScript compilation and Vite production build.
- `npm run lint`: passed.
- Browser verification covers the three quick-start tracks, generic menu, both membership outcomes, invalid phone input, altar PNG download, home/resume and draft preservation, timer cancellation on reset, all four landing languages, mobile overflow, day/night colours, reduced motion and runtime errors.

Run locally with `npm run dev`.
