"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowLeft, Check, ExternalLink, Globe, Lock, Monitor, Search, Smartphone } from "lucide-react";
import type { Tenant } from "@/lib/tenant";
import {
  getTenantCustomizationAction,
  previewStorefrontAction,
  saveTenantCustomizationAction,
} from "@/app/actions/tenant";
import { getThemeLibraryAction, setThemeVisibilityAction } from "@/app/actions/themes";
import type { StorefrontData, ThemeSummary } from "@/lib/theme/types";
import { themePalette, type FontStyle } from "@/lib/theme/palette";
import type { ThemeDraft } from "@/lib/store-config";
import { cleanContent, type StoreContent, type TextStyle } from "@/lib/theme/editable";
import { describeText, TextEditorPanel } from "./TextEditorPanel";
import { ImagePicker } from "./ImageLibrary";
import { EDITABLE_IMAGES } from "@/lib/theme/editable";
import { pickableThemes } from "./ThemePicker";
import { ThemeThumbnail } from "./ThemeThumbnail";

type ColorKey = Exclude<keyof ThemeDraft, "content">;

const COLORS: { key: ColorKey; label: string }[] = [
  { key: "primaryColor", label: "Brand" },
  { key: "buttonColor", label: "Buttons" },
  { key: "buttonTextColor", label: "Button text" },
  { key: "backgroundColor", label: "Page background" },
  { key: "cardColor", label: "Cards" },
  { key: "textColor", label: "Text" },
];

/** "sans" saves no font of its own, so the theme's font applies. */
const FONTS: { id: FontStyle; label: string; family: string }[] = [
  { id: "sans", label: "Theme default", family: "var(--font-geist-sans), sans-serif" },
  { id: "serif", label: "Serif", family: "Georgia, 'Playfair Display', serif" },
  { id: "display", label: "Display", family: "'Outfit', 'Montserrat', sans-serif" },
  { id: "geometric", label: "Geometric", family: "'Plus Jakarta Sans', system-ui, sans-serif" },
];

const DEVICES = [
  { id: "desktop", label: "Desktop", width: 1280, Icon: Monitor },
  { id: "mobile", label: "Phone", width: 390, Icon: Smartphone },
] as const;

type Device = (typeof DEVICES)[number]["id"];

/** The pages of a theme, each shown in the preview with sample content. */
const PAGES = [
  { id: "home", label: "Home" },
  { id: "product", label: "Dish" },
  { id: "checkout", label: "Checkout" },
] as const;

type PreviewPage = (typeof PAGES)[number]["id"];

/** The editable settings a theme starts with. */
export function draftFromTheme(theme: ThemeSummary, content: StoreContent): ThemeDraft {
  const palette = themePalette(theme.tokens);
  return {
    themeId: theme.id,
    content,
    primaryColor: palette.primary,
    secondaryColor: palette.secondary,
    buttonColor: palette.button,
    buttonTextColor: palette.buttonText,
    cardColor: palette.card,
    backgroundColor: palette.background,
    textColor: palette.text,
    fontStyle: palette.fontStyle,
  };
}

interface RestaurantThemeCustomizationViewProps {
  tenant: Tenant;
  themes: ThemeSummary[];
  platformDomain: string;
  platformProtocol: string;
  /** A theme to try straight away, such as one the owner has just made. */
  tryThemeId?: string | null;
  onBack: () => void;
}

