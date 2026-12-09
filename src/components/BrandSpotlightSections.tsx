import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Layers } from 'lucide-react';
import { Product } from '../store/cartStore';
import { fetchWithCache, getResizedImageUrl } from '../lib/utils';
import { formatPrice, getProductEffectivePrice } from '../utils/formatPrice';
import { BrandSummary } from './FeaturedBrandsShowcase';

import airFryersImg from '../assets/images/brand_cat_air_fryers_1796838289044.jpg';
import paniniToasterImg from '../assets/images/brand_cat_panini_toaster_1796838289246.jpg';
import outilsCoiffantsImg from '../assets/images/brand_cat_outils_coiffants_1796838306737.jpg';
import chargeursPowerbanksImg from '../assets/images/brand_cat_chargeurs_powerbanks_1796838307469.jpg';
import rasageEpilationImg from '../assets/images/brand_cat_rasage_epilation_1796838306753.jpg';
import petrinsImg from '../assets/images/brand_cat_petrins_1796838307985.jpg';
import aspirateursImg from '../assets/images/brand_cat_aspirateurs_1796838287833.jpg';
import piscinesFournituresImg from '../assets/images/brand_cat_piscines_fournitures_1796838326313.jpg';
import outillageImg from '../assets/images/brand_cat_outillage_1796838860528.jpg';

interface SpotlightBrandConfig {
  matchKeys: string[];
  displayName: string;
  universe: string;
  tagline: string;
  bannerImage: string;
  priority: number;
}

const SPOTLIGHT_BRAND_CONFIGS: SpotlightBrandConfig[] = [
  {
    matchKeys: ['midea', 'climatiseur-midea-algerie'],
    displayName: 'Midea',
    universe: 'Électroménager & Cuisine',
    tagline: 'Air fryers, micro-ondes, café & presse-agrumes',
    bannerImage: airFryersImg,
    priority: 1,
  },
  {
    matchKeys: ['schallenge', 'schallenge-electromenager-algerie'],
    displayName: 'SChallenge',
    universe: 'Cuisson & Grillades',
    tagline: 'Panini 2000W, friteuses & machines expresso',
    bannerImage: paniniToasterImg,
    priority: 2,
  },
  {
    matchKeys: ['enzo', 'coiffure-enzo-algerie'],
    displayName: 'Enzo',
    universe: 'Beauté & Coiffure',
    tagline: 'Lisseurs, sèche-cheveux & soins capillaires',
    bannerImage: outilsCoiffantsImg,
    priority: 3,
  },
  {
    matchKeys: ['anker', 'accessoires-anker-algerie'],
    displayName: 'Anker',
    universe: 'High-Tech & Charge Rapide',
    tagline: 'Chargeurs GaN, powerbanks & audio premium',
    bannerImage: chargeursPowerbanksImg,
    priority: 4,
  },
  {
    matchKeys: ['vgr', 'vgr-tondeuse-rasoir-algerie'],
    displayName: 'VGR',
    universe: 'Rasage & Tondeuses Pro',
    tagline: 'Tondeuses barbe, cheveux & kits de précision',
    bannerImage: rasageEpilationImg,
    priority: 5,
  },
  {
    matchKeys: ['robuste', 'electromenager-robuste-algerie'],
    displayName: 'Robuste',
    universe: 'Maison & Pâtisserie',
    tagline: 'Robots pétrins, cafetières & nettoyeurs vapeur',
    bannerImage: petrinsImg,
    priority: 6,
  },
  {
    matchKeys: ['karcher', 'nettoyage-karcher-algerie'],
    displayName: 'Kärcher',
    universe: 'Nettoyage & Entretien',
    tagline: 'Nettoyeurs haute pression & aspirateurs',
    bannerImage: aspirateursImg,
    priority: 7,
  },
  {
    matchKeys: ['bestway', 'piscines-bestway-algerie'],
    displayName: 'Bestway',
    universe: 'Piscines & Plein Air',
    tagline: 'Piscines familiales, pompes & jeux d’été',
    bannerImage: piscinesFournituresImg,
    priority: 8,
  },
  {
    matchKeys: ['crown', 'outillage-crown-algerie'],
    displayName: 'Crown',
    universe: 'Outillage & Bricolage',
    tagline: 'Perceuses sans fil, meuleuses & équipement',
    bannerImage: outillageImg,
    priority: 9,
  },
];

