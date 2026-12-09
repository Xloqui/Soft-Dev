# Supabase Setup Guide

Step-by-step setup of the Phase 2 database. One person (the Data & Supabase lead) does this once; teammates only need the two keys in step 7.

What you'll have at the end: the database tables, access rules, photo storage, the 4 admin accounts, and student sign-up with school email verification.

> The database design is explained in [`ERD.md`](ERD.md). The SQL is [`supabase/schema.sql`](../supabase/schema.sql).

---

## Before you start: two things to decide

**1. The school email domain.** The SQL uses `cit.edu` (students sign up as `name@cit.edu`). Check what your school emails really end with. If it's different, change this line in `supabase/schema.sql` before running it:

```sql
('student_email_domain', 'cit.edu');
```

**2. The admin login emails.** Supabase logs everyone in with an email, so each admin username needs an email behind it. Admins still type `gle` and their password in the app; the app looks up the email.

The SQL uses Gmail "plus" addresses: `citlostfound+gle@gmail.com`, `+nge`, `+acad`, `+citu`. All of them deliver to one inbox, `citlostfound@gmail.com`.

- Create that Gmail account for the team (or pick another inbox the team controls), and
- if you use a different address, change the four emails in this part of `schema.sql`:

```sql
insert into public.admin_accounts (email, username, building) values
  ('citlostfound+gle@gmail.com',  'gle',  'GLE'),
  ...
```

---

## Step 1: Create the project

1. Go to **https://supabase.com** → **Sign in** (use GitHub).
2. **New project**.
3. Fill in:
   - **Name:** `campus-lost-and-found`
   - **Database password:** click **Generate**, then save it somewhere safe (team password manager or private note). You rarely need it, but you can't see it again.
   - **Region:** **Southeast Asia (Singapore)**, the closest to Cebu.
4. **Create new project** and wait 1–2 minutes until it's ready.

## Step 2: Run the database SQL

1. Left sidebar → **SQL Editor** → **New query**.
2. Open `supabase/schema.sql` in VS Code, select all (`Ctrl+A`), copy, and paste it into the editor.
3. Click **Run** (or `Ctrl+Enter`).
4. You should see **Success. No rows returned**.

If it warns about "destructive operations", that's normal for setup: confirm and run.

**Check it worked:** left sidebar → **Table Editor**. You should see 11 tables: `admin_accounts`, `app_settings`, `buildings`, `claim_questions`, `claims`, `found_item_secrets`, `found_items`, `lost_reports`, `matches`, `notifications`, `profiles`. Open `buildings`: 4 rows (GLE, NGE, ACAD, CAMPUS).

Then **Storage**: 4 buckets, `avatars`, `claim-photos`, `found-photos`, `report-photos`, all marked private.

> **Run the SQL only once.** Running it again fails with "already exists". If you need to start over, see *Starting over* at the bottom.

## Step 3: Turn on email verification

1. **Authentication** → **Sign In / Providers** → **Email**.
2. Make sure **Enable Email provider** is ON and **Confirm email** is ON.
3. **Save**.

Now a student must click the link in their email before they can log in.

## Step 4: Set the website address

1. **Authentication** → **URL Configuration**.
2. **Site URL:** `http://localhost:5173` for now. (After deploying to Vercel, change this to the Vercel address.)
3. **Redirect URLs** → **Add URL**: `http://localhost:5173/**`
   Later also add your Vercel address, e.g. `https://your-app.vercel.app/**`.
4. **Save**.

This is where the "verify your email" and "reset your password" links send people.
The reset link opens `/reset-password`, so the Vercel address **must** be in Redirect URLs
(with `/**` at the end) or password reset won't work on the live site.

## Step 5: Create the 4 admin accounts

The SQL already knows which emails are admins; now create their logins.

1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. Email: `citlostfound+gle@gmail.com` · Password: a strong password (keep it private; never put it in the repo)
3. Tick **Auto Confirm User** (so no verification email is needed).
4. **Create user**.
5. Repeat for `+nge`, `+acad`, `+citu`.

**Check it worked:** **Table Editor** → `profiles`. You should see 4 rows with role `admin` and buildings GLE, NGE, ACAD, CAMPUS.

If you get an error like *"Please sign up with your CIT-U school email"*, the email you typed doesn't match `admin_accounts` exactly. Check spelling.

> Keep admin passwords out of GitHub and chat groups that outsiders can see. Each admin can change their password on the app's **Account** page.

## Step 6: Email sending (important for testing)

Supabase's built-in email service is only for trying things out:

- It **only sends to email addresses of your Supabase team members**, and
- only about **2 emails per hour**.

So a random student's verification email will **not** arrive yet.

**For testing now:** invite each teammate's school email to your Supabase organization (**Organization settings** → **Team** → **Invite**). Then they can sign up as students in the app with that email and receive the verification link.

**Before real students use it:** set up your own email sender under **Authentication** → **Emails** → **SMTP Settings** (for example Resend, Brevo, or a Gmail app password). We can do this together when the app is ready to deploy.

## Step 7: Get the keys for the app

1. **Project Settings** (gear icon) → **API Keys** (and **Data API** for the URL).
2. Copy:
   - **Project URL**, like `https://abcdxyz.supabase.co`
   - **Publishable key** (starts with `sb_publishable_`). If you only see the older keys, use the **anon public** key.
3. In the project folder in VS Code, create a file named **`.env.local`** (next to `package.json`):

```
VITE_SUPABASE_URL=https://abcdxyz.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxx
```

4. Make sure `.env.local` is **not** committed. Run `git status`; it must not appear. (Vite's default `.gitignore` already ignores `*.local`.)
5. Send the two values to teammates privately (group chat is fine; they're meant to be used in the browser and are protected by the access rules).

> **Never** copy the **secret** / **service_role** key into the app or GitHub. It skips every access rule.

## Step 8: Add teammates to the project

**Organization settings** → **Team** → **Invite** each member's email as **Developer**, so everyone can see the tables while building their part.

---

## Quick check (2 minutes)

In **SQL Editor**, run:

```sql
select username, email, building from admin_accounts;
select role, full_name, building from profiles;
select * from app_settings;
```

You should see the 4 admins in both lists and your email domain in the last one.

## Starting over

If something went wrong and you want a clean database: **Project Settings** → **General** → **Delete project**, then begin again at step 1. (Simplest for a school project; it takes 2 minutes.)

## How the app uses it

The app connects through `src/lib/supabase.js` and reads/writes only in `src/data/store.js`:

| Area | Uses |
|---|---|
| Log in / Sign up / Profile | Supabase Auth, `profiles`, `avatars` bucket, `admin_email_for()` |
| Student reports | `lost_reports`, `report-photos` bucket, `submit_claim()`, `cancel_claim()`, `answer_claim_question()` |
| Staff found items | `found_items`, `found_item_secrets`, `found-photos` bucket, `record_return()` |
| Staff requests and claims | `notify_match()`, `ask_claim_question()`, `decide_claim()` |
| Notifications | `notifications` |
