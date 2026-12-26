import { notFound } from "next/navigation";
import { one, q } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { onlinePayments } from "@/lib/payments";
import { payInvoice, reportPayment } from "@/app/actions/sponsor";
import { day } from "@/lib/listing";
import { ActionForm, Submit } from "@/components/client";
import { PrintButton } from "@/components/print-button";
import { cash, Tag } from "@/components/money";
export const metadata = { title: "Invoice", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ paid?: string }> }) {
  const { token } = await params, v = /^[0-9a-f]{48}$/.test(token) ? await one("select * from invoices where token = $1", [token]) : undefined;
  if (!v) notFound();
  const [s, online, sent] = await Promise.all([getSettings(), onlinePayments(), q("select provider_ref from payments where invoice_id = $1 and status = 'submitted'", [v.id])]), b = v.bill_to, due = v.status === "unpaid";
  return <div className="wrap max-w-3xl py-12"><div className="card p-6 sm:p-10"><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-3xl font-extrabold">Invoice {v.number}</h1><p className="mt-2 text-muted">Issued {day(v.issued_on)}{due && `, due ${day(v.due_on)}`}</p></div><Tag s={v.status} /></div>
    <div className="mt-8 grid gap-8 sm:grid-cols-2"><div><p className="label">From</p><p className="whitespace-pre-line">{s.invoice_from || s.legal_entity || s.site_name}</p></div><div><p className="label">Billed to</p><p className="whitespace-pre-line">{[b.company, b.contact, b.address, b.country, b.tax_id && `Tax number: ${b.tax_id}`, b.email].filter(Boolean).join("\n")}</p></div></div>
    <table className="tbl mt-8 !text-base"><thead><tr><th>Description</th><th className="!text-right">Amount</th></tr></thead><tbody><tr><td>{v.description}</td><td className="text-right">{cash(v.amount, v.currency)}</td></tr><tr><td className="font-bold">Total</td><td className="text-right font-bold">{cash(v.amount, v.currency)}</td></tr></tbody></table>
    {v.paid_at && <p className="mt-5 text-muted">Paid {day(v.paid_at)}</p>}<p className="no-print mt-6"><PrintButton /></p></div>
    {due && <div className="no-print mt-8 space-y-6">{(await searchParams).paid && <p role="status" className="rounded-xl bg-go-soft px-4 py-3 text-go">Thank you. Stripe is confirming your payment. Reload this page in a minute.</p>}
      {online && <ActionForm action={payInvoice} keep className="card p-6"><h2 className="mb-2 text-xl font-bold">Pay online</h2><p className="mb-4 text-muted">You pay on Stripe&apos;s secure page. We never see your card number.</p><input type="hidden" name="token" value={token} /><Submit>{`Pay ${cash(v.amount, v.currency)}`}</Submit></ActionForm>}
      {s.pay_manual && <div className="card p-6"><h2 className="mb-2 text-xl font-bold">Pay by transfer</h2><p className="whitespace-pre-line">{s.pay_manual}</p><p className="mt-3 text-sm text-muted">Write {v.number} in the payment message.</p>{sent.length > 0 ? <p role="status" className="mt-4 rounded-xl bg-go-soft px-4 py-3 text-go">We received your reference {sent[0].provider_ref} and are checking the payment.</p> : <ActionForm action={reportPayment} className="mt-5 grid items-end gap-4 sm:grid-cols-[1fr_auto]"><input type="hidden" name="token" value={token} /><label><span className="label">Payment reference, after you have paid</span><input className="input" name="reference" required minLength={4} maxLength={120} /></label><Submit className="btn btn-line">Send reference</Submit></ActionForm>}</div>}
      {!online && !s.pay_manual && <p className="card p-6 text-muted">Payment details are not available on this page yet. {s.contact_email ? `Write to ${s.contact_email} and include the invoice number.` : "Use the contact page and include the invoice number."}</p>}</div>}</div>;
}
