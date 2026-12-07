-- Nota de venta: datos del negocio y lectura de UNA orden por su enlace.
begin;

insert into public.configuracion (clave, valor)
select v.clave, v.valor
from (values
  ('negocio_nombre', 'EmiToys'),
  ('negocio_identificacion', ''),
  ('negocio_direccion', '')
) as v (clave, valor)
where not exists (select 1 from public.configuracion c where c.clave = v.clave);

-- Pública a propósito: quien tiene el token (uuid aleatorio) ve su nota.
-- No devuelve correo, teléfono ni identificadores internos.
create function public.nota_publica(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'numero', o.numero,
    'fecha', o.created_at,
    'estado', o.estado,
    'comprador', o.comprador_nombre,
    'subtotal', o.costo_subtotal,
    'envio', o.costo_envio,
    'total', o.costo_total,
    'notas', o.notas,
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'nombre', i.nombre_producto,
        'cantidad', i.cantidad,
        'precio', i.precio_unidad
      ) order by i.nombre_producto), '[]'::jsonb)
      from public.orden_items i where i.orden_id = o.id
    )
  )
  from public.ordenes o
  where o.token_publico = p_token
$$;

revoke execute on function public.nota_publica(uuid) from public;
grant execute on function public.nota_publica(uuid) to anon, authenticated;

commit;
