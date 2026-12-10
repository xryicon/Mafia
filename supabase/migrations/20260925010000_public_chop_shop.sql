-- One public business per season. Ownership never controls customer access.
select pg_advisory_xact_lock(4704020);
select set_config('game.reason','Make the Waterfront chop shop a public player-owned business',true);
insert into public.game_settings(key,value,minimum,maximum) values('chop_public_price',5000,0,1000000000);
alter table game_private.chop_shops add column is_public boolean not null default false;
alter table game_private.chop_shops drop constraint chop_shops_check;
alter table game_private.chop_shops add constraint chop_shop_property check((is_public and building_id is null) or (not is_public and (owner_id is null)=(building_id is null)));
update game_private.chop_shops set is_public=true where building_id is null;
drop index game_private.chop_city_per_season;
create unique index chop_public_per_season on game_private.chop_shops(season_id) where is_public;
-- Keep cars, paid fees, removed parts and tool progress. Existing excess jobs
-- rejoin the shared queue in their original order; nothing is dismantled for them.
with excess as (
 select j.id,row_number() over(partition by shop_id order by queued_at,j.id) n,c.bays
 from game_private.chop_jobs j join game_private.chop_shops c on c.id=j.shop_id
 where c.is_public and j.status='active'
) update game_private.chop_jobs set status='queued' where id in(select id from excess where n>bays);
create or replace function game_private.chop_shop_open(shop game_private.chop_shops) returns boolean language sql stable security definer set search_path='' as $$
 select shop.is_public or shop.owner_id is null or exists(select 1 from public.game_district_buildings b join public.game_district_plots p on p.id=b.plot_id where b.id=shop.building_id and b.season_id=shop.season_id and b.owner_type='player' and b.owner_id=shop.owner_id and p.owner_type='player' and p.owner_id=shop.owner_id and b.archived_at is null and p.archived_at is null and b.building_type='garage' and b.construction_status='ready' and b.condition>0 and p.asking_price is null and not exists(select 1 from public.game_plot_auctions where plot_id=p.id and status='open') and not exists(select 1 from public.game_plot_offers where plot_id=p.id and status='open'));
$$;
create or replace function game_private.chop_tick(s uuid) returns void language plpgsql security definer set search_path='' as $$
declare shop game_private.chop_shops;slots integer;begin
 update game_private.chop_jobs set status='paused' where season_id=s and status in('active','queued') and last_active<clock_timestamp()-make_interval(secs=>game_private.setting('chop_idle_seconds'));
 for shop in select * from game_private.chop_shops where season_id=s loop
  if not game_private.chop_shop_open(shop) then update game_private.chop_jobs set status='paused' where shop_id=shop.id and status in('active','queued');continue;end if;
  slots:=shop.bays-(select count(*) from game_private.chop_jobs where shop_id=shop.id and status='active');
  update game_private.chop_jobs set status='active',last_active=clock_timestamp() where id in(select id from game_private.chop_jobs where shop_id=shop.id and status='queued' order by queued_at,id limit greatest(0,slots));
 end loop;
