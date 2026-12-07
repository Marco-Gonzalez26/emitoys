-- Indicadores del dashboard. Requiere 20261207230000_niveles.sql.
begin;

-- Corre con los permisos de quien llama; además exige ser admin.
create function public.kpis_dashboard()
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  v_mes timestamp := date_trunc('month', now() at time zone 'America/Guayaquil');
  v_resultado jsonb;
begin
  if not public.is_admin() then
    raise exception 'No autorizado';
  end if;

  with ventas as (
    select id, cliente_id, costo_total,
           date_trunc('month', created_at at time zone 'America/Guayaquil') as mes
    from public.ordenes
    where estado in ('confirmada', 'enviada', 'entregada')
  )
  select jsonb_build_object(
    'ventas_mes', (select coalesce(sum(costo_total), 0) from ventas where mes = v_mes),
    'ordenes_mes', (select count(*) from ventas where mes = v_mes),
    'ticket_promedio', (select coalesce(round(avg(costo_total), 2), 0) from ventas),
    'por_estado', (
      select coalesce(jsonb_object_agg(estado, n), '{}'::jsonb)
      from (select estado, count(*) as n from public.ordenes group by estado) e),
    'meses', (
      select jsonb_agg(jsonb_build_object(
        'mes', to_char(m, 'YYYY-MM'),
        'total', (select coalesce(sum(costo_total), 0) from ventas v where v.mes = m)
      ) order by m)
      from generate_series(v_mes - interval '5 months', v_mes, interval '1 month') m),
    'top_productos', (
      select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
        select i.nombre_producto as nombre, sum(i.cantidad) as unidades
        from public.orden_items i join ventas v on v.id = i.orden_id
        group by i.nombre_producto
        order by unidades desc, nombre
        limit 5) t),
    'stock_bajo', (
      select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from (
        select id, nombre, stock from public.productos
        where stock <= 2
        order by stock, nombre
        limit 8) s),
    'clientes_por_nivel', (
      select coalesce(jsonb_agg(jsonb_build_object('nombre', n.nombre, 'clientes', (
        select count(*) from (
          select u.id, count(v.id) as ordenes
          from public.usuarios u
          left join ventas v on v.cliente_id = u.id
          where u.tipo_usuario = 'cliente'
          group by u.id) c
        where n.codigo = (
          select codigo from public.niveles
          where min_ordenes <= c.ordenes
          order by min_ordenes desc limit 1)
      )) order by n.min_ordenes), '[]'::jsonb)
      from public.niveles n)
  ) into v_resultado;

  return v_resultado;
end;
$$;

revoke execute on function public.kpis_dashboard() from public, anon;
grant execute on function public.kpis_dashboard() to authenticated;

commit;
