# StudySync

StudySync helps university students discover course-based study groups, find overlapping availability, request membership, schedule study sessions, and respond to invitations.

**CS 409 — The Art of Web Programming, Fall 2026**

- [Hosted application](https://studysync-dkme.onrender.com/)
- [Source repository](https://github.com/dthaker7/studysync)

## Implemented user flows

1. Sign up or log in using email and password.
2. Choose courses, study preferences and time zone.
3. Select and save weekly availability.
4. Discover and search actual study groups in enrolled courses, ranked by shared availability.
5. Create a group or request membership; organizers approve or decline pending requests.
6. Propose study sessions during shared free time and save meeting links and agendas.
7. RSVP to sessions and see upcoming sessions and memberships on the dashboard.

## Architecture

React and responsive CSS provide the frontend. Next.js App Router and TypeScript provide the JavaScript runtime backend, REST route handlers and server actions. Supabase provides authentication, PostgreSQL, row-level security and database functions. Render hosts the application; GitHub Actions runs lint and production builds.

The browser calls the application REST API from the group search interface using fetch. Server-rendered pages and REST routes share the group query service. REST mutation endpoints and server actions share the same workflow service, authorization and validation; Supabase's PostgreSQL-backed REST interface and RPCs persist data.

## REST API

| Method and route | Description |
|---|---|
| GET /api/health | Public application health status |
| GET /api/groups | Authenticated group collection for enrolled courses |
| GET /api/groups?course=UUID | Authenticated collection filtered to an enrolled course |
| POST /api/groups | Create a group (course, name, focus, size, description) |
| POST /api/groups/:id/requests | Request membership or cancel with a boolean cancel field |
| PATCH /api/groups/:id/requests/:requestId | Organizer approves or rejects using boolean approve |
| POST /api/groups/:id/sessions | Schedule a session (title, start, duration, url, agenda) |
| PUT /api/groups/:id/sessions/:sessionId/rsvp | Save response (going, maybe, cant_go) |

The group collection returns JSON with a groups array. Missing authentication returns 401; requesting an unenrolled course returns 403; database failures return 500. Queries use the authenticated Supabase client, not a privileged service key.

## Design and heuristic revisions

StudySync uses consistent navigation, clear labels and visible feedback to help students progress from profile setup to scheduling. Responsive layouts adapt to narrower screens. The availability grid emphasizes the selection task; suggested groups display shared hours rather than opaque scores.

The following implemented revisions address findings from an AI-assisted self-evaluation of the interface. These findings are distinct from the November 17 peer evaluation.

| Nielsen heuristic | Issue | Revision |
|---|---|---|
| Visibility of system status | Submitting a form did not consistently communicate progress or success | Pending button labels, disabled repeated submissions, and success banners |
| User control and freedom | Clearing a timetable required individual clicks | Clear all and Reset changes controls |
| Recognition rather than recall | Availability relied on color alone | Checkmarks, legend, selected-hour count |
| Error prevention | Users could select durations exceeding the shared time | Duration options restricted to contiguous shared availability; server validation retained |
| Consistency and standards | Current tabs and keyboard focus were not consistently conveyed | Active states, aria-current and focus-visible styles |

## Local development

1. Use Node.js 22–24 and run `npm ci`.
2. Create a Supabase project and apply both SQL migrations in `supabase/migrations/` in filename order.
3. Copy `.env.example` to `.env.local` and configure the Supabase URL and publishable key.
4. Configure allowed authentication redirect URLs for your local/hosted application.
5. Run `npm run dev` and visit http://localhost:3000.

Protected workflows require a configured Supabase project and a signed-in account.

## Validation

```sh
npm run lint
npm run build
```

GitHub Actions runs both checks. Database integration checks exercised atomic availability replacement, timezone overlap, join requests, cancellation, organizer approval, unauthorized approval rejection, session persistence, RSVP persistence and member-only access, with temporary test data rolled back.

For browser acceptance testing, use two accounts enrolled in the same course. Complete onboarding, save intersecting availability, create a group, request membership, approve the request, schedule a session and RSVP. Refresh after each mutation to verify persistence. Check desktop and mobile layouts and verify the REST search results and empty states.

## Data safety and limitations

Never commit secrets or real student records. Authentication and authorization are distinct: the database checks membership and ownership for restricted operations. The current course catalog is limited to the four configured courses. Matching uses the current week's shared time slots; notifications and automated reminders are not implemented.

The hosted service uses Render's free tier and may take time to wake up after inactivity. GitHub grader account uiucwp has read access.
