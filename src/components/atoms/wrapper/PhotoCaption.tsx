'use client';
import {useEffect, useRef, useState, type ReactNode} from 'react';

/** Sample the part of a centered, cover-fitted photo immediately behind the caption. */
export default function PhotoCaption({photo, children, className, blurred = false}: {
  photo?: HTMLImageElement; children: ReactNode; className: string; blurred?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [lightSurface, setLightSurface] = useState(false);
  useEffect(() => {
    const caption = ref.current;
    setLightSurface(false);
    if (!photo || !caption) return;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 12;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    if (!ctx) return;
    function measure() {
      if (!photo || !caption || !ctx || !photo.naturalWidth) return;
      const frame = photo.getBoundingClientRect();
      const box = caption.getBoundingClientRect();
      const scale = Math.max(frame.width / photo.naturalWidth, frame.height / photo.naturalHeight);
      if (!scale || !box.width || !box.height) return;
      const x = (box.left - frame.left + (photo.naturalWidth * scale - frame.width) / 2) / scale;
      const y = (box.top - frame.top + (photo.naturalHeight * scale - frame.height) / 2) / scale;
      try {
        ctx.drawImage(photo, x, y, box.width / scale, box.height / scale, 0, 0, 12, 12);
        const pixels = ctx.getImageData(0, 0, 12, 12).data;
        let brightness = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          brightness += .2126 * pixels[i] + .7152 * pixels[i + 1] + .0722 * pixels[i + 2];
        }
        setLightSurface(brightness / (pixels.length / 4) >= 145);
      } catch {
        // Cross-origin photos can be displayed even when pixel reads are restricted.
        setLightSurface(false);
      }
    }
    const observer = new ResizeObserver(measure);
    observer.observe(photo);
    observer.observe(caption);
    measure();
    return () => observer.disconnect();
  }, [photo]);
  const edge = lightSurface ? 'rgba(255,255,255,.95)' : 'rgba(0,0,0,.9)';
  const surface = blurred ? (lightSurface ? 'bg-white/65 backdrop-blur-sm' : 'bg-black/60 backdrop-blur-sm') : '';
  return <div ref={ref} className={className + ' ' + surface + (lightSurface ? ' text-slate-950' : ' text-white')}
    style={{textShadow: blurred ? undefined : `-1px 0 ${edge}, 1px 0 ${edge}, 0 -1px ${edge}, 0 1px ${edge}`}}>
    {children}
  </div>;
}
