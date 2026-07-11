create extension if not exists "pgcrypto";

create type user_role as enum ('Administrator', 'HR', 'Manager', 'Approver', 'Employee', 'Viewer');
create type survey_status as enum ('Draft', 'Active', 'Closed', 'Archived');
create type approval_status as enum ('Pending', 'Approved', 'Rejected', 'Returned for Revision');
create type response_status as enum ('Started', 'Completed', 'Voided');

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  head_user_id uuid,
  parent_department_id uuid references public.departments(id),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  department_id uuid references public.departments(id),
  division text,
  team text,
  location text,
  manager_id uuid references public.profiles(id),
  role user_role not null default 'Employee',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.departments
  add constraint departments_head_user_id_fkey foreign key (head_user_id) references public.profiles(id);

create table public.surveys (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  banner_image_url text,
  logo_url text,
  theme jsonb not null default '{}'::jsonb,
  status survey_status not null default 'Draft',
  approval_status approval_status not null default 'Pending',
  start_at timestamptz,
  end_at timestamptz,
  allow_extension boolean not null default false,
  extended_until timestamptz,
  anonymous_response boolean not null default false,
  require_login boolean not null default true,
  one_response_per_user boolean not null default true,
  allow_edit_after_submission boolean not null default false,
  shuffle_questions boolean not null default false,
  shuffle_options boolean not null default false,
  estimated_completion_minutes integer,
  tags text[] not null default '{}',
  owner_id uuid not null references public.profiles(id),
  revision integer not null default 1,
  published_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.survey_sections (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys(id) on delete cascade,
  title text not null,
  description text,
  sort_order integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys(id) on delete cascade,
  section_id uuid not null references public.survey_sections(id) on delete cascade,
  type text not null,
  title text not null,
  help_text text,
  placeholder text,
  is_required boolean not null default false,
  validation jsonb not null default '{}'::jsonb,
  logic jsonb not null default '{}'::jsonb,
  default_value text,
  randomize_options boolean not null default false,
  sort_order integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  label text not null,
  value text not null,
  image_url text,
  score numeric,
  sort_order integer not null default 1,
  created_at timestamptz not null default now()
);

create table public.responses (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys(id) on delete cascade,
  respondent_id uuid references public.profiles(id),
  respondent_email text,
  department_id uuid references public.departments(id),
  status response_status not null default 'Completed',
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  completion_seconds integer,
  request_hash text not null unique,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (survey_id, respondent_id)
);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null references public.responses(id) on delete cascade,
  survey_id uuid not null references public.surveys(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  section_id uuid not null references public.survey_sections(id) on delete cascade,
  answer_value jsonb not null default 'null'::jsonb,
  answer_text text,
  score numeric,
  file_url text,
  created_at timestamptz not null default now(),
  unique (response_id, question_id)
);

create table public.approval_workflows (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys(id) on delete cascade,
  approval_type text not null default 'Direct Approval',
  approval_method text not null default 'Email',
  message_template text,
  created_at timestamptz not null default now()
);

create table public.approval_steps (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references public.approval_workflows(id) on delete cascade,
  survey_id uuid not null references public.surveys(id) on delete cascade,
  approver_type text not null default 'Fixed Approver',
  approver_id uuid references public.profiles(id),
  level integer not null default 1,
  status approval_status not null default 'Pending',
  decided_at timestamptz,
  remarks text,
  created_at timestamptz not null default now()
);

create table public.recipients (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys(id) on delete cascade,
  recipient_type text not null,
  recipient_value text not null,
  scheduled_at timestamptz,
  reminder jsonb not null default '{}'::jsonb,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid,
  action text not null,
  actor_id uuid references public.profiles(id),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index surveys_status_idx on public.surveys(status);
create index surveys_owner_id_idx on public.surveys(owner_id);
create index responses_survey_id_idx on public.responses(survey_id);
create index answers_survey_question_idx on public.answers(survey_id, question_id);
create index audit_logs_created_at_idx on public.audit_logs(created_at desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger touch_profiles_updated_at before update on public.profiles for each row execute function public.touch_updated_at();
create trigger touch_surveys_updated_at before update on public.surveys for each row execute function public.touch_updated_at();
create trigger touch_sections_updated_at before update on public.survey_sections for each row execute function public.touch_updated_at();
create trigger touch_questions_updated_at before update on public.questions for each row execute function public.touch_updated_at();
create trigger touch_responses_updated_at before update on public.responses for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, profiles.full_name),
        avatar_url = coalesce(excluded.avatar_url, profiles.avatar_url);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('Administrator', 'HR')
      and is_active = true
  );
$$;

create or replace function public.can_manage_survey(target_survey_id uuid)
returns boolean language sql stable security definer as $$
  select exists (
    select 1
    from public.surveys s
    join public.profiles p on p.id = auth.uid()
    where s.id = target_survey_id
      and p.is_active = true
      and (p.role in ('Administrator', 'HR') or s.owner_id = auth.uid())
  );
$$;

alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.surveys enable row level security;
alter table public.survey_sections enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.responses enable row level security;
alter table public.answers enable row level security;
alter table public.approval_workflows enable row level security;
alter table public.approval_steps enable row level security;
alter table public.recipients enable row level security;
alter table public.audit_logs enable row level security;

create policy "profiles read same org" on public.profiles for select to authenticated using (true);
create policy "profiles update own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles admins manage" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "departments read" on public.departments for select to authenticated using (true);
create policy "departments admins manage" on public.departments for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "surveys read active or owner" on public.surveys for select to authenticated using (
  status = 'Active' or owner_id = auth.uid() or public.is_admin()
);
create policy "surveys create" on public.surveys for insert to authenticated with check (owner_id = auth.uid() or public.is_admin());
create policy "surveys manage" on public.surveys for update to authenticated using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());
create policy "surveys delete" on public.surveys for delete to authenticated using (owner_id = auth.uid() or public.is_admin());

