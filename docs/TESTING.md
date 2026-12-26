# Testing

## Automatic tests

```bash
npm test
```

This checks the money logic on a temporary database: conversions, duplicates, commissions, withdrawals, refunds, imports, ad rules, roles and the upgrade of an older database.

The browser tests create sample data, so run them only against a **new, empty database**, never your live site. Install the browser once:

```bash
npm i --no-save playwright && npx playwright install chromium
```

With the site running and `BASE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` set, run them in this order:

```bash
npm run test:e2e
```

```bash
npm run test:e2e:money
```

## Check by hand before going live

1. Open a listing without a partner link. The button must open the official website.
2. Add one affiliate link, open the listing in a private window, and look for the disclosure and one new click.
3. Send a test callback with `status=pending`, then `approved`, then `reversed`. The revenue must follow.
4. Send a sponsored campaign from a second account and pay it with a test payment.
5. Turn the master switch off. Every advertisement must disappear.
6. Look at the homepage on a phone with ads on. Nothing may cover the content or move it.
7. Open `/ads.txt`, `/privacy` and `/cookies`, and check your details.

Never click your own live advertisements. Networks close accounts for it.
