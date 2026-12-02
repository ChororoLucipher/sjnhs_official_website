# Project Corrections and User-Specific Rules

This file records reusable corrections supplied by the user so the same mistakes are not repeated.

## How to maintain this file

- Add a rule when the user corrects a recurring or project-wide behavior, coding convention, design decision, workflow, or architectural choice.
- Write each rule as a clear, actionable instruction.
- Preserve existing rules. Do not silently delete, weaken, or rewrite them.
- If a new correction conflicts with an existing rule, ask the user which one takes precedence before changing either rule.
- For a one-off correction that does not establish a reusable preference, fix the immediate issue without turning it into a permanent rule.
- Consult this file before relevant implementation work.

## Confirmed rules

1. The application must keep the frontend and backend in separate top-level folders named `frontend` and `backend`.
2. Use React for the frontend and Node.js for the backend.
3. Use Supabase as the database platform.
4. Never access, read, create, modify, copy, move, rename, or delete `.env` files or environment-specific `.env` variants.
5. Ask the user for clarification before building when important requirements are missing or ambiguous.
6. Build reusable React components, including shared navigation and layout elements, rather than duplicating UI.
7. Use Tailwind CSS utility classes directly in JSX for component styling; do not substitute `@apply` for this approach.
8. Align the application's theme with colors derived from the user's school logo. Ask for the logo if it is not available; do not invent the official palette.
9. Record future reusable user corrections in this file and apply them in later work.

## Future corrections

Add new dated entries below. Do not invent dates or claim a rule was added unless this file was actually updated.

- **2026-11-30:** Keep the project outside OneDrive-synced folders. Do not create application files or install dependencies inside OneDrive.
- **2026-11-30:** For a new page design, show the user a mockup outside the site first. When the user requests changes, show a revised mockup. Do not change site files, including assets, until the user approves the latest mockup; choosing a layout or answering questions is not approval to build.
- **2026-11-30:** The user repeated rule 4: never touch any `.env` file. The user creates and edits it; only give variable names and purposes.
- **2026-11-30:** Both the registrar and the advisers can add students to the system.
- **2026-11-30:** Store student photos in Cloudinary, not in Supabase.
- **2026-11-30:** Only the principal can reset users' passwords.
- **2026-11-30:** The login form is reached by clicking Faculty under LINK in the navigation bar.
- **2026-11-30:** Show a loading state only while there is a real delay waiting for the database or backend, and remove it as soon as the response arrives. Loading must never cause a delay: no minimum display time, and do not block a page or form that can already be shown.
- **2026-11-30:** Save student photos in the `sjnhs` folder in Cloudinary.
- **2026-11-30:** Advisers can print the QR codes of the students enrolled in their own section. The registrar can print any student's QR code.
- **2026-11-30:** Advisers can only print the list of their students' QR codes; they have no other QR code actions. Each student's printed QR code is 2 x 2 inches. (Size changed on 2026-12-02; see below.)
- **2026-11-30:** The principal creates guard accounts. After login, a guard sees only the gate attendance monitor.
- **2026-11-30:** The gate monitor shows a scanned student's photo, full name, grade and section only if the student is truly enrolled, and removes them after 5 seconds for privacy. Do not show the LRN. Scans come from a USB QR scanner, and the system decides time in or time out automatically.
- **2026-11-30:** Gate times (Philippine time): morning is 6:00 to 11:30 AM and afternoon is 12:00 to 2:30 PM. A scan at least 10 minutes after the last one switches between time in and time out; an earlier scan records nothing. Between 11:30 AM and 12:00 PM, and after 2:30 PM, accept time out only. The first scan of the afternoon is always time in, even if the student did not time out in the morning.
- **2026-11-30:** Logins use a signed JWT (`jsonwebtoken`) plus a live database session; keep both checks. Log out the principal, registrar and advisers after 30 minutes without use. Guards are not logged out for being idle.
- **2026-11-30:** Do not push to GitHub unless the user tells you to push. Approval to push once does not cover later changes.
- **2026-12-01:** Attendance counts for the principal: no time in all day is 1 absence; time in for only the morning or only the afternoon is a half-day absence (0.5). Late is a first time in after 7:45 AM, or after 1:15 PM in the afternoon. School days are Monday to Friday, except no-class days the principal adds. Counting starts on the first gate scan of the school year. Students who leave are counted until their leaving date. Show numbers first, and names only after clicking a section.
- **2026-12-01:** In attendance counts, a time out after 2:30 PM also counts as present in the afternoon, when the student had not scanned out earlier. Late still uses time in only.
- **2026-12-01:** The principal adds, edits and deletes memorandums and orders with year, number, title and link. The number has digits only and is used once per year for each type. The link must be a Google Drive link of a PDF file. Everyone can see them on the public Memorandum and Orders pages.
- **2026-12-02:** The adviser's printed QR codes are 1 x 1 inch, 35 per A4 bond paper (5 across, 7 down), so a page holds as many as possible. This replaces the 2 x 2 inch size in the 2026-11-30 rule.
