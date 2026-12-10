begin;
create function pg_temp.check_public(ok boolean,msg text) returns void language plpgsql as $$begin if ok is distinct from true then raise exception '%',msg;end if;end$$;
do $$declare users uuid[]:=array[gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid()];u uuid;s uuid;home uuid;shop uuid;v uuid;j uuid;r jsonb;req jsonb;first jsonb;cash0 bigint;buyer_cash bigint;i integer;begin
 foreach u in array users loop insert into auth.users(id) values(u);perform set_config('request.jwt.claim.sub',u::text,true);perform public.game_state();end loop;
 s:=game_private.current_season();select id into home from public.game_districts where slug='the-waterfront';perform set_config('game.reason','Public shop integration tests',true);update public.game_players set cash=100000 where id=any(users);
 perform public.chop_shop_state();select id into shop from game_private.chop_shops where season_id=s and is_public;
 -- City-operated jobs already use the same two bays before anyone buys it.
 for i in 1..3 loop
  u:=users[i];perform set_config('request.jwt.claim.sub',u::text,true);perform public.chop_shop_state();
  insert into game_private.street_vehicles(season_id,player_id,district_id,model_id,name,sale_value,status,source_id) values(s,u,home,'coupe','Public customer',1500,'stored',gen_random_uuid()) returning id into v;
  r:=public.chop_shop_action('start',jsonb_build_object('season_id',s,'shop_id',shop,'vehicle_id',v,'fee',350,'request_id',gen_random_uuid()));perform pg_temp.check_public(not r?'error','Public city admission failed '||r::text);
 end loop;
 perform pg_temp.check_public((select count(*)=2 from game_private.chop_jobs where shop_id=shop and status='active'),'City did not enforce two shared bays');perform pg_temp.check_public((select status='queued' from game_private.chop_jobs where player_id=users[3]),'Third player skipped queue');
 perform set_config('request.jwt.claim.sub',users[1]::text,true);select id into j from game_private.chop_jobs where player_id=users[1];r:=public.chop_shop_action('select',jsonb_build_object('season_id',s,'job_id',j,'part','battery','request_id',gen_random_uuid()));perform pg_temp.check_public(not r?'error','Part setup failed');
 perform set_config('request.jwt.claim.sub',users[4]::text,true);perform public.chop_shop_state();select cash into buyer_cash from public.game_players where id=users[4];
 req:=jsonb_build_object('season_id',s,'shop_id',shop,'price',5000,'request_id',gen_random_uuid());
 r:=public.chop_shop_action('buy',req||'{"price":1}');perform pg_temp.check_public(r?'error','Forged price accepted');
 update game_private.district_travel set district_id=(select id from public.game_districts where slug='old-town') where player_id=users[4];r:=public.chop_shop_action('buy',req);perform pg_temp.check_public(r?'error','Remote ownership purchase accepted');update game_private.district_travel set district_id=home where player_id=users[4];
 update public.game_players set cash=0 where id=users[4];r:=public.chop_shop_action('buy',req);perform pg_temp.check_public(r?'error','Free ownership without funds');perform pg_temp.check_public((select owner_id is null from game_private.chop_shops where id=shop),'Failed purchase changed owner');update public.game_players set cash=buyer_cash where id=users[4];
 set local role authenticated;first:=public.chop_shop_action('buy',req);reset role;
 perform pg_temp.check_public(not first?'error','Buy failed '||first::text);perform pg_temp.check_public(public.chop_shop_action('buy',req)=first,'Purchase retry changed result');perform pg_temp.check_public((select cash=buyer_cash-5000 from public.game_players where id=users[4]),'Buyer charged incorrectly');
 perform pg_temp.check_public((select owner_id=users[4] and building_id is null from game_private.chop_shops where id=shop),'Ownership needs a private garage');
 perform pg_temp.check_public((select part='battery' and step=0 and fee=350 and status='active' from game_private.chop_jobs where id=j),'Purchase changed customer progress or fee');
 r:=public.chop_shop_state();perform pg_temp.check_public(jsonb_array_length(r->'shops')=1,'Purchase created another city shop');perform pg_temp.check_public((r#>>'{shops,0,available}')::boolean,'Owner made public shop inaccessible');
 r:=public.chop_shop_action('fee',jsonb_build_object('season_id',s,'shop_id',shop,'fee',125,'request_id',gen_random_uuid()));perform pg_temp.check_public(not r?'error','Owner fee update failed');
 r:=public.chop_shop_action('fee',jsonb_build_object('season_id',s,'shop_id',shop,'fee',301,'request_id',gen_random_uuid()));perform pg_temp.check_public(r?'error','Fee cap bypassed');
 r:=public.chop_shop_action('close',jsonb_build_object('season_id',s,'shop_id',shop,'request_id',gen_random_uuid()));perform pg_temp.check_public(r?'error','Owner closed public shop');
 perform set_config('request.jwt.claim.sub',users[1]::text,true);select cash into cash0 from public.game_players where id=users[1];r:=public.chop_shop_action('buy',req||jsonb_build_object('request_id',gen_random_uuid()));perform pg_temp.check_public(r?'error','Second buyer stole ownership');perform pg_temp.check_public((select cash=cash0 from public.game_players where id=users[1]),'Losing buyer was charged');
 r:=public.chop_shop_action('fee',jsonb_build_object('season_id',s,'shop_id',shop,'fee',0,'request_id',gen_random_uuid()));perform pg_temp.check_public(r?'error','Customer changed fee');
 r:=public.chop_shop_action('open',jsonb_build_object('season_id',s,'request_id',gen_random_uuid()));perform pg_temp.check_public(r?'error','Private shop installation still allowed');
 r:=public.chop_shop_action('finish',jsonb_build_object('season_id',s,'job_id',j,'request_id',gen_random_uuid()));perform pg_temp.check_public(not r?'error','Customer cannot finish after purchase');perform pg_temp.check_public((select status='active' from game_private.chop_jobs where player_id=users[3]),'Ownership broke FIFO promotion');
 insert into game_private.street_vehicles(season_id,player_id,district_id,model_id,name,sale_value,status,source_id) values(s,users[1],home,'coupe','Returning customer',1500,'stored',gen_random_uuid()) returning id into v;
 select cash into buyer_cash from public.game_players where id=users[4];
 r:=public.chop_shop_action('start',jsonb_build_object('season_id',s,'shop_id',shop,'vehicle_id',v,'fee',125,'request_id',gen_random_uuid()));perform pg_temp.check_public(not r?'error','Public admission after purchase failed '||r::text);perform pg_temp.check_public((select cash=buyer_cash+125 from public.game_players where id=users[4]),'Offline owner did not receive entry fee');
 r:=public.chop_shop_state();perform pg_temp.check_public(jsonb_array_length(r->'shops')=1 and (r#>>'{shops,0,owner_id}')::uuid=users[4],'Customer cannot see the player-owned public shop');
end$$;
rollback;
