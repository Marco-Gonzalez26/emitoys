-- Clientes conocidos para autorrellenar el registro de una orden. Solo admin.
-- Cuentas confirmadas y compradores de órdenes anteriores sin cuenta.
begin;

create function public.clientes_para_orden()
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
$$;

revoke execute on function public.clientes_para_orden() from public, anon;
grant execute on function public.clientes_para_orden() to authenticated;

commit;
