create table items (
  id text primary key check (length(id) <= 200),
  type text not null check (type in ('Film','Dizi','Şarkı','Albüm','Kitap','Oyun','Mekân','Diğer')),
  title text not null check (length(title) between 1 and 200),
  creator text not null default '' check (length(creator) <= 100),
  year text not null default '' check (length(year) <= 4),
  poster text check (poster like 'https://image.tmdb.org/%')
);
create table reviews (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  item_id text not null references items on delete cascade,
  author text not null default 'İsimsiz' check (length(author) <= 30),
  rating numeric(2,1) not null default 0 check (rating between 0 and 5 and rating * 2 = floor(rating * 2)),
  body text not null default '' check (length(body) <= 1500),
  wish boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
alter table items enable row level security;
alter table reviews enable row level security;
create policy "herkes okur" on items for select using (true);
create policy "üye ekler" on items for insert to authenticated with check (true);
create policy "yorum okuma" on reviews for select using (rating > 0 or body <> '' or auth.uid() = user_id);
create policy "kendi yorumu" on reviews for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create view item_stats with (security_invoker = on) as
  select i.*, coalesce(avg(r.rating) filter (where r.rating > 0), 0) as score,
         count(*) filter (where r.rating > 0) as votes
  from items i left join reviews r on r.item_id = i.id group by i.id;
grant select on items, reviews, item_stats to anon, authenticated;
grant insert on items to authenticated;
grant insert, update, delete on reviews to authenticated;
