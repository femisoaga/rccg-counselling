# RCCG Counselling Platform

A pastoral welcome and guided counselling experience built with React, TypeScript, Vite, and Tailwind CSS.

## Features

- Sanctuary welcome with salvation, prayer, and knowing-Jesus tracks.
- Guided intake, scripture readings, salvation prayer, and membership follow-up.
- English, Yoruba, Hausa, and Igbo interfaces.
- Ivory and forest themes, responsive layouts, and reduced-motion support.
- Device prayer narration, parish Maps links, and downloadable digital altar cards.
- Return-home and resume navigation that preserves the current session.

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

## Validate and build

```sh
npm run lint
npm run build
npm run preview
```

The production build is generated in `dist/` and can be deployed to a static hosting provider. Publishing this repository does not itself deploy the website.

## Current integration limits

This is a browser-only prototype. Session data remains in memory in the current tab and clears on refresh. Requests are not forwarded to Daddy G.O., a Province, or a pastoral team. Parish suggestions are labelled examples; the Maps search uses the participant's entered area and does not calculate the three nearest parishes.

Prayer narration uses an installed device voice, not a recording of Pastor Adeboye. Translations should receive native-speaker review before public launch. The displayed RCCG branding and oversight wording are application content, not proof of official endorsement.

See [the implementation audit](docs/SANCTUARY-AUDIT.md) for the architecture, flow, and verification details.
