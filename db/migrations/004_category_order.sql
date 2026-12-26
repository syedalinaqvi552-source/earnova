-- Listings that follow a category's first pick, in order, stored as page addresses. They carry the same "Our pick" label.
alter table categories add column next_picks text[] not null default '{}';
update categories set next_picks = '{atlas-capture,claru,adwa,braintrust}' where slug = 'ai-training-jobs';
