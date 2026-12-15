import React from "react";

/** The assistant's face, filling its box: the owner's picture, or Plato's default chef. */
export function AssistantIcon({ icon }: { icon: string }) {
  const src = icon.startsWith("data:image/") ? icon : "/assistant/default.svg";
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className="h-full w-full object-cover" />;
}
