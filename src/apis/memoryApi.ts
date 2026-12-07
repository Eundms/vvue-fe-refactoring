import axios, { query } from 'apis';
import { queryFilter } from 'utils/queryFilter';

const apiUrl = '/memory';

export interface GetAllInfiniteMemory {
  allMemories: GetAllMemoryProps[];
  lastCursorId: number;
  hasNext: boolean;
}

export interface GetAllMemoryProps {
  letterSender?:string;
  previewPalette?:string;
  scheduleMemoryId: number;
  pictureUrl: string;
  scheduleName: string;
  scheduleDate: string;
  note: string;
}
export interface CreatePlaceProps {
  address_name: string;
  category_group_code: string;
  category_group_name: string;
  category_name: string;
  distance: string;
  id: string;
  phone: string;
  place_name: string;
  place_url: string;
  road_address_name: string;
  x: string;
  y: string;
}
export interface CreatePlaceMemoriesProps {
  comment: string;
  pictureIds: number[];
  place: CreatePlaceProps;
  rating: number;
}
export const dayMoods = {
  LOVE: {emoji: '💕', label: '설렘'},
  JOY: {emoji: '😄', label: '즐거움'},
  CALM: {emoji: '😌', label: '편안함'},
  MOVED: {emoji: '🥹', label: '뭉클함'},
  AFFECTION: {emoji: '🥰', label: '애틋함'},
  GRATEFUL: {emoji: '🫶', label: '고마움'},
  SUPPORTED: {emoji: '🤝', label: '든든함'},
  PLAYFUL: {emoji: '😜', label: '장난기'},
  LONGING: {emoji: '💌', label: '보고 싶음'},
  SAD: {emoji: '😔', label: '아쉬움'},
  HURT: {emoji: '🥺', label: '서운함'},
  SORRY: {emoji: '🙏', label: '미안함'},
} as const;
export type DayMood = keyof typeof dayMoods;

export interface CreateMemoryProps {
  mood?: DayMood | 'NONE';
  together?:boolean;
  previewPalette?:string;
  comment: string;
  pictureId: number | null;
  placeMemories: CreatePlaceMemoriesProps[];
  scheduleId: number;
  occurrenceId?: number | null;
  scheduleName: string;
  scheduleDate: string;
}

export interface CreateMemoryReturnProps {
  memoryId: number;
}

export interface ScheduleInfoProps {
  id: number;
  name: string;
  date: string;
}

export interface PictureProps {
  id: number;
  url: string;
}

export interface UserProps {
  id: number;
  nickname: string;
  picture: PictureProps | null;
}

export interface UserMemoriesProps {
  mood?: DayMood | null;
  id: number;
  comment: string;
  picture: PictureProps | null;
  user: UserProps;
}

export interface PlaceProps {
  id: string;
  addressName: string;
  categoryGroupCode: string;
  categoryGroupName: string;
  categoryName: string;
  phone: string;
  placeName: string;
  placeUrl: string;
  roadAddressName: string;
  x: string;
  y: string;
}

export interface CommentProps {
  pictures: PictureProps[];
  id: number;
  rating: number;
  comment: string;
  user: UserProps;
}

export interface PlaceMemoriesProps {
  place: PlaceProps;
  pictures: PictureProps[];
  comments: CommentProps[];
}

export interface GetEachMemoryProps {
  letterSender?:string;
  id: number;
  scheduleInfo: ScheduleInfoProps;
  userMemories: UserMemoriesProps[];
  placeMemories: PlaceMemoriesProps[];
}

export const getAllMemoryApi = async (query?: query) => {
  const res = await axios.get<GetAllInfiniteMemory>(apiUrl, {
    params: {
      ...queryFilter(query),
    },
  });
  return res.data;
};

export const createMemoryApi = async (props: CreateMemoryProps) => {
  const res = await axios.post<CreateMemoryReturnProps>(props.together ? apiUrl + "/letters" : apiUrl, props);
  return res;
};

export const deleteMemoryApi = async (memoryId: number) => {
  const res = await axios.delete(`${apiUrl}/${memoryId}`);
  return res.data;
};

export const getEachMemoryApi = async (scheduleMemoryId: number) => {
  const res = await axios.get<GetEachMemoryProps>(`${apiUrl}/${scheduleMemoryId}`);
  return res.data;
};

export async function editMemoryNote(memoryId: number, kind: 'day' | 'place', entryId: number, comment: string) {
  const response = await axios.put(`${apiUrl}/${memoryId}/notes/${kind}/${entryId}`, {comment});
  if (response.status !== 200) throw new Error('추억 수정 실패');
}

export const updateMemoryApi = (memoryId: number, data: {
  mood?: DayMood | 'NONE';
  comment: string; pictureId: number | null; placeMemories: (CreatePlaceMemoriesProps & {entryId?: number})[];
}) => axios.put(`${apiUrl}/${memoryId}`, data);