create policy "sections read" on public.survey_sections for select to authenticated using (exists (select 1 from public.surveys s where s.id = survey_id));
create policy "sections manage" on public.survey_sections for all to authenticated using (public.can_manage_survey(survey_id)) with check (public.can_manage_survey(survey_id));

create policy "questions read" on public.questions for select to authenticated using (exists (select 1 from public.surveys s where s.id = survey_id));
create policy "questions manage" on public.questions for all to authenticated using (public.can_manage_survey(survey_id)) with check (public.can_manage_survey(survey_id));

create policy "options read" on public.question_options for select to authenticated using (true);
create policy "options manage" on public.question_options for all to authenticated using (
  exists (select 1 from public.questions q where q.id = question_id and public.can_manage_survey(q.survey_id))
) with check (
  exists (select 1 from public.questions q where q.id = question_id and public.can_manage_survey(q.survey_id))
);

create policy "responses read management" on public.responses for select to authenticated using (
  public.can_manage_survey(survey_id) or respondent_id = auth.uid()
);
create policy "responses submit" on public.responses for insert to authenticated with check (respondent_id = auth.uid());

create policy "answers read management" on public.answers for select to authenticated using (
  public.can_manage_survey(survey_id) or exists (select 1 from public.responses r where r.id = response_id and r.respondent_id = auth.uid())
);
create policy "answers submit" on public.answers for insert to authenticated with check (
  exists (select 1 from public.responses r where r.id = response_id and r.respondent_id = auth.uid())
);

create policy "workflow read" on public.approval_workflows for select to authenticated using (public.can_manage_survey(survey_id));
create policy "workflow manage" on public.approval_workflows for all to authenticated using (public.can_manage_survey(survey_id)) with check (public.can_manage_survey(survey_id));
create policy "steps read" on public.approval_steps for select to authenticated using (public.can_manage_survey(survey_id) or approver_id = auth.uid());
create policy "steps manage" on public.approval_steps for all to authenticated using (public.can_manage_survey(survey_id) or approver_id = auth.uid()) with check (public.can_manage_survey(survey_id) or approver_id = auth.uid());
create policy "recipients manage" on public.recipients for all to authenticated using (public.can_manage_survey(survey_id)) with check (public.can_manage_survey(survey_id));
create policy "audit read admins" on public.audit_logs for select to authenticated using (public.is_admin());
create policy "audit insert authenticated" on public.audit_logs for insert to authenticated with check (actor_id = auth.uid());
