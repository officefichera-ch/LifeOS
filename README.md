# LifeOS

A personal planning app: day view with energy curve, calendar, tasks, check-ins, goals, analytics and an AI coach.
React, TypeScript, Tailwind CSS, Framer Motion, Recharts, Lucide.

## Run it

    npm install
    npm run dev      # development server
    npm run build    # type check, then one file: dist/index.html

## Where things are

| Path | What it holds |
|---|---|
| `src/styles/tokens.css` | All design tokens. Change colours, fonts and shadows here |
| `tailwind.config.js` | Maps the tokens to class names, plus sizes, radii and durations |
| `src/components/ui` | Reusable components (buttons, inputs, cards, modal, menu) |
| `src/components/charts` | Charts built on Recharts |
| `src/components/shell` | Sidebar, header, bottom navigation, notifications |
| `src/components/widgets` | Dashboard cards and side panel |
| `src/styles/hover.css`, `src/styles/dock-header.css` | Hover effects, bottom menu and header |
| `src/pages` | One component per page |
| `src/lib/store.ts` | Saving and loading |
| `src/lib/derive.ts` | Calculations: insights, patterns, notifications |
| `src/pages/Setup.tsx` | Guided profile: health, needs, work, connections |
| `src/pages/Profile.tsx` | Profile page: picture, name, personal information, work, health, needs |
| `src/lib/person.ts` | Personal fields, and making the picture small |
| `src/lib/skills.ts` | Researched skills, conditions, combinations and search |
| `src/pages/Skills.tsx` | Skills page and its small tools |
| `src/pages/Account.tsx` | Register, sign in, reset password |
| `src/lib/cloud.ts` | Supabase accounts and storage |
| `src/lib/links.ts` | Google Calendar and Gmail, read only |
| `src/lib/actions.ts` | What the coach can do: add, change and delete entries, each with undo |
| `src/lib/companion.ts` | The small coach window: state and example texts |
| `src/components/shell/Companion.tsx` | The coach button and window on every page |
| `src/lib/coach.ts` | AI coach: rules, data it may read, sending, undo |

## Email and password accounts (web version)

The Claude artifact uses the person's Claude account. For your own website, LifeOS has its own accounts:

1. Create a separate Supabase project for LifeOS in an EU or Swiss region.
2. Run `supabase/migrations/0001_lifeos.sql` in it. Its rules let people read only their own rows.
3. In Supabase, set the minimum password length to 10, keep email confirmation on, and add your website address under Authentication, URL configuration.
4. Copy `.env.example` to `.env.local`, fill in the project URL and the **publishable** key, and run `npm run build`.
5. Put `dist/index.html` on an HTTPS website.

LifeOS can hold health data. Before other people use it, publish a privacy policy and check the data protection rules that apply to you.

## Good to know

- Opened as a Claude artifact, data is saved in your private space and the coach works.
- Opened anywhere else, data stays in that browser (`localStorage`) and the coach is off. It would need its own server with an API key; never put a key in this code.
- A new theme is one more `[data-look="name"]` block in `tokens.css`.
