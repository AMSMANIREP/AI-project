# Worldly

Worldly is a focused world-time dashboard for distributed teams. Select up to four cities, see their current local times, understand who is inside working hours, and scan the next 12 hours for a good meeting window.

## Live site

[Open Worldly](https://worldly-time-zones.amsmani1993.chatgpt.site)

The hosted site is configured with **public access**, so visitors can use it without signing in to ChatGPT. This access policy is managed in the OpenAI Sites hosting settings; it is not controlled by application code in this repository.

## Highlights

- Live clocks with dates, UTC offsets, and day differences
- 16 searchable global locations
- 12-hour and 24-hour formats
- Base-city switching for clearer relative dates
- A shared-hours timeline and best-window suggestion
- Memorable, automatically assigned characters for every person
- Per-person location, local-time status, connection reason, and next-time notes
- Device-local people and notes—no account or server database required
- Saved preferences on the current device
- Responsive, keyboard-friendly interface

## Run locally

Requires Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Production build

```bash
npm run build
npm test
```

Built with React, TypeScript, Tailwind CSS, and vinext.