end$$;
create or replace function public.chop_shop_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare s uuid;u uuid:=auth.uid();loc jsonb;begin
 perform game_private.require_active();perform pg_advisory_xact_lock(4704020);s:=game_private.season_guard(false);loc:=game_private.travel_state();
 insert into game_private.chop_shops(season_id,district_id,is_public) select s,id,true from public.game_districts where slug='the-waterfront' on conflict do nothing;
 perform game_private.chop_tick(s);
 -- Queue presence does not count as dismantling activity in an occupied bay.
 update game_private.chop_jobs set last_active=clock_timestamp() where season_id=s and player_id=u and status='queued';
 return jsonb_build_object('season_id',s,'player_id',u,'location',loc,'settings',(select jsonb_object_agg(key,value) from public.game_settings where key like 'chop_%'),
 'shops',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from(select c.*,case when c.is_public then 'Blackwater Public Chop Shop' else p.code end name,case when c.owner_id is null then 'City of Blackwater' else (select handle from public.game_players where id=c.owner_id) end owner_name,d.name district_name,d.slug district_slug,game_private.chop_shop_open(c) available,(select count(*) from game_private.chop_jobs where shop_id=c.id and status='active') occupied,(select count(*) from game_private.chop_jobs where shop_id=c.id and status='queued') queued from game_private.chop_shops c join public.game_districts d on d.id=c.district_id left join public.game_district_buildings b on b.id=c.building_id left join public.game_district_plots p on p.id=b.plot_id where c.season_id=s and (c.is_public or exists(select 1 from game_private.chop_jobs j where j.shop_id=c.id and j.player_id=u and j.status<>'done')))x),
 'vehicles',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'sale_value',sale_value)),'[]') from game_private.street_vehicles where season_id=s and player_id=u and status='stored'),
 'job',(select to_jsonb(j)||jsonb_build_object('vehicle_name',v.name,'queue_position',(select count(*) from game_private.chop_jobs q where q.shop_id=j.shop_id and q.status='queued' and (q.queued_at,q.id)<=(j.queued_at,j.id))) from game_private.chop_jobs j join game_private.street_vehicles v on v.id=j.vehicle_id where j.season_id=s and j.player_id=u and j.status<>'done'));
