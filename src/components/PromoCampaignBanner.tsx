import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Flame,
  Pause,
  Play,
  Refrigerator,
  ShieldCheck,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import { Product } from '../store/cartStore';
import { fetchWithCache, getResizedImageUrl } from '../lib/utils';
import {
  calculateDiscountPercentage,
  formatPrice,
  getProductEffectivePrice,
  isPromoActive,
} from '../utils/formatPrice';

type ProductWithMeta = Product & {
  created_at?: string;
  brand_id?: number | null;
  brand_name?: string | null;
};

interface PromoCampaignBannerProps {
  promotions: Product[];
  newProducts: Product[];
  popularProducts: Product[];
  bestSellers: Product[];
  brandsCount: number;
}

interface CampaignSlide {
  id: string;
  kicker: string;
  headline: string;
  subheadline: string;
  badgeMain: string | null;
  badgeSecondary: string;
  ctaLabel: string;
  ctaHref: string;
  ctaVariant: 'yellow' | 'white';
  gradientClass: string;
  accentGlowClass: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  products: Product[];
}

const AUTOPLAY_INTERVAL_MS = 6000;

function getRealDiscountPct(product: Product): number {
  if (!isPromoActive(product)) return 0;
  return calculateDiscountPercentage(product.price, product.promo_price);
}

function getMaxDiscountPct(products: Product[]): number {
  return products.reduce((max, p) => Math.max(max, getRealDiscountPct(p)), 0);
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getCreatedTimestamp(product: ProductWithMeta): number {
  if (product.created_at) {
    const ts = Date.parse(product.created_at);
    if (!Number.isNaN(ts)) return ts;
  }
  return 0;
}

function deduplicateValidProducts(items: Product[], limit = 40): ProductWithMeta[] {
  const seen = new Set<string>();
  const result: ProductWithMeta[] = [];
  for (const item of items) {
    if (!item || !item.id || !item.slug || !item.image) continue;
    const key = String(item.id);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item as ProductWithMeta);
    if (result.length >= limit) break;
  }
  return result;
}

function sortByAvailabilityAndRecency(items: ProductWithMeta[]): ProductWithMeta[] {
  return [...items].sort((a, b) => {
    const stockA = Number(a.stock) > 0 ? 1 : 0;
    const stockB = Number(b.stock) > 0 ? 1 : 0;
    if (stockA !== stockB) return stockB - stockA;
    const tsDiff = getCreatedTimestamp(b) - getCreatedTimestamp(a);
    if (tsDiff !== 0) return tsDiff;
    return Number(b.id) - Number(a.id);
  });
}

function getBrandKey(product: ProductWithMeta): string | null {
  if (product.brand_id) return `id:${product.brand_id}`;
  if (product.brand_name && product.brand_name.trim()) {
    return `name:${product.brand_name.trim().toLowerCase()}`;
  }
  return null;
}

