-- Sprint 3: add reception + registrar to user_role.
-- Must commit before any SQL that references the new labels (PG enum rule).

ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'reception';
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'registrar';
