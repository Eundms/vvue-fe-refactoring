import { useState } from 'react';
import { IoCheckmark, IoChevronDown, IoChevronUp, IoLockClosedOutline, IoPencil } from 'react-icons/io5';
import { ActionButton } from '@components/atoms/button/ActionButton';
import { ChoiceButton } from '@components/atoms/button/ChoiceButton';
import { clearDraft, saveDraft, type AnswerInput, type TasteDraft, type TasteQuestion, type TasteRound } from 'apis/tasteApi';
import { answerInput, hasChanges, initialDraft, moveChoice, pickedChoices, toggleChoice } from './answers';
import { Mascots, Prompt } from './QuestionParts';
import styles from './taste.module.css';

type FieldsProps = {
  question: TasteQuestion;
  draft: TasteDraft;
  update: (patch: Partial<TasteDraft>) => void;
};

// Match the API's Unicode code point limits, including supplementary emoji.
function limit(text: string, max: number) {
  return Array.from(text).slice(0, max).join('');
}

function Ranking({question, draft, update}: FieldsProps) {
  const {choiceIds} = draft;
  const {maxPicks} = question.answer;
  const full = choiceIds.length === maxPicks;
  const rows = [...pickedChoices(question, draft), ...question.choices.filter(c => !choiceIds.includes(c.id))];
  return <>
    <p className={styles.how} role="status">
      {full ? '화살표로 순서를 바꿀 수 있어' : '중요한 순서대로 골라 줘'}
      <small>{choiceIds.length} / {maxPicks}</small>
    </p>
    {rows.map(({id, text, emoji}, index) => {
      const on = index < choiceIds.length;
      return <div className={styles.rank} key={id}>
        <ChoiceButton selected={on} disabled={!on && full}
          onClick={() => update({choiceIds: toggleChoice(question, choiceIds, id)})}>
          <span className={styles.badge}>{on && <>{index + 1}<span className="sr-only">위</span></>}</span>
          <span aria-hidden>{emoji}</span>{text}
        </ChoiceButton>
        {on && choiceIds.length > 1 && <>
          <button type="button" disabled={!index} aria-label={text + ' 순위 올리기'}
            onClick={() => update({choiceIds: moveChoice(choiceIds, index, -1)})}>
            <IoChevronUp size={17} aria-hidden/>
          </button>
          <button type="button" disabled={index === choiceIds.length - 1} aria-label={text + ' 순위 내리기'}
            onClick={() => update({choiceIds: moveChoice(choiceIds, index, 1)})}>
            <IoChevronDown size={17} aria-hidden/>
          </button>
        </>}
      </div>;
    })}
  </>;
}

function Fields({question, draft, update}: FieldsProps) {
  const {choices, answer: {kind, maxPicks, allowCustom, bodyMax}} = question;
  const {choiceIds, body} = draft;
  if (kind === 'TEXT') return <>
    <div className={styles.how}>나의 한마디</div>
    <div className={styles.letter}>
      <textarea className="vvue-type-note" rows={4} name="body" aria-labelledby="prompt"
        placeholder="떠오르는 대로 들려줘." value={body} onChange={e => update({body: limit(e.target.value, bodyMax)})}/>
      <span className="mt-2 block text-right text-sm tabular-nums text-gray-700">{Array.from(body).length} / {bodyMax}</span>
    </div>
  </>;
  if (kind === 'RANK') return <Ranking question={question} draft={draft} update={update}/>;
  if (kind === 'SCALE') {
    const current = choices.find(c => c.id === choiceIds[0]);
    return <>
      <p className={styles.how}>내 마음에 가까운 쪽을 골라 줘</p>
      <div className={styles.scale}>
        {choices.map(choice => <ChoiceButton key={choice.id} selected={current?.id === choice.id}
          aria-label={choice.value + '단계 ' + choice.text} onClick={() => update({choiceIds: [choice.id]})}>
          <span>{choice.value}</span>
        </ChoiceButton>)}
      </div>
      <div className="flex justify-between gap-3 text-sm text-gray-700">
        <span>{choices[0]?.text}</span><span className="text-right">{choices.at(-1)?.text}</span>
      </div>
      <div className="min-h-[68px] pb-2 pt-7 text-center text-sm text-gray-700" role="status">
        {current ? <b className="text-[1.1rem] font-semibold text-navy-700">{current.emoji}　{current.text}</b>
          : '숫자를 누르면 선택한 답이 보여요.'}
      </div>
    </>;
  }
  const multi = kind === 'MULTI';
  return <>
    <p className={styles.how} role="status">{multi ? <>
      {maxPicks}개까지 골라도 좋아 <small>{choiceIds.length} / {maxPicks}</small>
    </> : '하나만 골라 줘'}</p>
    <div className={styles.choices}>
      {choices.map(({id, emoji, text}) => {
        const selected = choiceIds.includes(id);
        return <ChoiceButton key={id} selected={selected} disabled={multi && !selected && choiceIds.length >= maxPicks}
          onClick={() => update({direct: false, choiceIds: toggleChoice(question, choiceIds, id)})}>
          <span aria-hidden>{emoji}</span>{text}
          {selected && <IoCheckmark size={18} aria-hidden/>}
        </ChoiceButton>;
      })}
      {allowCustom && <ChoiceButton selected={draft.direct} onClick={() => update({direct: true, choiceIds: []})}>
        <IoPencil size={16} aria-hidden/>직접 쓰기
      </ChoiceButton>}
    </div>
    {allowCustom && draft.direct &&
      <input autoFocus className={styles.text} name="body" aria-label="직접 쓴 답" placeholder="내 답을 적어 주세요"
        value={body} onChange={e => update({body: limit(e.target.value, bodyMax)})}/>}
  </>;
}

export default function AnswerEditor({round, restored, busy, failed, onSubmit}: {
  round: TasteRound;
  restored: TasteDraft | null;
  busy: boolean;
  failed: boolean;
  onSubmit: (input: AnswerInput) => void;
}) {
  const {question} = round;
  const {noteMax} = question.answer;
  const original = initialDraft(round);
  const [draft, setDraft] = useState(() => restored ?? original);
  function update(patch: Partial<TasteDraft>) {
    const next = {...draft, ...patch};
    setDraft(next);
    if (hasChanges(next, original)) saveDraft(round, next);
    else clearDraft(round.me.id, round.id);
  }
  const input = answerInput(question, draft);
  return <form className={styles.compose} onSubmit={event => {
    event.preventDefault();
    if (input && !busy) onSubmit(input);
  }}>
    <div className={styles.sky}><Prompt round={round}/><Mascots/></div>
    <fieldset className={styles.fields} aria-labelledby="prompt" disabled={busy}>
      <Fields question={question} draft={draft} update={update}/>
      {noteMax > 0 && <textarea className={styles.text} rows={2} name="note" aria-label="한마디 (선택)"
        placeholder="한마디 더 남길래? (선택)" value={draft.note}
        onChange={e => update({note: limit(e.target.value, noteMax)})}/>}
    </fieldset>
    <div className={styles.actions}>
      {failed && <p role="alert" className="mb-2 text-center text-sm text-red-600">저장하지 못했어요. 잠시 후 다시 시도해 주세요.</p>}
      <p className="mb-3 flex items-center justify-center gap-1 text-sm text-gray-700">
        <IoLockClosedOutline size={15} aria-hidden/>둘 다 답하면 서로의 답이 보여요.
      </p>
      <ActionButton type="submit" className="w-full" disabled={busy || !input}>
        {busy ? '저장 중…' : round.myAnswer ? '수정하기' : '답 남기기'}
      </ActionButton>
    </div>
  </form>;
}
