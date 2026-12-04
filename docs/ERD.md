# Database Design (ERD) – Campus Lost and Found System

Phase 2 database for Supabase (PostgreSQL). The SQL that builds it is [`supabase/schema.sql`](../supabase/schema.sql); this page describes the same design in plain words. Setup steps are in [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md).

**Decisions this design follows**
1. Students sign up with their **CIT-U school email** and must **verify it** before they can log in.
2. The team creates the **4 building admin accounts** (usernames `gle`, `nge`, `acad`, `citu`). Admins log in with username + password as before.
3. **Unclaimed items stay stored with no deadline.** Nothing is deleted automatically.
4. **Building rules:** each admin posts and manages only their building's items; a report with a building goes only to that building's admin; a "Not sure" report goes to all four; pickup is at the building's office.

![ERD](erd.png)

## Diagram

```mermaid
erDiagram
    BUILDINGS ||--o| ADMIN_ACCOUNTS : "has login"
    BUILDINGS ||--o| PROFILES : "managed by (admin)"
    BUILDINGS ||--o{ LOST_REPORTS : "lost in (empty = Not sure)"
    BUILDINGS ||--o{ FOUND_ITEMS : "holds"
    BUILDINGS ||--o{ NOTIFICATIONS : "admin inbox"
    PROFILES ||--o{ LOST_REPORTS : "files"
    PROFILES ||--o{ FOUND_ITEMS : "posts (admin)"
    PROFILES ||--o{ CLAIMS : "submits"
    PROFILES ||--o{ NOTIFICATIONS : "receives"
    FOUND_ITEMS ||--o| FOUND_ITEM_SECRETS : "has hidden details"
    LOST_REPORTS ||--o{ MATCHES : "is matched in"
    FOUND_ITEMS ||--o{ MATCHES : "is matched in"
    FOUND_ITEMS ||--o{ CLAIMS : "is claimed in"
    CLAIMS ||--o{ CLAIM_QUESTIONS : "staff ask"

    APP_SETTINGS {
        text key PK "student_email_domain"
        text value "cit.edu"
    }

    BUILDINGS {
        text code PK "GLE | NGE | ACAD | CAMPUS"
        text name
        text admin_name "e.g. GLE Admin"
        text office "pickup place"
    }

    ADMIN_ACCOUNTS {
        text email PK "login email of the admin"
        text username UK "gle | nge | acad | citu"
        text building FK "-> buildings.code"
    }

    PROFILES {
        uuid id PK "= Supabase auth user id"
        text role "student | admin"
        text student_id UK "students only"
        text full_name
        text building FK "admins only"
        text photo_path "avatars bucket"
        timestamptz created_at
    }

    LOST_REPORTS {
        bigint id PK
        uuid student_id FK "-> profiles.id"
        text item_name
        text category
        text color
        text building FK "empty = Not sure"
        text description
        timestamptz lost_at "not in the future"
        text photo_path "report-photos bucket"
        text status "open | matched"
        text staff_message
        timestamptz notified_at
        timestamptz edited_at
        timestamptz reopened_at "after a rejected claim"
        timestamptz created_at
    }

    FOUND_ITEMS {
        bigint id PK
        text building FK "set from the admin"
        uuid posted_by FK "-> profiles.id"
        text item_name
        text category
        text color
        text location "where it was found"
        text description "public details"
        text photo_path "found-photos bucket"
        text status "available | pending | approved | returned | unclaimed"
        timestamptz found_at
        timestamptz returned_at
        text released_by "staff name"
        uuid received_by FK "-> profiles.id"
        boolean id_checked
    }

    FOUND_ITEM_SECRETS {
        bigint found_item_id PK, FK "-> found_items.id"
        text hidden_details "staff only"
    }

    MATCHES {
        bigint id PK
        bigint lost_report_id FK "-> lost_reports.id"
        bigint found_item_id FK "-> found_items.id"
        uuid matched_by FK "-> profiles.id"
        text status "active | rejected"
        timestamptz created_at
    }

    CLAIMS {
        bigint id PK
        bigint found_item_id FK "-> found_items.id"
        uuid student_id FK "-> profiles.id"
        text proof "10+ characters"
        text proof_photo_path "claim-photos bucket"
        text status "pending | approved | rejected | cancelled"
        text reason "why rejected"
        uuid decided_by FK "-> profiles.id"
        timestamptz decided_at
        timestamptz created_at
    }

    CLAIM_QUESTIONS {
        bigint id PK
        bigint claim_id FK "-> claims.id"
        text question
        uuid asked_by FK "-> profiles.id"
        timestamptz asked_at
        text answer
        timestamptz answered_at
    }

    NOTIFICATIONS {
        bigint id PK
        uuid recipient_id FK "a student, or empty"
        text recipient_building FK "an admin inbox, or empty"
        text message
        boolean is_read
        timestamptz created_at
    }
```

