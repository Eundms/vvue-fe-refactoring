'use client';

import React from 'react';

import Script from 'next/script';

const AuthScript = ({ mapsKey }: { mapsKey?: string }) => {
  if (!mapsKey) return null;
  return (
    <>
      <Script
        src='https://developers.kakao.com/sdk/js/kakao.js'
        onLoad={() => {
          window.Kakao.init(mapsKey);
        }}
      />
      <Script
        src={`//dapi.kakao.com/v2/maps/sdk.js?appkey=${mapsKey}&libraries=services,clusterer&autoload=false`}
        strategy='beforeInteractive'
      />
    </>
  );
};

export default AuthScript;
