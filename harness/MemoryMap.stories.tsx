import VisitPanel from '../src/app/memory-map/VisitPanel';
import styles from '../src/app/memory-map/empty-map.module.css';
import React from 'react';
import type {Meta, StoryObj} from '@storybook/react';
import MemoryMap, {type MapResponse} from '../src/app/memory-map/MemoryMap';
import '../src/app/globals.css';

export default {title: 'Harness/Memory Map', component: MemoryMap,
  parameters: {nextjs: {appDirectory: true}}} satisfies Meta<typeof MemoryMap>;
type Story = StoryObj<typeof MemoryMap>;
const participants = [{id: 1, nickname: '하늘', viewer: true}, {id: 2, nickname: '바다', viewer: false}];
function record(memoryId: number, scheduleDate: string) {
  return {memoryId, scheduleDate, scheduleName: '서울숲 산책',
    placePictures: [192, 256].map((size, i) => ({id: 2 * memoryId + i, url: '/images/icon-' + size + 'x' + size + '.png'})),
    reviews: participants.map(p => ({authorId: p.id, nickname: p.nickname, comment: p.nickname + '의 ' + scheduleDate + ' 후기'}))};
}
function place(id: string, placeName: string, addressName: string, ...records: ReturnType<typeof record>[]) {
  return {place: {id, placeName, addressName, x: null, y: null}, memoryAtPlaceDtos: records};
}
function loaded(placeMemories: MapResponse['placeMemories']): Story {
  return {args: {loadPlaces: async () => ({status: 200, data: {participants, placeMemories}})}};
}
export const Loading: Story = {args: {loadPlaces: () => new Promise(() => {})}};
export const Empty = loaded([]);
export const Failure: Story = {args: {loadPlaces: async () => {throw Error('offline');}}};
export const TwoVisits = loaded([
  place('2', '산책길 서점', '서울 종로구', record(20, '2025-05-02')),
  place('3', '산책길 카페', '부산 수영구', record(30, '2025-05-03')),
  place('1', '서울숲 산책길', '서울특별시 성동구', record(11, '2025-05-11'), record(10, '2025-05-01')),
]);

export const Mixed = loaded([
  place('1','서울숲','서울 성동구',record(1,'2025-05-01'),record(2,'2025-04-01')),
  place('2','카페','서울 성동구',record(3,'2025-06-01')),
  {...place('3','공원','서울 성동구'),memoryAtPlaceDtos:[{...record(4,'2025-03-01'),letterSender:'바다'}]},
]);

export const Panel: Story = {render:()=> <div data-map="true" className={styles.screen} style={{height:600}}>
  <div className={styles.viewport} data-testid="map-viewport"/>
  <VisitPanel hasMap><ul>{Array.from({length:30},(_,i)=><li key={i} style={{height:60}}>장소 {i+1}</li>)}</ul></VisitPanel>
</div>};
