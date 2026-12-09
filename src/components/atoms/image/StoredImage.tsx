'use client';
import Image, { ImageProps } from 'next/image';
import { useEffect, useState } from 'react';
import axios from 'apis';

export default function StoredImage({ onDownloadError, ...props }: ImageProps & { onDownloadError?: () => void }) {
  const path = typeof props.src === 'string' && /^\/back\/api\/pictures\/content\/\d+$/.test(props.src)
    ? props.src.slice('/back/api'.length) : null;
  const [photo, setPhoto] = useState<{ path: string; url: string }>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    let url: string | undefined;
    axios.get<Blob>(path, { responseType: 'blob', signal: controller.signal }).then(res => {
      if (controller.signal.aborted) return;
      if (res.status !== 200 || !(res.data instanceof Blob)) {
        onDownloadError?.();
        return;
      }
      url = URL.createObjectURL(res.data);
      setPhoto({ path, url });
    }).catch(() => { if (!controller.signal.aborted) onDownloadError?.(); });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [path, onDownloadError]);
  if (!path) return <Image {...props} />;
  return photo?.path === path ? <Image {...props} src={photo.url} unoptimized /> : null;
}
