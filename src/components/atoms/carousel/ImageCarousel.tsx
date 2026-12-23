import React from 'react';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import { Carousel } from 'react-responsive-carousel';
import ImageView from '../image/ImageView';
import { PictureProps } from 'apis/memoryApi';

export interface ImageCarouselProps {
  pictures: PictureProps[];
  title: string;
  onOpen: (index:number) => void;
}

const ImageCarousel = ({ pictures, title, onOpen }: ImageCarouselProps) => {
  return (
    <Carousel showThumbs={false} infiniteLoop onClickItem={onOpen}>
      {pictures.map((pic, idx) => {
        return (
          <button key={pic.id} className="block w-full" aria-haspopup="dialog"
            aria-label={`${title} 사진 ${idx+1} 크게 보기`}>
            <ImageView src={pic.url} alt={`${title} 사진 ${idx+1}`} />
          </button>
        );
      })}
    </Carousel>
  );
};

export default ImageCarousel;
