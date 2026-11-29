import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Star, Heart } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { useAuth } from '../lib/AuthContext';
import { formatPrice } from '../utils/formatPrice';
import { isPromoActive } from '../utils/promo';
import { getResizedImageUrl } from '../lib/utils';
import { AuthRequiredModal } from './AuthRequiredModal';
import toast from 'react-hot-toast';
import { saveDirectBuyItem } from '../lib/pendingOrderAction';

interface Product {
  id: number;
  name: string;
  slug: string;
  price: number;
  promo_price: number | null;
  promo_price_start_date?: string | null;
  promo_price_end_date?: string | null;
  image: string;
  stock: number;
  is_fast_delivery?: boolean;
  reviews_count?: number;
  avg_rating?: number;
  variations?: any;
}

export const ProductCard: React.FC<{ product: Product; priority?: boolean; isFlashSale?: boolean }> = ({ product, priority = false, isFlashSale = false }) => {
  const addItem = useCartStore((state) => state.addItem);
  const navigate = useNavigate();
  const isPromo = isPromoActive(product);
  const discount = isPromo ? Math.round(((product.price - product.promo_price!) / product.price) * 100) : 0;
  const isOutOfStock = product.stock <= 0;
  const avgRating = product.avg_rating ? Number(product.avg_rating) : 0;
  const reviewsCount = product.reviews_count ? Number(product.reviews_count) : 0;
  
  const { user } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authIntent, setAuthIntent] = useState<'cart' | 'checkout'>('cart');
  const isFavorite = useWishlistStore((state) => state.isFavorite(product.id));
  const toggleFavorite = useWishlistStore((state) => state.toggleFavorite);

  const parsedVariations = (() => {
    let raw = product.variations;
    if (typeof raw === 'string') {
      try {
        raw = JSON.parse(raw);
      } catch {
        return [];
      }
    }
    if (!Array.isArray(raw)) return [];
    return raw.filter((v: any) => v && v.value !== undefined && v.value !== null && String(v.value).trim() !== '');
  })();
  const hasVariations = parsedVariations.length > 0;

  return (
    <div className="bg-white rounded-xl shadow-[0_2px_10px_rgba(0,0,0,0.06)] hover:shadow-xl transition-all duration-300 overflow-hidden group flex flex-col h-full relative border border-gray-100/80">
      <div className="relative block aspect-[4/5] sm:aspect-square bg-gray-50/50 overflow-hidden shrink-0">
        {/* Badges - Top left */}
        <div className="absolute top-1 left-1 sm:top-2 sm:left-2 flex flex-col gap-1 z-10">
          {isPromo && (
            <div className="bg-orange-500 text-white text-[10px] sm:text-xs font-bold px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-sm shadow-sm">
              -{discount}%
            </div>
          )}
          {product.is_fast_delivery && (
            <div className="bg-green-500 text-white text-[8px] sm:text-[10px] font-bold px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-sm shadow-sm leading-tight">
              LIVRAISON RAPIDE
            </div>
          )}
        </div>

        {/* Favorite Heart Button - Top right */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(product, user);
          }}
          className={`absolute top-2 right-2 p-2 rounded-full shadow-md z-10 transition-all duration-200 active:scale-90 ${
            isFavorite 
              ? 'bg-red-50 text-red-500 hover:bg-red-100' 
              : 'bg-white/90 hover:bg-white text-gray-400 hover:text-red-500'
          }`}
          title={isFavorite ? 'Retirer des favoris' : 'Ajouter à ma liste d\'envies'}
        >
          <Heart size={18} className={isFavorite ? 'fill-red-500 text-red-500' : ''} />
        </button>
        
        {/* Quick Add to Cart - Top right (under Heart) */}
        {!isOutOfStock && !hasVariations && (
          <button 
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!user) {
                setAuthIntent('cart');
                setShowAuthModal(true);
                return;
              }
              addItem(product as any, 1);
              toast.success(`"${product.name}" ajouté au panier !`);
            }}
            className="absolute top-11 right-2 bg-white/90 hover:bg-orange-500 text-orange-500 hover:text-white p-2 rounded-full shadow-md z-10 transition-colors duration-200 active:scale-90"
            title="Ajouter au panier"
          >
            <ShoppingCart size={18} />
          </button>
        )}

        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img 
            src={getResizedImageUrl(product.image, 400) || `https://ui-avatars.com/api/?name=${encodeURIComponent(product.name)}&background=random&size=400`} 
            srcSet={product.image && product.image.startsWith('/api/images/') ? `${getResizedImageUrl(product.image, 200)} 200w, ${getResizedImageUrl(product.image, 300)} 300w, ${getResizedImageUrl(product.image, 400)} 400w, ${getResizedImageUrl(product.image, 600)} 600w` : undefined}
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            width="400"
            height="400"
            className={`w-full h-full object-contain p-2 sm:p-3 drop-shadow-sm group-hover:scale-110 transition-transform duration-500 mix-blend-multiply ${isOutOfStock ? 'opacity-50 grayscale' : ''}`}
            referrerPolicy="no-referrer"
          />

          {/* Out of stock overlay */}
          {isOutOfStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/40 z-10">
              <span className="bg-gray-800 text-white text-sm font-bold px-3 py-1 rounded">
                Rupture de stock
              </span>
            </div>
          )}
        </Link>
      </div>
      
      <div className="p-2 sm:p-3 flex flex-col flex-grow bg-white">
        <Link to={`/product/${product.slug}`} className="text-xs sm:text-sm text-gray-800 hover:text-orange-500 line-clamp-2 mb-1 sm:mb-2 flex-grow font-medium leading-snug">
          {product.name}
        </Link>
        <div className="flex items-center mb-1 sm:mb-2">
          <div className="flex text-orange-400 text-[10px] sm:text-xs">
            {[1, 2, 3, 4, 5].map(star => (
              <Star key={star} fill={star <= Math.round(avgRating) ? "currentColor" : "none"} size={12} className="sm:w-3.5 sm:h-3.5" />
            ))}
          </div>
          <span className="text-[10px] sm:text-xs text-gray-500 ml-1">({reviewsCount})</span>
        </div>
        <div className="flex flex-col mt-auto mb-2 sm:mb-3">
          {isPromo ? (
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <span className="text-xs sm:text-sm text-gray-400 line-through font-normal">
                {formatPrice(product.price)}
              </span>
              <span className="text-base sm:text-lg font-black text-[#FF6B00]">
                {formatPrice(product.promo_price!)}
              </span>
              <span className="bg-[#FF6B00] text-white text-[10px] sm:text-xs font-bold px-1.5 py-0.5 rounded shadow-xs leading-none">
                -{discount}%
              </span>
            </div>
          ) : (
            <div className="text-base sm:text-lg font-bold text-gray-900">{formatPrice(product.price)}</div>
          )}
        </div>

        {isFlashSale && !isOutOfStock && (
          <div className="mb-2 sm:mb-3">
            <div className="text-[10px] sm:text-xs text-gray-700 mb-1 font-medium">
              {product.stock} articles restants
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5 sm:h-2">
              <div 
                className="bg-red-600 h-1.5 sm:h-2 rounded-full transition-all duration-500" 
                style={{ width: `${Math.max(5, Math.min(100, (product.stock / 50) * 100))}%` }}
              ></div>
            </div>
          </div>
        )}

        {!isOutOfStock && (
          <div className="mt-auto pt-2 flex justify-center">
            {hasVariations ? (
              <Link 
                to={`/product/${product.slug}`}
                className="w-[85%] sm:w-full mx-auto bg-gray-800 text-white py-1.5 sm:py-2.5 rounded-lg text-[11px] sm:text-sm font-bold shadow hover:shadow-lg hover:bg-gray-900 transition-all duration-200 flex items-center justify-center tracking-wide"
              >
                Choisir les options
              </Link>
            ) : (
              <button 
                onClick={(e) => {
                  e.preventDefault();
                  if (!user) {
                    setAuthIntent('checkout');
                    setShowAuthModal(true);
                    return;
                  }
                  const directBuyItem = { ...product, quantity: 1 };
                  saveDirectBuyItem(directBuyItem);
                  navigate('/checkout', { state: { directBuyItem } });
                }}
                className="w-[85%] sm:w-full mx-auto bg-orange-500 text-white py-1.5 sm:py-2.5 rounded-lg text-[11px] sm:text-sm font-bold shadow hover:shadow-lg hover:bg-orange-600 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center tracking-wide cursor-pointer"
              >
                Acheter maintenant
              </button>
            )}
          </div>
        )}
      </div>

      <AuthRequiredModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          promo_price: product.promo_price,
          promo_price_start_date: product.promo_price_start_date,
          promo_price_end_date: product.promo_price_end_date,
          stock: product.stock,
          variations: parsedVariations,
          image: product.image
        }}
        quantity={1}
        intent={authIntent}
      />
    </div>
  );
};
