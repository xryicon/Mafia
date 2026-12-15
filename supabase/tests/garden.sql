begin;
create function pg_temp.check_stacking(ok boolean,msg text) returns void language plpgsql as $$begin if ok is distinct from true then raise exception '%',msg;end if;end$$;
select set_config('game.reason','CI equipment conservation and ammunition quantities',true);
update public.game_settings set value=100000 where key='inventory_weight_limit_grams';
do $$
declare u uuid:=gen_random_uuid();other uuid:=gen_random_uuid();s uuid:=game_private.current_season();q jsonb;r jsonb;first jsonb;g uuid;old_gear uuid;bid uuid;plot uuid;grams bigint;i int;failed boolean;
begin
 insert into auth.users(id) values(u),(other);
 perform set_config('request.jwt.claim.sub',u::text,true);perform public.game_state();
 select id into plot from public.game_district_plots where season_id=s and status='available' and owner_type='none' and zoning='industrial' and archived_at is null and not exists(select 1 from public.game_district_buildings where plot_id=game_district_plots.id and archived_at is null) order by code limit 1;
 update public.game_district_plots set owner_id=u,owner_type='player',status='owned',asking_price=null where id=plot;
 insert into public.game_district_buildings(season_id,plot_id,building_type,owner_id,owner_type,construction_status,cost,ready_at) values(s,plot,'warehouse',u,'player','ready',3000,now()) returning id into bid;
 r:=public.property_garden(bid);
 if jsonb_array_length(r->'slots') is distinct from 6 then raise exception 'Missing pots %',r;end if;
 for i in 1..6 loop
  q:=r;
  r:=public.property_garden(bid,1,(q#>>'{slots,0,token}')::uuid,(array['place','fill','plant','water','water','harvest'])[i],0,100,0);
  if r?'error' then raise exception 'Garden stage % %',i,r;end if;
  if i=1 then
   if not public.property_garden(bid,2,(r#>>'{slots,1,token}')::uuid,'place',0,100)?'error' then raise exception 'overlap';end if;
   if not public.property_garden(bid,2,(r#>>'{slots,1,token}')::uuid,'place',900,100)?'error' then raise exception 'outside';end if;
   r:=public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'move',45,105);
   if (public.property_garden(bid)#>>'{slots,0,x}')::int is distinct from 45 then raise exception 'position';end if;
  end if;
  if i in (4,5) then
   if not public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,case when i=4 then 'water' else 'harvest' end)?'error' then raise exception 'early action';end if;
   update game_private.garden_slots set ready_at=now() where building_id=bid;
  end if;
 end loop;
 if not public.property_garden(bid,1,(q#>>'{slots,0,token}')::uuid,'harvest',null,null,0)?'error' then raise exception 'duplicate';end if;
 if not public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'harvest',null,null,0)?'error' then raise exception 'already picked';end if;
 for i in reverse 7..1 loop
  r:=public.property_garden(bid);
  if (r#>>'{slots,0,stage}')::int<>5 then raise exception 'plant lost';end if;
  r:=public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'harvest',null,null,i);
  if r?'error' then raise exception 'pick % %',i,r;end if;
 end loop;
 if (r#>>'{slots,0,stage}')::int<>1 or (r#>>'{slots,0,picked}')::int<>0 then raise exception 'did not reset';end if;
 if (select quantity from public.game_inventory where player_id=u and good_id='blackwater-bud') is distinct from 8 then raise exception 'incorrect reward';end if;
 perform set_config('request.jwt.claim.sub',other::text,true);perform public.game_state();
 if not public.property_garden(bid)?'error' then raise exception 'unauthorized';end if;
end$$;
rollback;