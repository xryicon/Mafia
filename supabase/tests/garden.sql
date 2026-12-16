begin;
create function pg_temp.check_stacking(ok boolean,msg text) returns void language plpgsql as $$begin if ok is distinct from true then raise exception '%',msg;end if;end$$;
select set_config('game.reason','CI equipment conservation and ammunition quantities',true);
update public.game_settings set value=100000 where key='inventory_weight_limit_grams';
do $$
declare u uuid:=gen_random_uuid();other uuid:=gen_random_uuid();s uuid:=game_private.current_season();q jsonb;r jsonb;first jsonb;g uuid;old_gear uuid;bid uuid;plot uuid;total int;grams bigint;i int;failed boolean;
begin
 insert into auth.users(id) values(u),(other);
 perform set_config('request.jwt.claim.sub',u::text,true);perform public.game_state();
 select id into plot from public.game_district_plots where season_id=s and status='available' and owner_type='none' and zoning='industrial' and archived_at is null and not exists(select 1 from public.game_district_buildings where plot_id=game_district_plots.id and archived_at is null) order by code limit 1;
 update public.game_district_plots set owner_id=u,owner_type='player',status='owned',asking_price=null where id=plot;
 insert into public.game_district_buildings(season_id,plot_id,building_type,owner_id,owner_type,construction_status,cost,ready_at) values(s,plot,'warehouse',u,'player','ready',3000,now()) returning id into bid;
 r:=public.property_garden(bid);
 if jsonb_array_length(r->'slots') is distinct from 6 then raise exception 'Missing pots %',r;end if;
 if not public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'place',0,100)?'error' then raise exception 'free pot';end if;
 if not public.property_garden(bid,0,(r#>>'{rack,token}')::uuid,'plant-pot')?'error' then raise exception 'room purchase allowed';end if;
 insert into public.game_inventory(season_id,player_id,good_id,quantity)
 select s,u,id,1 from public.game_goods where id in ('plant-pot','soil','blackwater-seed','watering-can','drying-rack');
 perform game_private.inventory_sync(s,u);
 r:=public.property_garden(bid,0,(r#>>'{rack,token}')::uuid,'place-rack',200,100);
 if r?'error' then raise exception 'rack placement %',r;end if;
 if not public.property_garden(bid,0,(r#>>'{rack,token}')::uuid,'move-rack',0,980)?'error' then raise exception 'rack blocked exit';end if;
 r:=public.property_garden(bid,0,(r#>>'{rack,token}')::uuid,'move-rack',550,850,null,2);
 if (r#>>'{rack,rotation}')::int is distinct from 2 then raise exception 'wide rack placement %',r;end if;
 r:=public.property_garden(bid,0,(r#>>'{rack,token}')::uuid,'move-rack',220,100);
 if (r#>>'{rack,x}')::int is distinct from 220 then raise exception 'rack move';end if;
 for i in 1..6 loop
  q:=r;
  r:=public.property_garden(bid,1,(q#>>'{slots,0,token}')::uuid,(array['place','fill','plant','water','water','harvest'])[i],0,100,0);
  if r?'error' then raise exception 'Garden stage % %',i,r;end if;
  if i=1 then
   if not public.property_garden(bid,2,(r#>>'{slots,1,token}')::uuid,'place',0,100)?'error' then raise exception 'overlap';end if;
   if not public.property_garden(bid,2,(r#>>'{slots,1,token}')::uuid,'place',900,100)?'error' then raise exception 'outside';end if;
   if not public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'move',0,-950)?'error' then raise exception 'pot blocked exit';end if;
   r:=public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'move',-600,950,null,3);
   if (public.property_garden(bid)#>>'{slots,0,rotation}')::int is distinct from 3 then raise exception 'wide pot placement %',r;end if;
   r:=public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'move',45,105);
   if (public.property_garden(bid)#>>'{slots,0,x}')::int is distinct from 45 then raise exception 'position';end if;
  end if;
  if i=3 then
   total:=(r#>>'{slots,0,buds}')::int;
   if total not between 4 and 8 then raise exception 'bud range';end if;
   update game_private.garden_slots set ready_at=now()-interval '21 minutes' where building_id=bid and slot=1;
   if not public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'water')?'error' then raise exception 'ignored wilt';end if;
   r:=public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'revive');
   if r?'error' then raise exception 'revival failed';end if;
  end if;
  if i=5 then
   update game_private.garden_slots set ready_at=now() where building_id=bid;
   if not public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'harvest',null,null,0)?'error' then raise exception 'missing scissors';end if;

 insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'scissors',1);
 perform game_private.inventory_sync(s,u);
 r:=public.property_garden(bid);
   if r?'error' then raise exception 'scissors %',r;end if;
  end if;
  if i=4 then
   if not public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,case when i=4 then 'water' else 'harvest' end)?'error' then raise exception 'early action';end if;
   update game_private.garden_slots set ready_at=now() where building_id=bid;
  end if;
 end loop;
 if not public.property_garden(bid,1,(q#>>'{slots,0,token}')::uuid,'harvest',null,null,0)?'error' then raise exception 'duplicate';end if;
 if not public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'harvest',null,null,0)?'error' then raise exception 'already picked';end if;
 if not public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'harvest',null,null,total)?'error' then raise exception 'extra bud';end if;
 for i in reverse (total-1)..1 loop
  r:=public.property_garden(bid);
  if (r#>>'{slots,0,stage}')::int<>5 then raise exception 'plant lost';end if;
  r:=public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'harvest',null,null,i);
  if r?'error' then raise exception 'pick % %',i,r;end if;
 end loop;
 if (r#>>'{slots,0,stage}')::int<>1 or (r#>>'{slots,0,picked}')::int<>0 then raise exception 'did not reset';end if;
 if (select quantity from public.game_inventory where player_id=u and good_id='blackwater-bud') is distinct from total then raise exception 'incorrect reward';end if;
 update game_private.garden_slots set stage=5,ready_at=now()-interval '31 minutes' where building_id=bid and slot=1;
 if not public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'revive')?'error' then raise exception 'dead revival';end if;
 r:=public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'clear');
 if (r#>>'{slots,0,stage}')::int is distinct from 1 then raise exception 'clear';end if;
 r:=public.property_garden(bid,1,(r#>>'{slots,0,token}')::uuid,'take-pot');
 if r?'error' or (select quantity from public.game_inventory where player_id=u and good_id='plant-pot') is distinct from 1 then raise exception 'pot return %',r;end if;
 if exists(select from public.game_inventory where player_id=u and good_id in ('soil','blackwater-seed') and quantity>0) then raise exception 'consumption';end if;
 q:=public.property_garden(bid,0,(r#>>'{rack,token}')::uuid,'hang');
 if not public.property_garden(bid,0,(q#>>'{rack,token}')::uuid,'take-rack')?'error' then raise exception 'nonempty rack';end if;
 if q?'error' or not public.property_garden(bid,0,(q#>>'{rack,token}')::uuid,'bag')?'error' then raise exception 'rack %',q;end if;
 update game_private.garden_racks set started=array[now()-interval '6 minutes'] where building_id=bid;
 if not public.property_garden(bid,0,(q#>>'{rack,token}')::uuid,'bag')?'error' then raise exception 'missing white bag';end if;

 insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'white-bag',10);
 perform game_private.inventory_sync(s,u);
 q:=public.property_garden(bid);
 r:=public.property_garden(bid,0,(q#>>'{rack,token}')::uuid,'bag');
 if (select quantity from public.game_inventory where player_id=u and good_id='white-bag') is distinct from 9 then raise exception 'bag consumption';end if;
 if (select quantity from public.game_inventory where player_id=u and good_id='scissors') is distinct from 1 then raise exception 'reusable scissors';end if;
 if r?'error' or jsonb_array_length(r#>'{rack,started}')<>0 then raise exception 'bag failed %',r;end if;
 if not public.property_garden(bid,0,(q#>>'{rack,token}')::uuid,'bag')?'error' then raise exception 'duplicate bag';end if;
 if (select quantity from public.game_inventory where player_id=u and good_id='bagged-bud') is distinct from 1 then raise exception 'bag count';end if;
 r:=public.property_garden(bid,0,(r#>>'{rack,token}')::uuid,'take-rack');
 if r?'error' or (select quantity from public.game_inventory where player_id=u and good_id='drying-rack') is distinct from 1 then raise exception 'rack return %',r;end if;

 insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'large-bag',1);
 perform game_private.inventory_sync(s,u);
 q:=public.property_garden(bid);
 if q?'error' then raise exception 'large bag %',q;end if;
 if not public.property_garden(bid,0,(q#>>'{rack,token}')::uuid,'pack')?'error' then raise exception 'underfilled';end if;
 update public.game_inventory set quantity=8 where season_id=s and player_id=u and good_id='bagged-bud';
 r:=public.property_garden(bid,0,(q#>>'{rack,token}')::uuid,'pack');
 if r?'error' or not public.property_garden(bid,0,(q#>>'{rack,token}')::uuid,'unpack')?'error' then raise exception 'packing %',r;end if;
 q:=public.property_garden(bid,0,(r#>>'{rack,token}')::uuid,'unpack');
 if q?'error' or (select quantity from public.game_inventory where season_id=s and player_id=u and good_id='bagged-bud') is distinct from 8 or (select quantity from public.game_inventory where season_id=s and player_id=u and good_id='large-bag') is distinct from 1 then raise exception 'unpacking %',q;end if;
 r:=public.market_auction_action('create',jsonb_build_object('season_id',s,'request_id',gen_random_uuid(),'good_id','drying-rack','quantity',1,'starting_bid',100,'duration_minutes',5));
 if r?'error' or r->>'auction_id' is null then raise exception 'rack listing %',r;end if;
 perform set_config('request.jwt.claim.sub',other::text,true);perform public.game_state();
 if not public.property_garden(bid)?'error' then raise exception 'unauthorized';end if;
end$$;
rollback;