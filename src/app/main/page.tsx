'use client';
import { usePaired } from 'context/CoupleGate';
import UnpairedHome from '@components/UnpairedHome';
import { MarriedUserInfo } from '@components/molecules/profileInfo/MarriedUserInfo';
export default function Main() {
  return usePaired() ? <MarriedUserInfo /> : <UnpairedHome />;
}