function pickVariedRecentProducts(
  candidates: ProductWithMeta[],
  options: {
    count?: number;
    usedIds: Set<string>;
    seed: number;
    recentWindow?: number;
    pinLatestCount?: number;
    preferBrandDiversity?: boolean;
  }
): Product[] {
  const {
    count = 4,
    usedIds,
    seed,
    recentWindow = 20,
    pinLatestCount = 0,
    preferBrandDiversity = true,
  } = options;

  const valid = deduplicateValidProducts(candidates, 120);
  if (valid.length === 0) return [];

  const inStock = valid.filter((p) => Number(p.stock) > 0);
  const basePool = inStock.length >= count ? inStock : valid;
  const sortedNewest = sortByAvailabilityAndRecency(basePool);

  // Prefer products not yet used in earlier slides
  const unused = sortedNewest.filter((p) => !usedIds.has(String(p.id)));
  const pool = unused.length >= count ? unused : sortedNewest;

  const selected: ProductWithMeta[] = [];
  const selectedIds = new Set<string>();
  const usedBrands = new Set<string>();

  const trySelectFrom = (list: ProductWithMeta[], enforceBrandDiversity: boolean) => {
    for (const item of list) {
      if (selected.length >= count) break;
      const idKey = String(item.id);
      if (selectedIds.has(idKey)) continue;
      const brandKey = getBrandKey(item);
      if (enforceBrandDiversity && brandKey && usedBrands.has(brandKey)) continue;

      selected.push(item);
      selectedIds.add(idKey);
      if (brandKey) usedBrands.add(brandKey);
    }
  };

  // Pin 1-2 ultra-recent arrivals (shuffled among the latest 6) when requested
  if (pinLatestCount > 0) {
    const ultraLatest = seededShuffle(pool.slice(0, Math.min(6, pool.length)), seed + 7);
    const cappedUltra = ultraLatest.slice(0, pinLatestCount);
    trySelectFrom(cappedUltra, preferBrandDiversity);
  }

  // Rotate across the recent window so every visit highlights fresh products
  const recentSlice = pool.slice(0, Math.min(recentWindow, pool.length));
  const rotatedRecent = seededShuffle(recentSlice, seed);
  trySelectFrom(rotatedRecent, preferBrandDiversity);

  // Relax brand diversity if fewer than `count` items matched
  if (selected.length < count) {
    trySelectFrom(rotatedRecent, false);
  }

  // Final fallback from the remaining sorted pool
  if (selected.length < count) {
    trySelectFrom(seededShuffle(pool, seed + 31), false);
  }

  for (const item of selected) {
    usedIds.add(String(item.id));
  }

  return selected;
}

