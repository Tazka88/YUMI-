import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Star, Heart, Plus } from 'lucide-react';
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
    <div className="bg-white rounded-xl shadow-[0_1px_6px_rgba(0,0,0,0.06)] hover:shadow-lg transition-all duration-200 overflow-hidden group flex flex-col h-full relative border border-gray-100">
      <div className="relative block aspect-square bg-white overflow-hidden shrink-0">
        {/* Top-left subtle fast delivery tag (if applicable) */}
        {product.is_fast_delivery && (
          <div className="absolute top-2 left-2 z-10 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs leading-tight tracking-wide">
            LIVRAISON RAPIDE
          </div>
        )}

        {/* Top-right Quick Actions: Circular dark "+" button (matching screenshots) + Wishlist Heart */}
        <div className="absolute top-2 right-2 z-10 flex flex-col gap-1.5">
          {!isOutOfStock && !hasVariations ? (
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
              className="w-8 h-8 rounded-full bg-neutral-800/90 hover:bg-[#FF6A00] text-white flex items-center justify-center shadow-sm transition-colors duration-200 active:scale-90 cursor-pointer"
              title="Ajouter au panier"
              aria-label="Ajouter au panier"
            >
              <Plus size={17} strokeWidth={2.5} />
            </button>
          ) : !isOutOfStock && hasVariations ? (
            <Link
              to={`/product/${product.slug}`}
              state={isFlashSale ? { isFlashSale: true } : undefined}
              className="w-8 h-8 rounded-full bg-neutral-800/90 hover:bg-[#FF6A00] text-white flex items-center justify-center shadow-sm transition-colors duration-200 active:scale-90"
              title="Choisir les options"
              aria-label="Choisir les options"
            >
              <Plus size={17} strokeWidth={2.5} />
            </Link>
          ) : null}

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleFavorite(product, user);
            }}
            className={`w-8 h-8 rounded-full flex items-center justify-center shadow-xs transition-all duration-200 active:scale-90 cursor-pointer border ${
              isFavorite
                ? 'bg-red-50 text-red-500 border-red-200 hover:bg-red-100'
                : 'bg-white/95 hover:bg-white text-gray-400 hover:text-red-500 border-gray-200/80'
            }`}
            title={isFavorite ? 'Retirer des favoris' : 'Ajouter à ma liste d\'envies'}
            aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter à ma liste d\'envies'}
          >
            <Heart size={14} className={isFavorite ? 'fill-red-500 text-red-500' : ''} />
          </button>
        </div>

        <Link to={`/product/${product.slug}`} state={isFlashSale ? { isFlashSale: true } : undefined} className="block w-full h-full">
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
            className={`w-full h-full object-contain p-2.5 sm:p-3 group-hover:scale-105 transition-transform duration-300 ${isOutOfStock ? 'opacity-50 grayscale' : ''}`}
            referrerPolicy="no-referrer"
          />

          {/* Out of stock overlay */}
          {isOutOfStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/50 z-10">
              <span className="bg-gray-900 text-white text-xs font-bold px-3 py-1 rounded-md">
                Rupture de stock
              </span>
            </div>
          )}
        </Link>
      </div>
      
      <div className="p-2.5 sm:p-3 flex flex-col flex-grow bg-white border-t border-gray-50">
        <Link to={`/product/${product.slug}`} state={isFlashSale ? { isFlashSale: true } : undefined} className="text-xs sm:text-[13px] text-gray-800 hover:text-[#FF6A00] line-clamp-2 mb-1.5 font-medium leading-snug min-h-[34px]">
          {product.name}
        </Link>

        {reviewsCount > 0 && (
          <div className="flex items-center gap-1 mb-1.5 tabular-nums">
            <Star fill="currentColor" size={12} className="text-[#FF6A00] shrink-0" />
            <span className="text-[11px] font-bold text-gray-800">{avgRating.toFixed(1)}</span>
            <span className="text-[11px] text-gray-400">({reviewsCount})</span>
          </div>
        )}

        <div className="flex flex-col mt-auto mb-2 tabular-nums">
          {isPromo ? (
            <>
              <span className="text-[15px] sm:text-base font-extrabold text-gray-900 leading-tight">
                {formatPrice(product.promo_price!)}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span className="text-[11px] sm:text-xs text-gray-400 line-through font-normal">
                  {formatPrice(product.price)}
                </span>
                <span className="bg-emerald-700 text-white text-[10px] font-bold px-1.5 py-0.5 rounded leading-none">
                  -{discount}%
                </span>
              </div>
            </>
          ) : (
            <div className="text-[15px] sm:text-base font-extrabold text-gray-900 leading-tight">
              {formatPrice(product.price)}
            </div>
          )}
        </div>

        {isFlashSale && !isOutOfStock && (
          <div className="mb-2 tabular-nums">
            <div className="text-[10px] text-gray-600 mb-1 font-medium">
              {product.stock} articles restants
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div 
                className="bg-[#FF6A00] h-1.5 rounded-full transition-all duration-500" 
                style={{ width: `${Math.max(5, Math.min(100, (product.stock / 50) * 100))}%` }}
              ></div>
            </div>
          </div>
        )}

        {!isOutOfStock && (
          <div className="mt-auto pt-1">
            {hasVariations ? (
              <Link 
                to={`/product/${product.slug}`}
                state={isFlashSale ? { isFlashSale: true } : undefined}
                className="w-full bg-gray-900 text-white py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-bold hover:bg-gray-800 transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Choisir les options</span>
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
                className="w-full bg-[#FF6A00] text-white py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-bold hover:bg-orange-600 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShoppingCart size={13} />
                <span>Acheter maintenant</span>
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
