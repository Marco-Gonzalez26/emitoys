-- Solo lectura. Pegar en Supabase > SQL Editor, ejecutar y guardar el resultado.
-- Devuelve un único JSON con columnas, RLS, políticas, permisos, funciones y triggers.
select jsonb_pretty(jsonb_build_object(
  'columnas', (
    select jsonb_agg(jsonb_build_object(
      'tabla', table_name, 'columna', column_name, 'tipo', udt_name,
      'nulo', is_nullable, 'default', column_default, 'generada', is_generated
    ) order by table_name, ordinal_position)
    from information_schema.columns where table_schema = 'public'),
  'enums', (
    select jsonb_object_agg(typname, valores) from (
      select t.typname, jsonb_agg(e.enumlabel order by e.enumsortorder) as valores
      from pg_type t
      join pg_enum e on e.enumtypid = t.oid
      join pg_namespace n on n.oid = t.typnamespace
      where n.nspname = 'public'
      group by t.typname) x),
  'rls', (
    select jsonb_object_agg(relname, relrowsecurity)
    from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r'),
  'politicas', (
    select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname = 'public'),
  'permisos_update_usuarios', (
    select jsonb_agg(jsonb_build_object('rol', grantee, 'columna', column_name))
    from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'usuarios'
      and privilege_type = 'UPDATE' and grantee in ('anon', 'authenticated')),
  'funciones', (
    select jsonb_agg(pg_get_functiondef(oid))
    from pg_proc
    where pronamespace = 'public'::regnamespace and prokind = 'f'),
  'triggers', (
    select jsonb_agg(pg_get_triggerdef(t.oid))
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    where not t.tgisinternal
      and c.relnamespace in ('public'::regnamespace, 'auth'::regnamespace))
)) as esquema;
