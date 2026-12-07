-- Cierra la escalada a admin y la escritura de órdenes por parte del cliente.
-- Se puede aplicar ya: el código actual solo LEE estas tablas.
begin;

-- usuarios: cada quien lee su fila (el admin todas) y edita solo sus datos.
drop policy if exists usuario_ve_su_perfil on public.usuarios;

create policy usuarios_select on public.usuarios
  for select to authenticated
  using (auth.uid() = id or public.is_admin());

create policy usuarios_update_propio on public.usuarios
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

revoke insert, update, delete, truncate on public.usuarios from anon, authenticated;
grant update (nombre, cedula, telefono) on public.usuarios to authenticated;

alter function public.handle_new_user() set search_path = public;

-- órdenes: solo lectura desde la API. Se escribe mediante funciones.
drop policy if exists usuario_ve_sus_ordenes on public.ordenes;
drop policy if exists usuario_ve_sus_orden_items on public.orden_items;

create policy ordenes_select on public.ordenes
  for select to authenticated
  using (auth.uid() = cliente_id or public.is_admin());

create policy orden_items_select on public.orden_items
  for select to authenticated
  using (exists (select 1 from public.ordenes o where o.id = orden_id));

-- update_brands_order se salta RLS: debe comprobar el rol por sí misma.
create or replace function public.update_brands_order(updates jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
begin
  if not public.is_admin() then
    raise exception 'No autorizado';
  end if;

  for item in select * from jsonb_array_elements(updates)
  loop
    update public.marcas
    set orden = (item->>'orden')::int
    where id = (item->>'id')::uuid;
  end loop;
end;
$$;

revoke execute on function public.update_brands_order(jsonb) from public, anon;
grant execute on function public.update_brands_order(jsonb) to authenticated;

commit;
