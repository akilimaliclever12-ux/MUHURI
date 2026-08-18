-- MUHURI — Migration 003 : Phase 5 (contrôle d'intégrité par hash)
-- À exécuter APRÈS 002_review.sql dans le SQL Editor de Supabase.

-- RPC publique : compare un hash fourni au hash archivé, SANS jamais exposer
-- ce dernier (préserve l'anti-énumération). Renvoie un statut simple.
create or replace function public.check_document_hash(p_lookup text, p_hash text)
returns text  -- 'match' | 'mismatch' | 'not_found' | 'unhashed'
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_hash text;
begin
  select pdf_hash into v_hash
  from public.document
  where (short_code = upper(p_lookup) or id::text = lower(p_lookup))
    and status <> 'draft'
  limit 1;

  if not found then
    return 'not_found';
  elsif v_hash is null then
    return 'unhashed';
  elsif lower(v_hash) = lower(p_hash) then
    return 'match';
  else
    return 'mismatch';
  end if;
end
$$;

grant execute on function public.check_document_hash(text, text) to anon, authenticated;
