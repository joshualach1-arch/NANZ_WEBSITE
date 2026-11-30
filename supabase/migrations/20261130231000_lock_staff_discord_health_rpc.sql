create or replace function public.staff_discord_integration_health(p_passkey text)
returns json language plpgsql security definer set search_path=public as $fn$
declare v_last_delivery timestamptz; v_last_ref text; v_errors json;
begin
 perform public.staff_assert(p_passkey);
 select max(discord_delivered_at) into v_last_delivery from public.nanz_recruitment_applications where discord_delivered_at is not null;
 select reference_code into v_last_ref from public.nanz_recruitment_applications where discord_delivered_at is not null order by discord_delivered_at desc limit 1;
 select coalesce(json_agg(row_to_json(e)),'[]'::json) into v_errors
 from (select e.event_type,e.detail,e.created_at,a.reference_code,a.roblox_username from public.nanz_application_events e left join public.nanz_recruitment_applications a on a.id=e.application_id where e.event_type='dispatch_failed' order by e.created_at desc limit 10) e;
 return json_build_object('last_ticket_created_at',v_last_delivery,'last_ticket_reference',v_last_ref,'recent_errors',v_errors);
end;
$fn$;
grant execute on function public.staff_discord_integration_health(text) to anon,authenticated;
