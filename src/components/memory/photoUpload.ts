// JPEGs are the common camera format. Keep other formats intact, including animated images.
export async function prepareMemoryPhoto(file: File): Promise<File> {
  if (file.type !== 'image/jpeg' || file.size <= 256 * 1024) return file;
  const url = URL.createObjectURL(file);
  const image = new Image();
  const canvas = document.createElement('canvas');
  try {
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 2048 / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.84));
    return blob && blob.size > 0 && blob.size < file.size
      ? new File([blob], file.name, {type: blob.type, lastModified: file.lastModified})
      : file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 0;
  }
}

export async function uploadMemoryPhotos(
  photos: (File | {id:number})[], cache: WeakMap<File, number>,
  upload: (file: File) => Promise<number>, progress: (done:number, total:number) => void,
) {
  const pending = [...new Set(photos.filter((photo): photo is File => photo instanceof File && !cache.has(photo)))];
  progress(0, pending.length);
  // The server accepts one conversion at a time. Prepare the next file during transmission.
  let prepared = pending.length ? prepareMemoryPhoto(pending[0]) : undefined;
  for (const [index, file] of pending.entries()) {
    const body = await prepared!;
    const next = pending[index + 1];
    prepared = next && prepareMemoryPhoto(next);
    cache.set(file, await upload(body));
    progress(index + 1, pending.length);
  }
  return (photo: File | {id:number}) => photo instanceof File ? cache.get(photo)! : photo.id;
}

// Only four averaged colors cross the privacy boundary for a locked cover.
export async function previewPalette(photo?: File | {id:number}) {
  if (!(photo instanceof File)) return;
  const url = URL.createObjectURL(photo);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(image,0,0,2,2);
    return Array.from(ctx.getImageData(0,0,2,2).data)
      .filter((_,i)=>i%4!==3).map(value=>value.toString(16).padStart(2,'0')).join('');
  } catch { return; } finally { URL.revokeObjectURL(url); }
}
