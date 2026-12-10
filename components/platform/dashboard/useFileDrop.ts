"use client";

import { useState, type DragEvent } from "react";

/**
 * Lets a box take a file dropped on it. Spread `handlers` on the box; `isDragging` is true while a file is over it.
 * `accept` filters by type, e.g. (file) => file.type.startsWith("image/").
 */
export function useFileDrop(onFile: (file: File) => void, accept: (file: File) => boolean = () => true, disabled = false) {
  const [isDragging, setDragging] = useState(false);
  const hasFiles = (event: DragEvent) => [...event.dataTransfer.types].includes("Files");

  const handlers = {
    onDragEnter: (event: DragEvent) => {
      if (disabled || !hasFiles(event)) return;
      event.preventDefault();
      setDragging(true);
    },
    onDragOver: (event: DragEvent) => {
      if (disabled || !hasFiles(event)) return;
      // Without this the browser would refuse the drop and open the picture instead.
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      setDragging(true);
    },
    onDragLeave: (event: DragEvent) => {
      // Moving over a child element also fires this; only count leaving the box itself.
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop: (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setDragging(false);
      if (disabled) return;
      const file = [...event.dataTransfer.files].find(accept);
      if (file) onFile(file);
    },
  };

  return { isDragging, handlers };
}
