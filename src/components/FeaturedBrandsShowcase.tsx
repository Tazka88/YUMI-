import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Store } from 'lucide-react';
import { Product } from '../store/cartStore';
import { fetchWithCache, getResizedImageUrl } from '../lib/utils';
import { formatPrice, getProductEffectivePrice } from '../utils/formatPrice';

import ninjaBannerImg from '../assets/images/brand_banner_ninja_1796415452833.jpg';
import delonghiBannerImg from '../assets/images/brand_banner_delonghi_1796415452805.jpg';
import moulinexBannerImg from '../assets/images/brand_banner_moulinex_1796415452869.jpg';
import sonashiBannerImg from '../assets/images/brand_banner_sonashi_1796415453617.jpg';
import silvercrestBannerImg from '../assets/images/brand_banner_silvercrest_1796415453587.jpg';
import kitchenlabBannerImg from '../assets/images/brand_banner_kitchenlab_1796415454844.jpg';
import bergmannBannerImg from '../assets/images/cat_electromenager_1793875331132.jpg';
import hocoBannerImg from '../assets/images/cat_telephonie_1793875329557.jpg';

export interface BrandSummary {
  id: number | string;
  name: string;
  slug: string;
  image?: string | null;
}

interface BrandMetaConfig {
  matchKeys: string[];
  displayName: string;
  kicker: string;
  tagline: string;
  bannerImage: string;
  priority: number;
}

const CURATED_BRAND_CONFIG: BrandMetaConfig[] = [
  {
    matchKeys: ['ninja', 'cuisine-ninja-algerie'],
    displayName: 'Ninja',
    kicker: 'CUISSON & AIR FRYER',
    tagline: 'Découvrez la puissance Ninja',
    bannerImage: ninjaBannerImg,
    priority: 1,
  },
  {
    matchKeys: ['delonghi', "de'longhi", 'cafe-delonghi-algerie'],
    displayName: "De'Longhi",
    kicker: 'CAFÉ & ESPRESSO',
    tagline: "L'art du café à la maison",
    bannerImage: delonghiBannerImg,
    priority: 2,
  },
  {
    matchKeys: ['moulinex', 'electromenager-moulinex-algerie'],
    displayName: 'Moulinex',
    kicker: 'CUISINE QUOTIDIENNE',
    tagline: 'Simplifiez votre quotidien',
    bannerImage: moulinexBannerImg,
    priority: 3,
  },
  {
    matchKeys: ['sonashi', 'electromenager-sonashi-algerie'],
    displayName: 'Sonashi',
    kicker: 'MAISON & ENTRETIEN',
    tagline: "L'équipement de votre maison",
    bannerImage: sonashiBannerImg,
    priority: 4,
  },
  {
    matchKeys: ['silvercrest', 'electromenager-silvercrest-algerie'],
    displayName: 'SilverCrest',
    kicker: 'PRÉPARATION CULINAIRE',
    tagline: 'Performance et fiabilité cuisine',
    bannerImage: silvercrestBannerImg,
    priority: 5,
  },
  {
    matchKeys: ['kitchenlab', 'kitchen lab', 'kitchenlab-electromenager-algerie'],
    displayName: 'Kitchen Lab',
    kicker: 'ÉLECTROMÉNAGER MALIN',
    tagline: "L'allié malin de votre cuisine",
    bannerImage: kitchenlabBannerImg,
    priority: 6,
  },
  {
    matchKeys: ['bergmann', 'bergmann-algerie'],
    displayName: 'Bergmann',
    kicker: 'ROBOTS & PÂTISSERIE',
    tagline: 'Puissance et précision culinaire',
    bannerImage: bergmannBannerImg,
    priority: 7,
  },
  {
    matchKeys: ['hoco', 'accessoires-hoco-algerie'],
    displayName: 'Hoco',
    kicker: 'HIGH-TECH & ACCESSOIRES',
    tagline: 'Accessoires et high-tech',
    bannerImage: hocoBannerImg,
    priority: 8,
  },
];