function matchSpotlightBrand(brand: BrandSummary): SpotlightBrandConfig | null {
  const normalizedName = (brand.name || '').toLowerCase().trim();
  const normalizedSlug = (brand.slug || '').toLowerCase().trim();
  for (const cfg of SPOTLIGHT_BRAND_CONFIGS) {
    if (
      cfg.matchKeys.some(
        (key) => normalizedName === key || normalizedSlug === key || normalizedSlug.includes(key)
      )
    ) {
      return cfg;
    }
  }
  return null;
}

interface BrandSpotlightSectionsProps {
  brands: BrandSummary[];
}

export default function BrandSpotlightSections({ brands }: BrandSpotlightSectionsProps) {
  const [brandProductsMap, setBrandProductsMap] = useState<Record<string, Product[]>>({});
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  const spotlightBrands = useMemo(() => {
    if (!Array.isArray(brands) || brands.length === 0) return [];
    const matched: Array<{
      brand: BrandSummary;
      displayName: string;
      universe: string;
      tagline: string;
      bannerImage: string;
      priority: number;
    }> = [];
    const usedSlugs = new Set<string>();

    for (const b of brands) {
      if (!b?.slug) continue;
      const cfg = matchSpotlightBrand(b);
      if (cfg && !usedSlugs.has(b.slug)) {
        usedSlugs.add(b.slug);
        matched.push({
          brand: b,
          displayName: cfg.displayName,
          universe: cfg.universe,
          tagline: cfg.tagline,
          bannerImage: cfg.bannerImage,
          priority: cfg.priority,
        });
      }
    }
    matched.sort((a, b) => a.priority - b.priority);
    return matched;
  }, [brands]);

  // Trigger fetch slightly before section enters viewport (or after brief fallback)
  useEffect(() => {
    if (hasEnteredView) return;
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasEnteredView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnteredView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '450px 0px' }
    );
    observer.observe(el);

    const fallbackTimer = window.setTimeout(() => setHasEnteredView(true), 1200);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [hasEnteredView]);

  useEffect(() => {
    if (!hasEnteredView || spotlightBrands.length === 0) return;
    const controller = new AbortController();
    const signal = controller.signal;

    const loadProducts = async () => {
      try {
        const entries = await Promise.all(
          spotlightBrands.map(async ({ brand }) => {
            try {
              const data: any = await fetchWithCache(
                `/api/products?brand=${encodeURIComponent(brand.slug)}&limit=6`,
                { signal, maxAge: 180000 }
              );
              const list: Product[] = Array.isArray(data) ? data : (data?.products || []);
              const sorted = [...list]
                .filter((p) => p && p.slug && p.image)
                .sort((a, b) => (Number(b.stock) > 0 ? 1 : 0) - (Number(a.stock) > 0 ? 1 : 0));
              return [brand.slug, sorted.slice(0, 3)] as const;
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

    loadProducts();
    return () => controller.abort();
  }, [hasEnteredView, spotlightBrands]);

  if (spotlightBrands.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="brand-spotlights-heading"
      className="my-6 sm:my-8"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 mb-4 sm:mb-5 px-0.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FF6A00]">
            <Layers size={14} className="shrink-0" />
            <span>Tous nos rayons en un coup d’œil</span>
            <span aria-hidden="true" className="text-gray-300">·</span>
            <span className="text-gray-500">Multi-univers</span>
          </div>
          <h2
            id="brand-spotlights-heading"
            className="text-xl sm:text-2xl font-extrabold text-gray-950 tracking-tight mt-0.5"
          >
            Nos univers par marque
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Électroménager, coiffure, high-tech, outillage, nettoyage et loisirs : explorez la diversité du catalogue Zorando.
          </p>
        </div>

        <Link
          to="/brands"
          className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#FF6A00] hover:text-[#e65c00] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>Voir toutes les marques</span>
          <ChevronRight size={15} />
        </Link>
      </div>

      {/* Compact 3-column grid of mini brand sections */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {spotlightBrands.map(({ brand, displayName, universe, tagline, bannerImage }) => {
          const products = brandProductsMap[brand.slug] || [];
          const logoFailed = failedLogos[brand.slug];
          const showLogoImg = Boolean(brand.image && !logoFailed);

          return (
            <article
              key={brand.id}
              className="bg-white rounded-2xl border border-gray-200/85 shadow-[0_2px_10px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col justify-between hover:border-orange-300 hover:shadow-md transition-all duration-300"
            >
              {/* Compact Editorial Header Banner */}
              <Link
                to={`/brands/${brand.slug}`}
                className="group/banner relative h-[108px] w-full overflow-hidden bg-gray-900 block"
              >
                <img
                  src={bannerImage}
                  alt={`${displayName} — ${universe}`}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover/banner:scale-105 transition-transform duration-500 ease-out"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/20"
                />

                <div className="relative z-10 h-full p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-amber-300 leading-none">
                      {universe}
                    </span>
                    <h3 className="text-base font-extrabold text-white leading-tight mt-1 truncate">
                      {displayName}
                    </h3>
                    <p className="text-[11px] text-white/85 line-clamp-1 mt-0.5">
                      {tagline}
                    </p>
                  </div>

                  {/* Crisp White Brand Logo Box */}
                  <div className="bg-white rounded-xl px-2.5 py-1.5 h-10 min-w-[72px] max-w-[96px] flex items-center justify-center shadow-sm shrink-0">
                    {showLogoImg ? (
                      <img
                        src={getResizedImageUrl(brand.image, 160)}
                        alt={`Logo ${displayName}`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedLogos((prev) => ({ ...prev, [brand.slug]: true }))
                        }
                        className="max-h-6 w-auto max-w-[78px] object-contain"
                      />
                    ) : (
                      <span className="text-xs font-black text-gray-900 truncate">
                        {displayName}
                      </span>
                    )}
                  </div>
                </div>
              </Link>

              {/* 3 Compact Product Previews */}
              <div className="p-3 bg-white flex-1">
                {products.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2.5">
                    {products.map((product) => {
                      const effectivePrice = getProductEffectivePrice(product);
                      return (
                        <Link
                          key={product.id}
                          to={`/product/${product.slug}`}
                          className="group/prod flex flex-col justify-between rounded-xl p-1 -m-1 hover:bg-orange-50/40 transition-colors"
                        >
                          <div className="aspect-square w-full rounded-xl border border-gray-100 bg-white p-1.5 flex items-center justify-center overflow-hidden mb-1.5 group-hover/prod:border-orange-200 transition-colors">
                            <img
                              src={getResizedImageUrl(product.image, 240)}
                              alt={product.name}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain group-hover/prod:scale-105 transition-transform duration-300"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-medium text-gray-800 line-clamp-2 leading-snug min-h-[30px] group-hover/prod:text-[#FF6A00] transition-colors">
                              {product.name}
                            </div>
                            <div className="mt-1 text-xs font-extrabold text-[#FF6A00] tabular-nums">
                              {formatPrice(effectivePrice)}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5 animate-pulse">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="space-y-1.5">
                        <div className="aspect-square rounded-xl bg-gray-100" />
                        <div className="h-2.5 bg-gray-100 rounded w-5/6" />
                        <div className="h-3 bg-gray-100 rounded w-1/2" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer CTA */}
              <div className="px-3.5 py-2.5 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between text-xs">
                <span className="text-gray-500 font-medium truncate">
                  Univers {displayName}
                </span>
                <Link
                  to={`/brands/${brand.slug}`}
                  className="inline-flex items-center gap-1 font-bold text-[#FF6A00] hover:text-[#e65c00] transition-colors whitespace-nowrap shrink-0 ml-2"
                >
                  <span>Découvrir {displayName}</span>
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
