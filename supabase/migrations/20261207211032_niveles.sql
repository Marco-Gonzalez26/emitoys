-- Niveles de cliente. El nivel de cada uno se calcula al vuelo según sus órdenes.
begin;

create table public.niveles (
  codigo text primary key,
  nombre text not null,
  min_ordenes int not null unique check (min_ordenes >= 0),
  beneficios text not null default ''
);

insert into public.niveles (codigo, nombre, min_ordenes) values
  ('basico', 'Básico', 0),
  ('pro', 'PRO', 5),
  ('vip', 'VIP', 15);

alter table public.niveles enable row level security;
revoke all on public.niveles from anon, authenticated;
grant select on public.niveles to anon, authenticated;
grant update (nombre, min_ordenes, beneficios) on public.niveles to authenticated;

create policy niveles_select on public.niveles
  for select to anon, authenticated using (true);

create policy niveles_update_admin on public.niveles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

commit;
