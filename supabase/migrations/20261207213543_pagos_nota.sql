-- Datos de pago de la orden, tal como aparecen en la nota de venta.
begin;

alter table public.ordenes
  add column vendedor text,
  add column modalidad text not null default 'inmediata'
    check (modalidad in ('inmediata', 'preventa')),
  add column metodo_pago text,
  add column abonado numeric not null default 0 check (abonado >= 0),
  add column comprobante_url text,
  add column updated_at timestamptz not null default now();

-- Las órdenes que ya existían no se han "actualizado" hoy.
update public.ordenes set updated_at = created_at;

create trigger trg_ordenes_updated_at
  before update on public.ordenes
  for each row execute function public.set_updated_at();

-- p_comprobante: null conserva el actual.
create function public.guardar_pago(
  p_orden uuid,
  p_vendedor text,
  p_modalidad text,
  p_metodo text,
  p_abonado numeric,
  p_comprobante text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total numeric;
begin
  if not public.is_admin() then
    raise exception 'No autorizado';
  end if;

  select costo_total into v_total from public.ordenes where id = p_orden for update;
  if not found then
    raise exception 'Orden no encontrada';
  end if;
  if coalesce(p_abonado, 0) > v_total then
    raise exception 'El abono no puede superar el total';
  end if;

  update public.ordenes
  set vendedor = nullif(trim(p_vendedor), ''),
      modalidad = p_modalidad,
      metodo_pago = nullif(trim(p_metodo), ''),
      abonado = coalesce(p_abonado, 0),
      comprobante_url = coalesce(p_comprobante, comprobante_url)
  where id = p_orden;
end;
$$;

revoke execute on function public.guardar_pago(uuid, text, text, text, numeric, text) from public, anon;
grant execute on function public.guardar_pago(uuid, text, text, text, numeric, text) to authenticated;

create or replace function public.nota_publica(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'numero', o.numero,
    'fecha', o.created_at,
    'actualizada', o.updated_at,
    'estado', o.estado,
    'comprador', o.comprador_nombre,
    'vendedor', o.vendedor,
    'modalidad', o.modalidad,
    'metodo_pago', o.metodo_pago,
    'subtotal', o.costo_subtotal,
    'envio', o.costo_envio,
    'total', o.costo_total,
    'abonado', o.abonado,
    'comprobante', o.comprobante_url,
    'notas', o.notas,
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'nombre', i.nombre_producto,
        'cantidad', i.cantidad,
        'precio', i.precio_unidad,
        'imagen', (select p.url from public.imagenes_producto p
                   where p.producto_id = i.producto_id
                   order by p.orden limit 1)
      ) order by i.nombre_producto), '[]'::jsonb)
      from public.orden_items i where i.orden_id = o.id
    )
  )
  from public.ordenes o
  where o.token_publico = p_token
$$;

commit;
