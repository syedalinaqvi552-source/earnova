# Monetization guide

The site is free for visitors and has no paid memberships. Nothing here earns until you join a partner, enter your own details and switch it on. Open **Admin > Monetization**.

- [INTEGRATIONS.md](INTEGRATIONS.md): AdSense, Adsterra, Monetag, conversion callbacks
- [PAYMENTS.md](PAYMENTS.md): sponsor invoices, Stripe, bank transfer
- [TESTING.md](TESTING.md): checks before you go live

## Accounts and details you need

| For | You need | Goes in |
| --- | --- | --- |
| Everything | Your own domain, HTTPS, hosting that allows commercial use | Your host |
| Legal pages and invoices | Legal name, address, contact email | Settings, Integration Settings |
| Affiliate links | An approved account with each partner, and your link | Affiliate Marketing |
| Referral links | The invite link a platform gave you | Referral Management |
| CPA offers | A CPA network account and approved offers | CPA Offers |
| AdSense | An approved site, publisher ID, slot IDs, ads.txt line, certified consent message for Europe | Google AdSense |
| AdSense import | A Google OAuth client and refresh token | Environment variables |
| Adsterra | An approved site, banner or native unit keys, API key | Adsterra, environment variables |
| Monetag | An approved site, in-page zone ID, script domain | Monetag, environment variables |
| Card payments | A Stripe account in a supported country | Environment variables |
| Email notices | An SMTP account | Environment variables |
| Influencer payouts | Money to pay with, and a way to send it | You send it yourself |

## Staff accounts

The first admin comes from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, as the README explains. To add staff, ask them to register, then open **Users** and change their role.

| Role | Opens |
| --- | --- |
| Admin | Everything |
| Marketing | Links, offers, ads, sponsors |
| Finance | Revenue, payments, withdrawals, fraud |

Roles are checked on the server for every page, action and export.

## How money is counted

| Status | Meaning |
| --- | --- |
| Estimated | An ad network reported it before its final figure |
| Pending | A partner reported it and can still cancel it |
| Confirmed | Approved or received. Only this is in the main totals |
| Reversed | Cancelled. It stays in the history |

A click is never a conversion. Each amount has one ledger entry with a unique key, so repeated callbacks, repeated imports and repeated payment messages add nothing. Entries cannot be deleted, not even in the database.

When a network pays you, use **Transactions > Close a month of advertising**. The estimates become confirmed, and any difference is added as one adjustment.

Amounts in other currencies stay out of the totals until you add an exchange rate in **Integration Settings**.

## Affiliate and referral links

1. **Affiliate Marketing > Add network.** Enter the domains its links use. Links to any other domain are refused.
2. **Add affiliate link.** Choose the listing, paste your link and set it to active.
3. The listing's button uses the link, with a disclosure. Pause it, and the official website opens again.

Read each partner's rules on influencers. Set **Does the partner allow influencers to share this link and earn?** to "allowed" only when their terms say so. Influencers earn nothing from links marked "unknown" or "not allowed".

## CPA offers

Add a network, then an offer. Active offers appear on `/offers` for the countries and devices you chose. The commission is never shown to visitors. Conversions arrive by callback, or you can enter them by hand from the partner's report.

## Influencer program

1. In **Influencer Management**, set the commission percentage and the hold.
2. Approve applicants. Their link looks like `https://your-domain/?ref=ANEESA123`.
3. When a partner confirms revenue from their visitors, a pending commission appears.
4. After the hold, approve it. Open fraud flags block approval.
5. Turn on payouts only when you have the money. Send each payment yourself, then mark it as paid with the reference.

Advertising clicks and views never earn commission. If revenue is reversed after you paid, the amount is taken from the next commission.

## Sponsored listings

Edit prices under **Sponsored Listings > Packages**. A company registers, sends a campaign, and you approve both. Approval creates an invoice. The campaign starts after a confirmed payment and ends by itself. Every place says **Sponsored**, and sponsors do not affect search order, listing facts or the finder.

## Advertisement rules

**Advertisement Placements** controls every position: on or off, network order, countries, device, daily limit and reserved height. The page also has the page limit and the master switch.

The software always enforces these:

- Popunders, push notifications, interstitials and redirects cannot be added.
- Units run from an ID. Pasted scripts are never run.
- Outside networks wait for consent and stay off for visitors who send Global Privacy Control.
- One outside network runs at a time, unless you allow more. Get written confirmation from each network first.

## Daily job

`/api/cron` ends expired campaigns, approves commissions after the hold if you allow it, and imports ad reports. The README explains how to schedule it.

## Honest limits

- The legal pages are starting points. Have a qualified person check them.
- The built-in cookie choice is not certified by Google. AdSense therefore stays off in Europe until you publish Google's own message and choose "google" in the AdSense settings.
- Listing, tax and advertising rules differ by country. Check yours.
