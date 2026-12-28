import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Star, ChevronRight, ChevronLeft, Truck, ShieldCheck, RefreshCcw, Headset, Users, Moon, Map, Mountain, TreePine, Sun, BookOpen, Pencil, Ruler, Backpack, Apple, Tag, Percent, ArrowDown, ShoppingBag, Umbrella, Waves, Flame, Shirt, Sparkles, Smartphone, Refrigerator, Sofa, Laptop, Dumbbell, Gamepad2, Car } from 'lucide-react';
import { useCartStore, Product } from '../store/cartStore';
import { formatPrice } from '../utils/formatPrice';
import { ProductCard } from '../components/ProductCard';
import ProductGrid from '../components/ProductGrid';
import SEO from '../components/SEO';
import { buildOrganizationSchema, buildWebSiteSchema } from '../lib/schemaUtils';
import { getCategoryWithEmoji, CategoryNameDisplay } from '../components/Layout';
import HeroVideo, { HeroVideoConfig } from '../components/HeroVideo';
import HeroPromoColumn from '../components/HeroPromoColumn';
import { fetchWithCache, invalidateFetchCache } from '../lib/utils';
import AppDownloadBanner from '../components/AppDownloadBanner';
import PromoCampaignBanner from '../components/PromoCampaignBanner';
import FeaturedBrandsShowcase from '../components/FeaturedBrandsShowcase';
import BrandSpotlightSections from '../components/BrandSpotlightSections';
import catTelephonieImg from '../assets/images/cat_telephonie_1793875329557.jpg';
import catFashionImg from '../assets/images/cat_mode_fashion_1793875330679.jpg';
import catBeauteImg from '../assets/images/cat_beaute_sante_1793875331075.jpg';
import catElectroImg from '../assets/images/cat_electromenager_1793875331132.jpg';
import catMaisonImg from '../assets/images/cat_maison_bureau_1793875346271.jpg';
import catInformatiqueImg from '../assets/images/cat_informatique_1793875347028.jpg';
import catSportsImg from '../assets/images/cat_sports_loisirs_1793875347173.jpg';
import catAutoImg from '../assets/images/cat_auto_moto_1793875348320.jpg';
import catJouetsImg from '../assets/images/cat_jouets_jeux_1793875348613.jpg';


const GridSkeleton = () => (
  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-4">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="h-[280px] sm:h-[320px] w-full bg-gray-100 rounded-xl animate-pulse"></div>
    ))}
  </div>
);

const THEME_IMAGES: Record<string, string> = {
  ramadan:      "",
  aid:          "",
  independance: "",
  yennayer:     "",
  mouloud:      "",
  rentree:      "",
  soldes:       "",
  ete:          "",
  normal:       ""
};

const OVERLAY_COLOR_1 = "rgba(45,27,105,0.60)";
const OVERLAY_COLOR_2 = "rgba(234,88,12,0.60)";
const OVERLAY_INTENSITY = 0.60;

// Options : "ramadan" | "aid" | "independance" | "yennayer" 
//           | "mouloud" | "rentree" | "soldes" | "ete" | "normal"

import { Helmet } from 'react-helmet-async';

const ThemeBackground = ({ activeTheme, themeImages }: { activeTheme: string, themeImages: Record<string, any> }) => {
  if (activeTheme === "normal" || !activeTheme) return null;

  const intensity = themeImages.overlay_intensity !== undefined ? themeImages.overlay_intensity / 100 : OVERLAY_INTENSITY;
  const color1 = OVERLAY_COLOR_1.replace(/[\d.]+\)$/, `${intensity})`);
  const color2 = OVERLAY_COLOR_2.replace(/[\d.]+\)$/, `${intensity})`);

  const themes = {
    ramadan: {
      image: themeImages.theme_image_ramadan || THEME_IMAGES.ramadan,
      banner: "🌙 Ramadan Karim — Offres Spéciales",
      opacity: "opacity-12",
      icons: (
        <>
          <Moon className="absolute top-10 left-10 w-32 h-32" />
          <Star className="absolute top-20 right-20 w-24 h-24" />
          <Moon className="absolute bottom-20 left-1/4 w-40 h-40" />
          <Star className="absolute top-1/3 left-1/3 w-16 h-16" />
          <Star className="absolute bottom-1/3 right-1/4 w-20 h-20" />
        </>
      )
    },
    aid: {
      image: themeImages.theme_image_aid || THEME_IMAGES.aid,
      banner: "عيد مبارك — Aïd Moubarak 🌙",
      opacity: "opacity-12",
      icons: (
        <>
          <Moon className="absolute top-10 right-10 w-32 h-32" />
          <Star className="absolute top-1/4 left-20 w-24 h-24" />
          <Star className="absolute bottom-20 right-1/4 w-40 h-40" />
          <Moon className="absolute bottom-1/3 left-1/4 w-20 h-20" />
        </>
      )
    },
    independance: {
      image: themeImages.theme_image_independance || THEME_IMAGES.independance,
      banner: "🇩🇿 Vive l'Algérie — Offres Fête Nationale",
      opacity: "opacity-15",
      icons: (
        <>
          <Moon className="absolute top-10 left-1/4 w-32 h-32" />
          <Star className="absolute top-10 left-[30%] w-16 h-16" />
          <Map className="absolute bottom-20 right-20 w-48 h-48" />
          <Star className="absolute top-1/2 right-1/4 w-24 h-24" />
        </>
      )
    },
    yennayer: {
      image: themeImages.theme_image_yennayer || THEME_IMAGES.yennayer,
      banner: "ⴰⵙⴳⴳⴰⵙ ⴰⵎⴰⵣⵉⵖ — Bonne Année Amazighe 🌿",
      opacity: "opacity-12",
      icons: (
        <>
          <Mountain className="absolute bottom-10 left-10 w-48 h-48" />
          <TreePine className="absolute top-20 right-20 w-32 h-32" />
          <Sun className="absolute top-10 left-1/3 w-24 h-24" />
          <TreePine className="absolute bottom-1/3 right-1/3 w-20 h-20" />
        </>
      )
    },
    mouloud: {
      image: themeImages.theme_image_mouloud || THEME_IMAGES.mouloud,
      banner: "🌹 Aïd Mouloud — Mois de Lumière",
      opacity: "opacity-12",
      icons: (
        <>
          <Moon className="absolute top-20 left-20 w-32 h-32" />
          <Star className="absolute top-10 right-1/3 w-16 h-16" />
          <Flame className="absolute bottom-20 right-20 w-40 h-40" />
          <Star className="absolute bottom-1/3 left-1/4 w-24 h-24" />
        </>
      )
    },
    rentree: {
      image: themeImages.theme_image_rentree || THEME_IMAGES.rentree,
      banner: "🎒 Rentrée Scolaire — Tout pour la classe !",
      opacity: "opacity-12",
      icons: (
        <>
          <Backpack className="absolute top-10 left-10 w-32 h-32" />
          <Pencil className="absolute top-1/4 right-20 w-24 h-24" />
          <BookOpen className="absolute bottom-20 left-1/4 w-40 h-40" />
          <Ruler className="absolute top-1/2 left-1/3 w-20 h-20" />
          <Apple className="absolute bottom-1/3 right-1/4 w-24 h-24" />
        </>
      )
    },
    soldes: {
      image: themeImages.theme_image_soldes || THEME_IMAGES.soldes,
      banner: "🔥 Soldes — Jusqu'à -70% sur tout !",
      opacity: "opacity-12",
      icons: (
        <>
          <Percent className="absolute top-10 left-10 w-32 h-32" />
          <Tag className="absolute top-1/4 right-20 w-24 h-24" />
          <ShoppingBag className="absolute bottom-20 left-1/4 w-40 h-40" />
          <ArrowDown className="absolute top-1/2 left-1/3 w-20 h-20" />
          <Percent className="absolute bottom-1/3 right-1/4 w-24 h-24" />
        </>
      )
    },
    ete: {
      image: themeImages.theme_image_ete || THEME_IMAGES.ete,
      banner: "☀️ Été Algérien — Profitez de la saison !",
      opacity: "opacity-12",
      icons: (
        <>
          <Sun className="absolute top-10 right-10 w-32 h-32" />
          <Umbrella className="absolute top-1/4 left-20 w-24 h-24" />
          <Waves className="absolute bottom-20 right-1/4 w-40 h-40" />
          <Sun className="absolute bottom-1/3 left-1/4 w-20 h-20" />
        </>
      )
    }
  };

  const theme = themes[activeTheme as keyof typeof themes];
  if (!theme) return null;

  return (
    <>
      {theme.image && (
        <Helmet>
          <link rel="preload" as="image" href={theme.image} />
        </Helmet>
      )}
      <style>{`
        .min-h-screen.bg-gray-50,
        .min-h-screen.bg-\[\#f6f4f1\] {
          background-color: transparent !important;
        }
        .theme-bg {
          background-image: ${theme.image ? `linear-gradient(to bottom, ${color1}, ${color2}), url('${theme.image}')` : `linear-gradient(to bottom, ${color1}, ${color2})`};
          background-size: cover;
          background-position: center;
        }
        @media (min-width: 768px) {
          .theme-bg {
            background-position: center;
          }
        }
      `}</style>
      <div className="fixed inset-0 z-[-1] theme-bg">
        <div className={`absolute inset-0 text-white ${theme.opacity} overflow-hidden`}>
          {theme.icons}
        </div>
      </div>
      <div className="w-full bg-black/20 text-white text-center py-3 font-bold backdrop-blur-sm shadow-sm text-sm md:text-base">
        {theme.banner}
      </div>
    </>
  );
};

