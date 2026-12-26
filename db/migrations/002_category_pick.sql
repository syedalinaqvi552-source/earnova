-- One editor's pick per category, shown first and labelled. It never affects search or the finder.
alter table categories add column top_platform_id int references platforms(id) on delete set null;
