select pg_advisory_xact_lock(4704020);
select set_config('game.reason','Property gardens',true);
insert into public.game_goods(id,name,business_name,business_cost,batch_size,cycle_seconds,business_available,inventory_category,inventory_description,weight_grams,equipment_slots)
 values('blackwater-bud','Blackwater bud','Property garden',1,1,60,false,'commodities','Cannabis harvested from a Blackwater property. Store or trade it on the market.',100,'{}');
insert into public.game_season_valuations(season_id,good_id,unit_value) select id,'blackwater-bud',0 from public.game_seasons on conflict do nothing;
create table game_private.garden_slots(
 season_id uuid references public.game_seasons, player_id uuid references public.game_players,
 building_id uuid references public.game_district_buildings, slot int check(slot between 1 and 6),
 x integer,z integer,picked int not null default 0 check(picked between 0 and 254),
 stage int not null default 0 check(stage between 0 and 5),token uuid not null default gen_random_uuid(),
 ready_at timestamptz not null default now(),primary key(season_id,player_id,building_id,slot));
alter table game_private.garden_slots enable row level security;
revoke all on game_private.garden_slots from public,anon,authenticated;

create function public.property_garden(p_building uuid,p_slot int default 0,p_token uuid default null,p_action text default 'read',p_x int default null,p_z int default null,p_bud int default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid();s uuid; building jsonb; n int; g game_private.garden_slots; loc jsonb;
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
 if p_action is distinct from 'read' then
  if not game_private.rate('garden',45) then raise exception 'Wait a moment before trying again.';end if;
  loc:=game_private.travel_state();
  if (loc->>'jailed')::boolean or loc->'journey'<>'null'::jsonb then raise exception 'Unavailable while travelling or jailed.';end if;
  select * into g from game_private.garden_slots where season_id=s and player_id=u and building_id=p_building and slot=p_slot and slot<=n for update;
  if not found or p_token is distinct from g.token then raise exception 'Pot changed. Refresh to see the latest progress.';end if;
  if p_action in ('move','place') then
   if (g.stage=0)<>(p_action='place') or p_x is null or p_z is null or
     not (case when n=2 then p_x between -145 and 90 and p_z between -165 and 215
      else p_x between -295 and 295 and p_z between -850 and 850 end)
    then raise exception 'Choose clear floor space.';end if;
   if exists(select from game_private.garden_slots where season_id=s and player_id=u and building_id=p_building and slot<>p_slot and stage>0 and (x-p_x)^2+(z-p_z)^2<8100)
    then raise exception 'Leave more space between pots.';end if;
   update game_private.garden_slots set x=p_x,z=p_z,stage=greatest(1,g.stage),token=gen_random_uuid()
    where season_id=s and player_id=u and building_id=p_building and slot=p_slot;
  else
  if p_action is distinct from (array['place','fill','plant','water','water','harvest'])[g.stage+1] or g.ready_at>clock_timestamp() then raise exception 'This pot is not ready for that action.';end if;
  perform set_config('game.reason','Garden '||p_action,true);
  if g.stage=1 then perform game_private.district_wallet(u,-25,'Garden supplies');end if;
  if g.stage=5 then
   if p_bud is null or p_bud not between 0 and 7 or (g.picked & (1 << p_bud))<>0 then raise exception 'Select an unpicked bud.';end if;
   g.picked:=g.picked | (1 << p_bud);
   perform set_config('game.inventory_request',g.token::text,true);
   insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'blackwater-bud',1)
   on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+excluded.quantity;
   perform game_private.inventory_sync(s,u);
  end if;
  update game_private.garden_slots set token=gen_random_uuid(),picked=case when g.picked=255 then 0 else g.picked end,
   stage=case when g.picked=255 then 1 else least(5,g.stage+1) end,
   ready_at=clock_timestamp()+make_interval(secs=>case g.stage when 3 then 180 when 4 then 300 else 0 end)
   where season_id=s and player_id=u and building_id=p_building and slot=p_slot;
  end if;
 end if;
 return jsonb_build_object('now',clock_timestamp(),'slots',(select jsonb_agg(jsonb_build_object('picked',picked,'x',x,'z',z,'stage',stage,'token',token,'ready',ready_at) order by slot) from game_private.garden_slots where season_id=s and player_id=u and building_id=p_building and slot<=n));
exception when raise_exception then return jsonb_build_object('error',SQLERRM);
end$$;
revoke all on function public.property_garden(uuid,int,uuid,text,int,int,int) from public,anon;
grant execute on function public.property_garden(uuid,int,uuid,text,int,int,int) to authenticated;
notify pgrst,'reload schema';