function AnimatedCounter({ target }: { target: number }) {
  return <span>+{target.toLocaleString('fr-FR')}</span>;
}

type ShowcaseTheme = 'orange' | 'dark' | 'white' | 'warm';

const resolveShowcaseTheme = (
  accentStyle: string | undefined,
  visibleIdx: number,
  isFlashSale = false
): ShowcaseTheme => {
  if (accentStyle === 'orange' || accentStyle === 'dark' || accentStyle === 'white' || accentStyle === 'warm') {
    return accentStyle;
  }
  if (isFlashSale) return 'dark';
  const cycle: ShowcaseTheme[] = ['orange', 'dark', 'white'];
  return cycle[visibleIdx % cycle.length];
};

const getShowcaseContainerClass = (theme: ShowcaseTheme) => {
  switch (theme) {
    case 'orange':
      return 'bg-gradient-to-r from-[#FF7000] to-[#F68B1E] text-white shadow-sm';
    case 'dark':
      return 'bg-[#4A4A4F] text-white shadow-sm';
    case 'warm':
      return 'bg-orange-50/90 border border-orange-200/80 text-gray-900 shadow-xs';
    case 'white':
    default:
      return 'bg-white border border-gray-200/90 text-gray-900 shadow-xs';
  }
};

const FlashSalesHeader = ({
  title,
  subtitle,
  badge,
  ctaText,
  link,
  theme = 'dark',
}: {
  title?: string;
  subtitle?: string;
  badge?: string;
  ctaText?: string;
  link?: string;
  theme?: ShowcaseTheme;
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
          seconds: Math.floor((diff / 1000) % 60)
        });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatNumber = (num: number) => num.toString().padStart(2, '0');
  const isLightSurface = theme === 'white' || theme === 'warm';

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between mb-4 gap-3">
      {/* Left: Title */}
      <div className="flex flex-col items-center sm:items-start w-full sm:w-auto text-center sm:text-left min-w-0">
        {badge && (
          <span
            className={`text-[11px] font-bold uppercase tracking-wider mb-0.5 ${
              isLightSurface ? 'text-[#FF6B00]' : 'text-white/90'
            }`}
          >
            {badge}
          </span>
        )}
        <h3 className={`text-lg sm:text-2xl font-extrabold tracking-tight flex items-center gap-2 ${isLightSurface ? 'text-gray-900' : 'text-white'}`}>
          <span className="text-yellow-400 text-2xl">⚡</span> {title || 'Ventes Flash'}
        </h3>
        {subtitle && (
          <p className={`text-xs sm:text-sm mt-0.5 ${isLightSurface ? 'text-gray-500' : 'text-white/85'}`}>
            {subtitle}
          </p>
        )}
      </div>

      {/* Center: Countdown */}
      <div className="flex items-center gap-2">
        <span className={`text-xs sm:text-sm font-medium hidden md:inline mr-1 ${isLightSurface ? 'text-gray-600' : 'text-white/85'}`}>
          Se termine dans :
        </span>
        <div className="flex items-center gap-1.5 tabular-nums">
          <div className="bg-red-600 text-white font-bold text-base sm:text-lg px-2.5 py-1 rounded-lg shadow-xs min-w-[34px] text-center">{formatNumber(timeLeft.hours)}</div>
          <span className={`font-bold text-base sm:text-lg ${isLightSurface ? 'text-gray-900' : 'text-white'}`}>:</span>
          <div className="bg-red-600 text-white font-bold text-base sm:text-lg px-2.5 py-1 rounded-lg shadow-xs min-w-[34px] text-center">{formatNumber(timeLeft.minutes)}</div>
          <span className={`font-bold text-base sm:text-lg ${isLightSurface ? 'text-gray-900' : 'text-white'}`}>:</span>
          <div className="bg-red-600 text-white font-bold text-base sm:text-lg px-2.5 py-1 rounded-lg shadow-xs min-w-[34px] text-center">{formatNumber(timeLeft.seconds)}</div>
        </div>
      </div>

      {/* Right: Link */}
      {link && (
        <div className="w-full sm:w-auto flex justify-center sm:justify-end shrink-0">
          <Link
            to={link}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold shadow-xs transition-all whitespace-nowrap ${
              isLightSurface
                ? 'bg-[#FF6B00] text-white hover:bg-orange-600'
                : 'bg-white text-gray-900 hover:bg-gray-50'
            }`}
          >
            <span>{ctaText || 'Voir plus'}</span>
            <ChevronRight size={15} />
          </Link>
        </div>
      )}
    </div>
  );
};

const SectionHeader = ({
  title,
  subtitle,
  badge,
  ctaText,
  accentStyle = 'white',
  link,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  ctaText?: string;
  accentStyle?: string;
  link?: string;
  children?: React.ReactNode;
}) => {
  const isLightSurface = accentStyle === 'white' || accentStyle === 'warm' || accentStyle === 'default';
  const titleClass = isLightSurface ? 'text-gray-900' : 'text-white';
  const subtitleClass = isLightSurface ? 'text-gray-500' : 'text-white/90';
  const badgeClass = isLightSurface ? 'text-[#FF6B00]' : 'text-white/90';

  return (
    <div className="flex items-center justify-between gap-3 mb-3.5 sm:mb-4">
      <div className="min-w-0">
        {badge && (
          <div className={`text-[11px] font-bold uppercase tracking-wider mb-0.5 ${badgeClass}`}>
            {badge}
          </div>
        )}
        <div className="flex items-center gap-2 min-w-0">
          <h3 className={`text-lg sm:text-2xl font-extrabold tracking-tight truncate ${titleClass}`}>{title}</h3>
          {children}
        </div>
        {subtitle && (
          <p className={`text-xs sm:text-sm mt-0.5 line-clamp-1 ${subtitleClass}`}>{subtitle}</p>
        )}
      </div>
      {link && (
        <Link
          to={link}
          className={`inline-flex items-center gap-1 px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold shadow-xs transition-all shrink-0 whitespace-nowrap ${
            isLightSurface
              ? 'bg-orange-50 text-[#FF6B00] border border-orange-200 hover:bg-[#FF6B00] hover:text-white'
              : 'bg-white text-gray-900 hover:bg-gray-50'
          }`}
        >
          <span>{ctaText || 'Voir plus'}</span>
          <ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
};

const getResizedImageUrl = (url: string | null, width: number) => {
  if (!url) return '';
  if (url.startsWith('/api/images/')) {
    return `${url}${url.includes('?') ? '&' : '?'}w=${width}`;
  }
  return url;
};

const CATEGORY_LOCAL_FALLBACKS: Record<string, string> = {
  "telephone": catTelephonieImg,
  "mode": catFashionImg,
  "beaute": catBeauteImg,
  "electromenager": catElectroImg,
  "maison": catMaisonImg,
  "informatique": catInformatiqueImg,
  "sports": catSportsImg,
  "accessoires-auto-moto": catAutoImg,
  "jouets-jeux": catJouetsImg,
};

const CATEGORY_SUBTITLES: Record<string, string> = {
  "Mode & Vêtements": "Prêt-à-porter, Chaussures & Sacs",
  "Téléphone & Tablette": "Smartphones, Tablettes & Montres",
  "Beauté & Santé": "Parfums, Soins & Cosmétiques",
  "Électroménager": "Cuisine, Fours & Robot ménager",
  "Maison, cuisine & bureau": "Mobilier, Déco & Bureau",
  "Informatique": "Laptops, PC Gamers & Accessoires",
  "Sports & Loisirs": "Fitness, Vélos & Équipements",
  "Accessoire Auto Moto": "Entretien, Électronique & Casques",
  "Jouets et Jeux": "Jeux de société, Consoles & Figurines"
};

const MasonryCategoryCard: React.FC<{ cat: any; index: number }> = ({ cat }) => {
  const cleanName = cat.name.replace(/^[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]\s*/g, '').trim();
  const Icon = CATEGORY_ICONS[cleanName] || CATEGORY_ICONS[cat.name] || Shirt;

  const imageUrl = (cat.image && typeof cat.image === 'string' && (cat.image.startsWith('http') || cat.image.startsWith('/api/')))
    ? cat.image
    : (CATEGORY_LOCAL_FALLBACKS[cat.slug] || cat.image || '');

  return (
    <Link
      to={`/category/${cat.slug}`}
      className="group w-[45%] sm:w-[30%] md:w-[22%] lg:w-[17.5%] flex flex-col items-center text-center select-none active:scale-[0.97] transition-transform"
    >
      <div className="w-24 h-24 sm:w-32 sm:h-32 md:w-36 md:h-36 xl:w-40 xl:h-40 rounded-full bg-gradient-to-br from-[#FF7A00] to-[#F68B1E] p-1 sm:p-1.5 shadow-md group-hover:scale-105 group-hover:shadow-lg transition-all duration-300 flex items-center justify-center">
        <div className="w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center relative">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={cleanName}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-110"
            />
          ) : (
            <Icon size={40} className="text-[#FF6B00]" />
          )}
        </div>
      </div>
      <h3 className="text-gray-900 text-xs sm:text-sm font-bold mt-2.5 leading-snug line-clamp-2 group-hover:text-[#FF6B00] transition-colors max-w-[165px]">
        {cleanName}
      </h3>
    </Link>
  );
};

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  "Mode & Vêtements": Shirt,
  "Beauté & Santé": Sparkles,
  "Téléphone & Tablette": Smartphone,
  "Électroménager": Refrigerator,
  "Maison, cuisine & bureau": Sofa,
  "Informatique": Laptop,
  "Sports & Loisirs": Dumbbell,
  "Jouets et Jeux": Gamepad2,
  "Accessoire Auto Moto": Car
};

const CategorySidebar = ({ categories, is169Hero = false }: { categories: any[]; is169Hero?: boolean }) => {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const checkWidth = () => setIsDesktop(window.innerWidth >= 1024);
    checkWidth();
    window.addEventListener('resize', checkWidth);
    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  // Sort categories to match Jumia's order
  const orderedNames = [
    "Mode & Vêtements",
    "Beauté & Santé",
    "Téléphone & Tablette",
    "Électroménager",
    "Maison, cuisine & bureau",
    "Informatique",
    "Sports & Loisirs",
    "Jouets et Jeux",
    "Accessoire Auto Moto"
  ];

  const sortedCategories = [...categories].sort((a, b) => {
    const indexA = orderedNames.indexOf(a.name);
    const indexB = orderedNames.indexOf(b.name);
    if (indexA === -1 && indexB === -1) return 0;
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });

  if (!isDesktop) return null;

  return (
    <div className={`hidden lg:flex flex-col w-[230px] xl:w-[250px] shrink-0 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.06)] py-2.5 self-stretch justify-between relative z-30`}>
      {sortedCategories.map((cat) => {
        const Icon = CATEGORY_ICONS[cat.name] || Shirt;
        // Strip emoji if it's at the start of the name (some DB entries might have it)
        const cleanName = cat.name.replace(/^[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]\s*/g, '').trim();
        
        return (
          <div key={cat.id} className="group/cat static">
            <Link
              to={`/category/${cat.slug}`}
              className="flex items-center justify-between px-3 py-1.5 mx-2 rounded-xl hover:bg-orange-50/70 cursor-pointer transition-all duration-200 group-hover/cat:text-[#FF6B00]"
            >
              <div className="flex items-center gap-2.5 truncate">
                <div className="w-7 h-7 rounded-lg bg-gray-50 group-hover/cat:bg-orange-500/10 text-gray-500 group-hover/cat:text-[#FF6B00] flex items-center justify-center shrink-0 transition-colors duration-200">
                  <Icon size={16} />
                </div>
                <span className="text-gray-700 font-medium text-[13px] group-hover/cat:text-[#FF6B00] group-hover/cat:font-semibold truncate transition-colors">
                  {cleanName}
                </span>
              </div>
              <ChevronRight size={13} className="text-gray-300 group-hover/cat:text-[#FF6B00] group-hover/cat:translate-x-0.5 transition-all shrink-0" />
            </Link>
            
            {/* Mega Menu */}
            {cat.subcategories && cat.subcategories.length > 0 && (
              <div className="absolute left-full top-0 w-[700px] h-full bg-white shadow-xl rounded-2xl border border-gray-100 hidden group-hover/cat:flex p-6 z-50 overflow-y-auto">
                <div className="columns-3 gap-8 w-full">
                  {cat.subcategories.map((sub: any) => (
                    <div key={sub.id} className="break-inside-avoid mb-6">
                      <Link 
                        to={`/category/${sub.slug}?sub=true`}
                        className="block font-bold text-[#282828] uppercase text-[13px] mb-2 hover:text-[#f68b1e] transition-colors border-b border-gray-200 pb-1"
                      >
                        {sub.name.replace(/^[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]\s*/g, '').trim()}
                      </Link>
                      {sub.sub_subcategories && sub.sub_subcategories.length > 0 && (
                        <ul className="space-y-1">
                          {sub.sub_subcategories.map((subsub: any) => (
                            <li key={subsub.id}>
                              <Link 
                                to={`/category/${subsub.slug}?subsub=true`}
                                className="block text-[#757575] text-[13px] hover:text-[#f68b1e] transition-colors py-1"
                              >
                                {subsub.name.replace(/^[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]\s*/g, '').trim()}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const SEOSection = () => (
  <section className="bg-[#f9f9f9] border-t border-gray-200 py-10 font-serif text-sm leading-relaxed text-[#222]">
    <div className="container mx-auto px-4">
      <h1 className="text-xl md:text-2xl font-bold border-b-2 border-gray-200 pb-2 mb-5 text-gray-900">
        Zorando : Votre Boutique en Ligne de Référence pour Acheter en Algérie
      </h1>

      <p className="mb-4">
        Bienvenue sur <strong className="font-bold">Zorando</strong>, la plateforme e-commerce algérienne qui révolutionne votre expérience d'achat en ligne. Zorando, c'est bien plus qu'une simple boutique : c'est une destination complète où acheteurs et vendeurs se retrouvent pour profiter des <strong className="font-bold">meilleurs prix</strong> sur des milliers de produits. Que vous soyez à la recherche d'électronique, de mode, de beauté ou d'articles de maison, Zorando vous garantit une expérience d'achat sûre, rapide et agréable.
      </p>

      <p className="mb-4">
        Sur <strong className="font-bold">Zorando.dz</strong>, trouvez facilement tout ce dont vous avez besoin grâce à notre catalogue soigneusement sélectionné. Comparez les offres, bénéficiez de promotions exclusives et profitez d'une <strong className="font-bold">livraison rapide partout en Algérie</strong>. Notre équipe s'engage à vous offrir une plateforme fiable, avec un service client réactif et des moyens de paiement adaptés à vos besoins.
      </p>

      <h3 className="text-lg font-bold mt-8 mb-3 text-gray-900">
        Un catalogue complet, des prix compétitifs sur toutes les catégories
      </h3>

      <p className="mb-4">
        Chez Zorando, nous proposons une gamme étendue de <strong className="font-bold">produits authentiques et de qualité</strong> pour répondre à toutes vos attentes. Dans la catégorie <strong className="font-bold">électronique</strong>, découvrez les derniers smartphones, laptops, tablettes, casques Bluetooth, écouteurs sans fil et bien d'autres gadgets high-tech. Que vous cherchiez un iPhone, un Samsung Galaxy ou un PC portable de marque, vous trouverez forcément votre bonheur on Zorando.
      </p>

      <p className="mb-4">
        Côté <strong className="font-bold">mode</strong>, explorez notre large collection de vêtements pour homme, femme et enfants : chemises, robes, jeans, baskets, sacs à main et accessoires tendance. Pour les amoureux de la beauté, notre rayon <strong className="font-bold">cosmétiques et soins</strong> regorge de produits de marque à des tarifs imbattables. Enfin, pour votre maison, parcourez notre sélection d'électroménagers, de meubles, de décoration et d'articles de cuisine. Zorando, c'est <strong className="font-bold">tout ce dont vous avez besoin en un seul endroit</strong>.
      </p>

      <h3 className="text-lg font-bold mt-8 mb-3 text-gray-900">
        Les meilleures offres et promotions avec une livraison rapide
      </h3>

      <p className="mb-4">
        Sur Zorando, les bonnes affaires ne s'arrêtent jamais ! Profitez de <strong className="font-bold">promotions quotidiennes</strong>, de ventes flash et de réductions allant jusqu'à -70% sur des centaines d'articles. Inscrivez-vous à notre newsletter pour être le premier informé des offres exclusives et des événements spéciaux comme notre <strong className="font-bold">Grand Sale</strong> ou nos liquidations de fin de saison. De plus, Zorando garantit une <strong className="font-bold">livraison rapide et sécurisée</strong> sur l'ensemble du territoire algérien, avec un suivi en temps réel de vos commandes.
      </p>

      <p className="mb-4">
        Nous travaillons avec des transporteurs de confiance pour vous assurer une expérience de livraison sans stress. Dans certaines wilayas, bénéficiez de la <strong className="font-bold">livraison gratuite</strong> à partir d'un certain montant d'achat — une économie supplémentaire qui fait toute la différence !
      </p>

      <h3 className="text-lg font-bold mt-8 mb-3 text-gray-900">
        Achetez en toute confiance sur Zorando
      </h3>

      <p>
        La sécurité de vos transactions est notre priorité absolue. Sur Zorando, chaque achat est protégé grâce à notre <strong className="font-bold">système de paiement sécurisé</strong> et notre politique de remboursement claire. Vous n'êtes pas satisfait de votre commande ? Notre service client est disponible pour vous accompagner et trouver une solution rapide. Avec des milliers de clients satisfaits et des avis vérifiés, Zorando s'impose comme la référence du shopping en ligne en Algérie. Faites confiance à Zorando pour des <strong className="font-bold">achats malins, sûrs et avantageux</strong> — chaque jour, partout en Algérie.
      </p>
    </div>
  </section>
);

export default function Home() {
  const [activeTheme, setActiveTheme] = useState<string>("normal");
  const [themeImages, setThemeImages] = useState<Record<string, any>>({});
  const [categories, setCategories] = useState<any[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);
  const [brands, setBrands] = useState<any[]>([]);
  const [loadingBrands, setLoadingBrands] = useState(true);
  const [popularProducts, setPopularProducts] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [newProducts, setNewProducts] = useState<Product[]>([]);
  const [promotions, setPromotions] = useState<Product[]>([]);
  const [randomProducts, setRandomProducts] = useState<Product[]>([]);
  const [customProducts, setCustomProducts] = useState<Record<string, Product[]>>({});
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const brandsTrackRef = useRef<HTMLDivElement>(null);

  const scrollBrands = (direction: 'left' | 'right') => {
    if (!brandsTrackRef.current) return;
    const scrollAmount = Math.max(280, brandsTrackRef.current.clientWidth * 0.7);
    brandsTrackRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth'
    });
  };
  const [homeSections, setHomeSections] = useState<any[]>([
    { id: 'flash_sales', type: 'flash_sales', title: 'Ventes Flash', isVisible: true },
    { id: 'best_sellers', type: 'best_sellers', title: 'Meilleures Ventes 🏆', isVisible: true },
    { id: 'popular', type: 'popular', title: 'Produits Populaires 🔥', isVisible: true },
    { id: 'new', type: 'new', title: 'Nouveautés 🆕', isVisible: true },
    { id: 'random', type: 'random', title: 'Découverte Aléatoire 🎲', isVisible: true },
  ]);
  const [heroVideoConfig, setHeroVideoConfig] = useState<HeroVideoConfig | null>(null);
  const addItem = useCartStore(state => state.addItem);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    const handleFetchError = (err: any) => {
      if (err.name !== 'AbortError') console.error(err);
    };

    // Use standard fetch without cache busting to allow caching
    const fetchDynamic = async (url: string) => {
      try {
        // Use fetchWithCache for proper caching
        const res = await fetchWithCache(url, { signal, maxAge: 60000 });
        return res;
      } catch (err: any) {
        if (err.name === 'AbortError') return []; // Silently return empty for aborted requests
        console.error(`Fetch dynamic error for ${url}:`, err);
        return []; // Return empty array to prevent mapping errors
      }
    };

    const loadSectionDynamicProducts = (sections: any[]) => {
      sections
        .filter((s: any) => ['custom', 'category', 'subcategory', 'brand'].includes(s.type) && s.isVisible)
        .forEach((section: any) => {
          const sectionLimit = Math.max(5, Math.min(30, Number(section.maxItems) || 12));
          let url = '';
          if (section.type === 'custom' && section.productIds?.length > 0) {
            const customLimit = Math.max(sectionLimit, section.productIds.length);
            url = `/api/products?ids=${section.productIds.join(',')}&limit=${customLimit}`;
          } else if (section.type === 'category' && section.categoryId) {
            url = `/api/products?category=${section.categoryId}&limit=${sectionLimit}`;
          } else if (section.type === 'subcategory' && section.subcategoryId) {
            url = `/api/products?subcategory=${section.subcategoryId}&limit=${sectionLimit}`;
          } else if (section.type === 'brand' && section.brandId) {
            url = `/api/products?brand=${section.brandId}&limit=${sectionLimit}`;
          }
          if (url) {
            fetchDynamic(url)
              .then(products => {
                setCustomProducts(prev => ({ ...prev, [section.id]: Array.isArray(products) ? products : [] }));
              })
              .catch(err => {
                handleFetchError(err);
                setCustomProducts(prev => ({ ...prev, [section.id]: [] }));
              });
          }
        });
    };

    const applySettingsData = (data: any) => {
      if (!data || typeof data !== 'object') return;
      if (data.active_theme) setActiveTheme(data.active_theme);
      setThemeImages(data);
      if (data.hero_video_config) {
        try {
          const cfg = typeof data.hero_video_config === 'string'
            ? JSON.parse(data.hero_video_config)
            : data.hero_video_config;
          setHeroVideoConfig(cfg);
        } catch (e) {
          console.warn('Could not parse hero_video_config:', e);
        }
      }
      if (data.home_sections) {
        try {
          const sections = JSON.parse(data.home_sections);
          if (Array.isArray(sections)) {
            if (!sections.find((s: any) => s.type === 'random')) {
              sections.push({ id: 'random', type: 'random', title: 'Découverte Aléatoire 🎲', isVisible: true });
            }
            setHomeSections(sections);
            loadSectionDynamicProducts(sections);

            // If any default section requests more than 12 items, refresh that default list with requested limit
            const maxDefaultLimit = sections
              .filter((s: any) => s.isVisible && ['flash_sales', 'best_sellers', 'popular', 'new', 'random'].includes(s.type))
              .reduce((max: number, s: any) => Math.max(max, Number(s.maxItems) || 10), 12);
            if (maxDefaultLimit > 12) {
              Promise.all([
                fetchDynamic(`/api/products?sort=trending&limit=${maxDefaultLimit}`).then(d => { if (Array.isArray(d)) setPopularProducts(d); }),
                fetchDynamic(`/api/products?sort=top_sales&limit=${maxDefaultLimit}`).then(d => { if (Array.isArray(d)) setBestSellers(d); }),
                fetchDynamic(`/api/products?sort=newest&limit=${maxDefaultLimit}`).then(d => { if (Array.isArray(d)) setNewProducts(d); }),
                fetchDynamic(`/api/products?sort=random&limit=${maxDefaultLimit}`).then(d => { if (Array.isArray(d)) setRandomProducts(d); }),
                fetchDynamic(`/api/products?promo_active=true&limit=${maxDefaultLimit}`).then(d => { if (Array.isArray(d)) setPromotions(d); }),
              ]).catch(handleFetchError);
            }
          }
        } catch (e) {}
      }
    };

    fetchWithCache('/api/settings', { signal, priority: 'high' } as any)
      .then(applySettingsData)
      .catch(handleFetchError);

    const loadCategories = async (forceFresh = false) => {
      setLoadingCategories(true);
      setCategoriesError(false);
      try {
        const data = forceFresh
          ? await fetch(`/api/categories?_t=${Date.now()}`, { signal }).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
          : await fetchWithCache('/api/categories', { signal, priority: 'high', retries: 2 } as any);
        if (Array.isArray(data) && data.length > 0) {
          setCategories(data);
          setLoadingCategories(false);
          return;
        }
        // Fallback direct fetch if cached or initial response was unexpectedly empty
        const fallbackData = await fetch('/api/categories', { signal }).then(r => r.ok ? r.json() : []);
        if (Array.isArray(fallbackData) && fallbackData.length > 0) {
          setCategories(fallbackData);
          setLoadingCategories(false);
          return;
        }
        setCategoriesError(true);
        setLoadingCategories(false);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        handleFetchError(err);
        setCategoriesError(true);
        setLoadingCategories(false);
      }
    };

    loadCategories(false);
    fetchWithCache('/api/brands?light=1', { signal }).then(data => { if (Array.isArray(data)) setBrands(data); setLoadingBrands(false); }).catch(err => { handleFetchError(err); setLoadingBrands(false); });
    
    Promise.all([
      fetchDynamic('/api/products?sort=trending&limit=12').then(data => { if (Array.isArray(data)) setPopularProducts(data); }),
      fetchDynamic('/api/products?sort=top_sales&limit=12').then(data => { if (Array.isArray(data)) setBestSellers(data); }),
      fetchDynamic('/api/products?sort=newest&limit=12').then(data => { if (Array.isArray(data)) setNewProducts(data); }),
      fetchDynamic('/api/products?sort=random&limit=12').then(data => { if (Array.isArray(data)) setRandomProducts(data); }),
      fetchDynamic('/api/products?promo_active=true&limit=12').then(data => { if (Array.isArray(data)) setPromotions(data); })
    ]).catch(handleFetchError).finally(() => {
      setIsInitialLoading(false);
    });

    const loadSections = () => {
      invalidateFetchCache('/api/settings');
      fetch(`/api/settings?t=${Date.now()}`, { cache: 'no-store', signal })
        .then(r => r.json())
        .then(applySettingsData)
        .catch(handleFetchError);
    };
    const handleStorageUpdate = (e: StorageEvent) => {
      if (e.key === 'zorando_sections_updated_at') {
        loadSections();
      }
    };
    window.addEventListener('zorando_sections_updated', loadSections);
    window.addEventListener('storage', handleStorageUpdate);
    return () => {
      controller.abort();
      window.removeEventListener('zorando_sections_updated', loadSections);
      window.removeEventListener('storage', handleStorageUpdate);
    };
  }, []);

  const getResizedImageUrl = (url: string | null, width: number) => {
    if (!url) return '';
    if (url.startsWith('/api/images/')) {
      return `${url}${url.includes('?') ? '&' : '?'}w=${width}`;
    }
    return url;
  };

  return (
    <>
      <SEO 
        title="Boutique en ligne Électroménager, Mode, Beauté" 
        description="Découvrez ZORANDO, votre boutique en ligne de confiance en Algérie. Achetez des produits de qualité : électroménager, mode, beauté, maison, informatique et plus au meilleur prix." 
        keywords="boutique en ligne, e-commerce, Algérie, achat en ligne, électroménager, mode, beauté, maison, ZORANDO"
        schema={[buildWebSiteSchema(), buildOrganizationSchema()]}
      />
      <ThemeBackground activeTheme={activeTheme} themeImages={themeImages} />
      <div className="container mx-auto px-4 py-6">
        
        {/* Hero Section: Exclusivement Vidéo (Sans Images HERO) */}
        {(() => {
          const isHeroVideoActive = Boolean(
            heroVideoConfig?.enabled && (heroVideoConfig.desktop_video_url || heroVideoConfig.mobile_video_url || heroVideoConfig.video_url)
          );

          if (!isHeroVideoActive) {
            // Si aucune vidéo n'est enregistrée, masquer la section HERO (aucune image affichée)
            return null;
          }

          return (
            <div className="flex flex-col lg:flex-row gap-4 items-stretch mb-6">
              {/* 1. Colonne GAUCHE : Catégories modernes et élégantes (desktop) */}
              <CategorySidebar categories={categories} is169Hero={true} />

              {/* 2. Colonne CENTRE : Vidéo Hero dominante (élément visuel principal) */}
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                <HeroVideo config={heroVideoConfig!} />
              </div>

              {/* 3. Colonne DROITE : 3 cartes promotionnelles verticales (Bons plans, Livraison, Application) */}
              <HeroPromoColumn />
            </div>
          );
        })()}

      {/* Trust Badges Section */}
      <div 
        className="flex overflow-x-auto pb-4 lg:grid lg:grid-cols-5 gap-2 sm:gap-4 mb-6 sm:mb-8 snap-x hide-scrollbar animate-fade-in-up"
      >
        {[
          { icon: Truck, title: 'Livraison sur 58 Wilayas', desc: 'Partout en Algérie' },
          { icon: ShieldCheck, title: 'Paiement à la Livraison', desc: '100% Sécurisé' },
          { icon: RefreshCcw, title: 'Retour Facile', desc: 'Sous 7 jours' },
          { icon: Headset, title: 'Support 7j/7', desc: 'À votre écoute' },
          { 
            icon: Users, 
            title: <AnimatedCounter target={10000} />, 
            desc: 'Clients satisfaits',
            stars: true
          },
        ].map((badge, idx) => (
          <div key={idx} className={`min-w-[140px] sm:min-w-0 bg-white p-2 sm:p-4 rounded-xl shadow-[0_2px_10px_rgba(0,0,0,0.06)] border border-gray-100 flex flex-col sm:flex-row items-center sm:items-start gap-1.5 sm:gap-4 group hover:shadow-md hover:border-[#FF6B00]/30 transition-all duration-300 cursor-default text-center sm:text-left snap-start`}>
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-[#FF6B00]/10 text-[#FF6B00] flex items-center justify-center group-hover:bg-[#1a1a2e] group-hover:text-white transition-all duration-300 shrink-0 group-hover:scale-110 transform">
              <badge.icon size={16} className="sm:w-6 sm:h-6" />
            </div>
            <div className="flex flex-col justify-center h-full">
              <h3 className="font-bold text-[#1a1a2e] text-[10px] sm:text-sm leading-tight group-hover:text-[#FF6B00] transition-colors">{badge.title}</h3>
              <p className="text-[9px] sm:text-xs text-gray-500 mt-0.5 sm:mt-1">{badge.desc}</p>
              {badge.stars && (
                <div className="flex items-center justify-center sm:justify-start gap-0.5 mt-0.5 sm:mt-1.5 text-[#FF6B00]">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={8} className="sm:w-3 sm:h-3" fill="currentColor" />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Animated Promotional Campaigns Banner (Real Data & Discounts) */}
      <PromoCampaignBanner
        promotions={promotions}
        newProducts={newProducts}
        popularProducts={popularProducts}
        bestSellers={bestSellers}
        brandsCount={brands.length}
      />

      {/* Categories Section - Clean White Compact Circular Showcase */}
      <section className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 my-5 sm:my-6 shadow-[0_2px_10px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
          <div className="min-w-0">
            <h3 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">Catégories</h3>
            <p className="text-gray-500 mt-0.5 text-xs sm:text-sm line-clamp-1">
              Explorez nos univers et collections au meilleur prix en Algérie
            </p>
          </div>
          <Link
            to="/category/all"
            className="inline-flex items-center gap-1 bg-orange-50 text-[#FF6B00] border border-orange-200 hover:bg-[#FF6B00] hover:text-white px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold shadow-xs transition-all shrink-0 whitespace-nowrap"
          >
            <span>Voir tout</span>
            <ChevronRight size={15} />
          </Link>
        </div>

        <div className="flex flex-wrap justify-center gap-x-3 gap-y-4 sm:gap-x-5 sm:gap-y-5">
          {loadingCategories && categories.length === 0 ? (
            [...Array(5)].map((_, i) => (
              <div key={i} className="w-[45%] sm:w-[30%] md:w-[22%] lg:w-[17.5%] flex flex-col items-center gap-2.5 animate-pulse">
                <div className="w-24 h-24 sm:w-32 sm:h-32 md:w-36 md:h-36 xl:w-40 xl:h-40 rounded-full bg-gray-200" />
                <div className="h-3.5 w-24 bg-gray-200 rounded" />
              </div>
            ))
          ) : categories.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-gray-100 p-8 text-center shadow-xs">
              <p className="text-gray-600 font-medium mb-4">
                {categoriesError ? 'Impossible de charger les catégories pour le moment.' : 'Aucune catégorie disponible.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setLoadingCategories(true);
                    setCategoriesError(false);
                    fetch(`/api/categories?_t=${Date.now()}`)
                      .then(r => { if (!r.ok) throw new Error('HTTP error'); return r.json(); })
                      .then(data => {
                        if (Array.isArray(data) && data.length > 0) setCategories(data);
                        else setCategoriesError(true);
                      })
                      .catch(() => setCategoriesError(true))
                      .finally(() => setLoadingCategories(false));
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#FF6B00] text-white font-bold text-sm hover:bg-orange-600 transition-colors"
                >
                  Réessayer
                </button>
                <Link
                  to="/category/all"
                  className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-800 font-bold text-sm hover:bg-gray-50 transition-colors"
                >
                  Voir tout le catalogue
                </Link>
              </div>
            </div>
          ) : (
            categories.map((cat, index) => (
              <MasonryCategoryCard key={cat.id} cat={cat} index={index} />
            ))
          )}
        </div>
      </section>

      {/* Brands Section */}
      {(loadingBrands || brands.length > 0) && (
        <div className="mb-6 sm:mb-8 bg-white p-4 sm:p-6 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.06)] border border-gray-100 relative">
          <div className="flex justify-between items-center mb-4 sm:mb-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 bg-orange-50 text-orange-600 px-2 py-0.5 rounded text-[11px] font-semibold border border-orange-200/60">
                  <ShieldCheck size={12} className="text-orange-500" />
                  Boutiques Officielles
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 mt-1">Nos Marques</h3>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => scrollBrands('left')}
                  className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 transition shadow-2xs active:scale-95"
                  title="Précédent"
                  aria-label="Précédent"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => scrollBrands('right')}
                  className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 transition shadow-2xs active:scale-95"
                  title="Suivant"
                  aria-label="Suivant"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <Link to="/brands" className="text-orange-500 hover:text-orange-600 font-semibold text-xs sm:text-sm flex items-center gap-1 ml-2">
                Voir tout ({brands.length}) <ChevronRight size={15} />
              </Link>
            </div>
          </div>
          
          <div 
            ref={brandsTrackRef}
            className="flex gap-3 sm:gap-4 overflow-x-auto py-2 hide-scrollbar scroll-smooth snap-x snap-mandatory"
          >
            {loadingBrands ? (
              <div className="flex gap-4">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="w-[140px] h-[100px] sm:w-[170px] sm:h-[110px] shrink-0 rounded-xl bg-gray-200 animate-pulse"></div>
                ))}
              </div>
            ) : (
              brands.map(brand => (
                <Link 
                  key={brand.id} 
                  to={`/brands/${brand.slug}`} 
                  className="group relative flex flex-col justify-between w-[145px] sm:w-[175px] md:w-[190px] h-[120px] sm:h-[135px] shrink-0 rounded-2xl bg-white border border-gray-200/90 p-3 transition-all duration-300 hover:border-orange-500 hover:shadow-md hover:-translate-y-0.5 snap-start shadow-[0_2px_10px_rgba(0,0,0,0.06)]"
                >
                  <div className="flex-1 w-full flex items-center justify-center p-1.5 overflow-hidden">
                    {brand.image ? (
                      <img 
                        src={getResizedImageUrl(brand.image, 240)} 
                        srcSet={brand.image && brand.image.startsWith('/api/images/') ? `${getResizedImageUrl(brand.image, 160)} 160w, ${getResizedImageUrl(brand.image, 240)} 240w, ${getResizedImageUrl(brand.image, 400)} 400w` : undefined}
                        sizes="(max-width: 640px) 145px, 190px"
                        alt={brand.name} 
                        width="190"
                        height="90"
                        loading="lazy"
                        decoding="async"
                        className="max-h-[66px] sm:max-h-[76px] w-auto max-w-[94%] object-contain group-hover:scale-105 transition-transform duration-300 drop-shadow-2xs" 
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold text-lg group-hover:bg-orange-50 group-hover:text-orange-600 transition-colors">
                        {brand.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="border-t border-gray-100 pt-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800 truncate group-hover:text-orange-600 transition-colors">
                      {brand.name}
                    </span>
                    <ChevronRight size={13} className="text-gray-400 group-hover:text-orange-600 transition-colors shrink-0" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      )}

      {/* App Download Banner */}
      <AppDownloadBanner />

      {/* Découvrez nos grandes marques (section indépendante) */}
      {!loadingBrands && brands.length > 0 && (
        <FeaturedBrandsShowcase brands={brands} />
      )}

      {/* Nos univers par marque (Midea, SChallenge, Enzo, Anker, VGR, Robuste, Kärcher, Bestway, Crown) */}
      {!loadingBrands && brands.length > 0 && (
        <BrandSpotlightSections brands={brands} />
      )}

      {/* Dynamic Sections */}
      {isInitialLoading ? (
        <div className="space-y-12 animate-pulse mt-8">
          {[...Array(3)].map((_, i) => (
            <div key={i}>
              <div className="h-10 bg-gray-200 rounded-lg mb-6 w-1/4"></div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {[...Array(5)].map((_, j) => (
                  <div key={j} className="aspect-[4/5] bg-gray-100 rounded-xl"></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : homeSections.filter(s => s.isVisible).map((section, visibleIdx) => {
        const cleanTitle = (section.title || '').trim();
        const emojiStr = (section.emoji || '').trim();
        const displayTitle =
          emojiStr && !cleanTitle.includes(emojiStr) ? `${cleanTitle} ${emojiStr}` : cleanTitle;
        const maxItems = Math.max(1, Number(section.maxItems) || 10);
        const desktopCarousel = section.desktopLayout !== 'grid';
        const showcaseTheme = resolveShowcaseTheme(section.accentStyle, visibleIdx, section.type === 'flash_sales');
        const showcaseClass = getShowcaseContainerClass(showcaseTheme);

        if (section.type === 'flash_sales' && promotions.length > 0) {
          return (
            <section key={section.id} className={`rounded-2xl p-3.5 sm:p-5 my-6 sm:my-7 ${showcaseClass}`}>
              <FlashSalesHeader
                title={cleanTitle || 'Ventes Flash'}
                subtitle={section.subtitle}
                badge={section.badge}
                ctaText={section.ctaText}
                theme={showcaseTheme}
                link={section.customLink || `/category/all?special_offers=true&title=${encodeURIComponent(cleanTitle || 'Ventes Flash')}`}
              />
              <Suspense fallback={<GridSkeleton />}>
                <ProductGrid
                  products={promotions.slice(0, maxItems)}
                  isCarousel={section.isCarouselOnMobile ?? true}
                  desktopCarousel={desktopCarousel}
                  isFlashSale={true}
                />
              </Suspense>
            </section>
          );
        }
        if (section.type === 'best_sellers' && bestSellers.length > 0) {
          return (
            <section key={section.id} className={`rounded-2xl p-3.5 sm:p-5 my-6 sm:my-7 ${showcaseClass}`}>
              <SectionHeader
                title={displayTitle || "Meilleures Ventes 🏆"}
                subtitle={section.subtitle}
                badge={section.badge}
                ctaText={section.ctaText}
                accentStyle={showcaseTheme}
                link={section.customLink || `/category/all?sort=top_sales&title=${encodeURIComponent(cleanTitle || 'Meilleures Ventes')}`}
              />
              <Suspense fallback={<GridSkeleton />}>
                <ProductGrid
                  products={bestSellers.slice(0, maxItems)}
                  isCarousel={section.isCarouselOnMobile ?? true}
                  desktopCarousel={desktopCarousel}
                />
              </Suspense>
            </section>
          );
        }
        if (section.type === 'popular' && popularProducts.length > 0) {
          return (
            <section key={section.id} className={`rounded-2xl p-3.5 sm:p-5 my-6 sm:my-7 ${showcaseClass}`}>
              <SectionHeader
                title={displayTitle || "Produits Populaires 🔥"}
                subtitle={section.subtitle}
                badge={section.badge}
                ctaText={section.ctaText}
                accentStyle={showcaseTheme}
                link={section.customLink || `/category/all?sort=trending&title=${encodeURIComponent(cleanTitle || 'Produits Populaires')}`}
              />
              <Suspense fallback={<GridSkeleton />}>
                <ProductGrid
                  products={popularProducts.slice(0, maxItems)}
                  isCarousel={section.isCarouselOnMobile ?? true}
                  desktopCarousel={desktopCarousel}
                />
              </Suspense>
            </section>
          );
        }
        if (section.type === 'new' && newProducts.length > 0) {
          return (
            <section key={section.id} className={`rounded-2xl p-3.5 sm:p-5 my-6 sm:my-7 ${showcaseClass}`}>
              <SectionHeader
                title={displayTitle || "Nouveautés 🆕"}
                subtitle={section.subtitle}
                badge={section.badge}
                ctaText={section.ctaText}
                accentStyle={showcaseTheme}
                link={section.customLink || `/category/all?sort=newest&title=${encodeURIComponent(cleanTitle || 'Nouveautés')}`}
              />
              <Suspense fallback={<GridSkeleton />}>
                <ProductGrid
                  products={newProducts.slice(0, maxItems)}
                  isCarousel={section.isCarouselOnMobile ?? true}
                  desktopCarousel={desktopCarousel}
                />
              </Suspense>
            </section>
          );
        }
        if (section.type === 'random' && randomProducts.length > 0) {
          return (
            <section key={section.id} className={`rounded-2xl p-3.5 sm:p-5 my-6 sm:my-7 ${showcaseClass}`}>
              <SectionHeader
                title={displayTitle || "Découverte Aléatoire 🎲"}
                subtitle={section.subtitle}
                badge={section.badge}
                ctaText={section.ctaText}
                accentStyle={showcaseTheme}
                link={section.customLink || `/category/all?sort=random&title=${encodeURIComponent(cleanTitle || 'Découverte Aléatoire')}`}
              />
              <Suspense fallback={<GridSkeleton />}>
                <ProductGrid
                  products={randomProducts.slice(0, maxItems)}
                  isCarousel={section.isCarouselOnMobile ?? true}
                  desktopCarousel={desktopCarousel}
                />
              </Suspense>
            </section>
          );
        }
        if (['custom', 'category', 'subcategory', 'brand'].includes(section.type)) {
          const isSectionLoading = !(section.id in customProducts);
          const rawProducts = customProducts[section.id] || [];
          const sectionProducts = section.type === 'custom' && !section.maxItems
            ? rawProducts
            : rawProducts.slice(0, maxItems);

          if (!isSectionLoading && sectionProducts.length === 0) return null;

          let link = section.customLink || "/category/all";
          if (!section.customLink) {
            if (section.type === 'category' && section.categoryId) {
              const cat = categories.find(c => String(c.id) === String(section.categoryId));
              if (cat) link = `/category/${cat.slug}`;
            } else if (section.type === 'subcategory' && section.subcategoryId) {
              for (const cat of categories) {
                const sub = (cat.subcategories || []).find((s: any) => String(s.id) === String(section.subcategoryId));
                if (sub) {
                  link = `/category/${sub.slug}?sub=true`;
                  break;
                }
              }
            } else if (section.type === 'brand' && section.brandId) {
              const brand = brands.find(b => String(b.id) === String(section.brandId));
              if (brand) link = `/brands/${brand.slug}`;
            } else if (section.type === 'custom' && section.productIds && section.productIds.length > 0) {
              link = `/category/all?ids=${section.productIds.join(',')}&title=${encodeURIComponent(cleanTitle)}`;
            }
          }

          const isCarousel = section.isCarouselOnMobile ?? true;
          return (
            <section key={section.id} className={`rounded-2xl p-3.5 sm:p-5 my-6 sm:my-7 ${showcaseClass}`}>
              <SectionHeader
                title={displayTitle}
                subtitle={section.subtitle}
                badge={section.badge}
                ctaText={section.ctaText}
                accentStyle={showcaseTheme}
                link={link}
              />
              {isSectionLoading ? (
                <GridSkeleton />
              ) : (
                <ProductGrid
                  products={sectionProducts}
                  isCarousel={isCarousel}
                  desktopCarousel={desktopCarousel}
                />
              )}
            </section>
          );
        }
        return null;
      })}
      </div>
      <SEOSection />
    </>
  );
}
