-- The owner tested the Microtasks listings and keeps only Clickworker and TimeBucks.
-- Listings filed elsewhere too stay in those categories. The rest become drafts, which an editor can publish again.
create temp table old_micro on commit drop as select p.id, exists (select 1 from platform_categories o join categories oc on oc.id = o.category_id and oc.active where o.platform_id = p.id and oc.slug <> 'microtasks') as elsewhere
from platforms p where p.status = 'active' and p.slug in ('crowdgen-by-appen','oneforma','microworkers','sproutgigs','jumptask','premise','humanatic','babel-audio','slicethepie','field-agent','usertesting','userlytics','userfeel','usercrowd-by-lyssna','testbirds','test-io','testingtime','utest');
delete from platform_categories where category_id = (select id from categories where slug = 'microtasks') and platform_id in (select id from old_micro where elsewhere);
update platforms set search_text = replace(search_text, ' Microtasks', '') where id in (select id from old_micro where elsewhere);
update platforms set status = 'draft', featured = false, trending = false where id in (select id from old_micro where not elsewhere);

-- The owner's current invite links.
update affiliate_links set url = 'https://www.clickworker.com/clickworker?customer=false&utm_source=28461043&utm_campaign=CW4CW&utm_medium=email' where url = 'https://clickworker.app/DSpCET';
insert into affiliate_links (name, platform_id, kind, url, status)
select 'timebucks invite link', p.id, 'referral', 'https://timebucks.com/?refID=224574160', 'active' from platforms p
where p.slug = 'timebucks' and not exists (select 1 from affiliate_links a where a.platform_id = p.id);

update categories set top_platform_id = (select id from platforms where slug = 'clickworker'), next_picks = '{timebucks}'
where slug = 'microtasks' and top_platform_id is null and next_picks = '{}';
update categories set tagline = 'Short tasks and surveys',
  description = 'Small paid jobs such as checking a search result, sorting data or answering a survey. They are easy to start, and most pay little per task.',
  how_it_works = 'Tasks appear in a feed and pay a fixed amount once approved. Surveys often screen you first, so expect to qualify for only some. Check the payout minimum before you invest time.'
where slug = 'microtasks' and tagline = 'Short tasks, tests, surveys and studies';
