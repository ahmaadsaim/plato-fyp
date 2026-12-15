"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, Mail, ShieldCheck, TriangleAlert } from "lucide-react";
import { connectSmtpAction, disconnectMailAction, getMailStatusAction, sendTestMailAction, type MailStatus } from "@/app/actions/integrations";
import { AssistantSettingsCard } from "./AssistantSettingsCard";

const PRESETS: { name: string; host: string; port: number; hint: string }[] = [
  { name: "Outlook / Microsoft 365", host: "smtp.office365.com", port: 587, hint: "Use your Microsoft email and password (or an app password)." },
  { name: "Zoho Mail", host: "smtp.zoho.com", port: 465, hint: "Use your Zoho email and an app password." },
  { name: "Yahoo", host: "smtp.mail.yahoo.com", port: 465, hint: "Yahoo needs an app password from its security page." },
  { name: "My own domain / other", host: "", port: 587, hint: "Ask your email provider for the SMTP server and port." },
];

const MESSAGES: Record<string, { ok: boolean; text: string }> = {
  connected: { ok: true, text: "Google account connected. Order emails now go out from it." },
  declined: { ok: false, text: "Google did not give us permission to send. Tick the “send email” box on Google's screen and try again." },
  not_configured: { ok: false, text: "Google sign-in for email is not set up on this server yet." },
  error: { ok: false, text: "Could not connect that Google account. Please try again." },
};

