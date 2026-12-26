-- The owner's invite links for four clipping platforms. A listing that already has a link keeps it.
insert into affiliate_links (name, platform_id, kind, url, status)
select v.slug || ' invite link', p.id, 'referral', v.url, 'active'
from (values
  ('content-rewards', 'https://contentrewards.com/r/chaneesa'),
  ('vyro', 'https://app.vyro.com/login?ref=x6axk42m'),
  ('whop', 'https://whop.com/start/?code=QKNKMU'),
  ('openclip', 'https://openclip.cello.so/SZeJtipO0kg')
) v(slug, url) join platforms p on p.slug = v.slug
where not exists (select 1 from affiliate_links a where a.platform_id = p.id);
-- They lead Video Clipping in this order, unless the owner already chose another order.
update categories set top_platform_id = (select id from platforms where slug = 'content-rewards'), next_picks = '{vyro,whop,openclip}'
where slug = 'video-clipping' and top_platform_id is null and next_picks = '{}';
