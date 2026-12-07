-- Órdenes registradas por el admin. Requiere 20261207200717_seguridad.sql.
begin;

alter table public.ordenes
  alter column cliente_id drop not null,
  add column numero bigint generated always as identity unique,
  add column comprador_nombre text,
  add column comprador_correo text check (comprador_correo = lower(comprador_correo)),
  add column comprador_telefono text,
  add column token_publico uuid not null default gen_random_uuid() unique;

create table public.orden_historial (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null references public.ordenes (id) on delete cascade,
  estado public.estado_orden_enum not null,
  created_at timestamptz not null default now()
);

alter table public.orden_historial enable row level security;
revoke all on public.orden_historial from anon, authenticated;
grant select on public.orden_historial to authenticated;

create policy orden_historial_select on public.orden_historial
  for select to authenticated
  using (exists (select 1 from public.ordenes o where o.id = orden_id));

-- Un producto sin stock pasa a agotado, también si estaba disponible.
create or replace function public.cerrar_preventa_si_agotada()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.stock = 0 and new.estado in ('pre_venta', 'disponible') then
    new.estado = 'agotado';
  end if;
  return new;
end;
$$;

-- p_items: [{ "producto_id": uuid, "cantidad": int, "precio_unidad": numeric? }]
-- Todo o nada: si un producto no tiene stock, no se crea la orden.
create function public.crear_orden(
  p_nombre text,
  p_correo text,
  p_telefono text,
  p_items jsonb,
  p_costo_envio numeric,
  p_notas text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_correo text := nullif(lower(trim(p_correo)), '');
  v_cliente uuid;
  v_orden uuid;
  v_subtotal numeric := 0;
  v_precio numeric;
  v_producto public.productos%rowtype;
  item record;
begin
  if not public.is_admin() then
    raise exception 'No autorizado';
  end if;
  if coalesce(trim(p_nombre), '') = '' then
    raise exception 'Falta el nombre del comprador';
  end if;
  if coalesce(jsonb_array_length(p_items), 0) = 0 then
    raise exception 'La orden no tiene productos';
  end if;
  if coalesce(p_costo_envio, 0) < 0 then
    raise exception 'El envío no puede ser negativo';
  end if;

  if v_correo is not null then
    select u.id into v_cliente
    from auth.users a
    join public.usuarios u on u.id = a.id
    where lower(a.email) = v_correo and a.email_confirmed_at is not null
    limit 1;
  end if;

  insert into public.ordenes (
    cliente_id, comprador_nombre, comprador_correo, comprador_telefono,
    costo_subtotal, costo_envio, notas
  )
  values (
    v_cliente, trim(p_nombre), v_correo, nullif(trim(p_telefono), ''),
    0, coalesce(p_costo_envio, 0), nullif(trim(p_notas), '')
  )
  returning id into v_orden;

  -- Orden fijo por producto para que dos ventas simultáneas no se bloqueen.
  for item in
    select (e->>'producto_id')::uuid as producto_id,
           (e->>'cantidad')::int as cantidad,
           (e->>'precio_unidad')::numeric as precio_unidad
    from jsonb_array_elements(p_items) e
    order by 1
  loop
    if item.cantidad is null or item.cantidad <= 0 then
      raise exception 'Cantidad no válida';
    end if;
    if item.precio_unidad < 0 then
      raise exception 'Precio no válido';
    end if;

    select * into v_producto from public.productos where id = item.producto_id;
    if not found then
      raise exception 'Producto no encontrado';
    end if;
    if not public.reservar_producto(item.producto_id, item.cantidad) then
      raise exception 'Stock insuficiente: %', v_producto.nombre;
    end if;

    v_precio := coalesce(item.precio_unidad, v_producto.precio_oferta, v_producto.precio);
    v_subtotal := v_subtotal + v_precio * item.cantidad;

    insert into public.orden_items (
      orden_id, producto_id, nombre_producto, cantidad, precio_unidad
    )
    values (v_orden, item.producto_id, v_producto.nombre, item.cantidad, v_precio);
  end loop;

  update public.ordenes set costo_subtotal = v_subtotal where id = v_orden;
  insert into public.orden_historial (orden_id, estado) values (v_orden, 'pendiente');

  return v_orden;
end;
$$;

create function public.cambiar_estado_orden(
  p_orden uuid,
  p_estado public.estado_orden_enum
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actual public.estado_orden_enum;
  item record;
begin
  if not public.is_admin() then
    raise exception 'No autorizado';
  end if;

  select estado into v_actual from public.ordenes where id = p_orden for update;
  if not found then
    raise exception 'Orden no encontrada';
  end if;

  if not (
    (v_actual = 'pendiente' and p_estado in ('confirmada', 'cancelada')) or
    (v_actual = 'confirmada' and p_estado in ('enviada', 'cancelada')) or
    (v_actual = 'enviada' and p_estado in ('entregada', 'cancelada'))
  ) then
    raise exception 'No se puede pasar de % a %', v_actual, p_estado;
  end if;

  update public.ordenes set estado = p_estado where id = p_orden;
  insert into public.orden_historial (orden_id, estado) values (p_orden, p_estado);

  -- 'cancelada' es final, así que el stock se devuelve una sola vez.
  if p_estado = 'cancelada' then
    for item in
      select producto_id, cantidad from public.orden_items
      where orden_id = p_orden and producto_id is not null
      order by producto_id
    loop
      update public.productos
      set stock = stock + item.cantidad,
          estado = case
            when estado <> 'agotado' then estado
            when pre_venta_fecha_cierre > now() then 'pre_venta'::public.estado_producto_enum
            else 'disponible'::public.estado_producto_enum
          end
      where id = item.producto_id;
    end loop;
  end if;
end;
$$;

revoke execute on function public.crear_orden(text, text, text, jsonb, numeric, text) from public, anon;
revoke execute on function public.cambiar_estado_orden(uuid, public.estado_orden_enum) from public, anon;
grant execute on function public.crear_orden(text, text, text, jsonb, numeric, text) to authenticated;
grant execute on function public.cambiar_estado_orden(uuid, public.estado_orden_enum) to authenticated;

-- Al confirmar el correo, las compras anteriores pasan a la cuenta.
-- El nombre del trigger lo hace correr después de on_auth_user_created.
create function public.vincular_ordenes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null then
    update public.ordenes
    set cliente_id = new.id
    where cliente_id is null
      and comprador_correo = lower(new.email)
      and exists (select 1 from public.usuarios where id = new.id);
  end if;
  return new;
end;
$$;

create trigger on_auth_user_vincular_ordenes
  after insert or update of email_confirmed_at, email on auth.users
  for each row execute function public.vincular_ordenes();

commit;
