-- Lets the owner choose which listings lead "Trending platforms" on the home page. Lower numbers come first, and pinned listings are labelled.
alter table platforms add column trending_rank int;
update platforms set trending_rank = 1 where slug = 'micro1';
update platforms set trending_rank = 2 where slug = 'atlas-capture';
