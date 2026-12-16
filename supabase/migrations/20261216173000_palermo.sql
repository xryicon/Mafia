insert into public.game_goods(id,name,business_name,business_cost,batch_size,cycle_seconds,business_available,inventory_category,inventory_description,weight_grams,equipment_slots)
values('palermo-lamp','Palermo No. 39','Property supplies',1,1,60,false,'tools','Hang in a garage or warehouse. Aim at the lamp to switch, dim, move or collect it.',4200,'{}');
insert into public.game_season_valuations(season_id,good_id,unit_value)
 select id,'palermo-lamp',0 from public.game_seasons on conflict do nothing;

create table game_private.property_lamps(
 season_id uuid references public.game_seasons, player_id uuid references public.game_players,
 building_id uuid references public.game_district_buildings, token uuid not null default gen_random_uuid(),
 x int, z int, turned boolean not null default false, powered boolean not null default true,
 brightness int not null default 75 check(brightness in (25,50,75,100)),
 primary key(season_id,player_id,building_id),check((x is null)=(z is null)));
alter table game_private.property_lamps enable row level security;
revoke all on game_private.property_lamps from public,anon,authenticated;

create function public.property_lamp(p_building uuid,p_action text default 'read',p_token uuid default null,
 p_x int default null,p_z int default null,p_turned boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid();s uuid; building jsonb; loc jsonb; garage boolean; l game_private.property_lamps;
begin
 perform game_private.require_active();
 perform pg_advisory_xact_lock(4704020);
 s:=game_private.season_guard(p_action is distinct from 'read');
 select value into building from jsonb_array_elements(game_private.inventory_state(0)->'stores') where value->>'id'=p_building::text;
 if building is null or building->>'building_type' not in ('garage','warehouse') or building->>'construction_status' is distinct from 'ready'
 or (building->>'locked')::boolean or (building->>'listed')::boolean or (building->>'enabled')::boolean is not true
 or building#>>'{lease,active}'='false' then raise exception 'Lamp unavailable here.';end if;
 garage:=building->>'building_type'='garage';
 insert into game_private.property_lamps(season_id,player_id,building_id) values(s,u,p_building) on conflict do nothing;
 select * into strict l from game_private.property_lamps where season_id=s and player_id=u and building_id=p_building for update;
 if p_action is distinct from 'read' then
  if not game_private.rate('garden',45) then raise exception 'Wait a moment.';end if;
  loc:=game_private.travel_state();
  if (loc->>'jailed')::boolean or loc->'journey'<>'null'::jsonb then raise exception 'Unavailable while travelling or jailed.';end if;
  if l.token is distinct from p_token then raise exception 'Lamp changed. Try again.';end if;
  if (l.x is null) is distinct from (p_action='place') then raise exception 'Check lamp placement.';end if;
  perform set_config('game.reason','Palermo lamp '||p_action,true);
  perform set_config('game.inventory_request',l.token::text,true);
  if p_action in ('place','move') then
   if p_x is null or p_z is null or p_turned is null or
     not (case when garage then p_x between -220 and 220 and p_z between -310 and 310
       else p_x between -700 and 700 and p_z between -1040 and 1040 end)
     then raise exception 'Stay inside the room.';end if;
   if exists(select from unnest(case when garage then array[0] else array[-315,315] end) a
    cross join unnest(case when garage then array[-125,198] else array[-1100,-700,-300,100,500,900] end) b
    where abs(a-p_x)<100 and abs(b-p_z)<100) then raise exception 'Keep clear of ceiling lights.';end if;
   if p_action='place' then
    update public.game_inventory set quantity=quantity-1 where season_id=s and player_id=u and good_id='palermo-lamp' and quantity>0;
    if not found then raise exception 'Carry a Palermo lamp first.';end if;
    l.powered:=true;l.brightness:=75;
   end if;
   l.x:=p_x;l.z:=p_z;l.turned:=p_turned;
  elsif p_action='take' then
   insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,'palermo-lamp',1)
    on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+1;
   l.x:=null;l.z:=null;
  elsif p_action='toggle' then l.powered:=not l.powered;
  elsif p_action='dim' then l.brightness:=l.brightness%100+25;l.powered:=true;
  else raise exception 'Unknown lamp action.';end if;
  update game_private.property_lamps set token=gen_random_uuid(),x=l.x,z=l.z,turned=l.turned,powered=l.powered,brightness=l.brightness
   where season_id=s and player_id=u and building_id=p_building returning * into l;
 end if;
 return jsonb_build_object('token',l.token,'x',l.x,'z',l.z,'turned',l.turned,'powered',l.powered,'brightness',l.brightness);
exception when raise_exception then return jsonb_build_object('error',SQLERRM);
end$$;
revoke all on function public.property_lamp(uuid,text,uuid,int,int,boolean) from public,anon;
grant execute on function public.property_lamp(uuid,text,uuid,int,int,boolean) to authenticated;
notify pgrst,'reload schema';
