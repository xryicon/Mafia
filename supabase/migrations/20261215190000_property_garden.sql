select pg_advisory_xact_lock(4704020);
select set_config('game.reason','Property gardens',true);
insert into public.game_goods(id,name,business_name,business_cost,batch_size,cycle_seconds,business_available,inventory_category,inventory_description,weight_grams,equipment_slots)
 values('plant-pot','Plant pot','Property supplies',1,1,60,false,'tools','Place on a clear floor. Pick up when empty.',1800,'{}'),
 ('soil','Soil sack','Property supplies',1,1,60,false,'materials','Fills one empty pot.',3000,'{}'),
 ('blackwater-seed','Blackwater seed','Property supplies',1,1,60,false,'materials','One seed per filled pot.',1,'{}'),
 ('watering-can','Watering can','Property supplies',1,1,60,false,'tools','Reusable. Carry to water plants.',850,'{}'),
 ('drying-rack','Drying rack','Property supplies',1,1,60,false,'tools','Place one per room. Holds eight buds.',6500,'{}'),
 ('scissors','Scissors','Property supplies',1,1,60,false,'tools','Reusable scissors. Carry these when collecting buds.',180,'{}'),
 ('large-bag','Large canvas bag','Property supplies',1,1,60,false,'tools','Reusable carryall. Pack eight sealed packets from your room menu.',350,'{}'),
 ('packed-bag','Packed canvas bag','Property supplies',1,1,60,false,'commodities','Contains eight sealed packets. Unpack from the property room menu.',1150,'{}'),
 ('white-bag','Small white bag','Property supplies',1,1,60,false,'materials','An empty white pouch. One is used for each dried bud you pack.',5,'{}'),
 ('blackwater-bud','Blackwater bud','Property garden',1,1,60,false,'commodities','Cannabis harvested from a Blackwater property. Store or trade it on the market.',100,'{}'),
 ('bagged-bud','Bagged Blackwater bud','Property garden',1,1,60,false,'commodities','Dried and packed in white paper.',100,'{}');
insert into public.game_season_valuations(season_id,good_id,unit_value) select s.id,g.id,0 from public.game_seasons s cross join public.game_goods g where g.id in ('plant-pot','soil','blackwater-seed','watering-can','drying-rack','blackwater-bud','bagged-bud','scissors','white-bag','large-bag','packed-bag') on conflict do nothing;
create table game_private.garden_slots(
 season_id uuid references public.game_seasons, player_id uuid references public.game_players,
 building_id uuid references public.game_district_buildings, slot int check(slot between 1 and 6),
 height_pct int not null default 100,spread_pct int not null default 100,
 buds int not null default 8 check(buds between 4 and 8),
 x integer,z integer,picked int not null default 0 check(picked between 0 and 254),
 stage int not null default 0 check(stage between 0 and 5),token uuid not null default gen_random_uuid(),
 ready_at timestamptz not null default now(),primary key(season_id,player_id,building_id,slot));
alter table game_private.garden_slots enable row level security;
revoke all on game_private.garden_slots from public,anon,authenticated;

create table game_private.garden_racks(
 season_id uuid references public.game_seasons,player_id uuid references public.game_players,
 building_id uuid references public.game_district_buildings,token uuid not null default gen_random_uuid(),
 x int,z int,started timestamptz[] not null default '{}',primary key(season_id,player_id,building_id));
alter table game_private.garden_racks enable row level security;
revoke all on game_private.garden_racks from public,anon,authenticated;

