import nodemailer from "nodemailer";
import { getSettings } from "./settings";

export const mailEnabled = () => !!(process.env.SMTP_HOST && process.env.MAIL_FROM);
/** Sends one plain email. Returns false when SMTP is not configured or the server refuses it. */
export async function sendMail(to: string, subject: string, text: string) {
  if (!mailEnabled()) return false;
  const port = Number(process.env.SMTP_PORT ?? 587);
  try {
    const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
    await t.sendMail({ from: process.env.MAIL_FROM, to, subject, text: `${text}\n\n${(await getSettings()).site_name}` });
    return true;
  } catch (e) {
    console.error("Email failed:", (e as Error).message);
    return false;
  }
}
