import React from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from './ui/button';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { heroForRoute } from '../constants/heroImages';

interface HeroProps {
  title: React.ReactNode;
  subtitle: string;
  icon: React.ElementType;
  iconLabel: string;
  buttonText: string;
  onButtonClick: () => void;
  imageSrc?: string;
  imageAlt?: string;
}

export function Hero({ title, subtitle, icon: Icon, iconLabel, buttonText, onButtonClick, imageSrc, imageAlt }: HeroProps) {
  const { pathname } = useLocation();
  const routed = heroForRoute(pathname);
  const src = imageSrc ?? routed.src;
  const alt = imageAlt ?? routed.alt;
  return (
    <section className="relative bg-slate-950 overflow-hidden">
      {/* Full-strength photo banner — no overlay, wash, or blur over the image.
          Headline text sits on the solid band below so it stays readable. */}
      <div className="w-full h-56 sm:h-72 lg:h-96">
        <ImageWithFallback
          src={src}
          alt={alt}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="relative mx-auto max-w-7xl px-6 lg:px-8 w-full pt-14 pb-20">
        <div className="max-w-4xl">
          <div className="inline-flex items-center gap-2 bg-zultys-green/20 px-4 py-2 rounded-full mb-8 border border-zultys-green/30">
            <Icon className="h-5 w-5 text-zultys-green" />
            <span className="text-sm font-bold text-white uppercase tracking-wider">{iconLabel}</span>
          </div>
          <h1 className="text-5xl lg:text-7xl font-black mb-8 leading-tight text-white tracking-tight">
            {title}
          </h1>
          <p className="text-xl lg:text-2xl mb-12 text-white leading-relaxed max-w-3xl font-medium">
            {subtitle}
          </p>
          <Button
            size="lg"
            onClick={onButtonClick}
            className="bg-zultys-green hover:bg-zultys-green/90 text-white text-xl px-10 py-8 shadow-2xl transition-all font-bold"
          >
            {buttonText}
          </Button>
        </div>
      </div>
    </section>
  );
}
