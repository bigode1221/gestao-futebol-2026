-- Hybrid moderation model (Option B):
-- 1) Trusted creators (starting with owner) auto-publish with or without images.
-- 2) JSON-only mods without embedded images auto-publish after strict server validation.
-- 3) Mods with embedded images from non-trusted creators remain pending manual review.
-- 4) Any published mod receiving 3+ distinct unresolved reports is auto-hidden pending review.

create table if not exists public.gf_workshop_trusted_creators (
 email text primary key,
 note text not null default '',
 created_at timestamptz not null default now(),
 check (email = lower(btrim(email)) and char_length(email) between 3 and 254)
);

alter table public.gf_workshop_trusted_creators enable row level security;
revoke all on public.gf_workshop_trusted_creators from public, anon, authenticated;

insert into public.gf_workshop_trusted_creators(email, note)
values ('ryanizando@gmail.com', 'Desenvolvedor / administrador principal')
on conflict (email) do nothing;

create or replace function public.gf_ws_has_images(p jsonb) returns boolean
language sql immutable set search_path='' as $$
 select exists (
  select 1
  from jsonb_array_elements(coalesce(p->'clubs', '[]'::jsonb)) as c
  where (c->'customBadgeUrl' is not null and c->'customBadgeUrl' <> 'null'::jsonb and nullif(c->>'customBadgeUrl', '') is not null)
     or exists (
       select 1
       from jsonb_array_elements(
         case when jsonb_typeof(c->'players') = 'array' then c->'players' else '[]'::jsonb end
       ) as a
       where a->'customPhotoUrl' is not null and a->'customPhotoUrl' <> 'null'::jsonb and nullif(a->>'customPhotoUrl', '') is not null
     )
 );
$$;

create or replace function public.gf_mod_submit(
 p_pack jsonb,
 p_category text,
 p_notes text,
 p_mod_id uuid,
 p_accept_terms boolean
) returns uuid
language plpgsql security definer set search_path='' as $$
declare
 uid uuid := auth.uid();
 mid uuid;
 sid uuid;
 previous text;
 v text;
 is_trusted boolean;
 has_images boolean;
 auto_approve boolean;
 review_msg text;
begin
 if uid is null then raise exception 'Entre como criador.'; end if;
 if p_accept_terms is distinct from true then raise exception 'Aceite as regras da comunidade.'; end if;
 if exists(select 1 from public.gf_workshop_bans b where b.user_id=uid) then raise exception 'Publicação bloqueada pela moderação.'; end if;
 if not coalesce(public.gf_ws_valid(p_pack),false) or p_category is null or p_category not in ('Elencos','Ligas','Temporadas históricas','Fictícios','Outros') or char_length(coalesce(p_notes,''))>1000 then raise exception 'Pacote, descrição ou categoria inválidos.'; end if;
 -- Per-account limits and lock prevent concurrent submissions bypassing the limit.
 perform pg_advisory_xact_lock(hashtextextended(uid::text,51904));
 if (select count(*) from public.gf_workshop_submissions s join public.gf_workshop_mods m on m.id=s.mod_id where m.owner_id=uid and s.submitted_at>now()-interval '24 hours')>=5 then raise exception 'Limite diário de 5 envios atingido.'; end if;
 if p_mod_id is null then
  if (select count(*) from public.gf_workshop_mods where owner_id=uid)>=20 then raise exception 'Limite inicial de 20 mods por criador atingido.'; end if;
  insert into public.gf_workshop_mods(owner_id) values(uid) returning id into mid;
 else
  select id into mid from public.gf_workshop_mods where id=p_mod_id and owner_id=uid and not hidden for update;
  if not found then raise exception 'Mod não encontrado ou sem permissão.'; end if;
  if exists(select 1 from public.gf_workshop_submissions where mod_id=mid and status='pending') then raise exception 'Aguarde a revisão anterior.'; end if;
 end if;
 v := p_pack#>>'{meta,version}';
 select s.version into previous from public.gf_workshop_mods m join public.gf_workshop_submissions s on s.id=m.current_submission where m.id=mid;
 if previous is not null and string_to_array(v,'.')::int[] <= string_to_array(previous,'.')::int[] then raise exception 'A nova versão deve ser maior que a versão publicada.'; end if;
 p_pack := jsonb_set(p_pack,'{meta,id}',to_jsonb('workshop-'||mid::text),true);
 p_pack := jsonb_set(p_pack,'{meta,sourceLabel}',to_jsonb('Workshop da Comunidade'::text),true);
 p_pack := jsonb_set(p_pack,'{meta,clubCount}',to_jsonb(jsonb_array_length(p_pack->'clubs')),true);
 if not public.gf_ws_valid(p_pack) then raise exception 'Pacote excede o limite ou é inválido após normalização.'; end if;

 is_trusted := exists(
  select 1
  from auth.users u
  join public.gf_workshop_trusted_creators t on lower(coalesce(u.email, '')) = t.email
  where u.id = uid
 );
 has_images := public.gf_ws_has_images(p_pack);
 auto_approve := is_trusted or (not has_images);

 if auto_approve then
  review_msg := case when is_trusted then 'Publicado automaticamente (criador verificado).' else 'Publicado automaticamente (JSON sem imagens).' end;
  insert into public.gf_workshop_submissions(mod_id,version,pack,category,notes,status,review_note,reviewed_at)
  values(mid,v,p_pack,p_category,coalesce(p_notes,''),'approved',review_msg,now())
  returning id into sid;
  update public.gf_workshop_mods
  set current_submission=sid, first_published_at=coalesce(first_published_at,now()), updated_at=now()
  where id=mid;
 else
  insert into public.gf_workshop_submissions(mod_id,version,pack,category,notes,status)
  values(mid,v,p_pack,p_category,coalesce(p_notes,''),'pending')
  returning id into sid;
 end if;
 return sid;
end$$;

create or replace function public.gf_mod_report(p_id uuid,p_reason text,p_device uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare sid uuid; report_count integer;
begin
 if p_device is null or p_reason is null or p_reason not in ('Conteúdo ofensivo','Direitos autorais','Arquivo inválido','Spam','Outro') then raise exception 'Denúncia inválida.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_device::text,51905));
 if (select count(*) from public.gf_workshop_reports where device_id=p_device and reported_at>now()-interval '24 hours')>=10 then raise exception 'Limite diário de denúncias atingido.'; end if;
 select current_submission into sid from public.gf_workshop_mods where id=p_id and not hidden for update;
 if sid is null then raise exception 'Mod não disponível.'; end if;
 insert into public.gf_workshop_reports(mod_id,submission_id,device_id,reason) values(p_id,sid,p_device,p_reason) on conflict do nothing;
 select count(*) into report_count from public.gf_workshop_reports where submission_id=sid and not resolved;
 if report_count >= 3 then
  update public.gf_workshop_mods set hidden=true where id=p_id;
 end if;
 return true;
end$$;

revoke execute on function public.gf_ws_has_images(jsonb) from public, anon, authenticated;
revoke execute on function public.gf_mod_submit(jsonb,text,text,uuid,boolean) from public, anon;
grant execute on function public.gf_mod_submit(jsonb,text,text,uuid,boolean) to authenticated;
revoke execute on function public.gf_mod_report(uuid,text,uuid) from public;
grant execute on function public.gf_mod_report(uuid,text,uuid) to anon, authenticated;
