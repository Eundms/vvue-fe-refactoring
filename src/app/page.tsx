'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Logo from '../assets/Logo.png';
import { loadingActions, LoginStatusType } from 'utils/loginUtils';

export default function Home() {
  const [showSplash, setShowSplash] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
      loadingActions['init'](router);
    }, 3000);

    return () => clearTimeout(timer);
  }, [router]);

    return (
      <div className="relative w-full bg-navy-500">
        <div className="h-screen flex justify-center items-center">
          <Image className="w-52 pt-32 mx-auto" src={Logo} alt="Logo"  />
        </div>
      </div>
    );

}
