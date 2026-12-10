-- Personal tree stands; authoritative rewards and seasonal progression.
select pg_advisory_xact_lock(4704020);
select set_config('game.reason','Add woodcutting and seasonal XP',true);
alter table public.game_skill_definitions drop constraint game_skill_definitions_id_check;
alter table public.game_skill_definitions add constraint game_skill_definitions_id_check check(id in ('crafting','sharpshooting','lockpicking','mining','scavenging','woodcutting'));
insert into public.game_skill_definitions(id,name,description,display_order) values('woodcutting','Woodcutting','Fell trees with timed axe swings. Collect logs and unlock tougher trees.',6);
insert into public.game_goods(id,name,business_name,business_cost,batch_size,cycle_seconds,business_available,inventory_category,inventory_description,weight_grams,equipment_slots) values
('pine-log','Pine log','Woodcutting',1,1,60,false,'materials','Fresh pine timber. Trade on the market or store in a warehouse.',1000,'{}'),
('oak-log','Oak log','Woodcutting',1,1,60,false,'materials','Oak hardwood. Trade on the market or store in a warehouse.',1500,'{}'),
('ash-log','Ash log','Woodcutting',1,1,60,false,'materials','Strong ash timber. Trade on the market or store in a warehouse.',1500,'{}');
insert into public.game_season_valuations(season_id,good_id,unit_value) select s.id,g.id,0 from public.game_seasons s cross join public.game_goods g where g.id in('pine-log','oak-log','ash-log') on conflict do nothing;
create table game_private.wood_trees(id text primary key,name text not null,level integer not null,hp integer not null,good_id text not null references public.game_goods(id),logs integer not null,xp integer not null,regrow_seconds integer not null);
insert into game_private.wood_trees values('pine','Pine',1,6,'pine-log',2,20,30),('oak','Oak',5,10,'oak-log',3,45,60),('ash','Ash',10,14,'ash-log',4,80,90);
create table game_private.wood_tools(season_id uuid references public.game_seasons(id),player_id uuid references public.game_players(id),tier integer not null check(tier between 1 and 3),primary key(season_id,player_id));
create table game_private.wood_progress(season_id uuid references public.game_seasons(id),player_id uuid references public.game_players(id),tree_id text references game_private.wood_trees(id),damage integer not null default 0,token uuid not null default gen_random_uuid(),swing_at timestamptz not null default clock_timestamp(),regrows_at timestamptz not null default clock_timestamp(),primary key(season_id,player_id,tree_id));
create table game_private.wood_requests(season_id uuid,player_id uuid,request_id uuid,payload jsonb not null,result jsonb not null,primary key(season_id,player_id,request_id));
alter table game_private.wood_trees enable row level security;
alter table game_private.wood_tools enable row level security;
alter table game_private.wood_progress enable row level security;
alter table game_private.wood_requests enable row level security;
revoke all on game_private.wood_trees,game_private.wood_tools,game_private.wood_progress,game_private.wood_requests from public,anon,authenticated;
create trigger wood_requests_retain before update or delete or truncate on game_private.wood_requests for each statement execute function game_private.district_immutable();
create function public.woodcutting_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare s uuid;u uuid:=auth.uid();loc jsonb;begin
 perform game_private.require_active();perform pg_advisory_xact_lock(4704020);s:=game_private.season_guard(false);loc:=game_private.travel_state();
 insert into game_private.wood_progress(season_id,player_id,tree_id) select s,u,id from game_private.wood_trees on conflict do nothing;
 return jsonb_build_object('season_id',s,'server_time',clock_timestamp(),'location',loc,'tier',coalesce((select tier from game_private.wood_tools where season_id=s and player_id=u),0),
 'skill',(select value from jsonb_array_elements(game_private.skills_state()->'skills') where value->>'id'='woodcutting'),
 'trees',(select jsonb_agg(to_jsonb(t)||jsonb_build_object('damage',p.damage,'token',p.token,'swing_at',p.swing_at,'regrows_at',p.regrows_at) order by t.level) from game_private.wood_trees t join game_private.wood_progress p on p.tree_id=t.id and p.season_id=s and p.player_id=u));