end$$;
create or replace function public.chop_shop_action(p_action text,p_payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare s uuid;u uuid:=auth.uid();nonce uuid;old game_private.chop_requests;shop game_private.chop_shops;j game_private.chop_jobs;v game_private.street_vehicles;b public.game_district_buildings;loc jsonb;result jsonb;fee bigint;item text;qty integer;target uuid;begin
 perform game_private.require_active();perform pg_advisory_xact_lock(4704020);s:=game_private.season_guard();
 if jsonb_typeof(p_payload) is distinct from 'object' or octet_length(p_payload::text)>4096 then raise exception 'Invalid chop shop request.';end if;
 nonce:=(p_payload->>'request_id')::uuid;if nonce is null or (p_payload->>'season_id')::uuid is distinct from s then raise exception 'Refresh this season first.';end if;
 select * into old from game_private.chop_requests where season_id=s and player_id=u and request_id=nonce;
 if found then if old.action<>p_action or old.payload<>p_payload then raise exception 'Request reference already used.';end if;return old.result;end if;
 if not game_private.rate('chop_shop',120) then raise exception 'Slow down before continuing.';end if;
 loc:=game_private.travel_state();if (loc->>'jailed')::boolean or loc->'journey'<>'null'::jsonb then raise exception 'Arrive at the shop and be out of prison first.';end if;
 if exists(select 1 from game_private.scav_sessions where season_id=s and player_id=u and (pending is not null or pursuit is not null or arrives_at>clock_timestamp())) then raise exception 'Finish your street action first.';end if;
 perform game_private.chop_tick(s);perform set_config('game.reason','Chop shop: '||p_action||' '||nonce,true);
 if p_action='open' then
  raise exception 'Use the public chop shop. Private garage shops no longer accept new installations.';
 elsif p_action='buy' then
  select * into shop from game_private.chop_shops where id=(p_payload->>'shop_id')::uuid and season_id=s and is_public for update;
  if not found then raise exception 'Choose the public chop shop.';end if;
  if shop.owner_id is not null then raise exception 'Another player already owns this business.';end if;
  if shop.district_id is distinct from (loc#>>'{current,id}')::uuid then raise exception 'Travel to the public chop shop before buying it.';end if;
  fee:=game_private.setting('chop_public_price');
  if (p_payload->>'price')::bigint is distinct from fee then raise exception 'The purchase price changed. Review it again.';end if;
  perform game_private.district_wallet(u,-fee,'Buy public chop shop: '||nonce);
  update game_private.chop_shops c set owner_id=u,fee=least(game_private.setting('chop_city_fee'),game_private.setting('chop_max_fee')) where c.id=shop.id;
  result:=jsonb_build_object('message','You now own the public chop shop. Everyone can still use it.');
 elsif p_action in('fee','upgrade') then
  select * into shop from game_private.chop_shops where id=(p_payload->>'shop_id')::uuid and season_id=s and owner_id=u and is_public for update;
  if not found or not game_private.chop_shop_open(shop) then raise exception 'Choose your own available shop.';end if;
  if p_action='fee' then fee:=(p_payload->>'fee')::bigint;if fee is null or fee<0 or fee>game_private.setting('chop_max_fee') then raise exception 'Fee is outside the allowed range.';end if;
   update game_private.chop_shops c set fee=(p_payload->>'fee')::bigint where c.id=shop.id;
  else if shop.bays>=6 then raise exception 'This shop already has six bays.';end if;perform game_private.district_wallet(u,-game_private.setting('chop_upgrade_cost'),'Upgrade chop shop: '||nonce);update game_private.chop_shops set bays=bays+2 where id=shop.id;end if;
  result:=jsonb_build_object('message','Shop updated.');
 elsif p_action='start' then
  select * into shop from game_private.chop_shops where id=(p_payload->>'shop_id')::uuid and season_id=s and is_public for update;
  if not found or not game_private.chop_shop_open(shop) then raise exception 'Shop unavailable.';end if;
  if shop.district_id is distinct from (loc#>>'{current,id}')::uuid then raise exception 'Travel to the shop district first.';end if;
  if exists(select 1 from game_private.chop_jobs where season_id=s and player_id=u and status<>'done') then raise exception 'Finish your existing car first.';end if;
  select * into v from game_private.street_vehicles where id=(p_payload->>'vehicle_id')::uuid and season_id=s and player_id=u and status='stored' for update;
  if not found then raise exception 'Choose your own stored car.';end if;
  fee:=case when shop.owner_id=u then 0 when shop.owner_id is null then game_private.setting('chop_city_fee') else least(shop.fee,game_private.setting('chop_max_fee')) end;
  if (p_payload->>'fee')::bigint is distinct from fee then raise exception 'The fee changed. Review it before starting.';end if;
  perform game_private.district_wallet(u,-fee,'Chop shop entry: '||nonce);
  if shop.owner_id is not null and shop.owner_id<>u and fee>0 then perform game_private.district_wallet(shop.owner_id,fee,'Chop shop customer: '||nonce);end if;
  update game_private.street_vehicles set status='dismantling',building_id=null where id=v.id;
  insert into game_private.chop_jobs(season_id,player_id,shop_id,vehicle_id,status,fee) values(s,u,shop.id,v.id,'queued',fee) returning * into j;
  perform game_private.chop_tick(s);result:=jsonb_build_object('message','Car committed to dismantling. Your fee is paid once.');
 else
  select * into j from game_private.chop_jobs where id=(p_payload->>'job_id')::uuid and season_id=s and player_id=u and status<>'done' for update;
  if not found then raise exception 'Job unavailable.';end if;
  select * into shop from game_private.chop_shops where id=j.shop_id;
  -- A closed/sold shop cannot trap salvage: the customer may finish its shell.
  if p_action<>'finish' and not game_private.chop_shop_open(shop) then raise exception 'Shop unavailable. You may scrap the remaining shell.';end if;
  if shop.district_id is distinct from (loc#>>'{current,id}')::uuid then raise exception 'Return to the shop district first.';end if;
  if p_action='pause' then update game_private.chop_jobs set status='paused' where id=j.id;result:=jsonb_build_object('message','Progress saved in paused storage. Bay released.');
  elsif p_action='resume' then
   if j.status<>'paused' then raise exception 'Only a paused job can rejoin the queue.';end if;
   update game_private.chop_jobs set status='queued',queued_at=clock_timestamp(),last_active=clock_timestamp() where id=j.id;perform game_private.chop_tick(s);result:=jsonb_build_object('message','Rejoined the queue with your saved progress.');
  elsif p_action='finish' then
   perform set_config('game.inventory_request',nonce::text,true);
   insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'scrap-metal',2) on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+excluded.quantity;
   perform game_private.inventory_sync(s,u);update game_private.chop_jobs set status='done' where id=j.id;update game_private.street_vehicles set status='stripped' where id=j.vehicle_id;
   result:=jsonb_build_object('message','Shell scrapped. Received 2 scrap metal.');
  elsif p_action='select' then
   if j.status<>'active' or j.part is not null then raise exception 'Wait for a bay or finish the current part.';end if;
   item:=p_payload->>'part';if item is null or item not in('wheels','doors','battery','engine') or item=any(j.removed) then raise exception 'Choose an attached part.';end if;
   if item='engine' and not 'battery'=any(j.removed) then raise exception 'Remove the battery before the engine.';end if;
   update game_private.chop_jobs set part=item,step=0,token=gen_random_uuid(),next_at=clock_timestamp()+interval '0.5 seconds',last_active=clock_timestamp() where id=j.id;
   result:=jsonb_build_object('message','Undo the highlighted fasteners, release the fittings, then lift the part.');
  elsif p_action='work' then
   if j.status<>'active' or j.part is null or (p_payload->>'token')::uuid is distinct from j.token or (p_payload->>'step')::integer is distinct from j.step then raise exception 'Refresh the current removal step.';end if;
   if clock_timestamp()<j.next_at then raise exception 'Finish the tool movement before the next step.';end if;
   if j.step=5 then
    item:=case j.part when 'wheels' then 'salvaged-wheels' when 'doors' then 'salvaged-doors' when 'battery' then 'car-battery' when 'engine' then 'salvaged-engine' end;qty:=case j.part when 'wheels' then 4 when 'doors' then 2 else 1 end;
    perform set_config('game.inventory_request',nonce::text,true);
    insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,item,qty) on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+excluded.quantity;
    perform game_private.inventory_sync(s,u);
    insert into game_private.scav_district_heat(season_id,player_id,district_id,heat) values(s,u,shop.district_id,game_private.setting('chop_heat_per_part')) on conflict(season_id,player_id,district_id) do update set heat=least(100,game_private.scav_heat_value(scav_district_heat.heat,scav_district_heat.updated_at,clock_timestamp())+game_private.setting('chop_heat_per_part')),updated_at=clock_timestamp();
    update game_private.chop_jobs set removed=array_append(removed,part),part=null,step=0,token=gen_random_uuid(),last_active=clock_timestamp() where id=j.id;
    result:=jsonb_build_object('message','Part removed and added to inventory. District heat increased.');
   else update game_private.chop_jobs set step=step+1,token=gen_random_uuid(),next_at=clock_timestamp()+interval '0.5 seconds',last_active=clock_timestamp() where id=j.id;result:=jsonb_build_object('message','Fastener released. Continue removing the part.');end if;
  else raise exception 'Unknown shop action.';end if;
  perform game_private.chop_tick(s);
 end if;
 insert into game_private.chop_requests values(s,u,nonce,p_action,p_payload,result);return result;
exception when raise_exception then return jsonb_build_object('error',SQLERRM);when invalid_text_representation or numeric_value_out_of_range or check_violation or unique_violation or not_null_violation then return jsonb_build_object('error','The car or shop changed. Refresh and try again.');end$$;
revoke all on function game_private.chop_shop_open(game_private.chop_shops),game_private.chop_tick(uuid),public.chop_shop_state(),public.chop_shop_action(text,jsonb) from public,anon,authenticated;
grant execute on function public.chop_shop_state(),public.chop_shop_action(text,jsonb) to authenticated;
notify pgrst,'reload schema';
