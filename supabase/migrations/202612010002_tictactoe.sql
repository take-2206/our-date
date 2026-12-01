-- Couple-scoped online Tic Tac Toe. Writes are available only through validated RPCs.
create table if not exists public.ttt_games (
  couple_id uuid primary key references public.couples(id) on delete cascade,
  board text[] not null default array['','','','','','','','',''],
  turn text not null default 'X' check (turn in ('X','O')),
  winner text not null default '' check (winner in ('','X','O')),
  is_draw boolean not null default false,
  win_line integer[] not null default '{}',
  scores jsonb not null default '{"X":0,"O":0,"draws":0}'::jsonb,
  player_x uuid references auth.users(id) on delete set null,
  player_o uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.ttt_games enable row level security;
drop policy if exists ttt_couple_read on public.ttt_games;
create policy ttt_couple_read on public.ttt_games for select to authenticated
using (couple_id = public.current_couple_id());
grant select on public.ttt_games to authenticated;

create or replace function public.ttt_get_or_create_game()
returns public.ttt_games language plpgsql security definer set search_path = public
as $$
declare v_couple uuid := public.current_couple_id(); v_game public.ttt_games;
begin
  if v_couple is null then raise exception 'profile_required'; end if;
  insert into public.ttt_games(couple_id, player_x) values(v_couple, auth.uid())
  on conflict(couple_id) do nothing;
  update public.ttt_games set player_o = auth.uid(), updated_at = now()
  where couple_id = v_couple and player_x <> auth.uid() and player_o is null;
  select * into v_game from public.ttt_games where couple_id = v_couple;
  return v_game;
end $$;

create or replace function public.ttt_make_move(p_cell integer)
returns public.ttt_games language plpgsql security definer set search_path = public
as $$
declare
  v_couple uuid := public.current_couple_id();
  g public.ttt_games;
  mark text;
  lines integer[][] := array[array[0,1,2],array[3,4,5],array[6,7,8],array[0,3,6],array[1,4,7],array[2,5,8],array[0,4,8],array[2,4,6]];
  line integer[];
begin
  if p_cell not between 0 and 8 then raise exception 'invalid_cell'; end if;
  select * into g from public.ttt_games where couple_id = v_couple for update;
  mark := case when g.player_x = auth.uid() then 'X' when g.player_o = auth.uid() then 'O' else null end;
  if mark is null then raise exception 'not_a_player'; end if;
  if g.winner <> '' or g.is_draw then raise exception 'round_finished'; end if;
  if g.turn <> mark then raise exception 'not_your_turn'; end if;
  if coalesce(g.board[p_cell + 1], '') <> '' then raise exception 'cell_taken'; end if;
  g.board[p_cell + 1] := mark;
  foreach line slice 1 in array lines loop
    if g.board[line[1]+1] = mark and g.board[line[2]+1] = mark and g.board[line[3]+1] = mark then
      g.winner := mark; g.win_line := line;
    end if;
  end loop;
  if g.winner <> '' then
    g.scores := jsonb_set(g.scores, array[mark], to_jsonb(coalesce((g.scores->>mark)::integer,0)+1));
  elsif array_position(g.board, '') is null then
    g.is_draw := true;
    g.scores := jsonb_set(g.scores, array['draws'], to_jsonb(coalesce((g.scores->>'draws')::integer,0)+1));
  else g.turn := case mark when 'X' then 'O' else 'X' end;
  end if;
  update public.ttt_games set board=g.board, turn=g.turn, winner=g.winner, is_draw=g.is_draw,
    win_line=g.win_line, scores=g.scores, updated_at=now() where couple_id=v_couple returning * into g;
  return g;
end $$;

create or replace function public.ttt_new_round(p_reset_score boolean default false)
returns public.ttt_games language plpgsql security definer set search_path = public
as $$
declare v_couple uuid := public.current_couple_id(); g public.ttt_games;
begin
  update public.ttt_games set board=array['','','','','','','','',''], turn='X', winner='', is_draw=false,
    win_line='{}', scores=case when p_reset_score then '{"X":0,"O":0,"draws":0}'::jsonb else scores end,
    updated_at=now()
  where couple_id=v_couple and auth.uid() in (player_x, player_o) returning * into g;
  if g.couple_id is null then raise exception 'not_a_player'; end if;
  return g;
end $$;

grant execute on function public.ttt_get_or_create_game() to authenticated;
grant execute on function public.ttt_make_move(integer) to authenticated;
grant execute on function public.ttt_new_round(boolean) to authenticated;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='ttt_games') then
    alter publication supabase_realtime add table public.ttt_games;
  end if;
end $$;
