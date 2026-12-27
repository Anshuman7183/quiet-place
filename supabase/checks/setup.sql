-- CI only: makes a plain Postgres look like a Supabase project. As there, the
-- migrations run as a role that is not a superuser, and new tables start out
-- fully open to the public roles.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role project_owner login createrole bypassrls;

alter database postgres owner to project_owner;
alter schema public owner to project_owner;
create schema extensions authorization project_owner;
-- Supabase lets the project owner add this one. Plain Postgres does not.
create extension vector with schema extensions;
grant usage on schema public, extensions to anon, authenticated, service_role;

alter default privileges for role project_owner in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role project_owner in schema public
  grant all on sequences to anon, authenticated, service_role;
