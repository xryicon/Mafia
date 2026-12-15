-- Closed by explicit owner decision only. No grants to the underlying tables.
create table game_private.feature_history(
 id bigint generated always as identity primary key,
 feature text not null, closed boolean not null, note text not null,
 actor uuid not null, changed_at timestamptz not null default clock_timestamp()
);
create index feature_latest on game_private.feature_history(feature,id desc);
alter table game_private.feature_history enable row level security;
revoke all on game_private.feature_history from public,anon,authenticated;

create function game_private.feature_catalog() returns text[] language sql immutable set search_path='' as $$
 select array['auctions','bank','bin-diving','businesses','casino','chop-shop','community','crafting','districts','gangs','garages','inventory','jobs','ledger','market','mining','players','prison-breaks','properties','refineries','robberies','scavenging','seasons','shooting-range','skills','streets','telegrams','travel','warehouses','woodcutting']
$$;
create function game_private.closed_features() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(feature,note),'{}') from
 (select distinct on(feature) feature,note,closed from game_private.feature_history order by feature,id desc) f where closed
$$;
create function public.closed_features() returns jsonb language sql stable security invoker set search_path='' as $$
 select game_private.closed_features()
$$;

-- Check the API entry point before any mutation or request bookkeeping.
create function game_private.action_allowed(module text,op text,body jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare offlist jsonb:=game_private.closed_features();
begin
 if offlist='{}' then return true;end if;
 if module='businesses' then
  module:=case when op='job' then 'jobs' when op in ('buy','sell','cancel','list') then 'market' else module end;
 end if;
 if offlist ? module or (module='auctions' and offlist ? 'market')
 or (module='scavenging' and offlist ? 'bin-diving')
 or (module='districts' and op like 'gang_%' and offlist ? 'gangs') then return false;end if;
 if offlist ?| array['warehouses','garages'] and module in ('inventory','crafting','properties','market','districts','refineries','chop-shop') then
  if exists(select 1 from public.game_district_buildings b where
    ((b.building_type='warehouse' and offlist ? 'warehouses') or (b.building_type='garage' and offlist ? 'garages'))
    and (b.id=(body->>'building_id')::uuid or (b.plot_id=(body->>'plot_id')::uuid and b.archived_at is null)
      or b.id in (select g.building_id from public.game_inventory_gear g where g.player_id=auth.uid()
        and g.id=case when body->>'item_key' like 'gear:%' then substring(body->>'item_key' from 6)::uuid end)
      or b.id in (select s.building_id from public.game_crafting_batches c join public.game_property_stations s on s.id=c.station_id
        where c.job_id=(body->>'job_id')::uuid and s.player_id=auth.uid()))) then return false;end if;
 end if;
 return true;
exception when invalid_text_representation then return false;
end$$;

-- Preserve signatures, ownership, security settings and existing function bodies.
do $$
declare f record; def text; args text; guard text; body text; mapping jsonb:='{"bank_action":"bank","bin_diving_action":"bin-diving","chop_shop_action":"chop-shop","community_action":"community","crafting_action":"crafting","district_action":"districts","district_market_order":"market","game_action":"businesses","gang_action":"gangs","inventory_action":"inventory","market_auction_action":"auctions","mining_action":"mining","prison_break_action":"prison-breaks","property_action":"properties","range_action":"shooting-range","refinery_action":"refineries","robbery_action":"robberies","scavenging_action":"scavenging","street_motion":"streets","telegram_action":"telegrams","telegram_room_action":"telegrams","travel_action":"travel","woodcutting_action":"woodcutting"}';
begin
 for f in select p.oid,p.proname,p.prosrc,p.proargnames,l.lanname from pg_proc p join pg_language l on l.oid=p.prolang
 where p.pronamespace='public'::regnamespace and mapping ? p.proname::text loop
  def:=pg_get_functiondef(f.oid);
  args:=case when f.proname='woodcutting_action' then 'null,p_payload' when f.proname='community_action' then 'action,payload' else 'p_action,p_payload' end;
  guard:=format('game_private.action_allowed(%L,%s)',mapping->>f.proname::text,args);
  if f.lanname='sql' and trim(f.prosrc,E' \r\n;\t') ~ '^select game_private\.[a-z_]+\([a-z_, ]+\)$' then
   body:='select case when '||guard||' then ('||trim(f.prosrc,E' \r\n;\t')||') else jsonb_build_object(''error'',''This feature is temporarily closed.'') end';
  elsif f.lanname='plpgsql' and f.prosrc ~* '\mbegin\M' then
   body:=regexp_replace(f.prosrc,'\mbegin\M','begin if not '||guard||' then return jsonb_build_object(''error'',''This feature is temporarily closed.'');end if;','i');
  else raise exception 'Unexpected action definition %',f.proname;end if;
  execute replace(def,'$function$'||f.prosrc||'$function$','$function$'||body||'$function$');
  if position('game_private.action_allowed' in (select prosrc from pg_proc where oid=f.oid))=0 then raise exception 'Guard missing %',f.proname;end if;
  mapping:=mapping-f.proname::text;
 end loop;
 if mapping<>'{}' then raise exception 'Missing endpoints %',mapping;end if;
end$$;

-- Record only the RPC name, never request bodies, headers or credentials.
alter table public.game_inventory_ledger add column source_rpc text default null;
alter table public.game_inventory_ledger alter column source_rpc set default
 substring(current_setting('request.path',true) from '/rpc/([a-z_]{1,70})$');
create index owner_item_gains on public.game_inventory_ledger(created_at desc,id desc) where delta>0;
alter table public.game_inventory_ledger add column gain_tx bigint;
alter table public.game_inventory_ledger alter column gain_tx set default txid_current();
create index owner_item_transaction on public.game_inventory_ledger(gain_tx,player_id,good_id) where gain_tx is not null;

create function game_private.owner_controls(input jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare k text:=input->>'feature'; note text:=trim(coalesce(input->>'note','')); result jsonb;
 seconds integer; units integer; hits integer; term text;
begin
 if auth.uid() is null or game_private.has_permission('roles.manage') is not true then raise exception 'Owner access required';end if;
 if input->>'mode'='switch' then
  if k is null or not(k=any(game_private.feature_catalog())) or length(note)>120 or jsonb_typeof(input->'closed') is distinct from 'boolean' then raise exception 'Check feature and message';end if;
  perform pg_advisory_xact_lock(4704123);
  if (game_private.closed_features() ? k)=(input->>'closed')::boolean then raise exception 'Status changed. Refresh first.';end if;
  insert into game_private.feature_history(feature,closed,note,actor) values(k,(input->>'closed')::boolean,note,auth.uid());
 end if;
 if input->>'mode'='activity' then
  seconds:=least(3600,greatest(1,(input->>'seconds')::int));
  hits:=least(10000,greatest(2,(input->>'hits')::int));
  units:=least(1000000000,greatest(1,(input->>'units')::int));
  term:=lower(left(trim(coalesce(input->>'term','')),100));
  with events as (
   select a.*, case when gain_tx is null then
    case when reason ~* '^(Stored at|Withdraw|Inventory (registry|equip|unequip|gear|claim_delivery|store|transfer)|Introduce |Repair |Auction |buy$|cancel$)' then 0 else delta end
    when source_rpc in ('staff_action','inventory_manage','market_auction_action','district_market_order') or
       (source_rpc='game_action' and reason in ('buy','cancel')) then 0
    else (select case when a.id=max(b.id) filter(where b.delta>0) then greatest(0,sum(b.delta)) else 0 end
     from public.game_inventory_ledger b where b.gain_tx=a.gain_tx and b.player_id=a.player_id and b.good_id=a.good_id and b.season_id=a.season_id) end net
   from public.game_inventory_ledger a where delta>0 and created_at>=now()-interval '31 days'
  ), rates as (
   select e.*,count(*) filter(where net>0) over w freq,sum(net) over w amount,
    max(created_at) filter(where net>0) over(partition by season_id,player_id,good_id order by created_at,id rows between unbounded preceding and 1 preceding) prior_at
   from events e window w as(partition by season_id,player_id,good_id order by created_at range between make_interval(secs=>seconds) preceding and current row)
  ), harvests as (
   select e.id,t.name tree,t.regrow_seconds,
    extract(epoch from e.created_at-lag(e.created_at) over(partition by e.player_id,e.season_id,t.id order by e.created_at,e.id)) harvest_gap
   from events e join game_private.wood_requests w on w.player_id=e.player_id and w.season_id=e.season_id
    and w.request_id=substring(e.reason from '^Woodcutting: ([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$')::uuid
   join game_private.wood_trees t on w.payload->>'tree_id'=t.id and t.good_id=e.good_id
   where e.net>0
  ), matches as (
   select r.*,p.handle,g.name,h.tree,h.harvest_gap,h.regrow_seconds,net>0 and (freq>=hits or amount>=units or coalesce(h.harvest_gap<h.regrow_seconds,false)) flagged
   from rates r left join harvests h on h.id=r.id join public.game_players p on p.id=r.player_id join public.game_goods g on g.id=r.good_id
   where r.created_at>=now()-interval '30 days' and strpos(lower(concat_ws(' ',p.handle,p.id,g.name,r.good_id,reason,source_rpc,request_id,building_id)),term)>0
  )
  select coalesce(jsonb_agg(x order by x.id desc),'[]') into result from
   (select * from matches where (flagged or not coalesce((input->>'only')::boolean,true))
    and (input->>'before' is null or id<(input->>'before')::bigint)
    order by id desc limit 51) x;
  return result;
 end if;
 return jsonb_build_object('catalog',game_private.feature_catalog(),'closed',game_private.closed_features(),
  'history',(select coalesce(jsonb_agg(x order by x.id desc),'[]') from
  (select h.*,p.handle from game_private.feature_history h left join public.game_players p on p.id=h.actor order by h.id desc limit 30)x));
end$$;
create function public.owner_controls(input jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select game_private.owner_controls(input)
$$;
revoke all on function game_private.feature_catalog(),game_private.closed_features(),public.closed_features(),game_private.action_allowed(text,text,jsonb),game_private.owner_controls(jsonb),public.owner_controls(jsonb) from public,anon,authenticated;
grant execute on function game_private.closed_features(),public.closed_features(),game_private.action_allowed(text,text,jsonb),game_private.owner_controls(jsonb),public.owner_controls(jsonb) to authenticated;
notify pgrst,'reload schema';
