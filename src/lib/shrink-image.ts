/**
 * Shrink large photos in the browser before they're uploaded: at most 2400px on the long side, re-encoded as
 * JPEG (or WebP when the photo has transparency and is a PNG/WebP). Saves the customer's storage and
 * makes their sites load faster. Small images, GIFs (animation) and SVGs are uploaded untouched, and the
 * original is kept whenever shrinking wouldn't make it smaller.
 */
const MAX_SIDE = 2400;
const MIN_BYTES = 400 * 1024;

export async function shrinkImage(file: File): Promise<File> {
  if (typeof document === 'undefined' || !/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < MIN_BYTES) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); if (!ctx) return file;
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    // Keep transparency for PNG/WebP that use it.
    let alpha = false;
    if (file.type !== 'image/jpeg') {
      const px = ctx.getImageData(0, 0, Math.min(w, 64), Math.min(h, 64)).data;
      for (let i = 3; i < px.length; i += 4) if (px[i] < 255) { alpha = true; break; }
    }
    const type = alpha ? 'image/webp' : 'image/jpeg';
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, type, 0.82));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.(png|jpe?g|webp)$/i, '') + (alpha ? '.webp' : '.jpg');
    return new File([blob], name, { type, lastModified: Date.now() });
  } catch {
    return file;
  }
}
