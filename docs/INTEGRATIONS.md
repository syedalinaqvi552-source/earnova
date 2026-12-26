# Integration setup

Secret keys go in environment variables on your host. Restart or redeploy after a change. **Integration Settings** shows which ones are present, never their values.

## Conversion callbacks (S2S postback)

1. Open the network and turn on **Accept conversion callbacks**.
2. Copy its address from **Integration Settings** and replace the parts in braces with the network's own macros.
3. Check that the network returns our click ID. We send it in the parameter you set, or wherever you write `{click_id}` in a link.

```
https://your-domain/api/postback/1?key=...&click_id={click_id}&txid={transaction_id}&amount={payout}&currency=USD&status={status}
```

| Parameter | Notes |
| --- | --- |
| `key` | Required. Different for each network. Replace it if it leaks |
| `click_id` | Required. Also read from `clickid` and `subid` |
| `txid` | The partner's transaction number. Strongly recommended, because it stops duplicates |
| `amount` | Your payout. When missing, the rate saved on the link or offer is used |
| `currency` | Three letters. USD when missing |
| `status` | Empty means **pending**. `approved`, `confirmed`, `paid`, `completed` or `1` confirms. `rejected`, `reversed`, `declined`, `cancelled`, `chargeback`, `refunded`, `2` or `-1` reverses |
| `sig` | Needed only if you require signatures |

Status words differ between networks. Check that `1` and `2` mean the same at yours before you use numbers.

GET and POST (form or JSON) both work. Replies: 201 recorded, 200 updated or repeated, 400 bad data, 401 wrong key or signature, 403 address not allowed, 404 unknown click, 409 reused transaction, 429 too many requests.

**Signature:** HMAC-SHA256 in hex, using `key` as the secret, over `click_id|txid|amount|status` exactly as sent. A missing value is an empty string.

**Click checks:** a click belongs to one network, and an offer pays once per click.

## Google AdSense

1. Apply with your own domain and wait for approval.
2. Enter the publisher ID and paste Google's line into ads.txt. Check `https://your-domain/ads.txt`.
3. Turn off **Auto ads** at Google, or at least anchors and vignettes, so ads never cover the page.
4. Create responsive display units and add each slot ID as an ad unit.
5. For the EEA, the UK and Switzerland, publish Google's message under **Privacy and messaging**, then set the consent platform to "google".
6. Turn AdSense on.

**Revenue import:** create an OAuth client in Google Cloud, enable the AdSense Management API, and authorise the read-only scope `https://www.googleapis.com/auth/adsense.readonly` with offline access. Save the client ID, the client secret and the refresh token in the three Google variables. Google may expire refresh tokens while the consent screen is still in testing mode.

## Adsterra

Create a **banner** or **native banner** unit. Copy its key and size into an ad unit. If the tag uses another script domain, add that domain to `ADSTERRA_SCRIPT_HOSTS`. For the import, set `ADSTERRA_API_KEY`.

## Monetag

Use an **in-page** zone only. Put the script domain from your tag into `MONETAG_SCRIPT_HOSTS`, then enter the zone ID. OnClick, push, vignette, interstitial and MultiTag zones must not be used. Units stay off while AdSense is in use.

There is no revenue import. Export your statistics and import the CSV in **Transactions**.

## Not tested with real accounts

No real partner account was available during development. These parts follow public documentation or general knowledge, and are tested with sample responses only:

- The AdSense and Adsterra report formats. If a format differs, the import fails with a message and adds nothing.
- The Monetag tag format. Compare your tag with the one the site creates in `lib/ads.ts` before you rely on it.
- Adsterra units inside the isolated frame. Check in your Adsterra account that views are counted.

Try each one with a single unit first.

## CSV revenue import

The header needs `date` (YYYY-MM-DD) and `amount`. Optional columns: `source`, `status`, `currency`, `country`, `reference`, `note`. One file can hold 2,000 rows. You always see a preview first.
