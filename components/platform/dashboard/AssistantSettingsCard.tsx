"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, FileText, Sparkles, TriangleAlert, Upload } from "lucide-react";
import {
  getStoreAssistantAction,
  removeAssistantInstructionsAction,
  saveStoreAssistantAction,
  uploadAssistantInstructionsAction,
} from "@/app/actions/integrations";
import {
  ASSISTANT_INSTRUCTIONS_MAX,
  ASSISTANT_NAME_MAX,
  DEFAULT_ASSISTANT,
  INSTRUCTIONS_FILE_MAX_MB,
  INSTRUCTIONS_FILE_TYPES,
  type AssistantSettings,
} from "@/lib/store/assistantSettings";
import { AssistantIcon } from "@/storefront/assistant/AssistantIcon";
import { LogoFileButton } from "./LogoFileButton";
import { useFileDrop } from "./useFileDrop";

type SaveResult = { success: true; settings: AssistantSettings } | { success: false; error: string };

/** The Integrations card for the assistant customers chat with on the store's website. */
export function AssistantSettingsCard({ slug, storeName }: { slug: string; storeName: string }) {
  const [saved, setSaved] = useState<AssistantSettings | null>(null);
  const [name, setName] = useState(DEFAULT_ASSISTANT.name);
  const [aiReady, setAiReady] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string; /** About the instructions file, so it is shown beside the upload box. */ file?: boolean } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let current = true;
    getStoreAssistantAction(slug).then((result) => {
      if (!current) return;
      if (!result.success) return setNotice({ ok: false, text: result.error });
      setSaved(result.settings);
      setName(result.settings.name);
      setAiReady(result.aiReady);
    });
    return () => {
      current = false;
    };
  }, [slug]);

  const run = async (job: () => Promise<SaveResult>, done: string, file = false) => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await job();
      if (result.success) setSaved(result.settings);
      setNotice({ ok: result.success, text: result.success ? done : result.error, file });
      return result;
    } catch {
      setNotice({ ok: false, text: "The assistant could not be saved. Please try again.", file });
    } finally {
      setBusy(false);
    }
  };

  const uploadInstructions = (file: File) => {
    // Checked here too, so a large file is refused before it is sent.
    if (file.size > INSTRUCTIONS_FILE_MAX_MB * 1024 * 1024) {
      return setNotice({ ok: false, text: `That file is too big. Use one under ${INSTRUCTIONS_FILE_MAX_MB} MB.`, file: true });
    }
    const form = new FormData();
    form.append("file", file);
    run(() => uploadAssistantInstructionsAction(slug, form), `The assistant now follows ${file.name}.`, true);
  };
  const { isDragging, handlers } = useFileDrop(uploadInstructions, undefined, busy);

  const small = "cursor-pointer rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50";

  const message = notice && (
    <p role="status" className={`mt-4 flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${notice.ok ? "bg-lime-50 text-lime-900" : "bg-red-50 text-red-700"}`}>
      {notice.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />}
      <span className="min-w-0 break-words">{notice.text}</span>
    </p>
  );
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6" aria-label="Store assistant">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-lime-400"><Sparkles className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-zinc-900">Store assistant</h2>
            {saved && (
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${saved.enabled ? "bg-lime-100 text-lime-800" : "bg-zinc-100 text-zinc-600"}`}>{saved.enabled ? "On" : "Off"}</span>
            )}
          </div>
          <p className="mt-1 text-sm text-zinc-500">
            A chat on {storeName}&apos;s website that answers from your menu, store details and instructions, and lets customers add dishes to their cart.
          </p>
        </div>
        {saved && (
          <button
            type="button"
            role="switch"
            aria-checked={saved.enabled}
            aria-label="Show the assistant on my website"
            data-texture-disabled
            disabled={busy}
            onClick={() => run(() => saveStoreAssistantAction(slug, { enabled: !saved.enabled }), saved.enabled ? "The assistant is off. Customers no longer see it." : "The assistant is on.")}
            className={`relative mt-1 h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-60 ${saved.enabled ? "bg-lime-500" : "bg-zinc-300"}`}
          >
            <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${saved.enabled ? "translate-x-5" : ""}`} />
          </button>
        )}
      </div>

      {!aiReady && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          The AI is not set up on this server yet (OPENAI_API_KEY and OPENAI_MODEL), so customers do not see the assistant. You can still prepare it here.
        </p>
      )}
      {!notice?.file && message}

      {!saved ? (
        !notice && <p className="mt-6 text-sm text-zinc-400">Loading…</p>
      ) : (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const result = await run(() => saveStoreAssistantAction(slug, { name }), "Name saved.");
              if (result?.success) setName(result.settings.name);
            }}
          >
            <label htmlFor="assistant-name" className="text-xs font-semibold text-zinc-600">Name</label>
            <div className="mt-1 flex gap-2">
              <input
                id="assistant-name"
                value={name}
                maxLength={ASSISTANT_NAME_MAX}
                onChange={(e) => setName(e.target.value)}
                placeholder={DEFAULT_ASSISTANT.name}
                className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-900"
              />
              <button type="submit" disabled={busy || name === saved.name} className="cursor-pointer rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-default disabled:opacity-50">Save</button>
            </div>
          </form>

          <div role="group" aria-label="Icon">
            <p className="text-xs font-semibold text-zinc-600">Icon</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className="h-14 w-14 shrink-0 overflow-hidden rounded-full">
                <AssistantIcon icon={saved.icon} />
              </span>
              <LogoFileButton
                label={saved.icon ? "Replace picture" : "Upload your own"}
                maxEdge={128}
                disabled={busy}
                onPick={(icon) => run(() => saveStoreAssistantAction(slug, { icon }), "Icon saved.")}
              />
              {saved.icon && (
                <button type="button" disabled={busy} onClick={() => run(() => saveStoreAssistantAction(slug, { icon: "" }), "The default icon is back.")} className={small}>Use default</button>
              )}
            </div>
          </div>

          <div role="group" aria-label="Instructions and rules">
            <p className="text-xs font-semibold text-zinc-600">Instructions and rules</p>
            <p className="mt-1 text-xs text-zinc-500">
              Upload a file with what the assistant should know and follow: policies, delivery area, allergies, what to recommend. It already knows your menu, prices, hours and contact details. Leave out anything customers must not learn.
            </p>

            <input
              ref={fileInput}
              type="file"
              accept={INSTRUCTIONS_FILE_TYPES.join(",")}
              aria-label="Instructions file"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) uploadInstructions(file);
              }}
            />

            {notice?.file && message}
            <div {...handlers} className={`mt-3 rounded-xl border ${isDragging ? "border-lime-500 bg-lime-50" : "border-zinc-200"} ${saved.instructionsFile ? "" : "border-dashed"}`}>
              {saved.instructionsFile ? (
                <>
                  <div className="flex flex-wrap items-center gap-3 p-4">
                    <FileText className="h-5 w-5 shrink-0 text-zinc-500" />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-sm text-zinc-900">{saved.instructionsFile}</b>
                      <small className="text-xs text-zinc-500">{saved.instructions.length.toLocaleString("en")} characters read</small>
                    </span>
                    <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className={small}>{busy ? "Working…" : "Replace"}</button>
                    <button type="button" disabled={busy} onClick={() => run(() => removeAssistantInstructionsAction(slug), "Instructions removed.", true)} className={small}>Remove</button>
                  </div>
                  <details className="border-t border-zinc-200 px-4 py-3 text-xs text-zinc-600">
                    <summary className="cursor-pointer font-semibold">See what the assistant reads</summary>
                    <p className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap break-words">{saved.instructions}</p>
                  </details>
                </>
              ) : (
                <button type="button" data-texture-disabled disabled={busy} onClick={() => fileInput.current?.click()} className="flex w-full cursor-pointer flex-col items-center gap-1 rounded-xl px-4 py-8 text-center hover:bg-zinc-50 disabled:opacity-60">
                  <Upload className="h-5 w-5 text-zinc-500" />
                  <span className="mt-1 text-sm font-semibold text-zinc-900">{busy ? "Working…" : "Upload a file, or drop it here"}</span>
                  <span className="text-xs text-zinc-500">PDF, Word (.docx) or text, up to {INSTRUCTIONS_FILE_MAX_MB} MB and {ASSISTANT_INSTRUCTIONS_MAX.toLocaleString("en")} characters</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
