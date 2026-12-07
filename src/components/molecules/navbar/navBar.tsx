'use client';
import React from 'react';
import { menus } from 'constants/nav';
import { NavItemButton } from '@components/atoms/button/NavItemButton';
import { usePathname } from 'next/navigation';
import { cls } from 'utils/cls';

const NavBar = () => {
  const pathname = usePathname();
  if (pathname === '/myvvue/letters/write') return null;
  return (
    <div className="bg-white z-10 w-full bottom-0">
      {(menus.some(menu => menu.to === pathname) || pathname.startsWith('/myvvue/letters')) && (
        <div className={cls('bg-navy-400 py-2 z-[99999999]')}>
          <div className={cls('justify-content items-center grid grid-cols-5 col-auto')}>
            {menus.map((menu) => (
              <div key={menu.index}>
                <NavItemButton to={menu.to} label={menu.name} />
              </div>
            ))}
          </div>
          </div>
      )}
    </div>
  );
};

export default NavBar;