export function RestaurantThemeCustomizationView({
  tenant,
  themes,
  platformDomain,
  platformProtocol,
  tryThemeId,
  onBack,
}: RestaurantThemeCustomizationViewProps) {
  // `saved` is what the website shows now, `draft` what the owner is trying out.
  const [saved, setSaved] = useState<ThemeDraft | null>(null);
  const [draft, setDraft] = useState<ThemeDraft | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [previewPage, setPreviewPage] = useState<PreviewPage>("home");
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [isSaving, startSaving] = useTransition();

  // Themes taken from "Explore themes" in this visit, and visibility changes made to the owner's own.
  const [taken, setTaken] = useState<ThemeSummary[]>([]);
  const [visibilityOf, setVisibilityOf] = useState<Record<string, "public" | "private">>({});
  const [exploring, setExploring] = useState(false);
  const myThemes = useMemo(
    () =>
      [...pickableThemes(themes), ...taken.filter((t) => !themes.some((m) => m.id === t.id))].map((t) =>
        visibilityOf[t.id] ? { ...t, visibility: visibilityOf[t.id] } : t
      ),
    [themes, taken, visibilityOf]
  );

  const isDirty = !!draft && !!saved && JSON.stringify(draft) !== JSON.stringify(saved);

  useEffect(() => {
    let cancelled = false;
    getTenantCustomizationAction(tenant.slug).then((res) => {
      if (cancelled) return;
      const data = res.success ? res.data : null;
      const theme = themes.find((t) => t.id === (data?.themeId ?? tenant.theme_id)) ?? themes[0];
      if (!theme) return setError("No themes are available.");
      if (!data) return setError("Your theme settings could not be loaded. Refresh the page.");

      const next = draftFromTheme(theme, cleanContent(data.layoutOverride?.home));
      for (const { key } of COLORS) {
        const value = data[key as keyof typeof data];
        if (typeof value === "string") Object.assign(next, { [key]: value });
      }
      if (data.secondaryColor) next.secondaryColor = data.secondaryColor;
      if (data.tokensOverride?.typography && data.fontStyle) next.fontStyle = data.fontStyle as FontStyle;
      setSaved(next);
      const tryTheme = tryThemeId && tryThemeId !== next.themeId ? themes.find((t) => t.id === tryThemeId) : undefined;
      setDraft(tryTheme ? draftFromTheme(tryTheme, next.content) : next);
    });
    return () => {
      cancelled = true;
    };
  }, [tenant.slug, tenant.theme_id, themes, tryThemeId]);

  // The text clicked in the preview, and what it currently reads there
  const [selected, setSelected] = useState<{ key: string; shown: string } | null>(null);
  const selectedName = selected && describeText(selected.key);

  // The preview frame: `preview` is the last rendering of unsaved changes (null = the live site).
  const frame = useRef<HTMLIFrameElement>(null);
  const preview = useRef<StorefrontData | null>(null);
  const sendPreview = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: "plato:preview", data: preview.current }, window.location.origin);
  }, []);

  const selectedKey = selected?.key ?? null;
  const sendSelected = useCallback((field: string | null) => {
    frame.current?.contentWindow?.postMessage({ type: "plato:selected", field }, window.location.origin);
  }, []);

  const change = useCallback((patch: Partial<ThemeDraft>) => {
    setError(null);
    setJustSaved(false);
    setDraft((current) => current && { ...current, ...patch });
  }, []);

  /** Updates one section's text overrides, dropping what ends up empty so "Unsaved changes" stays honest. */
  const editSection = useCallback((key: string, update: (section: StoreContent[string], field: string) => void) => {
    const [name, field] = key.split(".");
    setError(null);
    setJustSaved(false);
    setDraft((current) => {
      if (!current) return current;
      const section = { ...current.content[name], textStyles: { ...current.content[name]?.textStyles } };
      update(section, field);
      const content = { ...current.content, [name]: section };
      if (!Object.keys(section.textStyles ?? {}).length) delete (section as StoreContent[string]).textStyles;
      if (!Object.keys(section).length) delete content[name];
      return { ...current, content };
    });
  }, []);

  // The picture being changed ("hero.image"), chosen by clicking it in the preview.
  const [pictureKey, setPictureKey] = useState<string | null>(null);
  const setPicture = useCallback(
    (key: string, address: string | null) => {
      editSection(key, (section, field) => {
        if (address) section[field] = address;
        else delete section[field];
      });
      setPictureKey(null);
    },
    [editSection]
  );

  const setText = useCallback(
    (key: string, text: string) => {
      setSelected((current) => current && { ...current, shown: text });
      editSection(key, (section, field) => {
        section[field] = text;
      });
    },
    [editSection]
  );

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const { type, field, text } = event.data ?? {};
      if (type === "plato:preview-ready") {
        sendPreview();
        sendSelected(selectedKey);
      }
      if (type === "plato:image" && typeof field === "string") {
        const [section, name] = field.split(".");
        if ((EDITABLE_IMAGES as Record<string, Record<string, string>>)[section]?.[name]) setPictureKey(field);
      }
      if (type === "plato:select" && describeText(field)) setSelected({ key: field, shown: text ?? "" });
      if (type === "plato:text") {
        setSelected((current) => (current?.key === field ? { key: field, shown: text ?? "" } : current));
      }
      if (type === "plato:input" && describeText(field)) setText(field, text ?? "");
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [sendPreview, sendSelected, selectedKey, setText]);

  const hasChanged = useRef(false);
  useEffect(() => {
    if (!draft) return;
    // Until something is changed, the frame already shows the website as it is.
    if (!hasChanged.current && !isDirty) return;
    hasChanged.current = true;

    let cancelled = false;
    // Waits for a pause, so dragging in the colour picker does not send a request per step.
    const timer = setTimeout(async () => {
      const result = await previewStorefrontAction(tenant.slug, draft);
      if (cancelled) return;
      if (!result.success) return setError(result.error);
      preview.current = result.data;
      sendPreview();
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [draft, isDirty, tenant.slug, sendPreview]);

  // The website is laid out at the device's width, then scaled to fit the space.
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const pageWidth = DEVICES.find((d) => d.id === device)!.width;
  const scale = size.width ? Math.min(1, size.width / pageWidth) : 0;

  const save = () => {
    if (!draft) return;
    setError(null);
    startSaving(async () => {
      const result = await saveTenantCustomizationAction(tenant.slug, { ...draft, theme: draft.themeId });
      if (!result.success) return setError(result.error ?? "Failed to save the theme.");
      setSaved(draft);
      setJustSaved(true);
    });
  };

  const back = () => {
    if (!isDirty || window.confirm("Leave without saving your changes?")) onBack();
  };

  const secondaryButton =
    "rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer transition-colors";

  return (
    <div className="flex w-full flex-col lg:h-[calc(100dvh-4rem)]">
      {/* Top bar: back, device switch, save */}
      <div className="flex flex-wrap items-center gap-3 border-b border-zinc-200 bg-white px-4 pt-5 pb-3 sm:px-6">
        <button type="button" data-texture-disabled onClick={back} className={`${secondaryButton} flex items-center gap-1.5`}>
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <div className="mr-auto min-w-0">
          <h2 className="text-sm font-bold text-zinc-900">Theme &amp; Design</h2>
          <p className="truncate text-[11px] text-zinc-500">{tenant.name}</p>
        </div>

        <div role="radiogroup" aria-label="Page" className="flex rounded-lg bg-zinc-100 p-0.5">
          {PAGES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              data-texture-disabled
              role="radio"
              aria-checked={previewPage === id}
              onClick={() => {
                setSelected(null);
                setPreviewPage(id);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                previewPage === id ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div role="radiogroup" aria-label="Preview size" className="flex rounded-lg bg-zinc-100 p-0.5">
          {DEVICES.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              data-texture-disabled
              role="radio"
              aria-checked={device === id}
              onClick={() => setDevice(id)}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                device === id ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        <span aria-live="polite" className="text-[11px] font-medium text-zinc-500">
          {isDirty ? "Unsaved changes" : justSaved ? "Saved to your website" : ""}
        </span>
        {isDirty && (
          <button type="button" data-texture-disabled onClick={() => change(saved!)} className={secondaryButton}>
            Discard
          </button>
        )}
        <a
          href={`${platformProtocol}://${tenant.slug}.${platformDomain}`}
          target="_blank"
          rel="noreferrer"
          className={`${secondaryButton} flex items-center gap-1.5`}
        >
          View store
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <button
          type="button"
          onClick={save}
          disabled={!isDirty || isSaving}
          className="flex items-center gap-1.5 rounded-lg bg-lime-500 px-4 py-1.5 text-xs font-bold text-black hover:bg-lime-400 cursor-pointer disabled:cursor-default disabled:opacity-40"
        >
          {justSaved && !isDirty && <Check className="h-3.5 w-3.5" />}
          {isSaving ? "Saving..." : "Save"}
        </button>
      </div>

      {error && (
        <div role="alert" className="border-b border-red-200 bg-red-50 px-6 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Settings */}
        <aside className="order-2 w-full shrink-0 space-y-7 overflow-y-auto border-zinc-200 bg-white p-5 lg:order-1 lg:w-80 lg:border-r">
          {!draft ? (
            <p className="text-xs text-zinc-500">{error ? "" : "Loading your theme..."}</p>
          ) : exploring ? (
            <ExploreThemes
              ownedIds={myThemes.map((t) => t.id)}
              onBack={() => setExploring(false)}
              onUse={(theme) => {
                setTaken((current) => (current.some((t) => t.id === theme.id) ? current : [...current, theme]));
                change(draftFromTheme(theme, draft.content));
                setExploring(false);
              }}
            />
          ) : selected && selectedName ? (
            <TextEditorPanel
              key={selected.key}
              name={selectedName}
              value={
                (draft.content[selectedName.section]?.[selectedName.field] as string | undefined) ?? selected.shown
              }
              style={draft.content[selectedName.section]?.textStyles?.[selectedName.field] ?? {}}
              onText={(text) => setText(selected.key, text)}
              onStyle={(patch: Partial<TextStyle>) =>
                editSection(selected.key, (section, field) => {
                  const style = { ...section.textStyles?.[field], ...patch };
                  if (style.size === 100) delete style.size;
                  for (const name of Object.keys(style) as (keyof TextStyle)[]) {
                    if (style[name] === undefined || style[name] === false) delete style[name];
                  }
                  section.textStyles = { ...section.textStyles, [field]: style };
                  if (!Object.keys(style).length) delete section.textStyles[field];
                })
              }
              onReset={() =>
                editSection(selected.key, (section, field) => {
                  delete section[field];
                  delete section.textStyles?.[field];
                })
              }
              onClose={() => {
                setSelected(null);
                sendSelected(null);
              }}
            />
          ) : (
            <>
              <p className="rounded-xl bg-blue-50 px-3 py-2.5 text-[11px] leading-relaxed text-blue-900">
                Point at any text on the website and click it to change its words and style.
              </p>

              <section>
                <h3 className="text-xs font-bold text-zinc-900">Your themes</h3>
                <p className="mb-3 text-[11px] text-zinc-500">Each one lays out your website differently.</p>
                <div role="radiogroup" aria-label="Themes" className="grid grid-cols-2 gap-3">
                  {myThemes.map((theme) => {
                    const selected = theme.id === draft.themeId;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        data-texture-disabled
                        role="radio"
                        aria-checked={selected}
                        title={theme.description}
                        onClick={() => change(draftFromTheme(theme, draft.content))}
                        className="group text-left cursor-pointer"
                      >
                        <span
                          className={`relative block overflow-hidden rounded-xl border transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:shadow-md ${
                            selected ? "border-lime-500 ring-2 ring-lime-500/30" : "border-zinc-200"
                          }`}
                        >
                          <ThemeThumbnail theme={theme} />
                          {theme.origin === "ai" && (
                            <span className="absolute left-1 top-1 flex items-center gap-0.5 rounded-full bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                              {theme.visibility === "private" ? <Lock className="h-2.5 w-2.5" /> : <Globe className="h-2.5 w-2.5" />}
                              {theme.visibility === "private" ? "Private" : "Public"}
                            </span>
                          )}
                        </span>
                        <span className="mt-1.5 flex h-4 items-center justify-between gap-1">
                          <span className="truncate text-[11px] font-semibold text-zinc-800">{theme.name}</span>
                          <Check className={`h-3 w-3 shrink-0 text-lime-600 transition-[opacity,transform] duration-300 ${selected ? "scale-100 opacity-100" : "scale-50 opacity-0"}`} />
                        </span>
                        <span className="block truncate text-[10px] text-zinc-400">
                          by {theme.mine ? "you" : theme.creatorName ?? "Plato"}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {(() => {
                  const current = myThemes.find((t) => t.id === draft.themeId);
                  if (!current?.mine) return null;
                  const next = current.visibility === "private" ? "public" : "private";
                  return (
                    <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2">
                      <span className="text-[11px] text-zinc-600">
                        {current.visibility === "private" ? "Only you can use this theme" : "Everyone can find this theme"}
                      </span>
                      <button
                        type="button"
                        className="text-[11px] font-semibold text-zinc-900 underline underline-offset-2 cursor-pointer"
                        onClick={async () => {
                          const result = await setThemeVisibilityAction(current.id, next);
                          if (!result.success) return setError(result.error);
                          setVisibilityOf((v) => ({ ...v, [current.id]: next }));
                        }}
                      >
                        Make {next}
                      </button>
                    </div>
                  );
                })()}

                <button
                  type="button"
                  data-texture-disabled
                  onClick={() => setExploring(true)}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5 text-lime-600" strokeWidth={2} />
                  Explore themes
                </button>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-bold text-zinc-900">Colours</h3>
                <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200">
                  {COLORS.map(({ key, label }) => (
                    <label key={key} className="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
                      <span className="text-xs text-zinc-700">{label}</span>
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-[11px] uppercase text-zinc-400">{draft[key]}</span>
                        <input
                          type="color"
                          value={draft[key]}
                          onChange={(e) => change({ [key]: e.target.value })}
                          className="h-7 w-7 cursor-pointer rounded-full border-0 bg-transparent p-0 [&::-moz-color-swatch]:rounded-full [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-black/10 [&::-webkit-color-swatch-wrapper]:p-0"
                        />
                      </span>
                    </label>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-bold text-zinc-900">Font</h3>
                <div role="radiogroup" aria-label="Font" className="grid grid-cols-2 gap-2">
                  {FONTS.map((font) => (
                    <button
                      key={font.id}
                      type="button"
                      data-texture-disabled
                      role="radio"
                      aria-checked={draft.fontStyle === font.id}
                      onClick={() => change({ fontStyle: font.id })}
                      className={`rounded-xl border p-3 text-left cursor-pointer transition-colors ${
                        draft.fontStyle === font.id ? "border-lime-500 bg-lime-50" : "border-zinc-200 hover:border-zinc-300"
                      }`}
                    >
                      <span className="block text-xl leading-none text-zinc-900" style={{ fontFamily: font.family }}>
                        Aa
                      </span>
                      <span className="mt-1.5 block text-[11px] text-zinc-600">{font.label}</span>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
        </aside>

        {/* Live preview of the real website */}
        <div className="order-1 flex h-[70vh] min-w-0 shrink-0 flex-col p-3 sm:p-5 lg:order-2 lg:h-auto lg:flex-1 lg:shrink">
          <div ref={stage} className="relative min-h-0 flex-1">
            <div
              className="absolute inset-y-0 left-1/2 -translate-x-1/2 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl"
              style={{ width: pageWidth * scale }}
            >
              <iframe
                ref={frame}
                src={`/preview/${tenant.slug}?page=${previewPage}`}
                title={`Preview of ${tenant.name}`}
                className="origin-top-left border-0"
                style={{
                  width: pageWidth,
                  height: scale ? size.height / scale : 0,
                  transform: `scale(${scale})`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
      {pictureKey && (
        <ImagePicker
          slug={tenant.slug}
          onSelect={(image) => setPicture(pictureKey, image.url)}
          onReset={draft?.content[pictureKey.split(".")[0]]?.[pictureKey.split(".")[1]] ? () => setPicture(pictureKey, null) : undefined}
          onClose={() => setPictureKey(null)}
        />
      )}
    </div>
  );
}

/** Every public theme made by anyone, to search and take. */
function ExploreThemes({
  ownedIds,
  onBack,
  onUse,
}: {
  ownedIds: string[];
  onBack: () => void;
  onUse: (theme: ThemeSummary) => void;
}) {
  const [search, setSearch] = useState("");
  const [themes, setThemes] = useState<ThemeSummary[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      const result = await getThemeLibraryAction(search);
      if (cancelled) return;
      if (!result.success) return setFailed(result.error);
      setFailed(null);
      setThemes(result.themes);
    }, search ? 250 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search]);

  return (
    <div className="space-y-4">
      <button type="button" data-texture-disabled onClick={onBack} className="flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-900 cursor-pointer">
        <ArrowLeft className="h-3.5 w-3.5" />
        Your themes
      </button>
      <div>
        <h3 className="text-xs font-bold text-zinc-900">Explore themes</h3>
        <p className="text-[11px] text-zinc-500">Themes shared by other store owners. Take one and it joins your list.</p>
      </div>
      <label className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 focus-within:border-lime-500">
        <Search className="h-3.5 w-3.5 text-zinc-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, creator or style"
          aria-label="Search themes"
          className="w-full bg-transparent text-xs focus:outline-none"
        />
      </label>
      {failed && <p role="alert" className="text-xs text-red-600">{failed}</p>}
      {!themes ? (
        <p className="text-xs text-zinc-500">Loading themes...</p>
      ) : themes.length === 0 ? (
        <p className="rounded-xl bg-zinc-50 px-3 py-6 text-center text-xs text-zinc-500">
          {search ? "No themes match that search." : "No shared themes yet. Be the first: make one from Home."}
        </p>
      ) : (
        <ul className="space-y-3">
          {themes.map((theme) => {
            const owned = ownedIds.includes(theme.id);
            return (
              <li key={theme.id} className="overflow-hidden rounded-xl border border-zinc-200">
                <ThemeThumbnail theme={theme} />
                <div className="space-y-1 p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-xs font-bold text-zinc-900">{theme.name}</span>
                    <span className="shrink-0 text-[10px] text-zinc-400">{theme.uses ?? 0} {theme.uses === 1 ? "store" : "stores"}</span>
                  </div>
                  <p className="text-[11px] text-zinc-500">by {theme.mine ? "you" : theme.creatorName}{theme.bestFor ? ` · best for ${theme.bestFor}` : ""}</p>
                  {theme.description && <p className="text-[11px] leading-snug text-zinc-600">{theme.description}</p>}
                  <button
                    type="button"
                    data-texture-disabled
                    onClick={() => onUse(theme)}
                    className="mt-1 w-full rounded-lg bg-zinc-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-zinc-700 cursor-pointer"
                  >
                    {owned ? "Try it" : "Use this theme"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
