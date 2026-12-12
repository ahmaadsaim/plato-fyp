/** Shrinks a picture so the AI reads it cheaply: at most `longSide` px (1024 by default), as a JPEG. Menu cards use more so small print stays readable. */
export async function shrinkImage(file: File, longSide = 1024): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, longSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}
