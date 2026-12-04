-- =====================================================================
--  CIT-U Campus Lost and Found System – Supabase database setup
--  Run this whole file once in Supabase: SQL Editor → New query → Run.
--  See docs/SUPABASE_SETUP.md for the full step-by-step guide.
--
--  Sections
--    1. Settings and lookup tables (settings, buildings, admin accounts)
--    2. Main tables (profiles, lost reports, found items, matches, claims, ...)
--    3. Helper functions (who is logged in, notifications)
--    4. Triggers (new accounts, report checks, found item defaults)
--    5. Actions that change several tables at once (match, claim, decide, return)
--    6. Access rules (Row Level Security)
--    7. Photo storage (buckets and their rules)
-- =====================================================================


-- =====================================================================
-- 1. SETTINGS AND LOOKUP TABLES
-- =====================================================================

-- App-wide settings. Change the school email domain here if needed.
create table public.app_settings (
  key   text primary key,
  value text not null
);

insert into public.app_settings (key, value) values
  ('student_email_domain', 'cit.edu');   -- students must sign up with name@cit.edu (confirm with your school)

-- The four areas, each handled by its own admin account.
create table public.buildings (
  code       text primary key,
  name       text not null,
  admin_name text not null,
  office     text not null
);

insert into public.buildings (code, name, admin_name, office) values
  ('GLE',    'GLE Building',        'GLE Admin',   'the GLE building lost and found office'),
  ('NGE',    'NGE Building',        'NGE Admin',   'the NGE building lost and found office'),
  ('ACAD',   'ACAD Building',       'ACAD Admin',  'the ACAD building lost and found office'),
  ('CAMPUS', 'Elsewhere on campus', 'CIT-U Admin', 'the CIT-U main lost and found office');

-- Which login emails belong to the building admins.
-- Admins type their username (gle, nge, acad, citu); the app looks up the email here.
-- Change the emails to ones your team controls BEFORE creating the admin users (see the setup guide).
create table public.admin_accounts (
  email    text primary key,
  username text not null unique,
  building text not null unique references public.buildings (code)
);

insert into public.admin_accounts (email, username, building) values
  ('citlostfound+gle@gmail.com',  'gle',  'GLE'),
  ('citlostfound+nge@gmail.com',  'nge',  'NGE'),
  ('citlostfound+acad@gmail.com', 'acad', 'ACAD'),
  ('citlostfound+citu@gmail.com', 'citu', 'CAMPUS');


-- =====================================================================
-- 2. MAIN TABLES
-- =====================================================================

-- One row per account, linked to Supabase Auth (auth.users).
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        text not null check (role in ('student', 'admin')),
  student_id  text unique,                                  -- students only, e.g. 2021-00001
  full_name   text not null check (char_length(full_name) between 2 and 60),
  building    text unique references public.buildings (code), -- admins only
  photo_path  text,                                         -- avatars bucket
  created_at  timestamptz not null default now(),
  constraint student_has_id check (role <> 'student' or student_id is not null),
  constraint admin_has_building check (role <> 'admin' or building is not null)
);

-- What students lost. building is NULL when the student chose "Not sure" (all admins see it).
create table public.lost_reports (
  id            bigint generated always as identity primary key,
  student_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  item_name     text not null check (char_length(item_name) between 1 and 60),
  category      text not null check (category in ('Bags', 'Electronics', 'IDs & Cards', 'Keys', 'Clothing', 'Books & Notes', 'Water Bottles', 'Other')),
  color         text check (char_length(color) <= 30),
  building      text references public.buildings (code),
  description   text not null check (char_length(description) between 1 and 400),
  lost_at       timestamptz not null,
  photo_path    text,                                       -- report-photos bucket
  status        text not null default 'open' check (status in ('open', 'matched')),
  staff_message text,
  notified_at   timestamptz,
  edited_at     timestamptz,
  reopened_at   timestamptz,                                -- set when a rejected claim puts it back on the list
  created_at    timestamptz not null default now()
);

