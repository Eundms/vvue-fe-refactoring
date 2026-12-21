'use client';
import { usePaired } from 'context/CoupleGate';
import UnpairedHome from '@components/UnpairedHome';
import { MarriedUserInfo } from '@components/molecules/profileInfo/MarriedUserInfo';
import TodayQuestion from './TodayQuestion';
export default function Main() {
  return usePaired() ? <><MarriedUserInfo /><TodayQuestion /></> : <UnpairedHome />;
}
