-- The owner's AdSense publisher ID and its ads.txt line. Both are public. Ad units stay off until they are switched on in Admin.
insert into settings (key, value) values
  ('adsense_client', 'ca-pub-1634988229341514'),
  ('ads_txt', 'google.com, pub-1634988229341514, DIRECT, f08c47fec0942fa0')
on conflict (key) do update set value = excluded.value where settings.value = '';