end$$;
create function public.woodcutting_action(p_payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare s uuid;u uuid:=auth.uid();nonce uuid;prior game_private.wood_requests;t game_private.wood_trees;p game_private.wood_progress;loc jsonb;result jsonb;tier_now integer;lv integer;cost integer;v_damage integer;elapsed numeric;begin
 perform game_private.require_active();perform pg_advisory_xact_lock(4704020);s:=game_private.season_guard();
 if jsonb_typeof(p_payload) is distinct from 'object' or octet_length(p_payload::text)>2048 then raise exception 'Invalid woodcutting request.';end if;
 nonce:=(p_payload->>'request_id')::uuid;if nonce is null or (p_payload->>'season_id')::uuid is distinct from s then raise exception 'Refresh the current season.';end if;
 select * into prior from game_private.wood_requests where season_id=s and player_id=u and request_id=nonce;
 if found then if prior.payload<>p_payload then raise exception 'Request reference already used.';end if;return prior.result;end if;
 if not game_private.rate('woodcutting',90) then raise exception 'Slow down before swinging again.';end if;
 loc:=game_private.travel_state();if (loc->>'jailed')::boolean or loc->'journey'<>'null'::jsonb or loc#>>'{current,slug}' is distinct from 'mines-and-quarries' then raise exception 'Travel to Mines & Quarries and be out of prison first.';end if;
 if exists(select 1 from game_private.scav_sessions where season_id=s and player_id=u and (pending is not null or pursuit is not null or arrives_at>clock_timestamp())) then raise exception 'Finish your street action first.';end if;
 perform set_config('game.reason','Woodcutting: '||nonce,true);
 select coalesce(max(tier),0) into tier_now from game_private.wood_tools where season_id=s and player_id=u;
 select game_private.skill_level(coalesce(sum(delta),0)::bigint,(select xp_to_20 from public.game_skill_definitions where id='woodcutting')) into lv from game_private.skill_xp_ledger where season_id=s and player_id=u and skill_id='woodcutting';
 if p_payload->>'action'='axe' then
  if tier_now>=3 then raise exception 'Your axe is already fully upgraded.';end if;
  if lv<(case tier_now when 0 then 1 when 1 then 5 else 10 end) then raise exception 'Reach the required Woodcutting level first.';end if;
  cost:=case tier_now when 0 then 100 when 1 then 500 else 1500 end;
  if (p_payload->>'price')::integer is distinct from cost then raise exception 'Review the current axe price.';end if;
  perform game_private.district_wallet(u,-cost,'Woodcutting axe');
  insert into game_private.wood_tools values(s,u,tier_now+1) on conflict(season_id,player_id) do update set tier=excluded.tier;
  result:=jsonb_build_object('message','Axe equipped for woodcutting.');
 elsif p_payload->>'action'='swing' then
  if tier_now=0 then raise exception 'Buy an axe at the supply desk first.';end if;
  select * into t from game_private.wood_trees where id=p_payload->>'tree_id';if not found or lv<t.level then raise exception 'This tree is not unlocked yet.';end if;
  select * into p from game_private.wood_progress where season_id=s and player_id=u and tree_id=t.id for update;
  if not found or (p_payload->>'token')::uuid is distinct from p.token then raise exception 'Refresh this tree before swinging.';end if;
  if p.regrows_at>clock_timestamp() then raise exception 'This tree is still regrowing.';end if;
  elapsed:=extract(epoch from clock_timestamp()-p.swing_at);
  if elapsed<0.8 then raise exception 'Wait for your next swing.';end if;
  v_damage:=tier_now+case when mod(elapsed,2.4) between 0.9 and 1.5 then 1 else 0 end;
  if p.damage+v_damage>=t.hp then
   perform set_config('game.inventory_request',nonce::text,true);
   insert into public.game_inventory(season_id,player_id,good_id,quantity) values(s,u,t.good_id,t.logs) on conflict(season_id,player_id,good_id) do update set quantity=game_inventory.quantity+excluded.quantity;
   perform game_private.inventory_sync(s,u);
   insert into game_private.skill_xp_ledger(season_id,player_id,skill_id,source_id,delta,description) values(s,u,'woodcutting',nonce,t.xp,'Felled a '||lower(t.name)||' tree');
   update game_private.wood_progress set damage=0,regrows_at=clock_timestamp()+make_interval(secs=>t.regrow_seconds),swing_at=clock_timestamp(),token=gen_random_uuid() where season_id=s and player_id=u and tree_id=t.id;
   result:=jsonb_build_object('message',t.name||' felled: '||t.logs||' logs and '||t.xp||' Woodcutting XP.');
  else
   update game_private.wood_progress set damage=p.damage+v_damage,swing_at=clock_timestamp(),token=gen_random_uuid() where season_id=s and player_id=u and tree_id=t.id;
   result:=jsonb_build_object('message',case when v_damage>tier_now then 'Well timed! ' else 'Chop! ' end||v_damage||' damage.');
  end if;
 else raise exception 'Unknown woodcutting action.';end if;
 insert into game_private.wood_requests values(s,u,nonce,p_payload,result);return result;
exception when raise_exception then return jsonb_build_object('error',SQLERRM);when invalid_text_representation or numeric_value_out_of_range or check_violation or not_null_violation then return jsonb_build_object('error','Invalid request. Refresh and try again.');end$$;
revoke all on function public.woodcutting_state(),public.woodcutting_action(jsonb) from public,anon,authenticated;
grant execute on function public.woodcutting_state(),public.woodcutting_action(jsonb) to authenticated;
notify pgrst,'reload schema';
