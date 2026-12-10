"use client";

import React, { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AlertTriangle, Check, CheckCircle2, ImagePlus, Loader2, Palette, Wrench, X } from "lucide-react";
import { discardThemeAction, generateThemeAction, publishThemeAction } from "@/app/actions/themes";
import type { ThemeSummary } from "@/lib/theme/types";
import type { CheckReport } from "@/lib/theme/generate";
import { draftFromTheme } from "./RestaurantThemeCustomizationView";
import { ThemePreviewFrame } from "./ThemePreviewFrame";

type Step = "start" | "working" | "review" | "done";

/** Shrinks a picture so the AI reads it cheaply: at most 768 px on the long side, as a JPEG. */
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 768 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

const PAGES = [
  { id: "home", label: "Home" },
  { id: "product", label: "Dish" },
  { id: "checkout", label: "Checkout" },
] as const;

/**
 * Make a theme from a reference picture: the AI reads it, the app checks the result on every page,
 * then the owner names it and chooses whether everyone or only they can use it.
 */
export function ThemeStudio({
  slug,
  userName,
  initialFile,
  initialResult,
  onClose,
  onSaved,
  onApply,
}: {
  slug: string;
  userName: string;
  initialFile?: File;
  /** A theme the assistant has already made, to review straight away. */
  initialResult?: { theme: ThemeSummary; names: string[]; description: string; report: CheckReport };
  onClose: () => void;
  onSaved: (theme: ThemeSummary) => void;
  onApply: (themeId: string) => void;
}) {
  const [step, setStep] = useState<Step>(initialResult ? "review" : "start");
  const [file, setFile] = useState<File | undefined>(initialFile);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeSummary | null>(initialResult?.theme ?? null);
  const [names, setNames] = useState<string[]>(initialResult?.names ?? []);
  const [report, setReport] = useState<CheckReport | null>(initialResult?.report ?? null);
  const [name, setName] = useState(initialResult?.names[0] ?? "");
  const [description, setDescription] = useState(initialResult?.description ?? "");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [page, setPage] = useState<(typeof PAGES)[number]["id"]>("home");
  const [isSaving, startSaving] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const started = useRef(false);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const generate = async (picture: File | undefined = file) => {
    if (!picture) return setError("Attach a picture of the design you like first.");
    setError(null);
    setStep("working");
    let image: string;
    try {
      image = await shrink(picture);
    } catch {
      setStep("start");
      return setError("That file could not be read as a picture. Try a PNG or JPG.");
    }
    const result = await generateThemeAction(image, note);
    if (!result.success) {
      setStep("start");
      return setError(result.error);
    }
    setTheme(result.theme);
    setNames(result.names);
    setReport(result.report);
    setName(result.names[0] ?? "");
    setDescription(result.description);
    setStep("review");
  };

  // A picture attached on the Home screen starts straight away.
  useEffect(() => {
    if (initialFile && !started.current) {
      started.current = true;
      void generate(initialFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draft = useMemo(() => (theme ? draftFromTheme(theme, {}) : null), [theme]);

  const close = () => {
    if (theme && step === "review" && !initialResult) void discardThemeAction(theme.id);
    onClose();
  };

  const save = () => {
    if (!theme) return;
    setError(null);
    startSaving(async () => {
      const result = await publishThemeAction(theme.id, { name, description, visibility });
      if (!result.success) return setError(result.error);
      setTheme(result.theme);
      onSaved(result.theme);
      setStep("done");
    });
  };

  const input = "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-lime-500 focus:outline-none";

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/50 p-0 sm:p-6" role="dialog" aria-modal="true" aria-label="Create a theme">
      <div className="flex w-full max-w-6xl flex-col overflow-hidden bg-white sm:rounded-3xl">
        <div className="flex items-center gap-3 border-b border-zinc-200 px-5 py-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-100 text-lime-700">
            <Palette className="h-4 w-4" strokeWidth={2} />
          </span>
          <h2 className="mr-auto text-sm font-bold text-zinc-900">Create a theme from a reference</h2>
          <button type="button" onClick={close} aria-label="Close" className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        {(step === "start" || step === "working") && (
          <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-5 overflow-y-auto p-6">
            {step === "working" ? (
              <div className="flex flex-col items-center gap-3 py-16 text-center">
                <Loader2 className="h-7 w-7 animate-spin text-lime-600" />
                <p className="text-sm font-semibold text-zinc-900">Reading your reference</p>
                <p className="text-xs text-zinc-500">Building the home, dish and checkout pages, then testing them. This takes a few seconds.</p>
              </div>
            ) : (
              <>
                <p className="text-sm text-zinc-600">
                  Attach a screenshot or photo of a website, menu or brand you like. The AI picks a layout, colours, fonts and wording, then every page is tested before you save it.
                </p>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex h-52 w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 text-zinc-500 hover:border-lime-500 cursor-pointer"
                >
                  {previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewUrl} alt="Your reference" className="h-full w-full object-contain" />
                  ) : (
                    <span className="flex flex-col items-center gap-2 text-xs font-semibold">
                      <ImagePlus className="h-6 w-6" />
                      Attach a reference picture
                    </span>
                  )}
                </button>
                <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { setFile(e.target.files?.[0]); e.target.value = ""; }} />
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-zinc-700">Anything to add? (optional)</span>
                  <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="A cosy Italian bakery, warm colours" className={input} />
                </label>
                {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
                <button type="button" disabled={!file} onClick={() => generate()} className="rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed">
                  Create theme
                </button>
              </>
            )}
          </div>
        )}

        {(step === "review" || step === "done") && theme && draft && report && (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
            <div className="w-full shrink-0 space-y-5 overflow-y-auto border-zinc-200 p-5 lg:w-96 lg:border-r">
              {step === "done" ? (
                <div className="space-y-4 py-6 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-lime-600" />
                  <h3 className="text-base font-bold text-zinc-900">“{theme.name}” is saved</h3>
                  <p className="text-xs text-zinc-500">
                    {theme.visibility === "public" ? "Everyone can find it under Explore themes." : "Only you can use it."} It is on your theme list now.
                  </p>
                  <div className="flex flex-col gap-2">
                    <button type="button" onClick={() => onApply(theme.id)} className="rounded-full bg-lime-500 px-5 py-2.5 text-sm font-bold text-black hover:bg-lime-400 cursor-pointer">
                      Try it on my store
                    </button>
                    <button type="button" onClick={onClose} className="rounded-full border border-zinc-200 px-5 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer">
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <section>
                    <div className="flex items-baseline justify-between">
                      <h3 className="text-xs font-bold text-zinc-900">Quality check</h3>
                      <span className="text-[11px] font-semibold text-zinc-500">{report.passed} of {report.total} passed</span>
                    </div>
                    <ul className="mt-2 space-y-1.5">
                      {report.checks.map((check) => (
                        <li key={check.id} className="flex items-start gap-2 text-xs text-zinc-700">
                          {check.status === "pass" && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-600" />}
                          {check.status === "fixed" && <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />}
                          {check.status === "warn" && <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />}
                          <span>
                            {check.label}
                            {check.note && <span className="block text-[11px] text-zinc-500">{check.status === "fixed" ? `Fixed automatically. ${check.note}` : check.note}</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="space-y-3">
                    <h3 className="text-xs font-bold text-zinc-900">Name your theme</h3>
                    <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} aria-label="Theme name" className={input} />
                    <div className="flex flex-wrap gap-1.5">
                      {names.map((idea) => (
                        <button key={idea} type="button" onClick={() => setName(idea)} className="rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] text-zinc-600 hover:border-lime-500 cursor-pointer">{idea}</button>
                      ))}
                    </div>
                    <textarea value={description} maxLength={160} rows={2} onChange={(e) => setDescription(e.target.value)} aria-label="Description" className={`${input} resize-none`} />
                    <p className="text-[11px] text-zinc-500">
                      Created by <span className="font-semibold text-zinc-700">{userName}</span>
                      {theme.bestFor ? <> · Best for {theme.bestFor}</> : null}
                    </p>
                  </section>

                  <section>
                    <h3 className="mb-2 text-xs font-bold text-zinc-900">Who can use it?</h3>
                    <div role="radiogroup" aria-label="Visibility" className="grid grid-cols-2 gap-2">
                      {([
                        ["public", "Public", "Listed in Explore themes for every store owner"],
                        ["private", "Private", "Only you can use it"],
                      ] as const).map(([id, label, text]) => (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={visibility === id}
                          onClick={() => setVisibility(id)}
                          className={`rounded-xl border p-3 text-left cursor-pointer ${visibility === id ? "border-lime-500 bg-lime-50" : "border-zinc-200 hover:border-zinc-300"}`}
                        >
                          <span className="block text-xs font-bold text-zinc-900">{label}</span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-zinc-500">{text}</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
                  <div className="flex gap-2">
                    <button type="button" onClick={save} disabled={isSaving || name.trim().length < 2} className="flex-1 rounded-full bg-lime-500 px-4 py-2.5 text-sm font-bold text-black hover:bg-lime-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
                      {isSaving ? "Saving..." : "Save theme"}
                    </button>
                    <button type="button" onClick={() => { void discardThemeAction(theme.id); setTheme(null); setFile(undefined); setStep("start"); }} className="rounded-full border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer">
                      Start over
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="flex min-h-96 min-w-0 flex-1 flex-col gap-3 bg-zinc-50 p-4 lg:min-h-0">
              <div role="radiogroup" aria-label="Page" className="flex w-fit rounded-lg bg-zinc-200/60 p-0.5">
                {PAGES.map(({ id, label }) => (
                  <button key={id} type="button" role="radio" aria-checked={page === id} onClick={() => setPage(id)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${page === id ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-900"}`}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="min-h-0 flex-1">
                <ThemePreviewFrame slug={slug} draft={draft} page={page} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
