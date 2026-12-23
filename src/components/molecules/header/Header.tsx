'use client';

import FontSelector from '@components/atoms/fontSelector/FontSelector';
import { usePathname, useSearchParams } from 'next/navigation';
import React from 'react';
import Link from 'next/link';
import { IoSettingsOutline } from 'react-icons/io5';
import { menus } from 'constants/nav';
import { cls } from 'utils/cls';
import { RedirectButton } from '@components/atoms/iconButtons/RedirectButton';
import { NotificationButton } from '@components/atoms/iconButtons/NotificationButton';
import { useAtomValue } from 'jotai';
import { headerMemoryAtom } from 'stores/headerStore';

const backButtonPosition = 'absolute top-1/2 -translate-y-1/2';

function ScheduleEditTitle() {
  const date = useSearchParams().get('date');
  return <>{date ? '이날 장소 수정' : '일정 수정하기'}</>;
}

function CoupleInfoTitle() {
  const firstSetup = useSearchParams().get('setup') === '1';
  return <>
    {!firstSetup && <RedirectButton className={cls(backButtonPosition, 'left-2')} />}
    <h1>부부 정보 입력하기</h1>
  </>;
}

const Header = () => {
  const headerMemory = useAtomValue(headerMemoryAtom);
  let pathname: string = usePathname();
  if (pathname === '/myvvue/bucket' || pathname.startsWith('/taste-note/') || pathname === '/anniversary' || pathname === '/milestones' || pathname === '/user/marry/code') return null;
  const secondPathname: string = pathname.split('/')[2];
  const thirdPathname: string = pathname.split('/')[3];
  const isProfileEdit = pathname === '/myvvue/profile/edit';
  const isPartnerProfile = pathname === '/myvvue/profile/partner';
  const isProfileDetail = pathname === '/myvvue/profile' || isPartnerProfile;
  pathname = '/' + pathname.split('/')[1]; // 첫 번째 / 다음의 부분을 얻습니다.

  return (
    <div className="w-full bg-white z-10">
      {pathname === '/' || pathname === '/auth' || pathname === '/invite' ? (
        <></>
      ) : (
        <div
          className={cls(
            pathname === '/calendar' ||
              pathname === '/d-day' ||
              pathname === '/myvvue' ||
              pathname === '/user' ||
              pathname === '/notification'
              ? ''
              : ''
          )}
        >
          <div
            className={cls(
              'relative w-full bg-white z-50 grid min-h-[54px] items-center text-center py-1 border-b border-gray-40 self-center'
            )}
          >
            <FontSelector variant="header-title">
              {pathname === '/myvvue' && secondPathname === 'letters' ? <>
                <RedirectButton className={cls(backButtonPosition, 'left-2')} />
                <h1>{thirdPathname === 'write' ? '편지 쓰기' : thirdPathname ? '편지' : '내 편지함'}</h1>
              </> : pathname === '/settings' || isProfileDetail || isProfileEdit ? (
                <>
                  <RedirectButton href={isProfileEdit ? '/myvvue/profile' : '/myvvue'}
                    label={isProfileEdit ? '내 프로필로 돌아가기' : '나의쀼로 돌아가기'} className={cls(backButtonPosition, 'left-2')} />
                  <h1>{pathname === '/settings' ? '설정' : isProfileEdit ? '프로필 수정' : isPartnerProfile ? '상대방 프로필' : '내 프로필'}</h1>
                </>
              ) : pathname === '/home-photos' || pathname === '/notification' ||
              pathname === '/favorites' ||
              (pathname === '/d-day' && secondPathname) ? (
                <>
                  <RedirectButton className={cls(backButtonPosition, 'left-4')} />
                  {pathname === '/home-photos' && '홈 사진'}
                  {pathname === '/notification' && '내 알림'}
                  {pathname === '/favorites' && '즐겨찾기'}
                  {pathname === '/d-day' &&
                    (secondPathname === 'create' ? '일정 추가하기' : thirdPathname === 'edit' ? <ScheduleEditTitle /> : '일정 상세')}
                </>
              ) : pathname === '/memory' ? (
                <>
                  <RedirectButton className={cls(backButtonPosition, 'left-4')} />
                  {secondPathname === 'create' ? '추억 작성하기' : thirdPathname === 'edit' ? '내 추억 수정하기' : (
                    <h1 className="vvue-type-memory-name mx-14">{headerMemory}</h1>
                  )}
                </>
              ) : pathname === '/user' ? (
                secondPathname === 'profile' ? (
                  <div>내 정보 입력하기</div>
                ) : thirdPathname === 'code' ? (
                  <div>부부 연결하기</div>
                ) : (
                  <CoupleInfoTitle />
                )
              ) : (
                <>
                  {menus.map(
                    (menu) =>
                      menu.to === pathname && (
                        <div key={menu.index}>
                          <div>{menu.name}</div>
                          {pathname === '/myvvue' && (
                            <Link href="/settings" aria-label="서비스 설정"
                              className="absolute left-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center">
                              <IoSettingsOutline size={20} aria-hidden="true" />
                            </Link>
                          )}
                          <div className="absolute right-2 top-1/2 flex -translate-y-1/2">
                            <NotificationButton />
                          </div>
                        </div>
                      )
                  )}
                </>
              )}
            </FontSelector>
          </div>
        </div>
      )}
    </div>
  );
};

export default Header;