-- What staff recorded. building and posted_by are filled in automatically from the admin's account.
create table public.found_items (
  id          bigint generated always as identity primary key,
  building    text not null references public.buildings (code),
  posted_by   uuid references public.profiles (id) on delete set null,
  item_name   text not null check (char_length(item_name) between 1 and 60),
  category    text not null check (category in ('Bags', 'Electronics', 'IDs & Cards', 'Keys', 'Clothing', 'Books & Notes', 'Water Bottles', 'Other')),
  color       text check (char_length(color) <= 30),
  location    text not null check (char_length(location) between 1 and 80),
  description text not null check (char_length(description) between 1 and 400),
  photo_path  text,                                         -- found-photos bucket
  status      text not null default 'available' check (status in ('available', 'pending', 'approved', 'returned', 'unclaimed')),
  found_at    timestamptz not null default now(),
  -- Return record (filled in by record_return)
  returned_at timestamptz,
  released_by text,                                         -- name of the staff member (building accounts are shared)
  received_by uuid references public.profiles (id) on delete set null,
  id_checked  boolean not null default false
);

-- Hidden verification details: staff only, so it lives in its own table that students can never read.
create table public.found_item_secrets (
  found_item_id  bigint primary key references public.found_items (id) on delete cascade,
  hidden_details text not null check (char_length(hidden_details) <= 300)
);

-- Which found items staff matched to which report.
-- status 'rejected' = the student's claim for it was rejected; it is never suggested to that report again.
create table public.matches (
  id             bigint generated always as identity primary key,
  lost_report_id bigint not null references public.lost_reports (id) on delete cascade,
  found_item_id  bigint not null references public.found_items (id) on delete cascade,
  matched_by     uuid references public.profiles (id) on delete set null,
  status         text not null default 'active' check (status in ('active', 'rejected')),
  created_at     timestamptz not null default now(),
  unique (lost_report_id, found_item_id)
);

-- A student's request to take an item.
create table public.claims (
  id               bigint generated always as identity primary key,
  found_item_id    bigint not null references public.found_items (id) on delete restrict,
  student_id       uuid not null references public.profiles (id) on delete cascade,
  proof            text not null check (char_length(proof) between 10 and 500),
  proof_photo_path text,                                    -- claim-photos bucket
  status           text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  reason           text check (char_length(reason) <= 200), -- rejection reason shown to the student
  decided_by       uuid references public.profiles (id) on delete set null,
  decided_at       timestamptz,
  created_at       timestamptz not null default now()
);

-- Only one claim per item can be under review at a time.
create unique index one_pending_claim_per_item on public.claims (found_item_id) where status = 'pending';

-- Questions staff ask about a claim, and the student's answers.
create table public.claim_questions (
  id          bigint generated always as identity primary key,
  claim_id    bigint not null references public.claims (id) on delete cascade,
  question    text not null check (char_length(question) between 5 and 200),
  asked_by    uuid references public.profiles (id) on delete set null,
  asked_at    timestamptz not null default now(),
  answer      text check (char_length(answer) <= 300),
  answered_at timestamptz
);

-- Notices for a student (recipient_id) or for a building admin's inbox (recipient_building).
create table public.notifications (
  id                 bigint generated always as identity primary key,
  recipient_id       uuid references public.profiles (id) on delete cascade,
  recipient_building text references public.buildings (code),
  message            text not null,
  is_read            boolean not null default false,
  created_at         timestamptz not null default now(),
  constraint one_recipient check ((recipient_id is null) <> (recipient_building is null))
);

-- Indexes to keep pages fast as data grows
create index on public.lost_reports (student_id);
create index on public.lost_reports (building, status);
create index on public.found_items (building, status);
create index on public.matches (found_item_id);
create index on public.claims (found_item_id);
create index on public.claims (student_id);
create index on public.claim_questions (claim_id);
create index on public.notifications (recipient_id, created_at desc);
create index on public.notifications (recipient_building, created_at desc);


-- =====================================================================
-- 3. HELPER FUNCTIONS
-- =====================================================================

