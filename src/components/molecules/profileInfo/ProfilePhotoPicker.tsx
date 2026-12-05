'use client';

import {
  forwardRef, useEffect, useId, useImperativeHandle, useRef, useState,
  type KeyboardEvent, type PointerEvent, type ReactNode,
} from 'react';
import {IoImages} from 'react-icons/io5';
import styles from './profilePhotoPicker.module.css';

const SIZE = 512;
const CENTER = {x: 0, y: 0, zoom: 1};
type Crop = typeof CENTER;
export type PhotoStatus = 'empty' | 'loading' | 'ready' | 'error';
export type ProfilePhotoPickerHandle = {exportPhoto: () => Promise<File | undefined>};

function getBounds(image: HTMLImageElement, crop: Crop) {
  const scale = SIZE / Math.min(image.naturalWidth, image.naturalHeight) * crop.zoom;
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  return {width, height, maxX: (width - SIZE) / 2, maxY: (height - SIZE) / 2};
}

function boundCrop(image: HTMLImageElement, crop: Crop): Crop {
  const {maxX, maxY} = getBounds(image, crop);
  return {...crop, x: Math.max(-maxX, Math.min(maxX, crop.x)), y: Math.max(-maxY, Math.min(maxY, crop.y))};
}

function drawPhoto(canvas: HTMLCanvasElement, image: HTMLImageElement, crop: Crop) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  const {width, height, maxX, maxY} = getBounds(image, crop);
  context.fillStyle = '#fff';
  context.fillRect(0, 0, SIZE, SIZE);
  context.drawImage(image, crop.x - maxX, crop.y - maxY, width, height);
}

