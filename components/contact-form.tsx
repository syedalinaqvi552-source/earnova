import { contact } from "@/app/actions/user";
import { ActionForm, Submit } from "./client";
export const ContactForm = ({ topics }: { topics: string[] }) => (
  <ActionForm action={contact} className="space-y-5"><input name="website" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />
    <div className="grid gap-5 sm:grid-cols-2"><label><span className="label">Name</span><input className="input" name="name" required maxLength={80} autoComplete="name" /></label><label><span className="label">Email</span><input className="input" name="email" type="email" required autoComplete="email" /></label></div>
    <label className="block"><span className="label">Topic</span><select className="input" name="topic">{topics.map((t) => <option key={t}>{t}</option>)}</select></label>
    <label className="block"><span className="label">Message</span><textarea className="input min-h-40" name="body" required minLength={10} maxLength={4000} /></label><Submit>Send message</Submit></ActionForm>
);