export default function PromoCampaignBanner({
  promotions,
  newProducts,
  popularProducts,
  bestSellers,
  brandsCount,
}: PromoCampaignBannerProps) {
  const [visitSeed, setVisitSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + Date.now());
  const [recentCatalogProducts, setRecentCatalogProducts] = useState<ProductWithMeta[]>([]);
  const [deepPromos, setDeepPromos] = useState<ProductWithMeta[]>([]);
  const [electroProducts, setElectroProducts] = useState<ProductWithMeta[]>([]);
  const [highTechProducts, setHighTechProducts] = useState<ProductWithMeta[]>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<'next' | 'prev'>('next');
  const [isPaused, setIsPaused] = useState(false);
  const [manualPause, setManualPause] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  // Detect prefers-reduced-motion cleanly
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Fetch recent & category-specific promotional slices
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    const loadCampaignInventory = async () => {
      try {
        const [newestRes, promoRes, elecRes, elecPromoRes, telRes, infoRes, telPromoRes, infoPromoRes] = await Promise.all([
          fetchWithCache('/api/products?sort=newest&limit=36', { signal, maxAge: 60000 }).catch(() => []),
          fetchWithCache('/api/products?promo_active=true&sort=newest&limit=40', { signal, maxAge: 60000 }).catch(() => []),
          fetchWithCache('/api/products?category=electromenager&sort=newest&limit=20', { signal, maxAge: 60000 }).catch(() => []),
          fetchWithCache('/api/products?category=electromenager&promo_active=true&sort=newest&limit=12', { signal, maxAge: 60000 }).catch(() => []),
          fetchWithCache('/api/products?category=telephone&sort=newest&limit=16', { signal, maxAge: 60000 }).catch(() => []),
          fetchWithCache('/api/products?category=informatique&sort=newest&limit=16', { signal, maxAge: 60000 }).catch(() => []),
          fetchWithCache('/api/products?category=telephone&promo_active=true&sort=newest&limit=10', { signal, maxAge: 60000 }).catch(() => []),
          fetchWithCache('/api/products?category=informatique&promo_active=true&sort=newest&limit=10', { signal, maxAge: 60000 }).catch(() => []),
        ]);

        if (signal.aborted) return;

        if (Array.isArray(newestRes)) {
          setRecentCatalogProducts(deduplicateValidProducts(newestRes, 40));
        }

        if (Array.isArray(promoRes)) {
          setDeepPromos(deduplicateValidProducts(promoRes, 45));
        }

        const combinedElec = [
          ...(Array.isArray(elecRes) ? elecRes : []),
          ...(Array.isArray(elecPromoRes) ? elecPromoRes : []),
        ];
        setElectroProducts(sortByAvailabilityAndRecency(deduplicateValidProducts(combinedElec, 28)));

        const combinedTech = [
          ...(Array.isArray(telRes) ? telRes : []),
          ...(Array.isArray(infoRes) ? infoRes : []),
          ...(Array.isArray(telPromoRes) ? telPromoRes : []),
          ...(Array.isArray(infoPromoRes) ? infoPromoRes : []),
        ];
        setHighTechProducts(sortByAvailabilityAndRecency(deduplicateValidProducts(combinedTech, 32)));
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.warn('PromoCampaignBanner fetch error:', err);
        }
      }
    };

    loadCampaignInventory();
    return () => controller.abort();
  }, []);

  // Build real-data-driven commercial campaigns prioritizing newly added products & variety across slides
  const campaigns = useMemo<CampaignSlide[]>(() => {
    const usedIds = new Set<string>();

    const allPromosPool = sortByAvailabilityAndRecency(
      deduplicateValidProducts([...deepPromos, ...promotions], 60)
    );
    const activeDiscountPool = allPromosPool.filter((p) => getRealDiscountPct(p) > 0);
    const topPromoProducts = pickVariedRecentProducts(
      activeDiscountPool.length > 0 ? activeDiscountPool : allPromosPool,
      {
        count: 4,
        usedIds,
        seed: visitSeed + 101,
        recentWindow: 24,
        preferBrandDiversity: true,
      }
    );
    const maxRealPromoPct = getMaxDiscountPct(topPromoProducts);

    const elecCandidates =
      electroProducts.length > 0
        ? electroProducts
        : deduplicateValidProducts([...recentCatalogProducts, ...activeDiscountPool, ...bestSellers], 24);
    const elecPool = pickVariedRecentProducts(elecCandidates, {
      count: 4,
      usedIds,
      seed: visitSeed + 202,
      recentWindow: 20,
      pinLatestCount: 1,
      preferBrandDiversity: true,
    });
    const maxElecPct = getMaxDiscountPct(elecPool);

    const techCandidates =
      highTechProducts.length > 0
        ? highTechProducts
        : deduplicateValidProducts([...recentCatalogProducts, ...activeDiscountPool, ...popularProducts], 24);
    const techPool = pickVariedRecentProducts(techCandidates, {
      count: 4,
      usedIds,
      seed: visitSeed + 303,
      recentWindow: 20,
      pinLatestCount: 1,
      preferBrandDiversity: true,
    });
    const maxTechPct = getMaxDiscountPct(techPool);

    // Slide 4: Strictly showcase the most recently added products on the site
    const newestPool = pickVariedRecentProducts(
      [...recentCatalogProducts, ...newProducts],
      {
        count: 4,
        usedIds,
        seed: visitSeed + 404,
        recentWindow: 20,
        pinLatestCount: 2,
        preferBrandDiversity: true,
      }
    );
    const maxNewPct = getMaxDiscountPct(newestPool);

    // Slide 5: Fresh mix of recent products + popular / best-sellers across distinct brands
    const brandValuePool = pickVariedRecentProducts(
      [...recentCatalogProducts, ...bestSellers, ...popularProducts, ...activeDiscountPool],
      {
        count: 4,
        usedIds,
        seed: visitSeed + 505,
        recentWindow: 28,
        pinLatestCount: 1,
        preferBrandDiversity: true,
      }
    );
    const maxBrandValuePct = getMaxDiscountPct(brandValuePool);

    const slides: CampaignSlide[] = [
      {
        id: 'promos-selection',
        kicker: 'Opération Bonnes Affaires',
        headline:
          maxRealPromoPct > 0
            ? `Jusqu'à -${maxRealPromoPct}% sur une sélection Zorando`
            : 'Les meilleures offres du moment en Algérie',
        subheadline:
          'Des prix réduits vérifiés en Dinars Algériens sur l’équipement du quotidien.',
        badgeMain: maxRealPromoPct > 0 ? `-${maxRealPromoPct}%` : 'Bons Plans',
        badgeSecondary: 'Offres vérifiées',
        ctaLabel: "J'en profite",
        ctaHref: '/category/all?special_offers=true&title=Offres+Sp%C3%A9ciales',
        ctaVariant: 'yellow',
        gradientClass: 'from-[#FF6A00] via-[#EF441B] to-[#C81E1E]',
        accentGlowClass: 'bg-amber-300/25',
        icon: Flame,
        products: topPromoProducts,
      },
      {
        id: 'promos-electromenager',
        kicker: 'Promotions Électroménager',
        headline: 'Équipez votre maison aux meilleurs prix en Algérie',
        subheadline:
          'Cuisine, café, préparation culinaire et petit électroménager garanti en stock.',
        badgeMain: maxElecPct > 0 ? `-${maxElecPct}%` : 'Électroménager',
        badgeSecondary: 'Grandes marques cuisine',
        ctaLabel: 'Découvrir les offres',
        ctaHref: '/category/electromenager',
        ctaVariant: 'white',
        gradientClass: 'from-[#EA580C] via-[#DC2626] to-[#991B1B]',
        accentGlowClass: 'bg-orange-200/25',
        icon: Refrigerator,
        products: elecPool,
      },
      {
        id: 'promos-hightech',
        kicker: 'High-Tech & Accessoires',
        headline: 'High-tech, TV Box, audio & accessoires connectés',
        subheadline:
          'Des équipements fiables livrés rapidement chez vous avec paiement à la réception.',
        badgeMain: maxTechPct > 0 ? `-${maxTechPct}%` : 'High-Tech',
        badgeSecondary: 'Tech & Accessoires',
        ctaLabel: "J'en profite",
        ctaHref: '/category/telephone',
        ctaVariant: 'yellow',
        gradientClass: 'from-[#F97316] via-[#E11D48] to-[#9F1239]',
        accentGlowClass: 'bg-yellow-300/25',
        icon: Cpu,
        products: techPool,
      },
      {
        id: 'nouveautes-zorando',
        kicker: 'Nouveautés & Meilleurs Prix',
        headline: 'Découvrez les nouveautés Zorando',
        subheadline:
          'Nouveaux arrivages en stock réel : comparez et commandez en 2 clics.',
        badgeMain: maxNewPct > 0 ? `-${maxNewPct}%` : 'Nouveau',
        badgeSecondary: 'Derniers arrivages',
        ctaLabel: 'Découvrir les offres',
        ctaHref: '/category/all?sort=newest&title=Nouveaut%C3%A9s',
        ctaVariant: 'white',
        gradientClass: 'from-[#FF5500] via-[#E63917] to-[#B91C1C]',
        accentGlowClass: 'bg-amber-200/25',
        icon: Sparkles,
        products: newestPool,
      },
      {
        id: 'grandes-marques-58-wilayas',
        kicker: 'Livraison 58 Wilayas',
        headline: 'Les grandes marques à prix abordables partout en Algérie',
        subheadline: `${
          brandsCount > 0 ? `${brandsCount} marques authentiques` : 'Grandes marques officielles'
        } • Paiement à la livraison dans les 58 wilayas.`,
        badgeMain: maxBrandValuePct > 0 ? `-${maxBrandValuePct}%` : '58 Wilayas',
        badgeSecondary: 'Marques officielles',
        ctaLabel: 'Découvrir les offres',
        ctaHref: '/brands',
        ctaVariant: 'yellow',
        gradientClass: 'from-[#D9480F] via-[#E03131] to-[#861919]',
        accentGlowClass: 'bg-yellow-300/20',
        icon: Award,
        products: brandValuePool,
      },
    ];

    return slides.filter((slide) => slide.products.length > 0);
  }, [
    visitSeed,
    recentCatalogProducts,
    deepPromos,
    promotions,
    electroProducts,
    highTechProducts,
    newProducts,
    popularProducts,
    bestSellers,
    brandsCount,
  ]);

  // Keep activeIndex in bounds when slides array updates
  useEffect(() => {
    if (campaigns.length > 0 && activeIndex >= campaigns.length) {
      setActiveIndex(0);
    }
  }, [campaigns.length, activeIndex]);

  // Autoplay rotation every 6 seconds (pauses on hover, focus, manual pause, or reduced motion)
  useEffect(() => {
    if (campaigns.length <= 1 || isPaused || manualPause || prefersReducedMotion) {
      return;
    }
    const timer = window.setInterval(() => {
      const nextIdx = (activeIndex + 1) % campaigns.length;
      setSlideDirection('next');
      setActiveIndex(nextIdx);
      if (nextIdx === 0) {
        setVisitSeed((s) => s + 137);
      }
    }, AUTOPLAY_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [activeIndex, campaigns.length, isPaused, manualPause, prefersReducedMotion]);

  if (campaigns.length === 0) {
    return null;
  }

  const currentSlide = campaigns[activeIndex] || campaigns[0];
  const SlideIcon = currentSlide.icon;
  const maxTickerDiscount = getMaxDiscountPct(
    deepPromos.length > 0 ? deepPromos : promotions
  );

  const goToSlide = (targetIdx: number, direction?: 'next' | 'prev') => {
    const normalized = (targetIdx + campaigns.length) % campaigns.length;
    setSlideDirection(
      direction || (normalized >= activeIndex ? 'next' : 'prev')
    );
    setActiveIndex(normalized);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    const dy = e.changedTouches[0].clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goToSlide(activeIndex + 1, 'next');
      else goToSlide(activeIndex - 1, 'prev');
    }
  };

  const tickerItems = [
    maxTickerDiscount > 0
      ? `Jusqu'à -${maxTickerDiscount}% sur une sélection de produits`
      : 'Sélection offres spéciales Zorando',
    'Les meilleurs prix en Algérie',
    'Promotions électroménager & cuisine',
    'High-tech & accessoires en stock',
    'Livraison dans les 58 wilayas',
    'Paiement à la livraison 100% sécurisé',
  ];

  return (
    <section
      aria-label="Campagnes promotionnelles ZORANDO"
      className="my-6 sm:my-8 relative rounded-2xl overflow-hidden shadow-lg border border-orange-500/25 select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Animated gradient backdrop container */}
      <div
        className={`relative bg-gradient-to-br ${currentSlide.gradientClass} transition-colors duration-700 text-white`}
      >
        {/* Decorative ambient glow circles (GPU light, pointer-events-none) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-24 -left-16 w-72 h-72 rounded-full blur-3xl ${currentSlide.accentGlowClass} transition-all duration-700`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-1/4 w-80 h-80 rounded-full blur-3xl bg-black/20"
        />

        {/* Top scrolling announcement ticker */}
        <div className="promo-ticker-wrapper relative z-10 bg-black/20 border-b border-white/15 py-2 overflow-hidden">
          <div className="promo-ticker-track">
            {[...tickerItems, ...tickerItems].map((msg, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-2 px-5 text-[11px] sm:text-xs font-bold tracking-wide text-amber-100 whitespace-nowrap"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0" />
                {msg}
              </span>
            ))}
          </div>
        </div>

        {/* Main Campaign Showcase Content */}
        <div
          key={`${currentSlide.id}-${activeIndex}`}
          className={`relative z-10 px-4 py-5 sm:px-7 sm:py-6 lg:px-9 lg:py-7 ${
            slideDirection === 'next' ? 'promo-slide-next' : 'promo-slide-prev'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-center">
            {/* Left Commercial Column (5 cols on lg) */}
            <div className="lg:col-span-5 flex flex-col items-start text-left">
              {/* Top Kicker + Animated Real Discount Badge */}
              <div
                className="promo-stagger-item flex flex-wrap items-center gap-2.5 mb-3"
                style={{ animationDelay: '0ms' }}
              >
                <span className="promo-text-bounce inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 backdrop-blur-xs border border-white/25 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-white shadow-sm">
                  <SlideIcon size={14} className="text-amber-300 shrink-0" />
                  {currentSlide.kicker}
                </span>

                {currentSlide.badgeMain && (
                  <span className="promo-badge-zoom inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-300 text-gray-950 text-xs sm:text-sm font-black tracking-tight shadow-md">
                    <Tag size={13} className="shrink-0" />
                    {currentSlide.badgeMain}
                  </span>
                )}
              </div>

              {/* Bold Commercial Headline */}
              <h2
                className="promo-stagger-item text-2xl sm:text-3xl xl:text-[34px] font-black leading-[1.12] tracking-tight text-white drop-shadow-sm"
                style={{ animationDelay: '70ms' }}
              >
                {currentSlide.headline}
              </h2>

              {/* Concise Subheadline */}
              <p
                className="promo-stagger-item mt-2.5 text-sm sm:text-[15px] text-white/90 leading-relaxed max-w-xl font-medium"
                style={{ animationDelay: '130ms' }}
              >
                {currentSlide.subheadline}
              </p>

              {/* Reassurance Pills (Real Zorando promises) */}
              <div
                className="promo-stagger-item flex flex-wrap items-center gap-2 mt-3.5 text-[11px] sm:text-xs font-semibold text-white/95"
                style={{ animationDelay: '180ms' }}
              >
                <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-white/15">
                  <Truck size={13} className="text-amber-300 shrink-0" />
                  58 Wilayas
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-white/15">
                  <ShieldCheck size={13} className="text-amber-300 shrink-0" />
                  Paiement à la livraison
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-white/15">
                  {currentSlide.badgeSecondary}
                </span>
              </div>

              {/* Luminous Primary CTA Button */}
              <div
                className="promo-stagger-item w-full sm:w-auto mt-5 flex flex-wrap items-center gap-3"
                style={{ animationDelay: '220ms' }}
              >
                <Link
                  to={currentSlide.ctaHref}
                  className={`promo-cta-glow w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 min-h-[46px] rounded-xl font-extrabold text-sm sm:text-base transition-transform duration-200 active:scale-[0.98] ${
                    currentSlide.ctaVariant === 'yellow'
                      ? 'bg-[#FACC15] hover:bg-[#FDE047] text-gray-950 shadow-xl'
                      : 'bg-white hover:bg-orange-50 text-[#B91C1C] shadow-xl'
                  }`}
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight size={18} className="shrink-0" />
                </Link>
              </div>
            </div>

            {/* Right Visual Product Showcase Strip (7 cols on lg - inspired by Jumia reference strip) */}
            <div className="lg:col-span-7">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                {currentSlide.products.slice(0, 4).map((product, idx) => {
                  const realDiscount = getRealDiscountPct(product);
                  const effectivePrice = getProductEffectivePrice(product);
                  const regularPrice = Number(product.price) || 0;
                  const hasRealDiscount = realDiscount > 0 && regularPrice > effectivePrice;

                  return (
                    <Link
                      key={product.id}
                      to={`/product/${product.slug}`}
                      style={{ animationDelay: `${110 + idx * 65}ms` }}
                      className="promo-stagger-item group bg-white rounded-xl p-2.5 sm:p-3 flex flex-col justify-between shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 border border-white/80 text-gray-900"
                    >
                      {/* Product Thumbnail with real discount pill */}
                      <div className="relative aspect-square w-full rounded-lg bg-white overflow-hidden mb-2 flex items-center justify-center">
                        {hasRealDiscount ? (
                          <span className="promo-badge-zoom absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] sm:text-[11px] font-black shadow-sm">
                            -{realDiscount}%
                          </span>
                        ) : product.is_new ? (
                          <span className="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded-md bg-[#FF6A00] text-white text-[10px] font-extrabold shadow-sm">
                            Nouveau
                          </span>
                        ) : null}

                        <img
                          src={getResizedImageUrl(product.image, 320)}
                          alt={product.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-contain p-1.5 group-hover:scale-105 transition-transform duration-300"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      {/* Product Title + DZD Pricing */}
                      <div className="flex flex-col flex-1 justify-between min-w-0">
                        <h3 className="text-[11px] sm:text-xs font-semibold text-gray-800 line-clamp-2 leading-snug group-hover:text-[#FF6A00] transition-colors">
                          {product.name}
                        </h3>

                        <div className="mt-2 pt-1.5 border-t border-gray-100">
                          <div className="text-xs sm:text-sm font-black text-gray-950 leading-tight">
                            {formatPrice(effectivePrice)}
                          </div>
                          {hasRealDiscount && (
                            <div className="text-[10px] sm:text-[11px] text-gray-400 line-through font-medium mt-0.5">
                              {formatPrice(regularPrice)}
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Navigation Bar: Arrows, Animated Indicator Pills & Pause Toggle */}
          {campaigns.length > 1 && (
            <div className="mt-5 pt-3.5 border-t border-white/15 flex items-center justify-between gap-3">
              {/* Slide Progress Pills */}
              <div
                className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto hide-scrollbar py-0.5"
                role="tablist"
                aria-label="Choisir une campagne promotionnelle"
              >
                {campaigns.map((slide, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Afficher la campagne : ${slide.kicker}`}
                      onClick={() => goToSlide(idx)}
                      className={`relative h-2.5 rounded-full overflow-hidden transition-all duration-300 cursor-pointer ${
                        isActive
                          ? 'w-10 sm:w-12 bg-white/30'
                          : 'w-2.5 bg-white/40 hover:bg-white/70'
                      }`}
                    >
                      {isActive && (
                        <span
                          key={`progress-${activeIndex}-${isPaused}-${manualPause}`}
                          className={`block h-full w-full bg-amber-300 rounded-full ${
                            !isPaused && !manualPause && !prefersReducedMotion
                              ? 'promo-progress-fill'
                              : ''
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
                <span className="ml-2 text-[11px] font-bold text-white/85 hidden sm:inline whitespace-nowrap">
                  {activeIndex + 1} / {campaigns.length}
                </span>
              </div>

              {/* Manual Arrow Controls + Play/Pause */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setManualPause((p) => !p)}
                  aria-label={
                    manualPause
                      ? 'Reprendre le défilement automatique'
                      : 'Mettre en pause le défilement'
                  }
                  title={manualPause ? 'Reprendre' : 'Pause'}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/25 hover:bg-black/40 border border-white/25 text-white flex items-center justify-center transition cursor-pointer"
                >
                  {manualPause ? <Play size={14} /> : <Pause size={14} />}
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(activeIndex - 1, 'prev')}
                  aria-label="Campagne précédente"
                  title="Campagne précédente"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/20 hover:bg-white text-white hover:text-gray-900 border border-white/25 flex items-center justify-center transition cursor-pointer active:scale-95"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(activeIndex + 1, 'next')}
                  aria-label="Campagne suivante"
                  title="Campagne suivante"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/20 hover:bg-white text-white hover:text-gray-900 border border-white/25 flex items-center justify-center transition cursor-pointer active:scale-95"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
