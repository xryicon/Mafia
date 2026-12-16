-- Extend the live RPC without replacing unrelated inventory or owner checks.
do $migration$
declare
 definition text:=pg_get_functiondef('public.property_garden(uuid,int,uuid,text,int,int,int)'::regprocedure);
 old_text text;
 new_text text;
begin
 for old_text,new_text in select * from (values
 ('p_x between -180 and 90 and p_z between -145 and 170','p_x between -230 and 230 and p_z between -300 and 300'),
 ('p_x between -295 and 295 and p_z between -790 and 790','p_x between -710 and 710 and p_z between -1100 and 1100'),
 ('p_x between -145 and 90 and p_z between -165 and 215','p_x between -224 and 224 and p_z between -355 and 355'),
 ('p_x between -295 and 295 and p_z between -850 and 850','p_x between -705 and 705 and p_z between -1150 and 1150'),
 ('abs(x-p_x)<80 and abs(z-p_z)<125','abs(x-p_x)<65 and abs(z-p_z)<120'),
 ('abs(rack.x-p_x)<80 and abs(rack.z-p_z)<125','abs(rack.x-p_x)<65 and abs(rack.z-p_z)<120'),
 ('(x-p_x)^2+(z-p_z)^2<8100','(x-p_x)^2+(z-p_z)^2<4900'),
 ('loc:=game_private.travel_state();','if p_action in (''place'',''move'',''place-rack'',''move-rack'') and
     (case when n=2 then p_z>200 and p_x between -84 and 84
             else (p_z>880 or p_z< -880) and p_x between -124 and 124 end)
    then raise exception ''Keep the entrance clear.'';end if;
  loc:=game_private.travel_state();')
 ) as edits(before_text,after_text) loop
  if strpos(definition,old_text)=0 then raise exception 'Unexpected garden function at %',old_text;end if;
  definition:=replace(definition,old_text,new_text);
 end loop;
 execute definition;
end $migration$;