function matchBrandMeta(brand: BrandSummary): BrandMetaConfig | null {
  const normalizedName = (brand.name || '').toLowerCase().trim();
  const normalizedSlug = (brand.slug || '').toLowerCase().trim();
  for (const cfg of CURATED_BRAND_CONFIG) {
    if (
      cfg.matchKeys.some(
        (key) => normalizedName.includes(key) || normalizedSlug.includes(key)
      )
    ) {
      return cfg;
    }
  }
  return null;
}

interface FeaturedBrandsShowcaseProps {
  brands: BrandSummary[];
}

export default function FeaturedBrandsShowcase({ brands }: FeaturedBrandsShowcaseProps) {
  const [brandProductsMap, setBrandProductsMap] = useState<Record<string, Product[]>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [isHovered, setIsHovered] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const [manualPause, setManualPause] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);

  // Select curated featured brands from live Zorando brands list, keeping real DB slugs & logos
  const featuredBrands = useMemo(() => {
    if (!Array.isArray(brands) || brands.length === 0) return [];

    const matched: Array<{
      brand: BrandSummary;
      displayName: string;
      kicker: string;
      tagline: string;
      bannerImage: string;
      priority: number;
    }> = [];

    const usedSlugs = new Set<string>();

    for (const b of brands) {
      if (!b?.slug) continue;
      const cfg = matchBrandMeta(b);
      if (cfg && !usedSlugs.has(b.slug)) {
        usedSlugs.add(b.slug);
        matched.push({
          brand: b,
          displayName: cfg.displayName,
          kicker: cfg.kicker,
          tagline: cfg.tagline,
          bannerImage: cfg.bannerImage,
          priority: cfg.priority,
        });
      }
    }

    matched.sort((a, b) => a.priority - b.priority);
    return matched;
  }, [brands]);

  // Respect user's reduced-motion preference
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Fetch 4 real products per featured brand (cached via fetchWithCache)
  useEffect(() => {
    if (featuredBrands.length === 0) return;
    const controller = new AbortController();
    const signal = controller.signal;

    const loadBrandProducts = async () => {
      try {
        const entries = await Promise.all(
          featuredBrands.map(async ({ brand }) => {
            try {
              const data: any = await fetchWithCache(
                `/api/products?brand=${encodeURIComponent(brand.slug)}&limit=8`,
                { signal, maxAge: 180000 }
              );
              const list: Product[] = Array.isArray(data) ? data : (data?.products || []);
              // Prioritize in-stock items with images
              const sorted = [...list]
                .filter((p) => p && p.slug && p.image)
                .sort((a, b) => (Number(b.stock) > 0 ? 1 : 0) - (Number(a.stock) > 0 ? 1 : 0));
              return [brand.slug, sorted.slice(0, 4)] as const;
            } catch {
              return [brand.slug, [] as Product[]] as const;
            }
          })
        );

        if (signal.aborted) return;
        const map: Record<string, Product[]> = {};
        for (const [slug, prods] of entries) {
          map[slug] = prods;
        }
        setBrandProductsMap(map);
      } catch {
        // Silent resilience
      }
    };

    loadBrandProducts();
    return () => controller.abort();
  }, [featuredBrands]);

  // Gentle slow auto-scroll across brand showcase cards (pauses on hover, touch, manual pause, or reduced motion)
  useEffect(() => {
    if (
      featuredBrands.length <= 2 ||
      isHovered ||
      isTouching ||
      manualPause ||
      prefersReducedMotion
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 16) return;

      if (el.scrollLeft >= maxScroll - 20) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        const step = el.clientWidth >= 900 ? el.clientWidth + 20 : Math.round(el.clientWidth * 0.9);
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    }, 5500);

    return () => window.clearInterval(timer);
  }, [featuredBrands.length, isHovered, isTouching, manualPause, prefersReducedMotion]);

  if (featuredBrands.length === 0) {
    return null;
  }

  const scrollTrack = (direction: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;
    const step = el.clientWidth >= 900 ? el.clientWidth + 20 : Math.max(280, Math.round(el.clientWidth * 0.88));
    if (direction === 'left' && el.scrollLeft <= 12) {
      el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
      return;
    }
    if (direction === 'right' && el.scrollLeft >= el.scrollWidth - el.clientWidth - 12) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  return (
    <section
      aria-labelledby="featured-brands-heading"
      className="my-6 sm:my-8"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4 sm:mb-5 px-0.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FF6A00]">
            <Store size={14} className="shrink-0" />
            <span>Univers des marques</span>
            <span aria-hidden="true" className="text-gray-300">·</span>
            <span className="text-gray-500">Livraison 58 wilayas</span>
          </div>
          <h2
            id="featured-brands-heading"
            className="text-xl sm:text-2xl font-extrabold text-gray-950 tracking-tight mt-0.5"
          >
            Découvrez nos grandes marques
          </h2>
        </div>

        {/* Navigation Controls & Crawlable Brands Index Link */}
        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setManualPause((p) => !p)}
              aria-label={manualPause ? 'Reprendre le défilement' : 'Mettre en pause le défilement'}
              title={manualPause ? 'Reprendre' : 'Pause'}
              className="w-9 h-9 rounded-full border border-gray-200 bg-white text-gray-600 hover:border-[#FF6A00] hover:text-[#FF6A00] flex items-center justify-center shadow-xs transition cursor-pointer"
            >
              {manualPause ? <Play size={14} /> : <Pause size={14} />}
            </button>
            <button
              type="button"
              onClick={() => scrollTrack('left')}
              aria-label="Marques précédentes"
              title="Précédent"
              className="w-9 h-9 rounded-full border border-gray-200 bg-white text-gray-700 hover:border-[#FF6A00] hover:text-[#FF6A00] flex items-center justify-center shadow-xs transition cursor-pointer active:scale-95"
            >
              <ChevronLeft size={17} />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack('right')}
              aria-label="Marques suivantes"
              title="Suivant"
              className="w-9 h-9 rounded-full border border-gray-200 bg-white text-gray-700 hover:border-[#FF6A00] hover:text-[#FF6A00] flex items-center justify-center shadow-xs transition cursor-pointer active:scale-95"
            >
              <ChevronRight size={17} />
            </button>
          </div>

          <Link
            to="/brands"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#FF6A00] hover:text-[#e65c00] ml-1.5 whitespace-nowrap shrink-0"
          >
            <span>Toutes les marques</span>
            <ChevronRight size={15} />
          </Link>
        </div>
      </div>

      {/* Horizontal Pair Showcase Track (2 full cards side-by-side on desktop, smooth scroll on mobile) */}
      <div
        ref={trackRef}
        onTouchStart={() => setIsTouching(true)}
        onTouchEnd={() => setIsTouching(false)}
        className="flex gap-4 sm:gap-5 overflow-x-auto pb-2 hide-scrollbar scroll-smooth snap-x snap-mandatory"
      >
        {featuredBrands.map(({ brand, displayName, kicker, tagline, bannerImage }, idx) => {
          const products = brandProductsMap[brand.slug] || [];
          const logoFailed = failedImages[`logo-${brand.slug}`];
          const showLogoImg = Boolean(brand.image && !logoFailed);

          return (
            <article
              key={brand.id}
              style={{ animationDelay: `${Math.min(idx, 5) * 60}ms` }}
              className="promo-stagger-item w-[88vw] sm:w-[76vw] md:w-[66vw] lg:w-[calc(50%-10px)] shrink-0 snap-start bg-white rounded-2xl border border-gray-200/85 shadow-[0_2px_12px_rgba(0,0,0,0.06)] overflow-hidden flex flex-col justify-between transition-shadow duration-300 hover:shadow-lg"
            >
              {/* TOP HALF: Lifestyle Brand Banner + Floating White Logo Tab + Frosted Overlay Box */}
              <div className="group/banner relative min-h-[220px] sm:h-[235px] w-full overflow-hidden bg-gray-900">
                <img
                  src={bannerImage}
                  alt={`Univers ${displayName} sur Zorando`}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover/banner:scale-105"
                />

                {/* Measured contrast scrim on left for crisp frosted text legibility */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/20 to-transparent pointer-events-none"
                />

                {/* Top-Left White Brand Logo Tab (exact style from reference screenshot) */}
                <Link
                  to={`/brands/${brand.slug}`}
                  aria-label={`Page officielle ${displayName}`}
                  className="absolute top-0 left-4 z-20 bg-white px-3.5 py-2 rounded-b-xl shadow-md border-x border-b border-gray-100 flex items-center justify-center min-w-[84px] h-10 hover:bg-orange-50/40 transition-colors"
                >
                  {showLogoImg ? (
                    <img
                      src={getResizedImageUrl(brand.image, 180)}
                      alt={`Logo ${displayName}`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [`logo-${brand.slug}`]: true }))
                      }
                      className="max-h-6 w-auto max-w-[110px] object-contain"
                    />
                  ) : (
                    <span className="text-xs font-black tracking-tight text-gray-950">
                      {displayName}
                    </span>
                  )}
                </Link>

                {/* Left Frosted Glass Editorial Card */}
                <div className="relative z-10 h-full flex items-end sm:items-center p-3.5 sm:p-5 pt-14 sm:pt-12">
                  <div className="w-full max-w-[260px] sm:max-w-[290px] bg-black/45 backdrop-blur-md border border-white/20 rounded-2xl p-3.5 sm:p-4 text-white shadow-lg">
                    <div className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-amber-300 leading-none">
                      {kicker}
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug mt-1.5">
                      {displayName} — {tagline}
                    </h3>
                    <div className="mt-3">
                      <Link
                        to={`/brands/${brand.slug}`}
                        className="inline-flex items-center justify-center px-5 py-2 rounded-full bg-[#FF6A00] hover:bg-[#e65c00] text-white text-xs sm:text-[13px] font-extrabold shadow-md transition-all duration-200 active:scale-95"
                      >
                        Découvrir
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* MIDDLE: 4 Representative Products Grid of this Brand */}
              <div className="p-3.5 sm:p-4 bg-white flex-1">
                {products.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                    {products.map((product) => {
                      const effectivePrice = getProductEffectivePrice(product);
                      return (
                        <Link
                          key={product.id}
                          to={`/product/${product.slug}`}
                          className="group/prod flex flex-col justify-between rounded-xl p-1 -m-1 hover:bg-orange-50/40 transition-colors"
                        >
                          <div className="aspect-square w-full rounded-xl border border-gray-100 bg-white p-2 flex items-center justify-center overflow-hidden mb-1.5 group-hover/prod:border-orange-200 transition-colors">
                            <img
                              src={getResizedImageUrl(product.image, 280)}
                              alt={product.name}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain group-hover/prod:scale-105 transition-transform duration-300"
                            />
                          </div>

                          <div className="min-w-0">
                            <div className="text-[11px] sm:text-xs font-medium text-gray-800 line-clamp-2 leading-snug min-h-[32px] group-hover/prod:text-[#FF6A00] transition-colors">
                              {product.name}
                            </div>
                            <div className="mt-1 text-xs sm:text-[13px] font-extrabold text-[#FF6A00] tabular-nums">
                              {formatPrice(effectivePrice)}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  /* Clean compact loading placeholder while brand products resolve */
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 animate-pulse">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="space-y-2">
                        <div className="aspect-square rounded-xl bg-gray-100" />
                        <div className="h-3 bg-gray-100 rounded w-5/6" />
                        <div className="h-3.5 bg-gray-100 rounded w-1/2" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* BOTTOM FOOTER: Selection Count + Underlined "Voir plus ->" Link */}
              <div className="px-4 py-2.5 border-t border-gray-100 bg-white flex items-center justify-between text-xs">
                <span className="text-gray-500 font-medium truncate">
                  {products.length > 0
                    ? `${products.length} produits ${displayName} sélectionnés`
                    : `Boutique officielle ${displayName}`}
                </span>
                <Link
                  to={`/brands/${brand.slug}`}
                  className="inline-flex items-center gap-1 font-bold text-gray-900 hover:text-[#FF6A00] border-b-2 border-[#FF6A00] pb-0.5 transition-colors whitespace-nowrap shrink-0 ml-2"
                >
                  <span>Voir plus</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
