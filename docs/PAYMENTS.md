# Sponsor payments

Fill in your name, address and payment terms under **Integration Settings > Sponsorship and payments** before you approve the first campaign.

## Bank transfer or another manual method

1. Write your instructions under **Manual payment instructions**. They appear on unpaid invoices.
2. The company pays and sends its reference from the invoice page.
3. Check your account. A reference is only a claim.
4. In **Transactions**, choose **Confirm payment**. The campaign then starts on its date.

If you received money without a reference on the site, use **Record payment** with the invoice number.

## Stripe

Check first that Stripe supports businesses in your country. If it does not, use manual payment.

1. Copy the secret key into `STRIPE_SECRET_KEY`. Start with a test key.
2. In Stripe, add a webhook for `https://your-domain/api/stripe/webhook` with these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `charge.refunded`
   - `charge.dispute.created`
3. Copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
4. Redeploy, then set **Online payments** to "stripe".
5. Pay one test invoice with a Stripe test card. It must change to paid without any action from you.
6. Replace both keys with live ones.

Cards are entered on Stripe's page, so this site never receives them. The amount comes from the saved invoice. A payment counts only after Stripe's signed message arrives. A wrong amount, a second payment or a dispute appears under **Fraud Monitoring**.

## Refunds

- **Stripe:** refund in the Stripe dashboard. The site records it.
- **Manual:** send the money back, then choose **Record refund**.

A full refund ends the campaign. Returning an extra payment does not. Refunds are separate negative entries, so the original payment stays in the history.

## Tax

Invoices show the package price as one amount and add no tax. If you must charge VAT, GST or sales tax, ask an accountant before you use these invoices.

## Another payment company

Payment code is in `lib/payments.ts`. A new gateway needs a function that opens its payment page and a webhook route that checks its signature and calls `confirmPayment`.
