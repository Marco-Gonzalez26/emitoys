-- Suscripciones de notificaciones push del navegador.
begin;

create table public.suscripciones_push (
  -- El servidor hace peticiones a esta URL: solo se aceptan servicios push conocidos.
  endpoint text primary key check (
    endpoint ~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|([a-z0-9-]+\.)*(push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com))/'
  ),
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create index suscripciones_push_usuario_idx on public.suscripciones_push (usuario_id);

alter table public.suscripciones_push enable row level security;
revoke all on public.suscripciones_push from anon, authenticated;
grant select, delete on public.suscripciones_push to authenticated;

create policy suscripciones_push_select on public.suscripciones_push
  for select to authenticated
  using (usuario_id = (select auth.uid()) or public.is_admin());

create policy suscripciones_push_delete on public.suscripciones_push
  for delete to authenticated
  using (usuario_id = (select auth.uid()) or public.is_admin());

-- Un navegador compartido pasa a quien lo activa por última vez.
create function public.guardar_suscripcion(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'No autorizado';
  end if;

  insert into public.suscripciones_push (endpoint, usuario_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update
    set usuario_id = excluded.usuario_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth;
end;
$$;

revoke execute on function public.guardar_suscripcion(text, text, text) from public, anon;
grant execute on function public.guardar_suscripcion(text, text, text) to authenticated;

commit;