## What changed from the first ERD

| Change | Why |
|---|---|
| New `buildings` table | Building names, admin names and pickup offices live in one place; other tables point to it |
| New `admin_accounts` table | Turns an admin username (`gle`) into its login email, and marks which sign-ups become admins |
| New `app_settings` table | Holds the school email domain that student sign-ups must use |
| `lost_reports.building` empty = Not sure | Replaces the `UNSURE` text code |
| Photos: `profiles.photo_path`, `lost_reports.photo_path`, `claims.proof_photo_path` | Profile photo, report photo, proof photo |
| `lost_reports.reopened_at` | Report goes back to waiting after a rejected claim |
| `matches.status` (`active` / `rejected`) | A rejected item is never matched to that report again |
| `claims.reason`, `cancelled` status | Rejection reason; students can cancel a claim |
| New `claim_questions` table | Staff can ask for more details and the student answers |
| `found_items.released_by`, `received_by`, `id_checked` | Return record: who handed it over, to whom, ID checked, date (`returned_at`) |

## Tables

### `app_settings`
| Column | Type | Notes |
|---|---|---|
| `key` | text, PK | `student_email_domain` |
| `value` | text | `cit.edu`. Change it here if the school domain is different |

### `buildings`: the four areas
| Code | Name | Admin |
|---|---|---|
| `GLE` | GLE Building | GLE Admin |
| `NGE` | NGE Building | NGE Admin |
| `ACAD` | ACAD Building | ACAD Admin |
| `CAMPUS` | Elsewhere on campus | CIT-U Admin |

`office` holds each building's pickup place, used in the "pick it up at…" message.

### `admin_accounts`: the four admin logins
| Column | Type | Notes |
|---|---|---|
| `email` | text, PK | The Supabase login email for that admin |
| `username` | text, unique | `gle`, `nge`, `acad`, `citu` |
| `building` | text, FK → buildings, unique | One admin per building |

Hidden from the app. The login page calls `admin_email_for('gle')` to get the email, then logs in with it.

### `profiles`: one row per account
| Column | Type | Notes |
|---|---|---|
| `id` | uuid, PK, FK → auth.users | Deleted with the account |
| `role` | text | `student` or `admin` |
| `student_id` | text, unique | Required for students |
| `full_name` | text | 2–60 characters |
| `building` | text, FK → buildings, unique | Required for admins |
| `photo_path` | text | `avatars` bucket |
| `created_at` | timestamptz | |

Created automatically when someone signs up (see *Sign-up rules*). Users can only change `full_name` and `photo_path`.

### `lost_reports`: what students lost
| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `student_id` | uuid, FK → profiles | Set to the logged-in student |
| `item_name` | text | 1–60 characters |
| `category` | text | One of the 8 categories |
| `color` | text | Optional |
| `building` | text, FK → buildings | Empty = Not sure (all admins see it) |
| `description` | text | Includes where exactly it was lost |
| `lost_at` | timestamptz | Can't be in the future |
| `photo_path` | text | `report-photos` bucket, optional |
| `status` | text | `open` (waiting) or `matched` |
| `staff_message` | text | Note from staff when they match |
| `notified_at`, `edited_at`, `reopened_at`, `created_at` | timestamptz | |

Students can edit a report only while it is `open`, and remove it unless a claim for it is pending or approved.

### `found_items`: what staff recorded
| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `building` | text, FK → buildings | Filled in from the admin's account |
| `posted_by` | uuid, FK → profiles | Filled in automatically |
| `item_name`, `category`, `color` | text | |
| `location` | text | Where it was found |
| `description` | text | Details anyone could see on the item |
| `photo_path` | text | `found-photos` bucket |
| `status` | text | `available`, `pending` (claim in review), `approved` (ready for pickup), `returned`, `unclaimed` |
| `found_at` | timestamptz | |
| `returned_at` | timestamptz | Return record: date |
| `released_by` | text | Return record: staff member's name (the building account is shared) |
| `received_by` | uuid, FK → profiles | Return record: the student, taken from the approved claim |
| `id_checked` | boolean | Return record: school ID was checked |

Staff can switch an item between `available` and `unclaimed` themselves. `pending`, `approved` and `returned` only happen through claims and returns. **Unclaimed items are kept with no deadline.**

### `found_item_secrets`: hidden verification details
| Column | Type | Notes |
|---|---|---|
| `found_item_id` | bigint, PK + FK → found_items | One row per item |
| `hidden_details` | text | Used to check a student's proof. Staff only |

