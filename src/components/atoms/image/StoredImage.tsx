'use client';
import Image, { ImageProps } from 'next/image';
import { useEffect, useState } from 'react';
import axios from 'apis';

export default function StoredImage(props: ImageProps) {
  const path = typeof props.src === 'string' && /^\/back\/api\/pictures\/content\/\d+$/.test(props.src)
    ? props.src.slice('/back/api'.length) : null;
  const [photo, setPhoto] = useState<{ path: string; url: string }>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    let url: string | undefined;
    axios.get<Blob>(path, { responseType: 'blob', signal: controller.signal }).then(res => {
      if (controller.signal.aborted || res.status !== 200 || !(res.data instanceof Blob)) return;
      url = URL.createObjectURL(res.data);
      setPhoto({ path, url });
    }).catch(() => {});
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [path]);
  if (!path) return <Image {...props} />;
  return photo?.path === path ? <Image {...props} src={photo.url} unoptimized /> : null;
}
