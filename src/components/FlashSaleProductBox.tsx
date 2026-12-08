import React, { useEffect, useState } from 'react';
import { formatPrice } from '../utils/formatPrice';

interface FlashSaleProductBoxProps {
  currentPrice: number;
  regularPrice?: number | null;
  discount?: number;
  stock: number;
  isVariationPrice?: boolean;
}

export const FlashSaleProductBox: React.FC<FlashSaleProductBoxProps> = ({
  currentPrice,
  regularPrice,
  discount = 0,
  stock,
  isVariationPrice = false,
}) => {
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);

      const diff = midnight.getTime() - now.getTime();
      if (diff > 0) {
        setTimeLeft({
          hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((diff / 1000 / 60) % 60),
          seconds: Math.floor((diff / 1000) % 60),
        });
      } else {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timer);
  }, []);

  const pad = (n: number) => n.toString().padStart(2, '0');
  const safeStock = Math.max(0, Number(stock) || 0);
  const progressPercent = Math.max(5, Math.min(100, (safeStock / 50) * 100));
  const showOldPrice =
    regularPrice !== null &&
    regularPrice !== undefined &&
    Number(regularPrice) > Number(currentPrice);
  const computedDiscount =
    discount > 0
      ? discount
      : showOldPrice
        ? Math.round(((Number(regularPrice) - Number(currentPrice)) / Number(regularPrice)) * 100)
        : 0;

  return (
    <div className="rounded-md border border-[#B91C2C] overflow-hidden bg-white mb-6 shadow-xs">
      {/* Header rouge Ventes Flash + Compte à rebours */}
      <div className="bg-[#B91C2C] text-white px-3.5 py-2 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 font-bold text-sm sm:text-[15px] tracking-tight">
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 shrink-0"
            aria-hidden="true"
          >
            <path
              d="M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58s1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41s-.23-1.06-.59-1.42z"
              fill="#FFC107"
            />
            <circle cx="6.5" cy="6.5" r="1.2" fill="#B91C2C" />
            <path
              d="M12.6 8.2l-3.4 4.5h2.2l-.8 3.6 3.6-4.6h-2.2z"
              fill="#B91C2C"
            />
          </svg>
          <span>Ventes Flash</span>
        </div>

        <div className="text-xs sm:text-sm font-medium tabular-nums flex items-center gap-1.5">
          <span className="text-white/95">Temps restant:</span>
          <span className="font-bold tracking-wide text-white">
            {pad(timeLeft.hours)}h : {pad(timeLeft.minutes)}m : {pad(timeLeft.seconds)}s
          </span>
        </div>
      </div>

      {/* Corps blanc : Prix promo, ancien prix barré, -XX%, et barre de stock */}
      <div className="px-3.5 sm:px-4 py-3 sm:py-3.5 bg-white">
        {isVariationPrice && (
          <span className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
            Prix de l&apos;option choisie
          </span>
        )}
        <div className="flex items-baseline gap-2.5 flex-wrap tabular-nums">
          <span className="text-2xl sm:text-[28px] font-black text-gray-900 tracking-tight leading-none">
            {formatPrice(currentPrice)}
          </span>
          {showOldPrice && (
            <span className="text-sm sm:text-base text-gray-400 line-through font-normal">
              {formatPrice(Number(regularPrice))}
            </span>
          )}
          {computedDiscount > 0 && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#FFF0E5] text-[#F68B1E] text-xs sm:text-[13px] font-bold leading-none">
              -{computedDiscount}%
            </span>
          )}
        </div>

        <div className="mt-2.5 flex items-center gap-3 tabular-nums">
          <span className="text-xs text-gray-800 font-medium whitespace-nowrap shrink-0">
            {safeStock} {safeStock <= 1 ? 'article' : 'articles'} en stock
          </span>
          <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-[#F68B1E] transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
