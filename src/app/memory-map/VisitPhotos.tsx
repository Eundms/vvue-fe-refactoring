'use client';
import {useState} from 'react';
import {Carousel} from 'react-responsive-carousel';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import {IoChevronBack, IoChevronForward} from 'react-icons/io5';
import StoredImage from '@components/atoms/image/StoredImage';
import type {PictureProps} from 'apis/memoryApi';
import styles from './empty-map.module.css';

export default function VisitPhotos({photos, place}: {photos:PictureProps[]; place:string}) {
  const [index,setIndex] = useState(0);
  const slides = photos.map((photo,i)=><div key={photo.id+'-'+i} className={styles.slide}>
    <StoredImage src={photo.url} alt={place+' 사진 '+(i+1)} fill sizes="(max-width: 500px) 90vw, 460px"/>
  </div>);
  if (photos.length === 1) return slides[0];
  return <div role="group" aria-label={place+' 방문 사진'}>
    <Carousel selectedItem={index} onChange={setIndex} showArrows={false} showStatus={false}
      showIndicators={false} showThumbs={false} emulateTouch swipeable preventMovementUntilSwipeScrollTolerance swipeScrollTolerance={10}>
      {slides}
    </Carousel>
    <div className={styles.photoControls}>
      <button type="button" aria-label="이전 사진" disabled={index===0} onClick={()=>setIndex(index-1)}><IoChevronBack/></button>
      <span aria-live="polite">{index+1} / {photos.length}</span>
      <button type="button" aria-label="다음 사진" disabled={index===photos.length-1} onClick={()=>setIndex(index+1)}><IoChevronForward/></button>
    </div>
  </div>;
}
