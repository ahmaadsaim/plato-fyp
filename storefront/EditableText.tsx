"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import type { TextStyle } from "@/lib/theme/editable";

export const TextSection = createContext<{ section: string; styles?: Record<string, TextStyle> }>({ section: "" });

/** Provided only by the theme editor's preview: the text being typed into right now. */
export const InlineEdit = createContext<{
  field: string | null;
  onInput: (field: string, text: string) => void;
  onDone: () => void;
} | null>(null);

function css(style: TextStyle | undefined): React.CSSProperties | undefined {
  return (
    style && {
      color: style.color,
      fontSize: style.size ? `${style.size}%` : undefined,
      fontWeight: style.bold === undefined ? undefined : style.bold ? 800 : 400,
      fontStyle: style.italic ? "italic" : undefined,
      textTransform: style.uppercase ? "uppercase" : undefined,
    }
  );
}

/** A piece of website text with the owner's styling, findable by the theme editor. */
export function EditableText({ field, children }: { field: string; children: React.ReactNode }) {
  const { section, styles } = useContext(TextSection);
  const editing = useContext(InlineEdit);
  const key = `${section}.${field}`;

  if (editing?.field === key) {
    return (
      <TypingText key="typing" name={key} style={css(styles?.[field])}>
        {children}
      </TypingText>
    );
  }
  return (
    <span key="shown" data-edit={key} style={css(styles?.[field])}>
      {children}
    </span>
  );
}

function TypingText({ name, style, children }: { name: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const editing = useContext(InlineEdit)!;
  // Held at its starting value: redrawing the words while they are typed would move the cursor.
  const [initial] = useState(children);
  const span = useRef<HTMLSpanElement>(null);

  // Everything starts selected, so typing replaces it; a second click places the cursor.
  useEffect(() => {
    span.current?.focus();
    if (span.current) window.getSelection()?.selectAllChildren(span.current);
  }, []);

  return (
    <span
      ref={span}
      data-edit={name}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      style={style}
      onInput={(e) => editing.onInput(name, e.currentTarget.textContent ?? "")}
      onBlur={editing.onDone}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === "Escape") {
          e.preventDefault();
          e.currentTarget.blur();
        } else if (e.key === " ") {
          // Inside a button the space bar would press it instead of typing.
          e.preventDefault();
          document.execCommand("insertText", false, " ");
        }
      }}
    >
      {initial}
    </span>
  );
}

/** Marks a picture so the theme editor's preview can offer to change it. Does nothing on the live site. */
export function useImageEdit(field?: string): Record<string, string> {
  const { section } = useContext(TextSection);
  const editing = useContext(InlineEdit);
  return field && editing ? { "data-edit-image": `${section}.${field}` } : {};
}
