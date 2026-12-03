import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCard } from './ProductCard';

export default function ProductGrid({
  products,
  isCarousel = false,
  desktopCarousel = false,
  isFlashSale = false,
}: {
  products: any[];
  isCarousel?: boolean;
  desktopCarousel?: boolean;
  isFlashSale?: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollTrack = (direction: 'left' | 'right') => {
    if (!trackRef.current) return;
    const scrollAmount = Math.max(280, trackRef.current.clientWidth * 0.75);
    trackRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  if (desktopCarousel) {
    const mobileClasses = isCarousel
      ? 'flex overflow-x-auto snap-x hide-scrollbar gap-3 pb-3 px-4 -mx-4'
      : 'grid grid-cols-2 gap-2 sm:gap-4';

    return (
      <div className="relative group/carousel">
        <button
          type="button"
          onClick={() => scrollTrack('left')}
          aria-label="Produits précédents"
          className="hidden md:flex items-center justify-center w-10 h-10 rounded-full bg-white border border-gray-200 text-gray-700 hover:text-orange-600 hover:border-orange-300 shadow-md absolute -left-3 top-1/2 -translate-y-1/2 z-20 opacity-0 group-hover/carousel:opacity-100 transition-opacity cursor-pointer"
        >
          <ChevronLeft size={20} />
        </button>

        <div
          ref={trackRef}
          className={`${mobileClasses} md:flex md:overflow-x-auto md:snap-x md:hide-scrollbar md:gap-4 md:pb-3 md:px-0 md:mx-0 scroll-smooth`}
        >
          {products.map((p) => (
            <div
              key={p.id}
              className={
                isCarousel
                  ? 'w-[165px] sm:w-[205px] md:w-[225px] lg:w-[232px] shrink-0 snap-start'
                  : 'md:w-[225px] lg:w-[232px] md:shrink-0 md:snap-start'
              }
            >
              <ProductCard product={p} priority={false} isFlashSale={isFlashSale} />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollTrack('right')}
          aria-label="Produits suivants"
          className="hidden md:flex items-center justify-center w-10 h-10 rounded-full bg-white border border-gray-200 text-gray-700 hover:text-orange-600 hover:border-orange-300 shadow-md absolute -right-3 top-1/2 -translate-y-1/2 z-20 opacity-0 group-hover/carousel:opacity-100 transition-opacity cursor-pointer"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    );
  }

  if (isCarousel) {
    return (
      <div className="flex overflow-x-auto snap-x hide-scrollbar md:grid md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4 pb-4 md:pb-0 px-4 -mx-4 md:px-0 md:mx-0">
        {products.map((p) => (
          <div key={p.id} className="w-[160px] sm:w-[200px] shrink-0 snap-start md:w-auto">
            <ProductCard product={p} priority={false} isFlashSale={isFlashSale} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} priority={false} isFlashSale={isFlashSale} />
      ))}
    </div>
  );
}
