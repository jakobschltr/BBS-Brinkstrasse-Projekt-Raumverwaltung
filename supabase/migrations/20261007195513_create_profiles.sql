create table public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    email text,
    display_name text,
    avatar_url text,
    username text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

comment on table public.profiles is
    'Account row for each auth user. RLS uses auth.uid() = id.';

alter table public.profiles enable row level security;

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name, avatar_url, updated_at) on table public.profiles to authenticated;

create policy profiles_select_own
    on public.profiles
    for select
    to authenticated
    using ((select auth.uid()) = id);

create policy profiles_update_own
    on public.profiles
    for update
    to authenticated
    using ((select auth.uid()) = id)
    with check ((select auth.uid()) = id);

create function public.set_profiles_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create trigger profiles_set_updated_at
    before update on public.profiles
    for each row
    execute function public.set_profiles_updated_at();

create function public.handle_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public.profiles (
        id,
        email,
        display_name,
        avatar_url,
        username
    )
    values (
        new.id,
        new.email,
        coalesce(
            new.raw_user_meta_data ->> 'full_name',
            new.raw_user_meta_data ->> 'name',
            new.raw_user_meta_data ->> 'preferred_username',
            new.raw_user_meta_data ->> 'user_name',
            new.raw_user_meta_data ->> 'nickname'
        ),
        coalesce(
            new.raw_user_meta_data ->> 'avatar_url',
            new.raw_user_meta_data ->> 'picture'
        ),
        coalesce(
            new.raw_user_meta_data ->> 'preferred_username',
            new.raw_user_meta_data ->> 'user_name',
            new.raw_user_meta_data ->> 'nickname',
            new.raw_user_meta_data ->> 'username'
        )
    )
    on conflict (id) do update
        set
            email = excluded.email,
            avatar_url = excluded.avatar_url,
            username = excluded.username;

    return new;
end;
$$;

revoke all on function public.handle_auth_user() from public, anon, authenticated;
grant execute on function public.handle_auth_user() to supabase_auth_admin;

create trigger on_auth_user_created
    after insert on auth.users
    for each row
    execute function public.handle_auth_user();

create trigger on_auth_user_updated
    after update of email, raw_user_meta_data on auth.users
    for each row
    execute function public.handle_auth_user();
