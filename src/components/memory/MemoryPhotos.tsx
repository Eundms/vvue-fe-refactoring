import {useEffect, useId, useState} from 'react';
import {IoImagesOutline} from 'react-icons/io5';
import RemoveButton from '@components/atoms/iconButtons/RemoveButton';
import ImageView from '@components/atoms/image/ImageView';
import {PictureProps} from 'apis/memoryApi';

export type DraftPhoto = PictureProps | File;

function Preview({photo, label}: {photo: DraftPhoto; label: string}) {
  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!(photo instanceof File)) return;
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  const url = photo instanceof File ? preview : photo.url;
  return url ? <ImageView src={url} alt={label}/> : null;
}

export default function MemoryPhotos({label, photos, limit, onChange, optional}: {
  label: string; optional?: boolean; photos: DraftPhoto[]; limit: number; onChange: (photos: DraftPhoto[]) => void;
}) {
  const id = useId();
  return <fieldset className="w-full rounded-lg bg-white p-3">
    <legend className="sr-only">{label}</legend>
    <span className="text-sm font-semibold">{label}{optional && ' (선택)'}</span>
    <div className="mt-2 flex flex-wrap gap-2">
      {photos.map((photo, index) => <div key={photo instanceof File ? photo.name + index : photo.id} className="relative w-20">
        <Preview photo={photo} label={label + ' ' + (index + 1)} />
        <RemoveButton size={24} color="currentColor" type="button" aria-label={label + ' ' + (index + 1) + ' 삭제'}
          className="absolute right-0 top-0 rounded-full bg-white px-2 text-gray-700"
          onClick={() => onChange(photos.filter((_, i) => i !== index))} />
      </div>)}
      {(photos.length < limit || limit === 1) && <label htmlFor={id}
        className="relative flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-lg border border-navy-200 text-xs text-navy-600 focus-within:ring-2">
        <IoImagesOutline size={20}/>{limit === 1 && photos.length ? '교체' : '사진 추가'}
        <input id={id} type="file" accept="image/*" multiple={limit > 1} aria-label={label + ' 선택'}
          className="sr-only" onChange={event => {
            const chosen = Array.from(event.target.files ?? []);
            if (chosen.length) onChange(limit === 1 ? chosen.slice(0, 1) : [...photos, ...chosen].slice(0, limit));
            event.target.value = '';
          }}/>
      </label>}
    </div>
  </fieldset>;
}
