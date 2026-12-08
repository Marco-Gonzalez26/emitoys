-- Una suscripción solo cambia de dueño si quien la pide tiene las claves que
-- guarda el propio navegador; conocer el endpoint no basta.
create or replace function public.guardar_suscripcion(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'No autorizado';
  end if;

  insert into public.suscripciones_push as s (endpoint, usuario_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update
    set usuario_id = excluded.usuario_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth
    where s.usuario_id = excluded.usuario_id
       or (s.p256dh = excluded.p256dh and s.auth = excluded.auth);

  if not found then
    raise exception 'No autorizado';
  end if;
end;
$$;
