'use client';
import Image, {ImageProps} from 'next/image';
import {createContext, useContext, useEffect, useRef, useState, useSyncExternalStore} from 'react';
import axios from 'apis';

function subscribe(notify: () => void) {
  window.addEventListener('storage', notify);
  return () => window.removeEventListener('storage', notify);
}

const accessToken = () => localStorage.getItem('accessToken');

function download(path: string, token: string | null) {
  const controller = new AbortController();
  let url: string | undefined;
  const result = axios.get<Blob>(path, {responseType:'blob', signal:controller.signal}).then(res => {
    if (controller.signal.aborted || res.status !== 200 || !(res.data instanceof Blob)
        || (res.config.headers.Authorization ?? null) !== accessToken()) {
      throw new Error('사진을 불러올 수 없어요.');
    }
    url = URL.createObjectURL(res.data);
    return url;
  });
  return {result, token, users:0, dispose() {
    controller.abort();
    if (url) URL.revokeObjectURL(url);
  }};
}

type Downloads = Map<string, ReturnType<typeof download>>;
const PhotoContext = createContext<Downloads | null>(null);

// Only mounted views of the same unlocked memory may reuse a download.
export function PhotoScope({children}: {children: React.ReactNode}) {
  const [downloads] = useState<Downloads>(() => new Map());
  return <PhotoContext.Provider value={downloads}>{children}</PhotoContext.Provider>;
}

type Props = ImageProps & {onDownloadError?: () => void};

function PrivateImage({path, onDownloadError, ...props}: Props & {path:string}) {
  const downloads = useContext(PhotoContext);
  const placeholder = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(props.priority || props.loading === 'eager');
  const token = useSyncExternalStore(subscribe, accessToken, () => null);
  const [photo, setPhoto] = useState<{url:string; token:string | null}>();
  useEffect(() => {
    if (visible || !placeholder.current) return;
    if (!window.IntersectionObserver) { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setVisible(true);
    }, {rootMargin:'240px'});
    observer.observe(placeholder.current);
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const current = downloads?.get(path);
    const item = current && current.token === token ? current : download(path, token);
    downloads?.set(path, item);
    item.users++;
    let active = true;
    const forget = () => {
      if (downloads?.get(path) === item) downloads.delete(path);
    };
    item.result.then(url => {
      if (active) setPhoto({url, token});
    }).catch(() => {
      forget();
      if (active) onDownloadError?.();
    });
    return () => {
      active = false;
      if (--item.users === 0) {
        forget();
        item.dispose();
      }
    };
  }, [visible, downloads, path, token, onDownloadError]);

  return photo?.token === token ? <Image {...props} alt={props.alt} src={photo.url} unoptimized /> :
    <span aria-hidden ref={placeholder} className={props.className}
      style={props.fill ? {position:'absolute', inset:0} : {display:'block', aspectRatio:props.width+' / '+props.height}}/>;
}

export default function StoredImage({onDownloadError, ...props}: Props) {
  const path = typeof props.src === 'string' && /^\/back\/api\/pictures\/content\/\d+$/.test(props.src)
    ? props.src.slice('/back/api'.length) : null;
  return path ? <PrivateImage key={path} {...props} path={path} onDownloadError={onDownloadError}/> : <Image {...props} alt={props.alt}/>;
}
