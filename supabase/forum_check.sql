-- Read only: shows what the web (not signed in = anon, signed in = authenticated) can reach.
-- Run in the Supabase SQL Editor and copy the whole result.
select section, item, detail from (
  select 1 as n, 'table without row security' as section, c.relname::text as item, '' as detail
  from pg_class c join pg_namespace s on s.oid = c.relnamespace
  where s.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity

  union all
  select 2, 'table or view the web can reach', c.relname,
         r.role || ': ' || string_agg(p.priv, ', ' order by p.priv)
  from pg_class c join pg_namespace s on s.oid = c.relnamespace
  cross join (values ('anon'), ('authenticated')) r(role)
  cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE')) p(priv)
  where s.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f')
    and has_table_privilege(r.role, c.oid, p.priv)
  group by c.relname, r.role

  union all
  select 3, 'function the web can call', p.oid::regprocedure::text,
         concat_ws(', ',
           case when has_function_privilege('anon', p.oid, 'execute') then 'anon' end,
           case when has_function_privilege('authenticated', p.oid, 'execute') then 'authenticated' end,
           case when p.prosecdef then 'runs as owner' end)
  from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public'
    and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))

  union all
  select 4, 'row rule', schemaname || '.' || tablename, policyname || ' | ' || cmd || ' | ' || array_to_string(roles, ', ')
  from pg_policies where schemaname in ('public', 'storage')

  union all
  select 5, 'storage bucket', id, concat_ws(', ', case when public then 'public' else 'private' end,
         'limit ' || coalesce(file_size_limit::text, 'none'), array_to_string(allowed_mime_types, ' '))
  from storage.buckets

  union all
  select 6, 'accounts', 'auth.users', count(*)::text from auth.users
) x order by n, item, detail;
