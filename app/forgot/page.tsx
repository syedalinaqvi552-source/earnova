import { forgot } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Submit } from "@/components/client";
export const metadata = { title: "Reset password", robots: { index: false } };
export default function Page() { return <AuthCard title="Reset your password" text="Enter your email address and we will send a link."><ActionForm action={forgot} className="space-y-4" keep><label className="block"><span className="label">Email</span><input className="input" name="email" type="email" required autoComplete="email" /></label><Submit className="btn btn-go w-full">Send reset link</Submit></ActionForm></AuthCard>; }
