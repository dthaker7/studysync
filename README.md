# StudySync

StudySync helps online graduate students form course-based study groups around real schedule overlap, propose sessions, and RSVP in their own time zones.

**Live site:** [studysync-dkme.onrender.com](https://studysync-dkme.onrender.com)

## Current foundation

- Responsive landing page based on the validated prototype
- Supabase email/password sign-up with immediate onboarding, login, logout, and session refresh
- Course and preference onboarding
- Interactive weekly availability grid
- Suggested-group and dashboard views
- PostgreSQL schema with row-level security for groups, requests, sessions, RSVPs, and posts
- GitHub Actions checks for lint and production builds

## Stack

- Next.js App Router and TypeScript
- React and responsive custom CSS
- Supabase Auth and PostgreSQL
- Vercel-ready deployment

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Supabase project and run `supabase/migrations/202612070001_initial_schema.sql` in its SQL editor.

3. Copy `.env.example` to `.env.local` and add the Supabase project URL and publishable key.

4. In Supabase Auth URL configuration, add `http://localhost:3000/auth/callback` as an allowed redirect URL.

5. Start the app:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000).

Without environment variables, public pages and the dashboard render in preview mode; account creation and saved data remain disabled.

## Commands

```bash
npm run dev
npm run lint
npm run build
```

## Data safety

Do not commit `.env.local`, Supabase secrets, or real student records. Demo data should remain fictional.

## Roadmap

- Persist and rank group matches by shared availability
- Group creation and organizer approval workflow
- Group calendar, session proposals, and RSVP updates
- Notifications and email reminders
- End-to-end Playwright coverage
