-- Accept optional player profiles and squad numbers without changing existing pack requirements.
create or replace function public.gf_ws_valid(p jsonb) returns boolean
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
    if (a - 'name' - 'age' - 'nationality' - 'region' - 'macroPosition' - 'naturalRole' - 'preferredFoot' - 'preferredSide' - 'weakFoot' - 'shirtNumber' - 'overall' - 'customPhotoUrl') <> '{}'::jsonb then return false; end if;
    if not(public.gf_ws_text(a->'name',1,80) and public.gf_ws_text(a->'nationality',1,60) and public.gf_ws_int(a->'age',15,50) and public.gf_ws_int(a->'overall',35,99) and public.gf_ws_image(a->'customPhotoUrl')) then return false; end if;
    pos:=a->>'macroPosition'; if pos is null or pos not in ('GOL','DEF','MEI','ATA') then return false; end if;
    if a->>'region' is not null and a->>'region' not in ('brasil','cone_sul','europa_ocidental','leste_europeu','africa','asia') then return false; end if;
    if a ? 'shirtNumber' and not public.gf_ws_int(a->'shirtNumber',1,99) then return false; end if;
    if a ? 'weakFoot' and not public.gf_ws_int(a->'weakFoot',1,20) then return false; end if;
    if a ? 'preferredFoot' and coalesce(a->>'preferredFoot','') not in ('Direito','Esquerdo','Ambidestro') then return false; end if;
    if a ? 'preferredSide' and coalesce(a->>'preferredSide','') not in ('Esquerda','Direita','Centro','Ambos') then return false; end if;
    role:=a->>'naturalRole';
    if role is not null and not ((pos='GOL' and role in ('gk_classic','gk_sweeper')) or (pos='DEF' and role in ('cb_classic','cb_stopper','cb_ball_playing','fb_classic','wb_attack','ifb_inverted')) or (pos='MEI' and role in ('dm_destroyer','dm_regista','cm_box_to_box','am_playmaker','cm_mezzala')) or (pos='ATA' and role in ('st_target','st_false9','st_pressing','wg_classic','wg_inverted'))) then return false; end if;
   end loop;
  end if;
 end loop;
 return true;
end$$;