-- Role of the logged-in user: 'student', 'admin', or NULL.
create function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from profiles where id = auth.uid()), false)
$$;

-- Building of the logged-in admin (NULL for students).
create function public.my_building() returns text
language sql stable security definer set search_path = public as $$
  select building from profiles where id = auth.uid()
$$;

-- Lets the login page turn an admin username (e.g. "gle") into its login email.
create function public.admin_email_for(p_username text) returns text
language sql stable security definer set search_path = public as $$
  select email from admin_accounts where username = lower(trim(p_username))
$$;

create function public.building_label(p_code text) returns text
language sql stable set search_path = public as $$
  select coalesce((select name from buildings where code = p_code), 'Building not sure')
$$;

create function public.pickup_office(p_code text) returns text
language sql stable set search_path = public as $$
  select coalesce((select office from buildings where code = p_code), 'the campus lost and found office')
$$;

create function public.notify_student(p_student uuid, p_message text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (recipient_id, message) values (p_student, p_message)
$$;

create function public.notify_building(p_building text, p_message text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (recipient_building, message) values (p_building, p_message)
$$;

-- Notices about a report go to its building's admin, or to all admins when the building is "Not sure".
create function public.notify_report_admins(p_building text, p_message text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (recipient_building, message)
  select code, p_message from buildings where p_building is null or code = p_building
$$;

-- Cross-table checks used by the access rules in section 6. They run with owner rights so the
-- rules don't loop into each other (found_items ↔ claims ↔ matches).
create function public.admin_handles_item(p_item bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() and exists (select 1 from found_items where id = p_item and building = my_building())
$$;

create function public.admin_handles_report(p_report bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() and exists (select 1 from lost_reports where id = p_report and (building is null or building = my_building()))
$$;

create function public.owns_report(p_report bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from lost_reports where id = p_report and student_id = auth.uid())
$$;

-- A student can see a found item only if staff matched it to their report, or they claimed it.
create function public.student_can_see_item(p_item bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from matches m join lost_reports r on r.id = m.lost_report_id
                 where m.found_item_id = p_item and m.status = 'active' and r.student_id = auth.uid())
      or exists (select 1 from claims where found_item_id = p_item and student_id = auth.uid())
$$;

create function public.can_see_claim(p_claim bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from claims c where c.id = p_claim
                 and (c.student_id = auth.uid() or admin_handles_item(c.found_item_id)))
$$;

create function public.report_has_active_claim(p_report bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from matches m join claims c on c.found_item_id = m.found_item_id
                 join lost_reports r on r.id = m.lost_report_id
                 where m.lost_report_id = p_report and c.student_id = r.student_id and c.status in ('pending', 'approved'))
$$;

-- Status changes that belong to the actions in section 5 are only allowed from inside those actions.
create function public.allow_status_change() returns void
language sql as $$
  select set_config('app.via_action', 'on', true)
$$;


-- =====================================================================
-- 4. TRIGGERS
-- =====================================================================

-- When an Auth user is created, create their profile.
--  * Emails listed in admin_accounts become building admins.
--  * Everyone else must use the school email domain and gives full_name + student_id at sign-up.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_admin  admin_accounts;
  v_domain text := (select value from app_settings where key = 'student_email_domain');
begin
  select * into v_admin from admin_accounts where email = lower(new.email);

  if found then
    insert into profiles (id, role, full_name, building)
    values (new.id, 'admin', (select admin_name from buildings where code = v_admin.building), v_admin.building);
    return new;
  end if;

  if lower(new.email) not like '%@' || v_domain then
    raise exception 'Please sign up with your CIT-U school email (@%).', v_domain;
  end if;

  if nullif(trim(coalesce(new.raw_user_meta_data ->> 'student_id', '')), '') is null then
    raise exception 'Please enter your student ID.';
  end if;

  insert into profiles (id, role, full_name, student_id)
  values (
    new.id,
    'student',
    trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'student_id', '')), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Lost reports: the date can't be in the future; edits are timestamped.
create function public.check_lost_report() returns trigger
language plpgsql as $$
begin
  if new.lost_at > now() + interval '5 minutes' then
    raise exception 'The date lost cannot be in the future';
  end if;
  if tg_op = 'UPDATE' and auth.uid() = new.student_id then
    new.edited_at := now();
  end if;
  return new;
end;
$$;

create trigger check_lost_report
  before insert or update on public.lost_reports
  for each row execute function public.check_lost_report();

-- Tell the right admin(s) about new and edited reports.
create function public.announce_lost_report() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_name text := (select full_name from profiles where id = new.student_id);
begin
  if tg_op = 'INSERT' then
    perform notify_report_admins(new.building,
      format('New request from %s: lost "%s" (%s, %s).', v_name, new.item_name, new.category, building_label(new.building)));
  elsif auth.uid() = new.student_id then
    perform notify_report_admins(new.building,
      format('%s updated their request: lost "%s" (%s, %s).', v_name, new.item_name, new.category, building_label(new.building)));
  end if;
  return new;
end;
$$;

create trigger announce_lost_report
  after insert or update of item_name, category, color, building, description, lost_at, photo_path on public.lost_reports
  for each row execute function public.announce_lost_report();

-- Found items: building and poster come from the admin's own account.
-- Staff can switch an item between "available" and "unclaimed" directly; every other status change
-- (pending, approved, returned) only happens through the actions in section 5.
create function public.guard_found_item() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if is_admin() then
      new.building := my_building();
      new.posted_by := auth.uid();
    end if;
    new.status := 'available';
    return new;
  end if;

  if new.status is distinct from old.status
     and not (old.status in ('available', 'unclaimed') and new.status in ('available', 'unclaimed'))
     and coalesce(current_setting('app.via_action', true), '') <> 'on' then
    raise exception 'Use Claims or Returns to change an item to "%"', new.status;
  end if;
  return new;
end;
$$;

create trigger guard_found_item
  before insert or update on public.found_items
  for each row execute function public.guard_found_item();


-- =====================================================================
-- 5. ACTIONS THAT CHANGE SEVERAL TABLES AT ONCE
--    Each runs completely or not at all. Call them from the app with supabase.rpc('name', {...}).
-- =====================================================================

-- After a student's claim is rejected, the item clearly isn't theirs: mark the match rejected and,
-- if nothing else is matched, put the report back on the waiting list. Returns true if reopened.
create function public.reopen_after_rejection(p_student uuid, p_item bigint, p_item_name text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_report lost_reports;
begin
  select r.* into v_report
  from lost_reports r join matches m on m.lost_report_id = r.id
  where r.student_id = p_student and m.found_item_id = p_item and m.status = 'active'
  limit 1;
  if not found then return false; end if;

  update matches set status = 'rejected' where lost_report_id = v_report.id and found_item_id = p_item;

  if exists (select 1 from matches where lost_report_id = v_report.id and status = 'active') then
    return false;
  end if;

  update lost_reports set status = 'open', reopened_at = now() where id = v_report.id;
  perform notify_report_admins(v_report.building,
    format('%s''s request "%s" is back to waiting for review: their claim for "%s" was rejected.',
      (select full_name from profiles where id = p_student), v_report.item_name, p_item_name));
  return true;
end;
$$;

-- Staff tick the found items (from their own building) that match a report, and the student is told.
create function public.notify_match(p_report_id bigint, p_item_ids bigint[], p_message text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_building text := my_building();
  v_report   lost_reports;
  v_names    text;
begin
  if not is_admin() then raise exception 'Staff only'; end if;

  select * into v_report from lost_reports where id = p_report_id;
  if not found or (v_report.building is not null and v_report.building <> v_building) then
    raise exception 'Report not found';
  end if;
  if coalesce(array_length(p_item_ids, 1), 0) = 0 then
    raise exception 'Tick at least one found item that matches';
  end if;
  if exists (select 1 from unnest(p_item_ids) as x(id)
             where not exists (select 1 from found_items f
                               where f.id = x.id and f.building = v_building and f.status in ('available', 'pending'))) then
    raise exception 'You can only match open found items from your own building';
  end if;
  if exists (select 1 from matches where lost_report_id = p_report_id and found_item_id = any (p_item_ids) and status = 'rejected') then
    raise exception 'The student was already rejected for one of these items';
  end if;

  -- Replace this building's active matches; keep matches made by other buildings ("Not sure" reports are shared).
  delete from matches m using found_items f
  where m.lost_report_id = p_report_id and m.found_item_id = f.id and f.building = v_building
    and m.status = 'active' and not (m.found_item_id = any (p_item_ids));

  insert into matches (lost_report_id, found_item_id, matched_by)
  select p_report_id, id, auth.uid() from unnest(p_item_ids) as x(id)
  on conflict (lost_report_id, found_item_id) do nothing;

  update lost_reports
  set status = 'matched', staff_message = nullif(trim(p_message), ''), notified_at = now()
  where id = p_report_id;

  select string_agg(format('"%s" (%s, %s)', item_name, location, building_label(building)), ', ')
  into v_names from found_items where id = any (p_item_ids);

  perform notify_student(v_report.student_id,
    format('Staff found a possible match for your lost "%s": %s. You can claim it below.', v_report.item_name, v_names)
    || coalesce(' Staff note: ' || nullif(trim(p_message), ''), ''));
end;
$$;

-- A student claims an item that staff matched to one of their reports.
create function public.submit_claim(p_item_id bigint, p_proof text, p_proof_photo_path text default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_item  found_items;
  v_claim bigint;
begin
  if my_role() <> 'student' then raise exception 'Students only'; end if;

  select * into v_item from found_items where id = p_item_id for update;
  if not found or not exists (
    select 1 from matches m join lost_reports r on r.id = m.lost_report_id
    where m.found_item_id = p_item_id and m.status = 'active' and r.student_id = auth.uid()
  ) then
    raise exception 'You can only claim items staff matched to your report';
  end if;
  if v_item.status <> 'available' then raise exception 'This item can no longer be claimed'; end if;
  if exists (select 1 from claims where found_item_id = p_item_id and student_id = auth.uid() and status = 'rejected') then
    raise exception 'Your claim for this item was already rejected. Contact % if you have more proof.', pickup_office(v_item.building);
  end if;

  insert into claims (found_item_id, student_id, proof, proof_photo_path)
  values (p_item_id, auth.uid(), trim(p_proof), p_proof_photo_path)
  returning id into v_claim;

  perform allow_status_change();
  update found_items set status = 'pending' where id = p_item_id;

  perform notify_building(v_item.building,
    format('%s submitted a claim for "%s".', (select full_name from profiles where id = auth.uid()), v_item.item_name));
  return v_claim;
end;
$$;

-- A student withdraws their own claim while it's still under review.
create function public.cancel_claim(p_claim_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_claim claims;
  v_item  found_items;
begin
  select * into v_claim from claims where id = p_claim_id and student_id = auth.uid() for update;
  if not found or v_claim.status <> 'pending' then raise exception 'This claim can no longer be cancelled'; end if;

  update claims set status = 'cancelled', decided_at = now() where id = p_claim_id;

  select * into v_item from found_items where id = v_claim.found_item_id;
  perform allow_status_change();
  update found_items set status = 'available' where id = v_item.id and status = 'pending';

  perform notify_building(v_item.building,
    format('%s cancelled their claim for "%s".', (select full_name from profiles where id = auth.uid()), v_item.item_name));
end;
$$;

-- Staff ask the student for more details. The claim stays pending.
create function public.ask_claim_question(p_claim_id bigint, p_question text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_claim claims;
  v_item  found_items;
begin
  select c.* into v_claim from claims c join found_items f on f.id = c.found_item_id
  where c.id = p_claim_id and f.building = my_building() and is_admin();
  if not found or v_claim.status <> 'pending' then raise exception 'This claim is no longer being reviewed'; end if;
  if exists (select 1 from claim_questions where claim_id = p_claim_id and answer is null) then
    raise exception 'Wait for the student to answer your last question';
  end if;

  insert into claim_questions (claim_id, question, asked_by) values (p_claim_id, trim(p_question), auth.uid());

  select * into v_item from found_items where id = v_claim.found_item_id;
  perform notify_student(v_claim.student_id,
    format('Staff have a question about your claim for "%s": %s Answer it under your report below.', v_item.item_name, trim(p_question)));
end;
$$;

-- The student answers the open question on their own claim.
create function public.answer_claim_question(p_claim_id bigint, p_answer text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_claim    claims;
  v_question bigint;
  v_item     found_items;
begin
  select * into v_claim from claims where id = p_claim_id and student_id = auth.uid();
  if not found or v_claim.status <> 'pending' then raise exception 'There is no question to answer'; end if;

  select id into v_question from claim_questions
  where claim_id = p_claim_id and answer is null order by asked_at limit 1;
  if v_question is null then raise exception 'There is no question to answer'; end if;
  if char_length(trim(coalesce(p_answer, ''))) < 3 then raise exception 'Type your answer'; end if;

  update claim_questions set answer = trim(p_answer), answered_at = now() where id = v_question;

  select * into v_item from found_items where id = v_claim.found_item_id;
  perform notify_building(v_item.building,
    format('%s answered your question about their claim for "%s".',
      (select full_name from profiles where id = auth.uid()), v_item.item_name));
end;
$$;

-- Staff approve or reject a claim. Approving rejects any other claims for the item.
create function public.decide_claim(p_claim_id bigint, p_approve boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_claim    claims;
  v_item     found_items;
  v_other    claims;
  v_reopened boolean;
  v_back     text := ' Your report is back on the waiting list, and staff will keep looking for your item.';
begin
  select c.* into v_claim from claims c join found_items f on f.id = c.found_item_id
  where c.id = p_claim_id and f.building = my_building() and is_admin()
  for update of c;
  if not found or v_claim.status <> 'pending' then raise exception 'This claim is no longer being reviewed'; end if;

  select * into v_item from found_items where id = v_claim.found_item_id;
  perform allow_status_change();

  if p_approve then
    update claims set status = 'approved', decided_by = auth.uid(), decided_at = now() where id = p_claim_id;
    update found_items set status = 'approved' where id = v_item.id;

    for v_other in select * from claims where found_item_id = v_item.id and status = 'pending' and id <> p_claim_id loop
      update claims set status = 'rejected', decided_by = auth.uid(), decided_at = now(),
                        reason = 'Another student proved ownership of this item.'
      where id = v_other.id;
      v_reopened := reopen_after_rejection(v_other.student_id, v_item.id, v_item.item_name);
      perform notify_student(v_other.student_id,
        format('Your claim for "%s" was rejected. Reason: Another student proved ownership of this item.', v_item.item_name)
        || case when v_reopened then v_back else '' end);
    end loop;

    perform notify_student(v_claim.student_id,
      format('Your claim for "%s" was approved. Please pick it up at %s and bring your school ID.',
        v_item.item_name, pickup_office(v_item.building)));
  else
    update claims set status = 'rejected', decided_by = auth.uid(), decided_at = now(),
                      reason = nullif(trim(p_reason), '')
    where id = p_claim_id;
    update found_items set status = 'available' where id = v_item.id;
    v_reopened := reopen_after_rejection(v_claim.student_id, v_item.id, v_item.item_name);

    perform notify_student(v_claim.student_id,
      format('Your claim for "%s" was rejected.', v_item.item_name)
      || coalesce(' Reason: ' || nullif(trim(p_reason), ''), '')
      || case when v_reopened then v_back
              else format(' Contact %s if you have more proof.', pickup_office(v_item.building)) end);
  end if;
end;
$$;

-- Staff hand an approved item to its owner. The owner comes from the approved claim.
create function public.record_return(p_item_id bigint, p_released_by text, p_id_checked boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_item  found_items;
  v_claim claims;
begin
  select * into v_item from found_items where id = p_item_id and building = my_building() and is_admin() for update;
  if not found or v_item.status <> 'approved' then raise exception 'Only approved items can be returned'; end if;
  if char_length(trim(coalesce(p_released_by, ''))) < 2 then raise exception 'Enter your name'; end if;
  if not coalesce(p_id_checked, false) then raise exception 'Check the student''s school ID first'; end if;

  select * into v_claim from claims where found_item_id = p_item_id and status = 'approved' limit 1;

  perform allow_status_change();
  update found_items
  set status = 'returned', returned_at = now(), released_by = trim(p_released_by),
      received_by = v_claim.student_id, id_checked = true
  where id = p_item_id;

  if v_claim.id is not null then
    perform notify_student(v_claim.student_id, format('"%s" has been recorded as returned to you.', v_item.item_name));
  end if;
end;
$$;


-- =====================================================================
-- 6. ACCESS RULES (ROW LEVEL SECURITY)
--    With RLS on, a table returns nothing unless a policy allows it.
-- =====================================================================

alter table public.app_settings       enable row level security;
alter table public.buildings          enable row level security;
alter table public.admin_accounts     enable row level security;
alter table public.profiles           enable row level security;
alter table public.lost_reports       enable row level security;
alter table public.found_items        enable row level security;
alter table public.found_item_secrets enable row level security;
alter table public.matches            enable row level security;
alter table public.claims             enable row level security;
alter table public.claim_questions    enable row level security;
alter table public.notifications      enable row level security;

-- Settings and buildings: readable by anyone (the sign-up page shows the email domain).
create policy "read settings" on public.app_settings for select using (true);
create policy "read buildings" on public.buildings for select using (true);
-- admin_accounts has no policies: only admin_email_for() and the sign-up trigger can read it.

-- Profiles: you see yourself; staff see everyone. You can only change your own name and photo.
create policy "see own profile or staff" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy "update own profile" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from anon, authenticated;
grant update (full_name, photo_path) on public.profiles to authenticated;

-- Lost reports
create policy "students see own reports, staff see their building's" on public.lost_reports for select
  using (
    student_id = auth.uid()
    or (public.is_admin() and (building is null or building = public.my_building()))
  );
create policy "students file reports" on public.lost_reports for insert
  with check (student_id = auth.uid() and public.my_role() = 'student');
create policy "students edit reports while waiting" on public.lost_reports for update
  using (student_id = auth.uid() and status = 'open')
  with check (student_id = auth.uid() and status = 'open');
create policy "students remove reports with no claim in progress" on public.lost_reports for delete
  using (
    student_id = auth.uid() and not public.report_has_active_claim(id)
  );
revoke insert, update on public.lost_reports from anon, authenticated;
grant insert (item_name, category, color, building, description, lost_at, photo_path) on public.lost_reports to authenticated;
grant update (item_name, category, color, building, description, lost_at, photo_path) on public.lost_reports to authenticated;

-- Found items: staff see their building's; students see only items matched to them or that they claimed.
create policy "staff see their building's items, students see their matches" on public.found_items for select
  using (
    (public.is_admin() and building = public.my_building())
    or public.student_can_see_item(id)
  );
create policy "staff add items" on public.found_items for insert
  with check (public.is_admin());
create policy "staff edit their building's items" on public.found_items for update
  using (public.is_admin() and building = public.my_building())
  with check (public.is_admin() and building = public.my_building());
revoke insert, update on public.found_items from anon, authenticated;
grant insert (item_name, category, color, location, description, photo_path) on public.found_items to authenticated;
grant update (item_name, category, color, location, description, photo_path, status) on public.found_items to authenticated;

-- Hidden details: only staff of the item's building.
create policy "staff manage their building's hidden details" on public.found_item_secrets for all
  using (public.admin_handles_item(found_item_id))
  with check (public.admin_handles_item(found_item_id));

-- Matches: students see active matches on their reports; staff see matches on reports or items they handle.
-- Changes only happen through notify_match() and decide_claim().
create policy "see relevant matches" on public.matches for select
  using (
    (status = 'active' and public.owns_report(lost_report_id))
    or public.admin_handles_item(found_item_id)
    or public.admin_handles_report(lost_report_id)
  );

-- Claims and their questions: students see their own; staff see those for their building's items.
-- Changes only happen through the actions in section 5.
create policy "see relevant claims" on public.claims for select
  using (
    student_id = auth.uid() or public.admin_handles_item(found_item_id)
  );
create policy "see relevant claim questions" on public.claim_questions for select
  using (public.can_see_claim(claim_id));

-- Notifications: your own, or your building's inbox. You can only mark them read.
create policy "see own notifications" on public.notifications for select
  using (recipient_id = auth.uid() or (public.is_admin() and recipient_building = public.my_building()));
create policy "mark own notifications read" on public.notifications for update
  using (recipient_id = auth.uid() or (public.is_admin() and recipient_building = public.my_building()))
  with check (recipient_id = auth.uid() or (public.is_admin() and recipient_building = public.my_building()));
revoke update on public.notifications from anon, authenticated;
grant update (is_read) on public.notifications to authenticated;

-- Nobody writes these directly; the actions in section 5 do it.
revoke insert, update, delete on public.matches, public.claims, public.claim_questions from anon, authenticated;
revoke insert, delete on public.notifications from anon, authenticated;
revoke insert, update, delete on public.app_settings, public.buildings, public.admin_accounts from anon, authenticated;
revoke delete on public.profiles, public.found_items from anon, authenticated;

-- Internal helpers can't be called from the app.
revoke execute on function public.reopen_after_rejection(uuid, bigint, text) from public, anon, authenticated;
revoke execute on function public.notify_student(uuid, text) from public, anon, authenticated;
revoke execute on function public.notify_building(text, text) from public, anon, authenticated;
revoke execute on function public.notify_report_admins(text, text) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;


-- =====================================================================
-- 7. PHOTO STORAGE
--    Private buckets; files are organised in folders so the rules below can check who owns them.
--      found-photos/<building>/<file>   report-photos/<user id>/<file>
--      claim-photos/<user id>/<file>    avatars/<user id>/<file>
-- =====================================================================

insert into storage.buckets (id, name, public) values
  ('found-photos', 'found-photos', false),
  ('report-photos', 'report-photos', false),
  ('claim-photos', 'claim-photos', false),
  ('avatars', 'avatars', false)
on conflict (id) do nothing;

-- Found item photos: staff manage their building's folder; students can view photos of items they can see.
create policy "staff manage their building's found photos" on storage.objects for all to authenticated
  using (bucket_id = 'found-photos' and public.is_admin() and (storage.foldername(name))[1] = public.my_building())
  with check (bucket_id = 'found-photos' and public.is_admin() and (storage.foldername(name))[1] = public.my_building());
create policy "students view photos of their matched items" on storage.objects for select to authenticated
  using (bucket_id = 'found-photos' and exists (select 1 from public.found_items f where f.photo_path = name));  -- found_items rules limit this to items the student can see

-- Report, claim and profile photos: the owner manages their own folder.
create policy "owners manage their own photos" on storage.objects for all to authenticated
  using (bucket_id in ('report-photos', 'claim-photos', 'avatars') and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id in ('report-photos', 'claim-photos', 'avatars') and (storage.foldername(name))[1] = auth.uid()::text);

-- Staff can view report photos and claim photos they handle, and any profile photo.
create policy "staff view report photos they handle" on storage.objects for select to authenticated
  using (bucket_id = 'report-photos' and public.is_admin() and exists (select 1 from public.lost_reports r where r.photo_path = name));
create policy "staff view claim photos they handle" on storage.objects for select to authenticated
  using (bucket_id = 'claim-photos' and public.is_admin() and exists (select 1 from public.claims c where c.proof_photo_path = name));
create policy "staff view profile photos" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and public.is_admin());