create function public.property_garden(p_building uuid,p_slot int default 0,p_token uuid default null,p_action text default 'read',p_x int default null,p_z int default null,p_bud int default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid();s uuid; building jsonb; n int; g game_private.garden_slots; loc jsonb;rack game_private.garden_racks;
begin
 perform game_private.require_active();
 perform pg_advisory_xact_lock(4704020);
 s:=game_private.season_guard(p_action is distinct from 'read');
 select value into building from jsonb_array_elements(game_private.inventory_state(0)->'stores') where value->>'id'=p_building::text;
 if building is null or building->>'building_type' not in ('garage','warehouse') or building->>'construction_status'<>'ready'
 or (building->>'locked')::boolean or (building->>'listed')::boolean or not (building->>'enabled')::boolean
 or (building#>>'{lease,active}')='false' then raise exception 'Garden unavailable at this property.';end if;
 n:=case when building->>'building_type'='garage' then 2 else 6 end;
 insert into game_private.garden_slots(season_id,player_id,building_id,slot)
 select s,u,p_building,i from generate_series(1,n) i on conflict do nothing;
 insert into game_private.garden_racks(season_id,player_id,building_id) values(s,u,p_building) on conflict do nothing;
 select * into rack from game_private.garden_racks where season_id=s and player_id=u and building_id=p_building for update;
 if p_action is distinct from 'read' then
  if not game_private.rate('garden',45) then raise exception 'Wait a moment before trying again.';end if;
  loc:=game_private.travel_state();
  if (loc->>'jailed')::boolean or loc->'journey'<>'null'::jsonb then raise exception 'Unavailable while travelling or jailed.';end if;
  if p_action in ('plant-pot','soil','blackwater-seed','watering-can','drying-rack','place-rack','move-rack','take-rack','hang','bag','scissors','white-bag','large-bag','pack','unpack') then
   if p_token is distinct from rack.token then raise exception 'Refresh the drying rack.';end if;
   perform set_config('game.reason','Drying rack '||p_action,true);
   perform set_config('game.inventory_request',rack.token::text,true);
   if p_action in ('hang','bag') and rack.x is null then raise exception 'Place a drying rack first.';end if;
   if p_action in ('place-rack','move-rack') then
    if (rack.x is null)<>(p_action='place-rack') or p_x is null or p_z is null or
     not (case when n=2 then p_x between -180 and 90 and p_z between -145 and 170 else p_x between -295 and 295 and p_z between -790 and 790 end)
     then raise exception 'Choose clear floor space.';end if;
    if exists(select from game_private.garden_slots where season_id=s and player_id=u and building_id=p_building and stage>0 and abs(x-p_x)<80 and abs(z-p_z)<125) then raise exception 'Keep the pots clear.';end if;
    if rack.x is null then
     update public.game_inventory set quantity=quantity-1 where season_id=s and player_id=u and good_id='drying-rack' and quantity>0;
     if not found then raise exception 'Buy or carry a drying rack first.';end if;
    end if;
    rack.x:=p_x;rack.z:=p_z;
   elsif p_action='take-rack' then
    if rack.x is null or cardinality(rack.started)>0 then raise exception 'Only empty racks can be picked up.';end if;
    rack.x:=null;rack.z:=null;
    insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'drying-rack',1)
     on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+1;
   elsif p_action='pack' then
    update public.game_inventory set quantity=quantity-1 where season_id=s and player_id=u and good_id='large-bag' and quantity>0;
    if not found then raise exception 'Carry an empty large bag first.';end if;
    update public.game_inventory set quantity=quantity-8 where season_id=s and player_id=u and good_id='bagged-bud' and quantity>=8;
    if not found then raise exception 'Carry eight sealed packets to fill a large bag.';end if;
    insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'packed-bag',1)
     on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+1;
   elsif p_action='unpack' then
    update public.game_inventory set quantity=quantity-1 where season_id=s and player_id=u and good_id='packed-bag' and quantity>0;
    if not found then raise exception 'Carry a packed bag first.';end if;
    insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'large-bag',1),(s,u,'bagged-bud',8)
     on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+excluded.quantity;
   elsif p_action in ('plant-pot','soil','blackwater-seed','watering-can','drying-rack','scissors','white-bag','large-bag') then
    perform game_private.district_wallet(u,case when p_action='plant-pot' then -25 when p_action='soil' then -15 when p_action='blackwater-seed' then -10 when p_action='watering-can' then -35 when p_action='drying-rack' then -100 when p_action='scissors' then -50 when p_action='large-bag' then -30 else -10 end,'Property supplies');
    insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,p_action,case when p_action='white-bag' then 10 else 1 end)
     on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+excluded.quantity;
   elsif p_action='hang' then
    if cardinality(rack.started)>=8 then raise exception 'Rack full.';end if;
    update public.game_inventory set quantity=quantity-1 where season_id=s and player_id=u and good_id='blackwater-bud' and quantity>0;
    if not found then raise exception 'Carry a Blackwater bud first.';end if;
    rack.started:=array_append(rack.started,clock_timestamp());
   else
    if rack.started[1] is null or rack.started[1]+interval '5 minutes'>clock_timestamp() then raise exception 'Still drying.';end if;
    update public.game_inventory set quantity=quantity-1 where season_id=s and player_id=u and good_id='white-bag' and quantity>0;
    if not found then raise exception 'Carry an empty white bag first.';end if;
    insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'bagged-bud',1)
     on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+1;
    rack.started:=rack.started[2:8];
   end if;
   perform game_private.inventory_sync(s,u);
   update game_private.garden_racks set x=rack.x,z=rack.z,started=rack.started,token=gen_random_uuid()
    where season_id=s and player_id=u and building_id=p_building returning * into rack;
  else
  select * into g from game_private.garden_slots where season_id=s and player_id=u and building_id=p_building and slot=p_slot and slot<=n for update;
  if not found or p_token is distinct from g.token then raise exception 'Pot changed. Refresh to see the latest progress.';end if;
  perform set_config('game.reason','Garden '||p_action,true);
  perform set_config('game.inventory_request',g.token::text,true);
  if p_action in ('water','revive') and not exists(select from public.game_inventory where season_id=s and player_id=u and good_id='watering-can' and quantity>0) then raise exception 'Carry a watering can first.';end if;
  if p_action='take-pot' then
   if g.stage<>1 then raise exception 'Only empty pots can be picked up.';end if;
   insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'plant-pot',1)
    on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+1;
   update game_private.garden_slots set stage=0,x=null,z=null,token=gen_random_uuid()
    where season_id=s and player_id=u and building_id=p_building and slot=p_slot;
   perform game_private.inventory_sync(s,u);
  elsif p_action in ('move','place') then
   if (g.stage=0)<>(p_action='place') or p_x is null or p_z is null or
     not (case when n=2 then p_x between -145 and 90 and p_z between -165 and 215
      else p_x between -295 and 295 and p_z between -850 and 850 end)
    then raise exception 'Choose clear floor space.';end if;
   if abs(rack.x-p_x)<80 and abs(rack.z-p_z)<125 then raise exception 'Keep the rack clear.';end if;
   if p_action='place' then
    update public.game_inventory set quantity=quantity-1 where season_id=s and player_id=u and good_id='plant-pot' and quantity>0;
    if not found then raise exception 'Buy or carry a plant pot first.';end if;
    perform game_private.inventory_sync(s,u);
   end if;
   if exists(select from game_private.garden_slots where season_id=s and player_id=u and building_id=p_building and slot<>p_slot and stage>0 and (x-p_x)^2+(z-p_z)^2<8100)
    then raise exception 'Leave more space between pots.';end if;
   update game_private.garden_slots set x=p_x,z=p_z,stage=greatest(1,g.stage),token=gen_random_uuid()
    where season_id=s and player_id=u and building_id=p_building and slot=p_slot;
  elsif g.stage>=3 and clock_timestamp()>=g.ready_at+interval '30 minutes' then
   if p_action<>'clear' or p_action is null then raise exception 'Clear the dead plant first.';end if;
   update game_private.garden_slots set stage=1,picked=0,token=gen_random_uuid(),ready_at=clock_timestamp()
    where season_id=s and player_id=u and building_id=p_building and slot=p_slot;
  elsif g.stage>=3 and clock_timestamp()>=g.ready_at+interval '10 minutes' then
   if p_action is distinct from 'revive' then raise exception 'Water this plant first.';end if;
   update game_private.garden_slots set token=gen_random_uuid(),ready_at=clock_timestamp()
    where season_id=s and player_id=u and building_id=p_building and slot=p_slot;
  else
  if p_action is distinct from (array['place','fill','plant','water','water','harvest'])[g.stage+1] or g.ready_at>clock_timestamp() then raise exception 'This pot is not ready for that action.';end if;
  perform set_config('game.reason','Garden '||p_action,true);
  if g.stage in (1,2) then
   update public.game_inventory set quantity=quantity-1 where season_id=s and player_id=u and good_id=case g.stage when 1 then 'soil' else 'blackwater-seed' end and quantity>0;
   if not found then raise exception 'Carry a % first.',case g.stage when 1 then 'soil sack' else 'Blackwater seed' end;end if;
   perform game_private.inventory_sync(s,u);
  end if;
  if g.stage=5 then
   if p_bud is null or p_bud not between 0 and (g.buds-1) or (g.picked & (1 << p_bud))<>0 then raise exception 'Select an unpicked bud.';end if;
   if not exists(select from public.game_inventory where season_id=s and player_id=u and good_id='scissors' and quantity>0) then raise exception 'Carry scissors to pick buds.';end if;
   g.picked:=g.picked | (1 << p_bud);
   perform set_config('game.inventory_request',g.token::text,true);
   insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'blackwater-bud',1)
   on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+excluded.quantity;
   perform game_private.inventory_sync(s,u);
  end if;
  update game_private.garden_slots set token=gen_random_uuid(),picked=case when g.picked=(1<<g.buds)-1 then 0 else g.picked end,
   buds=case when g.stage=2 then 4+floor(random()*5)::int else g.buds end,
   height_pct=case when g.stage=2 then 75+floor(random()*51)::int else g.height_pct end,
   spread_pct=case when g.stage=2 then 78+floor(random()*36)::int else g.spread_pct end,
   stage=case when g.picked=(1<<g.buds)-1 then 1 else least(5,g.stage+1) end,
   ready_at=clock_timestamp()+make_interval(secs=>case g.stage when 3 then 180 when 4 then 300 else 0 end)
   where season_id=s and player_id=u and building_id=p_building and slot=p_slot;
  end if;
  end if;
 end if;
 return jsonb_build_object('now',clock_timestamp(),'rack',jsonb_build_object('x',rack.x,'z',rack.z,'token',rack.token,'started',rack.started),'slots',(select jsonb_agg(jsonb_build_object('buds',buds,'height',height_pct,'spread',spread_pct,'picked',picked,'x',x,'z',z,'stage',stage,'token',token,'ready',ready_at) order by slot) from game_private.garden_slots where season_id=s and player_id=u and building_id=p_building and slot<=n));
exception when raise_exception then return jsonb_build_object('error',SQLERRM);
end$$;
revoke all on function public.property_garden(uuid,int,uuid,text,int,int,int) from public,anon;
grant execute on function public.property_garden(uuid,int,uuid,text,int,int,int) to authenticated;
notify pgrst,'reload schema';
