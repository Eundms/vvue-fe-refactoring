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
  let next = 0;
  let done = 0;
  let failed = false;
  progress(done, pending.length);
  async function worker() {
    while (!failed && next < pending.length) {
      const file = pending[next++];
      try {
        cache.set(file, await upload(await prepareMemoryPhoto(file)));
        progress(++done, pending.length);
      } catch {
        failed = true;
      }
    }
  }
  await Promise.all([worker(), worker()]);
  if (failed) throw new Error('photo upload failed');
  return (photo: File | {id:number}) => photo instanceof File ? cache.get(photo)! : photo.id;
}
