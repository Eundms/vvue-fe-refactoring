import type { AnswerInput, NoteOwner, TasteDraft, TasteQuestion, TasteRound } from 'apis/tasteApi';

export function initialDraft({question, myAnswer}: TasteRound): TasteDraft {
  return {
    choiceIds: myAnswer?.choiceIds ?? [],
    body: myAnswer?.body ?? '',
    note: myAnswer?.note ?? '',
    direct: question.answer.kind === 'TEXT' || !!myAnswer?.body,
    editing: !!myAnswer,
  };
}

export function hasChanges(draft: TasteDraft, original: TasteDraft) {
  return draft.direct !== original.direct || draft.body !== original.body ||
    draft.note !== original.note || draft.choiceIds.join() !== original.choiceIds.join();
}

export function toggleChoice(question: TasteQuestion, selected: string[], id: string) {
  const {kind, maxPicks} = question.answer;
  if (kind === 'SINGLE' || kind === 'SCALE') return [id];
  if (selected.includes(id)) return selected.filter(item => item !== id);
  if (selected.length >= maxPicks) return selected;
  if (kind === 'RANK') return [...selected, id];
  // MULTI has no user-defined order.
  return question.choices.map(choice => choice.id).filter(item => item === id || selected.includes(item));
}

export function moveChoice(selected: string[], index: number, step: number) {
  const next = [...selected];
  const target = index + step;
  if (target >= 0 && target < selected.length) [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function answerInput(question: TasteQuestion, draft: TasteDraft): AnswerInput | null {
  const {kind, allowCustom, minPicks, maxPicks, bodyMax, noteMax} = question.answer;
  const note = draft.note.trim() ? draft.note : '';
  if (Array.from(note).length > noteMax) return null;
  if (kind === 'TEXT' || (allowCustom && draft.direct)) {
    if (!draft.body.trim() || Array.from(draft.body).length > bodyMax) return null;
    return {choiceIds: [], body: draft.body, note};
  }
  const {choiceIds} = draft;
  if (choiceIds.length < minPicks || choiceIds.length > maxPicks) return null;
  return {choiceIds, body: '', note};
}

export function pickedChoices(question: TasteQuestion, answer: AnswerInput) {
  return answer.choiceIds.flatMap(id => question.choices.filter(choice => choice.id === id));
}

export function ownerAnswer(round: TasteRound, owner: NoteOwner) {
  const answer = owner === 'me' ? round.myAnswer : round.partnerAnswer;
  return round.revealed && answer && !answer.deleted ? answer : null;
}

function normalize(value: string) {
  return value.replace(/\s/g, '').normalize().toLowerCase();
}

export function findNotes(rounds: TasteRound[], owner: NoteOwner, search: string) {
  const term = normalize(search);
  return rounds.filter(round => {
    const {question} = round;
    const answer = ownerAnswer(round, owner);
    if (!answer) return false;
    if (!term) return true;
    return [question.noteTitle, question.prompt, answer.body, answer.note,
      ...pickedChoices(question, answer).map(c => c.emoji + c.text)]
      .some(text => normalize(text).includes(term));
  });
}