### `matches`
| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `lost_report_id` | bigint, FK → lost_reports | |
| `found_item_id` | bigint, FK → found_items | |
| `matched_by` | uuid, FK → profiles | |
| `status` | text | `active`, or `rejected` after the student's claim for it was rejected |
| `created_at` | timestamptz | |

Unique on (`lost_report_id`, `found_item_id`). A "Not sure" report can have matches from several buildings.

### `claims`
| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `found_item_id` | bigint, FK → found_items | |
| `student_id` | uuid, FK → profiles | |
| `proof` | text | 10–500 characters |
| `proof_photo_path` | text | `claim-photos` bucket, optional |
| `status` | text | `pending`, `approved`, `rejected`, `cancelled` |
| `reason` | text | Rejection reason shown to the student |
| `decided_by` | uuid, FK → profiles | |
| `decided_at`, `created_at` | timestamptz | |

Only **one pending claim per item** at a time. A student whose claim was rejected can't claim that item again.

### `claim_questions`
| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `claim_id` | bigint, FK → claims | |
| `question`, `asked_by`, `asked_at` | | From staff |
| `answer`, `answered_at` | | From the student |

One open question at a time per claim.

### `notifications`
| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `recipient_id` | uuid, FK → profiles | A student's notice |
| `recipient_building` | text, FK → buildings | A building admin's inbox |
| `message` | text | |
| `is_read` | boolean | The only thing users can change |
| `created_at` | timestamptz | |

Exactly one of `recipient_id` / `recipient_building` is set.

## Sign-up rules

| Sign-up email | Result |
|---|---|
| Listed in `admin_accounts` | Admin profile for that building |
| Ends with `@cit.edu` (the setting) | Student profile; needs full name and student ID; must verify the email before logging in |
| Anything else | Refused: "Please sign up with your CIT-U school email" |

## Actions (database functions)

Steps that change several tables run as one function, so they finish completely or not at all. The app calls them with `supabase.rpc(...)`.

| Function | Who | What it does |
|---|---|---|
| `notify_match(report, items, message)` | Admin | Matches own-building items to a report, marks it matched, notifies the student |
| `submit_claim(item, proof, photo)` | Student | Only for items matched to them; item becomes `pending`; notifies the building |
| `cancel_claim(claim)` | Student | Withdraws a pending claim; item back to `available` |
| `ask_claim_question(claim, question)` | Admin | Asks for more details |
| `answer_claim_question(claim, answer)` | Student | Answers the open question |
| `decide_claim(claim, approve, reason)` | Admin | Approve: item `approved`, other pending claims rejected. Reject: item back to `available`, match marked rejected, report reopened if nothing else is matched |
| `record_return(item, staff name, id checked)` | Admin | Saves the return record; item `returned` |
| `admin_email_for(username)` | Anyone | Login page: admin username → email |

## Who can see what (Row Level Security)

| Table | Students | Building admins |
|---|---|---|
| `profiles` | Their own | All (to show names) |
| `lost_reports` | Their own; edit while `open` | Their building's **and** Not sure reports |
| `found_items` | **Only items matched to them or that they claimed** | Their building's items |
| `found_item_secrets` | **Never** | Their building's items |
| `matches` | Active matches on their reports | Matches on their items or reports |
| `claims`, `claim_questions` | Their own | For their building's items |
| `notifications` | Their own | Their building's inbox |
| `buildings`, `app_settings` | Read | Read |
| `admin_accounts` | Never | Never |

Photo buckets (all private): `found-photos/<building>/…` (staff of that building; students only for items they can see), `report-photos/<user id>/…`, `claim-photos/<user id>/…`, `avatars/<user id>/…` (owner; staff can view).

These rules make the professor's rule hold **in the database**, not just in the UI: even a student using the browser's developer tools can't list found items or read hidden details.

## From the app today → database

| App (`store.js`) | Database |
|---|---|
| `accounts` (plain passwords) | Supabase Auth (hashed passwords, email verification) + `profiles` |
| Admin accounts `gle`/`nge`/`acad`/`citu` | `admin_accounts` + Auth users made by the team |
| `items[].hidden` | `found_item_secrets.hidden_details` |
| Photos stored as text (data URLs) | Files in Storage; the path is saved in `photo_path` columns |
| `lost[].matched` / `lost[].rejectedItems` | `matches` rows with `status` `active` / `rejected` |
| `claims[].questions` | `claim_questions` rows |
| `items[].returnRecord` | `found_items.returned_at`, `released_by`, `received_by`, `id_checked` |
| `notes[]` owner `#staff:GLE` | `notifications.recipient_building = 'GLE'` |
| `ownerName` copies | Looked up from `profiles.full_name` |