export function IntegrationsView({ slug, storeName, initialMessage }: { slug: string; storeName: string; initialMessage?: string }) {
  const [status, setStatus] = useState<MailStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(initialMessage ? MESSAGES[initialMessage] ?? null : null);
  const [busy, setBusy] = useState(false);
  const [showSmtp, setShowSmtp] = useState(false);
  const [preset, setPreset] = useState(0);
  const [form, setForm] = useState({ email: "", host: PRESETS[0].host, port: PRESETS[0].port, user: "", password: "", consent: false });

  const load = useCallback(() => getMailStatusAction(slug).then((r) => (r.success ? setStatus(r.status) : setError(r.error))), [slug]);
  useEffect(() => {
    load();
  }, [load]);

  const run = async (job: () => Promise<{ success: boolean; error?: string }>, done: string) => {
    setBusy(true);
    setNotice(null);
    const result = await job();
    setNotice({ ok: result.success, text: result.success ? done : result.error ?? "Something went wrong." });
    setBusy(false);
    if (result.success) load();
  };

  const connection = status?.connection;
  const field = "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-900";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Integrations</h1>
        <p className="mt-1 text-sm text-zinc-500">Connect other services to {storeName}.</p>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && (
        <p role="status" className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${notice.ok ? "bg-lime-50 text-lime-900" : "bg-red-50 text-red-700"}`}>
          {notice.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />}
          {notice.text}
        </p>
      )}

      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-lime-400"><Mail className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-zinc-900">Email</h2>
              {connection && <span className="rounded-full bg-lime-100 px-2.5 py-0.5 text-xs font-semibold text-lime-800">Connected</span>}
            </div>
            <p className="mt-1 text-sm text-zinc-500">Send order receipts and tracking updates to your customers from your own email address, personal or business.</p>
          </div>
        </div>

        {!status ? (
          <p className="mt-6 text-sm text-zinc-400">Loading…</p>
        ) : connection ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl bg-zinc-50 p-4 text-sm">
              <p className="text-zinc-500">Customers get emails from</p>
              <p className="mt-0.5 font-semibold text-zinc-900">{storeName} &lt;{connection.fromEmail}&gt;</p>
              <p className="mt-1 text-xs text-zinc-500">
                {connection.provider === "gmail" ? "Connected with Google" : "Connected with SMTP"}
                {connection.lastSentAt ? ` · last email sent ${new Date(connection.lastSentAt).toLocaleString()}` : " · nothing sent yet"}
              </p>
            </div>
            {connection.lastError && (
              <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />The last email did not go out: {connection.lastError}</p>
            )}
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={busy} onClick={() => run(() => sendTestMailAction(slug), "Test email sent. Check your inbox.")} className="cursor-pointer rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Send me a test email</button>
              <button type="button" disabled={busy} onClick={() => run(() => disconnectMailAction(slug), "Disconnected. Order emails use the platform's sender again.")} className="cursor-pointer rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50">Disconnect</button>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <p className="flex items-start gap-2 rounded-xl bg-zinc-50 px-4 py-3 text-xs text-zinc-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-zinc-900" />
              We only ever send the order emails for your store. We never read your inbox. Logins are stored encrypted and you can disconnect any time.
            </p>

            {status.googleReady ? (
              <a href={`/api/integrations/mail/google?slug=${encodeURIComponent(slug)}`} className="flex w-full items-center justify-center gap-3 rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm font-semibold text-zinc-900 hover:bg-zinc-50">
                <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.100 0 24s.9 7.600 2.600 10.800l7.900-6.100z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.600-5.900c-2.100 1.400-4.900 2.300-8.300 2.300-6.300 0-11.600-4.100-13.500-9.800l-7.900 6.100C6.500 42.600 14.600 48 24 48z"/></svg>
                Continue with Google (Gmail or Google Workspace)
              </a>
            ) : (
              <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-3 text-xs text-zinc-500">Google sign-in is not set up on this server yet. You can still connect any email below.</p>
            )}

            <button type="button" onClick={() => setShowSmtp((v) => !v)} aria-expanded={showSmtp} className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-zinc-200 px-4 py-3 text-sm font-semibold text-zinc-800 hover:bg-zinc-50">
              Use another email (Outlook, Zoho, your own domain…)
              <ChevronDown className={`h-4 w-4 transition-transform ${showSmtp ? "rotate-180" : ""}`} />
            </button>

            {showSmtp && (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(() => connectSmtpAction(slug, form), "Email connected. Order emails now go out from it.");
                }}
              >
                <label className="block text-xs font-semibold text-zinc-600">Provider
                  <select value={preset} onChange={(e) => { const i = Number(e.target.value); setPreset(i); setForm({ ...form, host: PRESETS[i].host, port: PRESETS[i].port }); }} className={`mt-1 ${field}`}>
                    {PRESETS.map((p, i) => <option key={p.name} value={i}>{p.name}</option>)}
                  </select>
                </label>
                <p className="text-xs text-zinc-500">{PRESETS[preset].hint}</p>
                <label className="block text-xs font-semibold text-zinc-600">Your email address
                  <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="orders@yourrestaurant.com" className={`mt-1 ${field}`} />
                </label>
                <label className="block text-xs font-semibold text-zinc-600">Password or app password
                  <input type="password" required autoComplete="off" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={`mt-1 ${field}`} />
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <label className="col-span-2 block text-xs font-semibold text-zinc-600">Mail server
                    <input required value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} placeholder="smtp.example.com" className={`mt-1 ${field}`} />
                  </label>
                  <label className="block text-xs font-semibold text-zinc-600">Port
                    <input type="number" required value={form.port} onChange={(e) => setForm({ ...form, port: Number(e.target.value) })} className={`mt-1 ${field}`} />
                  </label>
                </div>
                <label className="flex items-start gap-2 text-xs text-zinc-600">
                  <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} className="mt-0.5" />
                  I allow Plato to send order emails for {storeName} from this address.
                </label>
                <button type="submit" disabled={busy || !status.canStore} className="cursor-pointer rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Checking the login…" : "Connect email"}</button>
                {!status.canStore && <p className="text-xs text-red-600">Saving logins is not set up on this server (INTEGRATIONS_SECRET is missing).</p>}
              </form>
            )}
          </div>
        )}
      </section>

      <AssistantSettingsCard slug={slug} storeName={storeName} />
    </div>
  );
}
