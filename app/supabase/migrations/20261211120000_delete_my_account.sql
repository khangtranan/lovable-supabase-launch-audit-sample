-- BUG-02 fix: the browser called supabase.auth.admin.deleteUser(), which needs the
-- service-role key and always fails from the client. Before failing, the page had
-- already deleted all of the user's tools, so users lost their data and kept the account.
-- This function deletes the CALLER's own auth user in one transaction; profiles, tools
-- and favorites go with it via ON DELETE CASCADE.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