const ProfilePhotoPicker = forwardRef<ProfilePhotoPickerHandle, {
  currentPhoto?: ReactNode;
  disabled?: boolean;
  onStatusChange: (status: PhotoStatus) => void;
}>(({currentPhoto, disabled, onStatusChange}, ref) => {
  const inputId = useId();
  const instructionsId = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{id: number; x: number; y: number}>();
  const [file, setFile] = useState<File>();
  const [image, setImage] = useState<HTMLImageElement>();
  const [crop, setCrop] = useState(CENTER);
  const [status, setStatus] = useState<PhotoStatus>('empty');

  function selectPhoto(selected: File) {
    drag.current = undefined;
    setImage(undefined);
    setCrop(CENTER);
    setStatus('loading');
    onStatusChange('loading');
    setFile(selected);
  }

  function clearPhoto() {
    drag.current = undefined;
    setFile(undefined);
    setImage(undefined);
    setCrop(CENTER);
    setStatus('empty');
    onStatusChange('empty');
  }

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const photo = new window.Image();
    let active = true;
    photo.src = url;
    void photo.decode().then(() => {
      if (!active) return;
      setImage(photo);
      setStatus('ready');
      onStatusChange('ready');
    }).catch(() => {
      if (!active) return;
      setStatus('error');
      onStatusChange('error');
    });
    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [file, onStatusChange]);

  useEffect(() => {
    if (image && canvas.current) drawPhoto(canvas.current, image, crop);
  }, [image, crop]);

  useImperativeHandle(ref, () => ({
    async exportPhoto() {
      if (status === 'empty') return;
      if (!image || !canvas.current) throw new Error('Photo unavailable');
      const preview = canvas.current;
      drawPhoto(preview, image, crop);
      const blob = await new Promise<Blob>((resolve, reject) => {
        preview.toBlob(result => result ? resolve(result) : reject(new Error('Photo export failed')), 'image/jpeg', 0.92);
      });
      return new File([blob], 'profile-photo.jpg', {type: blob.type});
    },
  }), [image, crop, status]);

  function move(x: number, y: number) {
    if (!image || disabled) return;
    setCrop(previous => boundCrop(image, {...previous, x: previous.x + x, y: previous.y + y}));
  }

  function startDrag(event: PointerEvent<HTMLCanvasElement>) {
    if (disabled || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
  }

  function dragPhoto(event: PointerEvent<HTMLCanvasElement>) {
    const last = drag.current;
    if (!last || last.id !== event.pointerId) return;
    const scale = SIZE / event.currentTarget.getBoundingClientRect().width;
    move((event.clientX - last.x) * scale, (event.clientY - last.y) * scale);
    drag.current = {id: last.id, x: event.clientX, y: event.clientY};
  }

  function moveWithKeys(event: KeyboardEvent<HTMLCanvasElement>) {
    const step = event.shiftKey ? 40 : 12;
    const moves = {ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step]};
    if (!Object.prototype.hasOwnProperty.call(moves, event.key) || disabled) return;
    event.preventDefault();
    const [x, y] = moves[event.key as keyof typeof moves];
    move(x, y);
  }

  return <div className="flex w-full max-w-sm flex-col items-center gap-4" style={{fontFamily: 'Pretendard, sans-serif'}}>
    <div className="aspect-square w-full max-w-[224px] overflow-hidden rounded-full border border-navy-100 bg-navy-50">
      {image ? <canvas ref={canvas} width={SIZE} height={SIZE} tabIndex={disabled ? -1 : 0}
        aria-label="원형 프로필 사진 미리보기" aria-describedby={instructionsId}
        className="h-full w-full touch-none cursor-grab rounded-full active:cursor-grabbing focus-visible:outline focus-visible:-outline-offset-4 focus-visible:outline-navy-600"
        onPointerDown={startDrag} onPointerMove={dragPhoto}
        onLostPointerCapture={() => { drag.current = undefined; }} onKeyDown={moveWithKeys} />
      : currentPhoto ?? <div className="grid h-full place-items-center text-3xl text-navy-400">
        <IoImages aria-hidden="true" />
      </div>}
    </div>
    {image && (
      <div className="w-full space-y-3">
        <p id={instructionsId} className="text-center text-sm leading-5 text-gray-600">
          사진을 끌어서 원 안의 위치를 맞춰 주세요.
          <span className="sr-only">키보드 방향키로도 이동할 수 있어요.</span>
        </p>
        <label className="flex min-h-[44px] items-center gap-4 rounded-lg bg-[#E5F0FF] px-4 text-sm font-semibold text-navy-900">
          확대
          <input type="range" min={1} max={3} step={0.01} value={crop.zoom} disabled={disabled}
            className={styles.zoom}
            onChange={event => {
              const zoom = Number(event.target.value);
              setCrop(previous => boundCrop(image, {
                zoom, x: previous.x * zoom / previous.zoom, y: previous.y * zoom / previous.zoom,
              }));
            }} />
        </label>
      </div>
    )}
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      <div>
        <input type="file" accept="image/*" id={inputId} disabled={disabled}
          className="peer sr-only" aria-label="사진 선택"
          onChange={event => {
            const selected = event.target.files?.[0];
            event.target.value = '';
            if (selected) selectPhoto(selected);
          }} />
        <label htmlFor={inputId} className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#E5F0FF] px-4 text-sm font-semibold text-navy-700 peer-focus-visible:ring-2 peer-focus-visible:ring-navy-400 peer-disabled:opacity-50">
          <IoImages size={18} aria-hidden="true" />
          {image ? '다른 사진 선택' : '사진 선택'}
        </label>
      </div>
      {file && <button type="button" disabled={disabled} onClick={clearPhoto}
        className="min-h-[44px] rounded-lg px-2 text-sm font-medium text-gray-600 hover:text-navy-700 disabled:opacity-50">
        사진 선택 취소
      </button>}
    </div>
    {status === 'loading' && <p className="text-sm text-gray-600" role="status">사진을 불러오는 중이에요.</p>}
    {status === 'error' && <p className="text-sm text-red-700" role="alert">사진을 열 수 없어요. 다른 사진을 선택해 주세요.</p>}
  </div>;
});
ProfilePhotoPicker.displayName = 'ProfilePhotoPicker';

export default ProfilePhotoPicker;
