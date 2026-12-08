-- Importación desde Excel. Solo crea registros nuevos: nunca sobrescribe.
begin;

-- Referencia de la hoja de órdenes antiguas, para no importarlas dos veces.
alter table public.ordenes add column referencia_importacion text unique;

-- Clientes sin cuenta, para el autorrelleno al registrar ventas.
create table public.contactos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  correo text unique check (correo = lower(correo)),
  telefono text,
  created_at timestamptz not null default now()
);

alter table public.contactos enable row level security;
revoke all on public.contactos from anon, authenticated;
grant select, delete on public.contactos to authenticated;

create policy contactos_select_admin on public.contactos
  for select to authenticated using (public.is_admin());
create policy contactos_delete_admin on public.contactos
  for delete to authenticated using (public.is_admin());

create function public.importar_marcas(p_filas jsonb)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total int;
begin
  if not public.is_admin() then
    raise exception 'No autorizado';
  end if;

  insert into public.marcas (nombre, slug, color_hex, orden, logo_url)
  select f.nombre, f.slug, f.color_hex, f.orden, f.logo_url
  from jsonb_to_recordset(p_filas)
    as f(nombre text, slug text, color_hex text, orden int, logo_url text);

  get diagnostics v_total = row_count;
  return v_total;
end;
$$;

create function public.importar_productos(p_filas jsonb)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  f record;
  v_id uuid;
  v_total int := 0;
begin
  if not public.is_admin() then
    raise exception 'No autorizado';
  end if;

  for f in
    select * from jsonb_to_recordset(p_filas) as x(
      marca_id uuid, nombre text, codigo text, slug text, descripcion text,
      escala text, precio numeric, precio_oferta numeric, stock int, estado text,
      pre_venta_fecha_cierre timestamptz, pre_venta_cupo_total int,
      es_destacado boolean, es_nuevo boolean, imagen_url text)
  loop
    insert into public.productos (
      marca_id, nombre, codigo, slug, descripcion, escala, precio, precio_oferta,
      stock, estado, pre_venta_fecha_cierre, pre_venta_cupo_total,
      es_destacado, es_nuevo)
    values (
      f.marca_id, f.nombre, f.codigo, f.slug, f.descripcion, f.escala, f.precio,
      f.precio_oferta, f.stock, f.estado::public.estado_producto_enum,
      f.pre_venta_fecha_cierre, f.pre_venta_cupo_total, f.es_destacado, f.es_nuevo)
    returning id into v_id;

    if f.imagen_url is not null then
      insert into public.imagenes_producto (producto_id, url, orden)
      values (v_id, f.imagen_url, 0);
    end if;
    v_total := v_total + 1;
  end loop;

  return v_total;
end;
$$;

create function public.importar_contactos(p_filas jsonb)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total int;
begin
  if not public.is_admin() then
    raise exception 'No autorizado';
  end if;

  insert into public.contactos (nombre, correo, telefono)
  select f.nombre, lower(f.correo), f.telefono
  from jsonb_to_recordset(p_filas) as f(nombre text, correo text, telefono text)
  on conflict (correo) do nothing;

  get diagnostics v_total = row_count;
  return v_total;
end;
$$;

-- Ventas ya hechas: conserva su fecha y no toca stock ni envía avisos.
create function public.importar_ordenes(p_ordenes jsonb)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  o record;
  i record;
  v_id uuid;
  v_total int := 0;
begin
  if not public.is_admin() then
    raise exception 'No autorizado';
  end if;

  for o in
    select * from jsonb_to_recordset(p_ordenes) as x(
      referencia text, fecha timestamptz, estado text, comprador_nombre text,
      comprador_correo text, comprador_telefono text, costo_envio numeric,
      abonado numeric, modalidad text, metodo_pago text, vendedor text,
      notas text, items jsonb)
  loop
    insert into public.ordenes (
      referencia_importacion, created_at, updated_at, estado,
      comprador_nombre, comprador_correo, comprador_telefono,
      cliente_id,
      costo_subtotal, costo_envio, abonado, modalidad, metodo_pago, vendedor, notas)
    values (
      o.referencia, o.fecha, o.fecha, o.estado::public.estado_orden_enum,
      o.comprador_nombre, lower(o.comprador_correo), o.comprador_telefono,
      (select u.id from public.usuarios u
       join auth.users a on a.id = u.id
       where a.email_confirmed_at is not null
         and lower(a.email) = lower(o.comprador_correo)
       limit 1),
      (select coalesce(sum(x.cantidad * x.precio_unidad), 0)
       from jsonb_to_recordset(o.items) as x(cantidad int, precio_unidad numeric)),
      o.costo_envio, o.abonado, o.modalidad, o.metodo_pago, o.vendedor, o.notas)
    returning id into v_id;

    for i in
      select * from jsonb_to_recordset(o.items) as x(
        producto_id uuid, nombre_producto text, cantidad int, precio_unidad numeric)
    loop
      insert into public.orden_items (
        orden_id, producto_id, nombre_producto, cantidad, precio_unidad)
      values (v_id, i.producto_id, i.nombre_producto, i.cantidad, i.precio_unidad);
    end loop;

    insert into public.orden_historial (orden_id, estado, created_at)
    values (v_id, o.estado::public.estado_orden_enum, o.fecha);
    v_total := v_total + 1;
  end loop;

  return v_total;
end;
$$;

revoke execute on function
  public.importar_marcas(jsonb),
  public.importar_productos(jsonb),
  public.importar_contactos(jsonb),
  public.importar_ordenes(jsonb)
from public, anon;
grant execute on function
  public.importar_marcas(jsonb),
  public.importar_productos(jsonb),
  public.importar_contactos(jsonb),
  public.importar_ordenes(jsonb)
to authenticated;

-- El autorrelleno también ofrece los contactos importados.
create or replace function public.clientes_para_orden()
returns table (nombre text, correo text, telefono text, tiene_cuenta boolean)
language sql
stable
security definer
set search_path = public
as $$
  with cuentas as (
    select
      u.nombre as nombre,
      lower(a.email)::text as correo,
      coalesce(
        u.telefono,
        (select o.comprador_telefono from public.ordenes o
         where o.comprador_correo = lower(a.email) and o.comprador_telefono is not null
         order by o.created_at desc limit 1)
      ) as telefono
    from public.usuarios u
    join auth.users a on a.id = u.id
    where a.email_confirmed_at is not null
  ),
  compradores as (
    select distinct on (coalesce(o.comprador_correo, lower(o.comprador_nombre)))
      o.comprador_nombre as nombre,
      o.comprador_correo as correo,
      o.comprador_telefono as telefono
    from public.ordenes o
    where o.comprador_nombre is not null
      and not exists (select 1 from cuentas c where c.correo = o.comprador_correo)
    order by coalesce(o.comprador_correo, lower(o.comprador_nombre)), o.created_at desc
  )
  select c.nombre, c.correo, c.telefono, true from cuentas c where public.is_admin()
  union all
  select p.nombre, p.correo, p.telefono, false from compradores p where public.is_admin()
  union all
  select t.nombre, t.correo, t.telefono, false
  from public.contactos t
  where public.is_admin()
    and not exists (select 1 from cuentas c where c.correo = t.correo)
    and not exists (
      select 1 from compradores p
      where p.correo = t.correo
         or (t.correo is null and lower(p.nombre) = lower(t.nombre)))
$$;

commit;
