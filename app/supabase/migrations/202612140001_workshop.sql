-- Execute in a new Supabase project. All public access is through the explicit RPCs below.
begin;
create table public.gf_workshop_mods (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 current_submission uuid,
 hidden boolean not null default false,
 first_published_at timestamptz,
 updated_at timestamptz,
 downloads bigint not null default 0 check(downloads>=0),
 created_at timestamptz not null default now()
);
create table public.gf_workshop_submissions (
 id uuid primary key default gen_random_uuid(),
 mod_id uuid not null references public.gf_workshop_mods(id) on delete cascade,
 version text not null,
 pack jsonb not null,
 category text not null check(category in ('Elencos','Ligas','Temporadas históricas','Fictícios','Outros')),
 notes text not null default '',
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 review_note text not null default '',
 terms_version text not null default '1',
 accepted_at timestamptz not null default now(),
 submitted_at timestamptz not null default now(),
 reviewed_at timestamptz
);
create unique index gf_workshop_one_pending on public.gf_workshop_submissions(mod_id) where status='pending';
create unique index gf_workshop_approved_version on public.gf_workshop_submissions(mod_id,version) where status='approved';
alter table public.gf_workshop_mods add constraint gf_current_submission_fk foreign key(current_submission) references public.gf_workshop_submissions(id) on delete set null;
create table public.gf_workshop_downloads (
 mod_id uuid not null references public.gf_workshop_mods(id) on delete cascade,
 submission_id uuid not null references public.gf_workshop_submissions(id) on delete cascade,
 device_id uuid not null,
 downloaded_at timestamptz not null default now(),
 primary key(submission_id,device_id)
);
create index gf_workshop_download_week on public.gf_workshop_downloads(mod_id,downloaded_at);
create table public.gf_workshop_reports (
 id bigint generated always as identity primary key,
 mod_id uuid not null references public.gf_workshop_mods(id) on delete cascade,
 submission_id uuid not null references public.gf_workshop_submissions(id) on delete cascade,
 device_id uuid not null,
 reason text not null,
 reported_at timestamptz not null default now(),
 resolved boolean not null default false,
 unique(submission_id,device_id)
);
create table public.gf_workshop_bans (user_id uuid primary key references auth.users(id) on delete cascade,reason text not null,created_at timestamptz not null default now());
alter table public.gf_workshop_mods enable row level security;
alter table public.gf_workshop_submissions enable row level security;
alter table public.gf_workshop_downloads enable row level security;
alter table public.gf_workshop_reports enable row level security;
alter table public.gf_workshop_bans enable row level security;
revoke all on public.gf_workshop_mods,public.gf_workshop_submissions,public.gf_workshop_downloads,public.gf_workshop_reports,public.gf_workshop_bans from public,anon,authenticated;

