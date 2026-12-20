-- Ejecutar una sola vez en Supabase SQL Editor.
-- El acceso se concede por 15 minutos después de validar la contraseña en Edge Function.

create table if not exists public.diary_access_grants (
  user_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.diary_access_grants enable row level security;
revoke all on public.diary_access_grants from anon, authenticated;
grant select on public.diary_access_grants to authenticated;

create or replace function public.has_diary_access()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.diary_access_grants g
    where g.user_id = (select auth.uid())
      and g.expires_at > now()
  );
$$;

revoke all on function public.has_diary_access() from public;
grant execute on function public.has_diary_access() to authenticated;

-- La tabla de concesiones no se puede consultar directamente desde el cliente.
-- La función SECURITY DEFINER solo devuelve un booleano para la sesión actual.
drop policy if exists "Authenticated users can read diary" on public.diary_entries;
drop policy if exists "Diary access required to read" on public.diary_entries;
create policy "Diary access required to read" on public.diary_entries
  for select to authenticated using (public.has_diary_access());

drop policy if exists "Admin can insert diary" on public.diary_entries;
create policy "Admin with diary access can insert" on public.diary_entries
  for insert to authenticated
  with check (
    (select auth.uid()) = '2357d434-cdc2-471a-b56e-3e5ebd4fbc66'::uuid
    and public.has_diary_access()
  );

drop policy if exists "Admin can update diary" on public.diary_entries;
drop policy if exists "Admin with diary access can update" on public.diary_entries;
create policy "Admin with diary access can update" on public.diary_entries
  for update to authenticated
  using (
    (select auth.uid()) = '2357d434-cdc2-471a-b56e-3e5ebd4fbc66'::uuid
    and public.has_diary_access()
  )
  with check (
    (select auth.uid()) = '2357d434-cdc2-471a-b56e-3e5ebd4fbc66'::uuid
    and public.has_diary_access()
  );

drop policy if exists "Admin can delete diary" on public.diary_entries;
drop policy if exists "Admin with diary access can delete" on public.diary_entries;
create policy "Admin with diary access can delete" on public.diary_entries
  for delete to authenticated
  using (
    (select auth.uid()) = '2357d434-cdc2-471a-b56e-3e5ebd4fbc66'::uuid
    and public.has_diary_access()
  );

-- Eliminar concesiones expiradas periódicamente es opcional para la seguridad;
-- las políticas dejan de autorizar automáticamente al superar expires_at.
