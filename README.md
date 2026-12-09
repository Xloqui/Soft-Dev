# CIT-U Campus Lost and Found System
Software Development 1 Project

A web app that connects students who lost something on campus with the staff who manage found items. Students report lost items, staff check them against found items and notify the student, and the student proves ownership before staff approve the claim and record the return.

> **Rule:** students must **not** be able to browse or search the list of found items, because that invites false claims. Students only see the items staff matched to **their own** report. Every page we build must follow this rule.

## Building Admins
Each building has its own admin account. Admins post the items found in their building, and students pick up approved items at that building's office.

| Admin login | Handles items found in | Pickup office |
|---|---|---|
| `gle` | GLE Building | GLE building lost and found office |
| `nge` | NGE Building | NGE building lost and found office |
| `acad` | ACAD Building | ACAD building lost and found office |
| `citu` | Elsewhere on campus (outside the buildings) | CIT-U main lost and found office |

- Each admin only sees and manages **their own building's** found items, claims, and returns.
- Students choose a **Building** on their lost report. A stated building sends the report **only** to that admin. **Not sure** sends it to **all** admins.
- An admin can only match a report with found items from their own building.

## Tech Stack
- **Frontend:** React (Vite), React Router, Motion (animations), plain CSS (`src/index.css`). Design notes: [docs/UI_DESIGN.md](docs/UI_DESIGN.md)
- **Backend:** Supabase (login with school email verification, PostgreSQL database, private photo storage), through `src/data/store.js`
- **Hosting (Phase 3):** Vercel or GitHub Pages

## Prerequisites
- Node.js LTS (**22.22 or newer**): check with `node -v`
- Git: check with `git --version`
- VS Code with the ESLint, Prettier, and ES7+ React snippets extensions
- Git set up with the **same email as your GitHub account**, so your commits count:
  ```bash
  git config --global user.name "Your Name"
  git config --global user.email "you@example.com"
  ```

## Getting Started
```bash
1.) Clone the repo
    git clone https://github.com/Xloqui/Soft-Dev.git
    cd Soft-Dev
2.) Type in the terminal:
    git checkout main
    git pull
    npm install   ##Downloads React, Vite, React Router, Supabase, ESLint
3.) Create a file named .env.local next to package.json (ask Walter for the two values):
    VITE_SUPABASE_URL=https://xxxx.supabase.co
    VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
4.) Type in the terminal:
    npm run dev
5.) Open http://localhost:5173. You should see the login page.
```
`.env.local` is ignored by Git. Never commit it. The database setup is in [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).

**Test logins**
- Staff: open **/staff-login** (e.g. http://localhost:5173/staff-login) and use your building's username (`gle`, `nge`, `acad`, or `citu`). Passwords are shared privately within the team, never in this repo.
- Student: click **Create one**, sign up with a **@cit.edu** email, click the link in the verification email, then log in with that email

Everyone shares the same online database, so the data you add is seen by the whole team.

## Project Structure
```
src/
├── pages/        # One file per screen: auth/, student/, admin/
├── layouts/      # Page shells: header + menu (StudentLayout, AdminLayout)
├── components/   # Reusable UI pieces (app frame and menu, cards, dialogs, icons, status pills)
├── data/         # store.js = all data + actions; useStore() hook
├── lib/          # Small helpers (dates, matching rules, buildings, photos, toast)
├── App.jsx       # All routes
└── index.css     # All styles
legacy/           # Old plain-JS version, for reference only
```

## Team Ownership (Phase 1: UI)
| Area | Files | Branch | Owner |
|---|---|---|---|
| Login, routing, header/menu | `pages/auth/`, `layouts/`, `App.jsx` | `loquinario` | _Hans Justin Loquinario_ |
| Student pages (report, my reports, claims) | `pages/student/`, `LostReportCard`, `ClaimDialog` | `Flores` | _Stefanny Jean Flores_ |
| Staff: found items & returns | `pages/admin/FoundItems`, `Returns`, `ItemCard`, `AddFoundItemDialog` | `punay` | _Sef Punay_ |
| Staff: student requests & claims review | `pages/admin/StudentRequests`, `Claims`, `RequestCard`, `lib/matching.js` | `coraza` | _Mitch Walter Coraza_ |
| Data & Supabase (Phase 2), ERD | `data/` | `surname` | _Name_ |

## Workflow: What Everyone Must Do
1. **Never commit directly to `main`.** Work on your own branch (your surname), made from the latest `main`:
   ```bash
   git checkout main
   git pull
   git checkout -b your-surname
   ```
2. **Work mostly in your own files** (see Team Ownership) to avoid merge conflicts.
3. **Commit small and often** with clear messages, e.g. `feat: add claim status filter`.
   Prefixes: `feat:` new feature · `fix:` bug fix · `style:` CSS/layout · `refactor:` cleanup · `docs:` README
4. **Run `npm run lint`** and fix all errors before pushing.
5. **Push your branch** with `git push -u origin your-surname`.
6. **Open a pull request into `main`** on GitHub. Ask at least one teammate to review it before merging.
7. **Keep your branch up to date** with `main` regularly:
   ```bash
   git checkout main
   git pull
   git checkout your-surname
   git merge main
   ```
8. After your PR is merged, update your branch again (step 7) before starting new work.

## Conventions
- Component files use PascalCase (`ItemCard.jsx`); other files and folders use camelCase/lowercase.
- Style with the existing classes in `src/index.css` (`card`, `btn`, `pill`, `note`, `empty`...) and its colour variables (`--maroon`, `--gold`...). No Tailwind.
- Icons: `<Icon name="lock" />` from `src/components/Icon.jsx`, not emoji.
- Read and change data only through `useStore()`:
  ```jsx
  const { state, session, act } = useStore();   // act.addLostReport({...})
  ```
  New actions go in `src/data/store.js` (they are async: `const result = await act.submitClaim(...)`).
  Never call Supabase directly from a page.
- `ItemCard` (full found-item details) is for **staff pages only**.
- Add your routes to `src/App.jsx` in your own block. If you get a merge conflict there, keep **both** sides' routes.
- Images go in `public/assets/` and are used as `/assets/name.png`.
- Never commit `.env` files, `node_modules`, or `dist`.
- Format on save with Prettier, and fix ESLint warnings before opening a PR.

## Troubleshooting
- **`'...\node_modules\.bin\' is not recognized`?** Your folder path has a `&` in it (e.g. `Campus L&F`). Rename the folder without `&`, reopen it in VS Code, and run `npm run dev` again.
- **`npm run dev` fails after pulling?** Run `npm install` again, since someone may have added a package.
- **`'npm' is not recognized`?** Install Node.js, then close and reopen VS Code.
- **PowerShell says `running scripts is disabled on this system`?** Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.
- **Blank page?** Press F12 → Console and read the red error.
- **"The app isn't connected to the database yet"?** Your `.env.local` is missing or misspelled. Fix it, then stop and restart `npm run dev`.
- **Verification email never arrives?** The free Supabase email only sends to Supabase team members (about 2 per hour). Ask Walter to invite your school email to the Supabase project.
- **Not sure which branch you're on?** Run `git branch`; the current one has a `*`.

## Documents
- Pitch Presentation