-- Server-side validation is independent of the game. Text is rendered as text, not HTML.
create function public.gf_ws_text(v jsonb,lo integer,hi integer) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(v)='string' and char_length(btrim(v#>>'{}'))>=lo and char_length(v#>>'{}')<=hi and translate(v#>>'{}', E'\n\r\t','') !~ '[[:cntrl:]]',false)
$$;
create function public.gf_ws_int(v jsonb,lo integer,hi integer) returns boolean
language plpgsql immutable set search_path='' as $$
begin
 if jsonb_typeof(v) is distinct from 'number' then return false; end if;
 return (v#>>'{}')::numeric between lo and hi and trunc((v#>>'{}')::numeric)=(v#>>'{}')::numeric;
end$$;
create function public.gf_ws_image(v jsonb) returns boolean
language sql immutable set search_path='' as $$
 select v is null or v='null'::jsonb or coalesce(jsonb_typeof(v)='string' and char_length(v#>>'{}')<=65536 and (v#>>'{}') ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$',false)
$$;
create function public.gf_ws_valid(p jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare c jsonb; a jsonb; m jsonb; cid text; ids text[]='{}'; role text; pos text;
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>524288 or jsonb_typeof(p->'meta') is distinct from 'object' or jsonb_typeof(p->'clubs') is distinct from 'array' then return false; end if;
 if (p - 'meta' - 'clubs') <> '{}'::jsonb then return false; end if;
 m:=p->'meta';
 if (m - 'id' - 'name' - 'author' - 'version' - 'description' - 'leagueName' - 'clubCount' - 'sourceLabel') <> '{}'::jsonb then return false; end if;
 if not (public.gf_ws_text(m->'name',1,80) and public.gf_ws_text(m->'author',1,40) and public.gf_ws_text(m->'description',10,1500) and public.gf_ws_text(m->'leagueName',1,80) and public.gf_ws_text(m->'version',5,11)) then return false; end if;
 if (m->>'version') !~ '^(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})$' then return false; end if;
 if jsonb_array_length(p->'clubs') not between 4 and 40 or jsonb_array_length(p->'clubs')%2<>0 then return false; end if;
 for c in select value from jsonb_array_elements(p->'clubs') loop
  if jsonb_typeof(c) is distinct from 'object' then return false; end if;
  if (c - 'id' - 'name' - 'shortName' - 'city' - 'stadium' - 'primaryColor' - 'secondaryColor' - 'reputation' - 'managerName' - 'managerStars' - 'customBadgeUrl' - 'players') <> '{}'::jsonb then return false; end if;
  if not(public.gf_ws_text(c->'id',1,80) and public.gf_ws_text(c->'name',1,80) and public.gf_ws_text(c->'shortName',1,6) and public.gf_ws_text(c->'city',1,80) and public.gf_ws_text(c->'stadium',1,100) and public.gf_ws_text(c->'managerName',1,80) and public.gf_ws_int(c->'reputation',50,95) and public.gf_ws_int(c->'managerStars',1,5)) then return false; end if;
  cid:=c->>'id'; if cid !~ '^[a-zA-Z0-9_-]+$' or cid=any(ids) then return false; end if; ids:=array_append(ids,cid);
  if not coalesce(jsonb_typeof(c->'primaryColor')='string' and c->>'primaryColor' ~ '^#[0-9a-fA-F]{6}$' and jsonb_typeof(c->'secondaryColor')='string' and c->>'secondaryColor' ~ '^#[0-9a-fA-F]{6}$',false) or not public.gf_ws_image(c->'customBadgeUrl') then return false; end if;
  if c->'players' is not null and c->'players'<>'null'::jsonb then
   if jsonb_typeof(c->'players') is distinct from 'array' then return false; end if;
   if jsonb_array_length(c->'players')<>0 and jsonb_array_length(c->'players') not between 11 and 22 then return false; end if;
   for a in select value from jsonb_array_elements(c->'players') loop
    if jsonb_typeof(a) is distinct from 'object' then return false; end if;
    if (a - 'name' - 'age' - 'nationality' - 'region' - 'macroPosition' - 'naturalRole' - 'overall' - 'customPhotoUrl') <> '{}'::jsonb then return false; end if;
    if not(public.gf_ws_text(a->'name',1,80) and public.gf_ws_text(a->'nationality',1,60) and public.gf_ws_int(a->'age',15,50) and public.gf_ws_int(a->'overall',35,99) and public.gf_ws_image(a->'customPhotoUrl')) then return false; end if;
    pos:=a->>'macroPosition'; if pos is null or pos not in ('GOL','DEF','MEI','ATA') then return false; end if;
    if a->>'region' is not null and a->>'region' not in ('brasil','cone_sul','europa_ocidental','leste_europeu','africa','asia') then return false; end if;
    role:=a->>'naturalRole';
    if role is not null and not ((pos='GOL' and role in ('gk_classic','gk_sweeper')) or (pos='DEF' and role in ('cb_classic','cb_stopper','cb_ball_playing','fb_classic','wb_attack','ifb_inverted')) or (pos='MEI' and role in ('dm_destroyer','dm_regista','cm_box_to_box','am_playmaker','cm_mezzala')) or (pos='ATA' and role in ('st_target','st_false9','st_pressing','wg_classic','wg_inverted'))) then return false; end if;
   end loop;
  end if;
 end loop;
 return true;
end$$;

create function public.gf_mod_catalog(p_sort text,p_query text,p_category text,p_page integer) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) from (
  select m.id,m.owner_id as author_id,s.pack#>>'{meta,name}' as name,s.pack#>>'{meta,author}' as author,s.pack#>>'{meta,description}' as description,s.version,s.category,s.notes,jsonb_array_length(s.pack->'clubs') as clubs,octet_length(s.pack::text) as bytes,m.downloads,coalesce(w.n,0) as week_downloads,m.first_published_at as created_at,m.updated_at
  from public.gf_workshop_mods m join public.gf_workshop_submissions s on s.id=m.current_submission and s.mod_id=m.id and s.status='approved'
  left join lateral (select count(*) n from public.gf_workshop_downloads d where d.mod_id=m.id and d.downloaded_at>=now()-interval '7 days') w on true
  where not m.hidden and not exists(select 1 from public.gf_workshop_bans b where b.user_id=m.owner_id)
    and (coalesce(p_category,'')='' or s.category=p_category)
    and (coalesce(p_query,'')='' or strpos(lower(concat_ws(' ',s.pack#>>'{meta,name}',s.pack#>>'{meta,author}',s.pack#>>'{meta,description}')),lower(left(p_query,80)))>0)
  order by case when p_sort='trending' then w.n end desc nulls last,case when p_sort in ('popular','trending') then m.downloads end desc nulls last,case when p_sort='updated' then m.updated_at else m.first_published_at end desc nulls last,m.id
  limit 20 offset (greatest(0,least(coalesce(p_page,0),499))*20)
 ) q
$$;
create function public.gf_mod_download(p_id uuid,p_version text,p_device uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare chosen public.gf_workshop_submissions%rowtype; n integer;
begin
 if p_device is null then raise exception 'Dispositivo inválido.'; end if;
 select s.* into chosen from public.gf_workshop_mods m join public.gf_workshop_submissions s on s.id=m.current_submission and s.mod_id=m.id where m.id=p_id and not m.hidden and s.status='approved' and s.version=p_version and not exists(select 1 from public.gf_workshop_bans b where b.user_id=m.owner_id) for update of m;
 if not found then raise exception 'Mod indisponível ou versão alterada. Atualize o catálogo.'; end if;
 insert into public.gf_workshop_downloads(mod_id,submission_id,device_id) values(p_id,chosen.id,p_device) on conflict do nothing;
 get diagnostics n=row_count;
 if n=1 then update public.gf_workshop_mods set downloads=downloads+1 where id=p_id; end if;
 return chosen.pack;
end$$;
create function public.gf_mod_submit(p_pack jsonb,p_category text,p_notes text,p_mod_id uuid,p_accept_terms boolean) returns uuid
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); mid uuid; sid uuid; previous text; v text;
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
 v:=p_pack#>>'{meta,version}';
 select s.version into previous from public.gf_workshop_mods m join public.gf_workshop_submissions s on s.id=m.current_submission where m.id=mid;
 if previous is not null and string_to_array(v,'.')::int[]<=string_to_array(previous,'.')::int[] then raise exception 'A nova versão deve ser maior que a versão publicada.'; end if;
 p_pack:=jsonb_set(p_pack,'{meta,id}',to_jsonb('workshop-'||mid::text),true);
 p_pack:=jsonb_set(p_pack,'{meta,sourceLabel}',to_jsonb('Workshop da Comunidade'::text),true);
 p_pack:=jsonb_set(p_pack,'{meta,clubCount}',to_jsonb(jsonb_array_length(p_pack->'clubs')),true);
 if not public.gf_ws_valid(p_pack) then raise exception 'Pacote excede o limite ou é inválido após normalização.'; end if;
 insert into public.gf_workshop_submissions(mod_id,version,pack,category,notes) values(mid,v,p_pack,p_category,coalesce(p_notes,'')) returning id into sid;
 return sid;
end$$;
create function public.gf_mod_mine() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) from (select m.id,s.pack#>>'{meta,name}' name,s.version,case when m.hidden or exists(select 1 from public.gf_workshop_bans b where b.user_id=m.owner_id) then 'hidden' else s.status end status,s.review_note,s.submitted_at from public.gf_workshop_mods m join lateral (select * from public.gf_workshop_submissions where mod_id=m.id order by submitted_at desc,id desc limit 1) s on true where m.owner_id=auth.uid() order by s.submitted_at desc limit 20) q
$$;
create function public.gf_mod_report(p_id uuid,p_reason text,p_device uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare sid uuid;
begin
 if p_device is null or p_reason is null or p_reason not in ('Conteúdo ofensivo','Direitos autorais','Arquivo inválido','Spam','Outro') then raise exception 'Denúncia inválida.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_device::text,51905));
 if (select count(*) from public.gf_workshop_reports where device_id=p_device and reported_at>now()-interval '24 hours')>=10 then raise exception 'Limite diário de denúncias atingido.'; end if;
 select current_submission into sid from public.gf_workshop_mods where id=p_id and not hidden;
 if sid is null then raise exception 'Mod não disponível.'; end if;
 insert into public.gf_workshop_reports(mod_id,submission_id,device_id,reason) values(p_id,sid,p_device,p_reason) on conflict do nothing;
 return true;
end$$;
-- Moderation is performed in the privileged SQL dashboard, never from the APK.
create function public.gf_mod_admin_review(p_submission uuid,p_approve boolean,p_note text) returns void
language plpgsql security definer set search_path='' as $$
declare chosen public.gf_workshop_submissions%rowtype; mod public.gf_workshop_mods%rowtype;
begin
 select * into chosen from public.gf_workshop_submissions where id=p_submission;
 if not found or p_approve is null then raise exception 'Envio inválido.'; end if;
 select * into mod from public.gf_workshop_mods where id=chosen.mod_id for update;
 select * into chosen from public.gf_workshop_submissions where id=p_submission for update;
 if not found or chosen.status<>'pending' then raise exception 'Envio não está pendente.'; end if;
 if p_approve and (mod.hidden or exists(select 1 from public.gf_workshop_bans where user_id=mod.owner_id) or not public.gf_ws_valid(chosen.pack)) then raise exception 'Mod bloqueado ou inválido.'; end if;
 update public.gf_workshop_submissions set status=case when p_approve then 'approved' else 'rejected' end,review_note=left(coalesce(p_note,''),500),reviewed_at=now() where id=p_submission;
 if p_approve then update public.gf_workshop_mods set current_submission=p_submission,first_published_at=coalesce(first_published_at,now()),updated_at=now() where id=chosen.mod_id; end if;
end$$;

-- Explicitly close default EXECUTE grants. Do not grant the helper/admin functions to clients.
revoke execute on function public.gf_ws_text(jsonb,integer,integer),public.gf_ws_int(jsonb,integer,integer),public.gf_ws_image(jsonb),public.gf_ws_valid(jsonb),public.gf_mod_admin_review(uuid,boolean,text),public.gf_mod_catalog(text,text,text,integer),public.gf_mod_download(uuid,text,uuid),public.gf_mod_submit(jsonb,text,text,uuid,boolean),public.gf_mod_mine(),public.gf_mod_report(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.gf_mod_catalog(text,text,text,integer),public.gf_mod_download(uuid,text,uuid),public.gf_mod_report(uuid,text,uuid) to anon,authenticated;
grant execute on function public.gf_mod_submit(jsonb,text,text,uuid,boolean),public.gf_mod_mine() to authenticated;
commit;
