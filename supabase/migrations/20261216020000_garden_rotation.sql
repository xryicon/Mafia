alter table game_private.garden_slots add column rotation int not null default 0 check(rotation between 0 and 3);
alter table game_private.garden_racks add column rotation int not null default 1 check(rotation between 0 and 3);
do $migration$
declare
 definition text:=pg_get_functiondef('public.property_garden(uuid,int,uuid,text,int,int,int)'::regprocedure);
 a text;b text;
begin
 for a,b in select * from (values
 ('p_bud integer DEFAULT NULL::integer','p_bud integer DEFAULT NULL::integer, p_rotation integer DEFAULT NULL::integer'),
 ('rack game_private.garden_racks;', 'rack game_private.garden_racks; wide boolean;'),
 ('if (rack.x is null)<>','rack.rotation:=coalesce(p_rotation,rack.rotation);
    wide:=rack.rotation%2=0;
    if (rack.x is null)<>'),
 ('case when n=2 then p_x between -230','case when wide and n=2 then p_x between -174 and 174 and p_z between -360 and 360
       when wide then p_x between -654 and 654 and p_z between -1160 and 1160
       when n=2 then p_x between -230'),
 ('abs(x-p_x)<65 and abs(z-p_z)<120','abs(x-p_x)<(case when wide then 120 else 65 end) and abs(z-p_z)<(case when wide then 65 else 120 end)'),
 ('abs(rack.x-p_x)<65 and abs(rack.z-p_z)<120','abs(rack.x-p_x)<(case when rack.rotation%2=0 then 120 else 65 end) and abs(rack.z-p_z)<(case when rack.rotation%2=0 then 65 else 120 end)'),
 ('set x=rack.x','set rotation=rack.rotation,x=rack.x'),
 ('set x=p_x','set rotation=coalesce(p_rotation,g.rotation),x=p_x'),
 ('''x'',rack.x','''rotation'',rack.rotation,''x'',rack.x'),
 ('''x'',x,''z'',z','''rotation'',rotation,''x'',x,''z'',z')
 ) as edits(old_part,new_part) loop
  if strpos(definition,a)=0 then raise exception 'Unexpected garden function at %',a;end if;
  definition:=replace(definition,a,b);
 end loop;
 execute definition;
 drop function public.property_garden(uuid,int,uuid,text,int,int,int);
end $migration$;
revoke all on function public.property_garden(uuid,int,uuid,text,int,int,int,int) from public,anon;
grant execute on function public.property_garden(uuid,int,uuid,text,int,int,int,int) to authenticated;
notify pgrst,'reload schema';
