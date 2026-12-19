-- STAGING ONLY, after migration and creation of two confirmed test accounts.
-- Run as the project database administrator. All writes are rolled back.
begin;
do $$
declare u1 uuid; u2 uuid; pack jsonb; sub uuid; mid uuid; d uuid:=gen_random_uuid(); payload jsonb; n bigint; denied boolean;
begin
 select id into u1 from auth.users order by created_at limit 1;
 select id into u2 from auth.users where id<>u1 order by created_at limit 1;
 if u1 is null or u2 is null then raise exception 'Create two confirmed test accounts in STAGING before running.'; end if;
 if has_table_privilege('anon','public.gf_workshop_submissions','SELECT') or has_table_privilege('authenticated','public.gf_workshop_mods','UPDATE') then raise exception 'Unexpected direct table permissions'; end if;
 if has_function_privilege('anon','public.gf_mod_submit(jsonb,text,text,uuid,boolean)','EXECUTE') or has_function_privilege('authenticated','public.gf_mod_admin_review(uuid,boolean,text)','EXECUTE') then raise exception 'Unexpected RPC privileges'; end if;
 select jsonb_build_object('meta',jsonb_build_object('id','test','name','Workshop Smoke Test','author','Tester','version','1.0.0','leagueName','Liga Teste','description','Pacote temporário de validação','clubCount',4,'sourceLabel','Test'),'clubs',jsonb_agg(jsonb_build_object('id','test-'||g,'name','Clube '||g,'shortName','C'||g,'city','Cidade','stadium','Estádio','primaryColor','#123456','secondaryColor','#FFFFFF','reputation',70,'managerName','Técnico','managerStars',3))) into pack from generate_series(1,4) g;
 if not public.gf_ws_valid(pack) then raise exception 'Valid pack rejected'; end if;
 if public.gf_ws_valid(jsonb_set(pack,'{clubs,0,customBadgeUrl}','"https://example.test/logo.png"'::jsonb,true)) then raise exception 'Unsafe URL accepted'; end if;
 perform set_config('request.jwt.claim.sub',u1::text,true);
 sub:=public.gf_mod_submit(pack,'Ligas','Teste',null,true);
 select s.mod_id into mid from public.gf_workshop_submissions s where s.id=sub;
 if exists(select 1 from jsonb_array_elements(public.gf_mod_catalog('recent','Workshop Smoke Test','',0)) x where x->>'id'=mid::text) then raise exception 'Pending mod appeared in public catalog'; end if;
 perform public.gf_mod_admin_review(sub,true,'Test approval');
 if not exists(select 1 from jsonb_array_elements(public.gf_mod_catalog('recent','Workshop Smoke Test','',0)) x where x->>'id'=mid::text) then raise exception 'Approved mod missing'; end if;
 payload:=public.gf_mod_download(mid,'1.0.0',d);
 if payload#>>'{meta,id}' <> 'workshop-'||mid::text then raise exception 'Canonical id missing'; end if;
 perform public.gf_mod_download(mid,'1.0.0',d);
 select m.downloads into n from public.gf_workshop_mods m where m.id=mid;
 if n<>1 then raise exception 'Duplicate download counted'; end if;
 perform public.gf_mod_download(mid,'1.0.0',gen_random_uuid());
 select m.downloads into n from public.gf_workshop_mods m where m.id=mid;
 if n<>2 then raise exception 'Second device not counted'; end if;
 perform set_config('request.jwt.claim.sub',u2::text,true);
 denied:=false;
 begin perform public.gf_mod_submit(jsonb_set(pack,'{meta,version}','"1.1.0"'::jsonb),'Ligas','Test',mid,true); exception when others then denied:=true; end;
 if not denied then raise exception 'Foreign creator could update mod'; end if;
 perform set_config('request.jwt.claim.sub',u1::text,true);
 sub:=public.gf_mod_submit(jsonb_set(pack,'{meta,version}','"1.1.0"'::jsonb),'Ligas','Nova versão',mid,true);
 payload:=public.gf_mod_download(mid,'1.0.0',d);
 if payload#>>'{meta,version}'<>'1.0.0' then raise exception 'Pending update replaced published version'; end if;
 perform public.gf_mod_admin_review(sub,true,'Test approval');
 payload:=public.gf_mod_download(mid,'1.1.0',d);
 if payload#>>'{meta,version}'<>'1.1.0' then raise exception 'New version not available'; end if;
 perform public.gf_mod_report(mid,'Arquivo inválido',d);
 perform public.gf_mod_report(mid,'Arquivo inválido',d);
 if (select count(*) from public.gf_workshop_reports r where r.mod_id=mid)<>1 then raise exception 'Duplicate report counted'; end if;
 update public.gf_workshop_mods set hidden=true where id=mid;
 denied:=false;
 begin perform public.gf_mod_download(mid,'1.1.0',d); exception when others then denied:=true; end;
 if not denied then raise exception 'Hidden mod downloadable'; end if;
 raise notice 'Workshop SQL smoke test passed; rolling back.';
end$$;
rollback;
