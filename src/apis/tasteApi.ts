import api from 'apis';

export type NoteOwner = 'me' | 'partner';

export interface TasteChoice {
  id: string;
  emoji: string;
  text: string;
  value?: number;
}

export interface TasteQuestion {
  id: string;
  topic: 'TASTE' | 'MEMORY' | 'AFFECTION' | 'LIFE';
  prompt: string;
  noteTitle: string;
  answer: {
    kind: 'SINGLE' | 'MULTI' | 'RANK' | 'TEXT' | 'SCALE';
    minPicks: number;
    maxPicks: number;
    allowCustom: boolean;
    bodyMax: number;
    noteMax: number;
  };
  choices: TasteChoice[];
}

export interface AnswerInput {
  choiceIds: string[];
  body: string;
  note: string;
}

export interface TasteAnswer extends AnswerInput {
  deleted: boolean;
}

interface Person {
  id: number;
  nickname: string;
}

export interface TasteRound {
  id: number;
  marriedId: number;
  issuedAt: string;
  question: TasteQuestion;
  me: Person;
  partner: Person;
  revealed: boolean;
  myAnswer: TasteAnswer | null;
  partnerAnswer: TasteAnswer | null;
}

export class TasteError extends Error {
  constructor(readonly status: number) {
    super('Taste request failed (' + status + ')');
  }
}

// The shared interceptor also resolves failed requests. Only expose successful payloads.
async function request<T>(url: string, method = 'GET', data?: AnswerInput): Promise<T> {
  const response = await api.request<T>({url, method, data});
  if (response.status !== 200 || !response.data) throw new TasteError(response.status);
  return response.data;
}

export async function getCurrentRound(): Promise<TasteRound | null> {
  const response = await api.get<TasteRound>('/taste/rounds/current');
  if (response.status === 204) return null;
  if (response.status !== 200 || !response.data) throw new TasteError(response.status);
  if (response.data.revealed) clearDraft(response.data.me.id, response.data.id);
  return response.data;
}

export const getRound = (id: number) => request<TasteRound>(`/taste/rounds/${id}`);
export const saveAnswer = (id: number, input: AnswerInput) =>
  request<TasteRound>(`/taste/rounds/${id}/answers/me`, 'PUT', input);
export const deleteAnswer = (id: number) =>
  request<TasteRound>(`/taste/rounds/${id}/answers/me`, 'DELETE');
export const getNotes = (owner: NoteOwner) => request<TasteRound[]>('/taste/notes?owner=' + owner);

export interface TasteDraft extends AnswerInput {
  direct: boolean;
  editing: boolean;
}

function draftKey(userId: number, roundId: number) {
  return `vvue:taste:draft:${userId}:${roundId}`;
}

function readDraft(userId: number, roundId: number): TasteDraft | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(draftKey(userId, roundId)) || 'null');
    if (typeof value?.direct === 'boolean' && typeof value.editing === 'boolean' &&
        typeof value.body === 'string' && typeof value.note === 'string' &&
        Array.isArray(value.choiceIds) && value.choiceIds.every((id: unknown) => typeof id === 'string')) {
      return value;
    }
  } catch { /* Storage may be blocked or contain an obsolete entry. */ }
  return null;
}

export function draftLabel(userId: number, roundId: number): string {
  const draft = readDraft(userId, roundId);
  return !draft ? '' : draft.editing ? '이어서 수정하기' : '이어서 답하기';
}

export function getDraft(round: TasteRound): TasteDraft | null {
  const draft = readDraft(round.me.id, round.id);
  const {answer, choices} = round.question;
  if (round.revealed || !draft || draft.editing !== !!round.myAnswer ||
      draft.direct && !(answer.kind === 'TEXT' || answer.allowCustom) ||
      draft.choiceIds.length > answer.maxPicks || new Set(draft.choiceIds).size !== draft.choiceIds.length ||
      draft.choiceIds.some(id => !choices.some(choice => choice.id === id)) ||
      Array.from(draft.body).length > answer.bodyMax || Array.from(draft.note).length > answer.noteMax) return null;
  return draft;
}

export function saveDraft(round: TasteRound, draft: TasteDraft) {
  try {
    sessionStorage.setItem(draftKey(round.me.id, round.id), JSON.stringify(draft));
  } catch { /* The current editor still holds the input. */ }
}

export function clearDraft(userId: number, roundId: number) {
  try {
    sessionStorage.removeItem(draftKey(userId, roundId));
  } catch { /* No storage available. */ }
}
