'use client';

type Props = { places: string[]; onChange: (places: string[]) => void };

export default function PlannedPlaceInputs({ places, onChange }: Props) {
  return <fieldset className="space-y-2 px-2 py-4">
    <legend className="font-semibold">방문 예정 장소</legend>
    {places.map((place, i) => <div key={i} className="flex items-center gap-2">
      <span className="text-sm text-gray-600">{i + 1}</span>
      <input aria-label={`예정 장소 ${i + 1}`} maxLength={120} placeholder="예: 성수동 카페" value={place}
        className="min-w-0 flex-1 rounded-lg bg-navy-50 p-2" onChange={event => {
          onChange(places.map((name, j) => j === i ? event.target.value : name));
        }} />
      {i > 0 && <button type="button" aria-label={`예정 장소 ${i + 1} 위로`} onClick={() => {
        const reordered = [...places];
        [reordered[i - 1], reordered[i]] = [places[i], places[i - 1]];
        onChange(reordered);
      }}>↑</button>}
      <button type="button" aria-label={`예정 장소 ${i + 1} 삭제`} onClick={() => onChange(places.filter((_, j) => j !== i))}>삭제</button>
    </div>)}
    <button type="button" className="rounded-lg px-2 py-2 text-sm text-navy-700" onClick={() => onChange([...places, ''])}>+ 장소 추가</button>
  </fieldset>;
}
