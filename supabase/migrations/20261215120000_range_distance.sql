-- Only adjust untouched defaults. Existing sessions keep their saved config.
select pg_advisory_xact_lock(4704020);
select set_config('game.reason','Increase practice target distance',true);
update public.game_settings set value=case key when 'range_radius_x' then 3 else 6 end
where key in ('range_radius_x','range_radius_y')
and (select count(*) from public.game_settings where (key='range_radius_x' and value=4) or (key='range_radius_y' and value=8))=2;

-- Perspective at 2.25x distance. Both scoring and rendering read this snapshot.
create or replace function game_private.range_mode_config(mode text) returns jsonb language plpgsql stable set search_path='' as $$
declare c jsonb:=game_private.range_config();scale numeric;speed numeric;reward int;
begin
 if mode not in ('beginner','advanced') or mode is null then raise exception 'Choose Beginner or Advanced.';end if;
 scale:=game_private.setting('range_'||mode||'_target_percent')/225.0;
 speed:=game_private.setting('range_'||mode||'_speed_percent')*1.4/100.0;
 reward:=game_private.setting('range_'||mode||'_completion_xp');
 return c||jsonb_build_object('radius_x',(c->>'radius_x')::numeric*scale,'radius_y',(c->>'radius_y')::numeric*scale,
 'move_speed',(c->>'move_speed')::numeric*speed,'completion_xp',reward,'scoring_version',2,'xp_version',2,
 'maximum_score',(c->>'rounds')::int*(c->>'targets_per_round')::int*(c->>'bullseye_points')::int,
 'required_rounds',ceil((c->>'rounds')::int*game_private.setting('range_completion_round_percent')/100.0)::int);
end$$;
