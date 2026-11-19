/**
 * Offer a generated file to the user. Inside the Claude artifact viewer this goes through the
 * `downloads` capability (the viewer confirms); everywhere else it's a normal browser download.
 */
export async function saveFile(filename: string, data: string | Blob, mime: string): Promise<boolean> {
  const c = (window as any).claude;
  if (c?.use) {
    try {
      const dl = await Promise.race([c.use('downloads'), new Promise((r) => setTimeout(() => r(null), 3000))]) as any;
      if (dl) {
        try { await dl.save({ filename, data }); return true; } catch (e: any) { if (e?.code === 'declined') return false; /* fall through to the browser */ }
      }
    } catch { /* not in a viewer */ }
  }
  const url = URL.createObjectURL(typeof data === 'string' ? new Blob([data], { type: mime }) : data);
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
