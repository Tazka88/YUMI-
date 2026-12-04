import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingCart, Search, Menu, User, MessageCircle, X, Phone, LayoutDashboard, Facebook, Instagram, Youtube, Truck, MapPin, ChevronRight, HelpCircle, Package, ClipboardList, Heart, LogOut, LifeBuoy, RotateCcw, CreditCard, FileText, Smartphone, Shirt, Sparkles, Refrigerator, Laptop, Dumbbell, Baby, Car, Gamepad2, Sofa, Layers, LayoutGrid, ArrowRight } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { useAuth } from '../lib/AuthContext';
import React, { useState, useEffect } from 'react';
import { fetchWithCache } from '../lib/utils';
import TopBar from './TopBar';
import AppDownloadModal from './AppDownloadModal';
import { toast } from 'react-hot-toast';

const LEADING_EMOJI_REGEX = /^(?:[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]|\uFE0F|\u200D)+\s*/g;

export const stripCategoryEmoji = (name: string): string => {
  if (!name) return '';
  return name.replace(LEADING_EMOJI_REGEX, '').trim();
};

const CATEGORY_ICON_MAP: Record<string, React.ElementType> = {
  "Mode & Vêtements": Shirt,
  "Beauté & Santé": Sparkles,
  "Électroménager": Refrigerator,
  "Informatique": Laptop,
  "Sports & Loisirs": Dumbbell,
  "Bébé & Jouets": Baby,
  "Téléphone & Tablette": Smartphone,
  "Accessoire Auto Moto": Car,
  "Jouets et Jeux": Gamepad2,
  "Maison, cuisine & bureau": Sofa
};

export const getCategoryVectorIcon = (name: string): React.ElementType => {
  const clean = stripCategoryEmoji(name);
  if (CATEGORY_ICON_MAP[clean]) return CATEGORY_ICON_MAP[clean];
  const lower = clean.toLowerCase();
  if (lower.includes('téléphone') || lower.includes('telephone') || lower.includes('tablette')) return Smartphone;
  if (lower.includes('mode') || lower.includes('vêtement') || lower.includes('vetement')) return Shirt;
  if (lower.includes('beauté') || lower.includes('beaute') || lower.includes('santé')) return Sparkles;
  if (lower.includes('électro') || lower.includes('electro')) return Refrigerator;
  if (lower.includes('informatique') || lower.includes('pc')) return Laptop;
  if (lower.includes('sport') || lower.includes('loisir')) return Dumbbell;
  if (lower.includes('bébé') || lower.includes('bebe')) return Baby;
  if (lower.includes('auto') || lower.includes('moto')) return Car;
  if (lower.includes('jouet') || lower.includes('jeu')) return Gamepad2;
  if (lower.includes('maison') || lower.includes('cuisine') || lower.includes('bureau')) return Sofa;
  return Layers;
};

export const getCategoryWithEmoji = (name: string) => {
  return stripCategoryEmoji(name);
};

export const CategoryNameDisplay = ({
  name,
  className = "",
  showIcon = false,
  iconSize = 15
}: {
  name: string;
  className?: string;
  showIcon?: boolean;
  iconSize?: number;
}) => {
  if (!name) return null;
  const cleanName = stripCategoryEmoji(name);
  if (showIcon) {
    const Icon = getCategoryVectorIcon(cleanName);
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        <Icon size={iconSize} strokeWidth={1.75} className="shrink-0 opacity-75" />
        <span>{cleanName}</span>
      </span>
    );
  }
  return <span className={className}>{cleanName}</span>;
};

import { useSettingsStore } from '../store/useSettingsStore';

export default function Layout() {
  const { user, profile, signOut: handleSignOut } = useAuth();
  const cartItems = useCartStore((state) => state.items);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = React.useRef<HTMLDivElement>(null);
  const mobileSearchRef = React.useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [categories, setCategories] = useState<any[]>([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const [showHelpDropdown, setShowHelpDropdown] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<number[]>([]);
  const [expandedSubcategories, setExpandedSubcategories] = useState<number[]>([]);
  const [expandedSubSubcategories, setExpandedSubSubcategories] = useState<number[]>([]);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
  const { settings, fetched: isSettingsLoaded, fetchSettings } = useSettingsStore();
  const [footerLinks, setFooterLinks] = useState<any[]>([]);

  const toggleCategory = (id: number) => {
    setExpandedCategories(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSubcategory = (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedSubcategories(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSubSubcategory = (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedSubSubcategories(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  // Lock body scroll and support Escape key when mobile drawer is open
  useEffect(() => {
    if (!isMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMenuOpen]);

  const handleLogoutClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      if (handleSignOut) {
        await handleSignOut();
      }
      setShowAccountDropdown(false);
      setIsMenuOpen(false);
      toast.success('Déconnexion réussie');
      navigate('/');
    } catch (error) {
      toast.error('Erreur lors de la déconnexion');
    }
  };

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    const handleFetchError = (err: any) => {
      if (err.name !== 'AbortError') console.error(err);
    };

    fetchWithCache('/api/categories', { signal, priority: 'high' } as any)
      .then(data => {
        if (Array.isArray(data)) setCategories(data);
      })
      .catch(handleFetchError);
      
    fetchSettings();

    fetchWithCache('/api/footer-links', { signal })
      .then(data => {
        if (Array.isArray(data)) setFooterLinks(data);
      })
      .catch(handleFetchError);

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    if (searchQuery.trim().length > 0) {
      const fetchSuggestions = async () => {
        try {
          const res = await fetch(`/api/products?search=${encodeURIComponent(searchQuery)}`, { signal: controller.signal });
          const data = await res.json();
          if (Array.isArray(data)) {
            setSuggestions(data.slice(0, 5));
            setShowSuggestions(true);
          } else {
            setSuggestions([]);
            setShowSuggestions(false);
          }
        } catch (error: any) {
          if (error.name !== 'AbortError') console.error("Error fetching suggestions:", error);
        }
      };
      
      const timeoutId = setTimeout(fetchSuggestions, 300);
      return () => {
        clearTimeout(timeoutId);
        controller.abort();
      };
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node) &&
          mobileSearchRef.current && !mobileSearchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowSuggestions(false);
      navigate(`/category/all?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f4f1] font-sans">
      <TopBar />

      {/* Header */}
      <header className="bg-white text-gray-800 sticky top-0 z-40 border-b border-gray-100 shadow-sm">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Mobile Menu Toggle & Logo */}
            <div className="flex items-center gap-3">
              <button 
                className="lg:hidden p-1 text-gray-700"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                <Menu size={24} />
              </button>
              <Link to="/" className="flex items-center hover:opacity-90 transition-opacity" aria-label="ZORANDO Accueil">
                <svg width="190" height="36" viewBox="0 0 190 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-8 md:h-9 w-auto">
                  <g transform="translate(2, 2)">
                    <path d="M10 10V6C10 3.79086 11.7909 2 14 2C16.2091 2 18 3.79086 18 6V10" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round"/>
                    <rect x="2" y="10" width="24" height="20" rx="4" fill="#f97316" fillOpacity="0.1" stroke="#f97316" strokeWidth="2.5" strokeLinejoin="round"/>
                    <path d="M9 14.5 H19 L9 24.5 H19" stroke="#f97316" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </g>
                  <text x="38" y="28" fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" fontSize="28" fontWeight="900" fill="#111827" letterSpacing="-0.02em"><tspan fill="#f97316" fontSize="36">Z</tspan>ORANDO</text>
                </svg>
              </Link>
            </div>

            {/* Search Bar (Desktop) */}
            <div ref={searchRef} className="hidden md:flex flex-1 max-w-2xl relative">
              <form onSubmit={handleSearch} className="w-full relative flex items-center">
                <Search size={18} className="absolute left-4 text-gray-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cherchez un produit, une marque ou une catégorie"
                  className="w-full py-2.5 pl-11 pr-32 rounded-full bg-gray-100/80 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-[#FF6A00] transition-all"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => { if (searchQuery.trim().length > 0) setShowSuggestions(true); }}
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-[#FF6A00] hover:bg-orange-600 text-white font-bold text-xs px-5 py-2 rounded-full transition-colors cursor-pointer shadow-xs"
                >
                  Rechercher
                </button>
              </form>

              {/* Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-md shadow-xl border border-gray-100 overflow-hidden z-50">
                  <ul className="py-1">
                    {suggestions.map((product) => (
                      <li key={product.id}>
                        <Link 
                          to={`/product/${product.slug}`}
                          className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-orange-600 transition-colors cursor-pointer"
                          onClick={() => {
                            setShowSuggestions(false);
                            setSearchQuery('');
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <Search size={14} className="text-gray-400" />
                            <span className="truncate">{product.name}</span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 md:gap-8 lg:gap-10">
              {/* Account */}
              <div 
                className="hidden md:block relative"
                onMouseEnter={() => setShowAccountDropdown(true)}
                onMouseLeave={() => setShowAccountDropdown(false)}
              >
                {user ? (
                  <Link to="/account/dashboard" className="flex items-center gap-2 group transition-all p-1">
                     <User size={24} className="text-gray-800 group-hover:text-orange-600 transition-colors" />
                     <div className="flex items-center gap-1">
                        <span className="text-sm font-bold text-gray-800 group-hover:text-orange-600 truncate max-w-[80px]">
                          {profile?.first_name || profile?.firstName || user?.user_metadata?.first_name || 'Compte'}
                        </span>
                        <ChevronRight size={14} className={`transition-transform text-gray-400 ${showAccountDropdown ? '-rotate-90' : 'rotate-90'}`} />
                     </div>
                  </Link>
                ) : (
                  <Link to="/account/login" className="flex items-center gap-2 group transition-all p-1">
                    <User size={24} className="text-gray-800 group-hover:text-orange-600 transition-colors" />
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-bold text-gray-800 group-hover:text-orange-600">Se connecter</span>
                      <ChevronRight size={16} className={`transition-transform text-gray-400 ${showAccountDropdown ? '-rotate-90' : 'rotate-90'}`} />
                    </div>
                  </Link>
                )}

                {showAccountDropdown && (
                    <div
                      className="absolute top-full right-0 pt-2 z-50 animate-fade-in-up">
                      <div className="w-64 bg-white border border-gray-100 rounded-xl shadow-xl overflow-hidden"
                    >
                      {!user && (
                        <div className="p-4 border-b border-gray-50">
                          <Link 
                            to="/account/login" 
                            className="block w-full text-center py-2.5 bg-orange-600 text-white font-bold rounded-lg hover:bg-orange-700 transition-colors text-sm mb-3 shadow-md active:scale-95"
                          >
                            Se connecter
                          </Link>
                          <p className="text-[11px] text-center text-gray-500">
                            Nouveau sur Zorando ? <Link to="/account/register" className="text-orange-600 font-bold hover:underline">Créer un compte</Link>
                          </p>
                        </div>
                      )}
                      <div className="py-2">
                        <Link to="/account/dashboard" className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-gray-700 transition-colors">
                          <User size={18} className="text-gray-400" />
                          <span className="text-sm font-medium">Mon Compte</span>
                        </Link>
                        <Link to="/account/orders" className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-gray-700 transition-colors">
                          <Package size={18} className="text-gray-400" />
                          <span className="text-sm font-medium">Mes Commandes</span>
                        </Link>
                        <Link to="/account/wishlist" className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-gray-700 transition-colors">
                          <Heart size={18} className="text-gray-400" />
                          <span className="text-sm font-medium">Ma Liste d'envies</span>
                        </Link>
                        {user && (
                          <button 
                            onClick={handleLogoutClick}
                            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-50 text-red-600 transition-colors border-t border-gray-50"
                          >
                            <LogOut size={18} />
                            <span className="text-sm font-medium">Déconnexion</span>
                          </button>
                        )}
                      </div>
                      </div>
                    </div>
                  )}
              </div>

              {/* App Mobile */}
              <a 
                href="https://play.google.com/store/apps/details?id=com.zorando.app" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="hidden xl:flex items-center gap-2 group transition-all p-1 text-gray-800 hover:text-orange-600"
                title="Télécharger l'application ZORANDO sur Google Play"
              >
                <div className="w-8 h-8 rounded-full bg-orange-50 border border-orange-200/80 flex items-center justify-center text-orange-500 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                  <Smartphone size={16} />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Application</span>
                  <span className="text-xs font-bold text-gray-800 group-hover:text-orange-600 leading-tight">Android</span>
                </div>
              </a>

              {/* Blog */}
              <Link to="/blog" className="hidden lg:flex items-center gap-2 group transition-all p-1">
                <FileText size={24} className="text-gray-800 group-hover:text-orange-600 transition-colors" />
                <span className="text-sm font-bold text-gray-800 group-hover:text-orange-600">Blog</span>
              </Link>

              {/* Help */}
              <div 
                className="hidden lg:flex items-center gap-2 group transition-all cursor-pointer p-1 relative"
                onMouseEnter={() => setShowHelpDropdown(true)}
                onMouseLeave={() => setShowHelpDropdown(false)}
              >
                <HelpCircle size={24} className="text-gray-800 group-hover:text-orange-600 transition-colors" />
                <div className="flex items-center gap-1">
                  <span className="text-sm font-bold text-gray-800 group-hover:text-orange-600">Aide</span>
                  <ChevronRight size={16} className={`transition-transform text-gray-400 ${showHelpDropdown ? '-rotate-90' : 'rotate-90'}`} />
                </div>

                {showHelpDropdown && (
                    <div
                      className="absolute top-full right-0 pt-2 z-50 animate-fade-in-up">
                      <div className="w-60 bg-white border border-gray-100 rounded-xl shadow-xl overflow-hidden"
                    >
                      <div className="py-2">
                        <Link to="/contact" className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-gray-700 transition-colors">
                          <LifeBuoy size={18} className="text-gray-400" />
                          <span className="text-sm font-medium">Centre d'assistance</span>
                        </Link>
                        <Link to="/track-order" className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-gray-700 transition-colors">
                          <Truck size={18} className="text-gray-400" />
                          <span className="text-sm font-medium">Suivre ma commande</span>
                        </Link>
                        <Link to="/retours" className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-gray-700 transition-colors">
                          <RotateCcw size={18} className="text-gray-400" />
                          <span className="text-sm font-medium">Retours et remboursements</span>
                        </Link>
                        <Link to="/modes-de-paiement" className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-gray-700 transition-colors">
                          <CreditCard size={18} className="text-gray-400" />
                          <span className="text-sm font-medium">Modes de paiement</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Account Mobile */}
              <div className="md:hidden">
                <Link to={user ? "/account/dashboard" : "/account/login"} className="flex items-center group transition-all p-1">
                  <User size={24} className="text-gray-800 group-hover:text-orange-600 transition-colors" />
                </Link>
              </div>

              {/* Cart */}
              <Link to="/cart" className="flex items-center gap-2 group transition-all p-1 relative">
                <div className="relative">
                  <ShoppingCart size={24} className="text-gray-800 group-hover:text-orange-600 transition-colors" />
                  {cartCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-orange-500 text-white text-[10px] font-black h-5 w-5 flex items-center justify-center rounded-full border-2 border-white shadow-sm">
                      {cartCount}
                    </span>
                  )}
                </div>
                <span className="text-sm font-bold text-gray-800 group-hover:text-orange-600 hidden sm:inline">Panier</span>
              </Link>
            </div>
          </div>

          {/* Search Bar (Mobile) */}
          <div ref={mobileSearchRef} className="mt-3 md:hidden relative px-1">
            <form onSubmit={handleSearch} className="relative flex items-center">
              <Search size={16} className="absolute left-3.5 text-gray-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Chercher un produit, une marque..."
                className="w-full py-2 pl-9 pr-12 rounded-full bg-gray-100/90 border border-gray-200 text-gray-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-[#FF6A00] transition-all text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-[#FF6A00] text-white p-1.5 rounded-full">
                <Search size={15} />
              </button>
            </form>
          </div>
        </div>

        {/* Desktop Categories Navigation (Mega Menu) - Displayed when viewing a product */}
        {location.pathname.startsWith('/product') && (
          <nav
            aria-label="Catégories principales"
            className="hidden lg:block bg-white/95 backdrop-blur-md border-t border-neutral-100 relative group/nav"
          >
            <div className="container mx-auto px-4">
              <ul className="flex items-center flex-wrap xl:flex-nowrap justify-center xl:justify-between gap-x-3 xl:gap-x-2">
                {categories.map((cat) => {
                  const cleanCatName = stripCategoryEmoji(cat.name);
                  const CatIcon = getCategoryVectorIcon(cat.name);
                  return (
                    <li key={cat.id} className="group static">
                      <Link
                        to={`/category/${cat.slug}`}
                        className="relative flex items-center gap-1.5 py-3 px-1.5 text-[12.5px] xl:text-[13px] font-semibold tracking-tight text-neutral-700 hover:text-neutral-950 group-hover:text-[#FF6A00] transition-colors whitespace-nowrap shrink-0"
                      >
                        <CatIcon
                          size={15}
                          strokeWidth={1.75}
                          className="text-neutral-400 group-hover:text-[#FF6A00] transition-colors shrink-0"
                        />
                        <span>{cleanCatName}</span>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-1.5 bottom-0 h-[2px] rounded-full bg-[#FF6A00] scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left"
                        />
                      </Link>

                      {/* Premium Mega Menu Dropdown */}
                      {cat.subcategories && cat.subcategories.length > 0 && (
                        <div className="absolute top-full left-0 w-full bg-white/98 backdrop-blur-md border-t border-neutral-100 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.12)] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 -translate-y-1 group-hover:translate-y-0 z-50">
                          <div className="container mx-auto px-4 py-7">
                            {/* Mega Menu Category Header */}
                            <div className="flex items-center justify-between pb-4 mb-6 border-b border-neutral-100">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#FF6A00] flex items-center justify-center shrink-0">
                                  <CatIcon size={17} strokeWidth={1.75} />
                                </div>
                                <span className="text-base font-bold text-neutral-900 tracking-tight">
                                  {cleanCatName}
                                </span>
                              </div>
                              <Link
                                to={`/category/${cat.slug}`}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF6A00] hover:text-orange-700 transition-colors whitespace-nowrap"
                              >
                                <span>Tout voir dans {cleanCatName}</span>
                                <ArrowRight size={14} strokeWidth={2} />
                              </Link>
                            </div>

                            <div className="grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-8 gap-y-6">
                              {cat.subcategories.map((sub: any) => (
                                <div key={sub.id} className="flex flex-col">
                                  <Link
                                    to={`/category/${sub.slug}?sub=true`}
                                    className="font-bold text-[13.5px] text-neutral-900 mb-3 hover:text-[#FF6A00] transition-colors border-b border-neutral-100 pb-2 flex items-center justify-between group/sub"
                                  >
                                    <span>{stripCategoryEmoji(sub.name)}</span>
                                    <ChevronRight
                                      size={14}
                                      strokeWidth={1.75}
                                      className="text-neutral-300 group-hover/sub:text-[#FF6A00] group-hover/sub:translate-x-0.5 transition-all shrink-0"
                                    />
                                  </Link>
                                  {sub.sub_subcategories && sub.sub_subcategories.length > 0 && (
                                    <ul className="space-y-1.5">
                                      {sub.sub_subcategories.map((subsub: any) => (
                                        <li key={subsub.id}>
                                          <Link
                                            to={`/category/${subsub.slug}?subsub=true`}
                                            className="text-[13px] font-medium text-neutral-600 hover:text-[#FF6A00] transition-colors block py-0.5"
                                          >
                                            {stripCategoryEmoji(subsub.name)}
                                          </Link>
                                          {subsub.sub_sub_subcategories && subsub.sub_sub_subcategories.length > 0 && (
                                            <ul className="pl-2.5 mt-1 space-y-1">
                                              {subsub.sub_sub_subcategories.map((sss: any) => (
                                                <li key={sss.id}>
                                                  <Link
                                                    to={`/category/${sss.slug}?level4=true`}
                                                    className="text-[12px] text-neutral-400 hover:text-[#FF6A00] transition-colors block py-0.5"
                                                  >
                                                    {stripCategoryEmoji(sss.name)}
                                                  </Link>
                                                </li>
                                              ))}
                                            </ul>
                                          )}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>
        )}
      </header>


      {/* Mobile Menu Overlay - Premium Emoji-Free Navigation Drawer */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 bg-neutral-950/45 backdrop-blur-xs z-50 lg:hidden flex"
          onClick={() => setIsMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation des catégories"
        >
          <div
            className="bg-white w-[88vw] max-w-[360px] h-full shadow-2xl flex flex-col overflow-hidden border-r border-neutral-100"
            onClick={e => e.stopPropagation()}
          >
            {/* Sticky Drawer Header */}
            <div className="h-14 px-5 border-b border-neutral-100 flex items-center justify-between bg-white/95 backdrop-blur-md shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-neutral-900 text-white font-black text-xs flex items-center justify-center shrink-0 tracking-tight">
                  Z
                </span>
                <h3 className="font-bold text-[15px] tracking-tight text-neutral-900 truncate">
                  Rayons & Catégories
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                aria-label="Fermer le menu"
                className="w-11 h-11 -mr-2 flex items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 active:scale-95 transition-all"
              >
                <X size={20} strokeWidth={1.75} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-6">
              {/* Account Compact Block */}
              {user ? (
                <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200/70">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      to="/account/dashboard"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-3 min-w-0 flex-1"
                    >
                      <div className="w-10 h-10 rounded-full bg-neutral-900 text-white flex items-center justify-center shrink-0">
                        <User size={18} strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-neutral-900 text-sm truncate">
                          {profile?.first_name || profile?.firstName || user?.user_metadata?.first_name || 'Mon compte'}
                        </div>
                        <div className="text-xs text-[#FF6A00] font-medium">
                          Accéder à mon espace
                        </div>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogoutClick}
                      aria-label="Déconnexion"
                      className="w-10 h-10 rounded-xl border border-neutral-200 bg-white text-neutral-500 hover:text-red-600 hover:border-red-200 flex items-center justify-center transition-colors shrink-0"
                    >
                      <LogOut size={16} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/account/login"
                    onClick={() => setIsMenuOpen(false)}
                    className="h-11 flex items-center justify-center px-3 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
                  >
                    Connexion
                  </Link>
                  <Link
                    to="/account/register"
                    onClick={() => setIsMenuOpen(false)}
                    className="h-11 flex items-center justify-center px-3 bg-white border border-neutral-200 hover:border-neutral-300 text-neutral-800 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
                  >
                    Créer un compte
                  </Link>
                </div>
              )}

              {/* Categories & Subcategories Navigation */}
              <div>
                <div className="flex items-center justify-between px-1 mb-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-400">
                    Explorer par rayon
                  </span>
                  <Link
                    to="/categories"
                    onClick={() => setIsMenuOpen(false)}
                    className="text-xs font-semibold text-[#FF6A00] hover:text-orange-700 transition-colors"
                  >
                    Tout voir
                  </Link>
                </div>

                {/* All Products Quick Row */}
                <Link
                  to="/category/all"
                  onClick={() => setIsMenuOpen(false)}
                  className="min-h-[50px] flex items-center justify-between px-2.5 py-2 mb-1 rounded-xl hover:bg-neutral-50 border-b border-neutral-100 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-neutral-100 text-neutral-700 group-hover:bg-orange-50 group-hover:text-[#FF6A00] flex items-center justify-center shrink-0 transition-colors">
                      <LayoutGrid size={17} strokeWidth={1.75} />
                    </div>
                    <span className="text-[14.5px] font-semibold text-neutral-900 group-hover:text-[#FF6A00] truncate transition-colors">
                      Tout le catalogue
                    </span>
                  </div>
                  <ChevronRight size={16} strokeWidth={1.75} className="text-neutral-300 group-hover:text-[#FF6A00] shrink-0" />
                </Link>

                {/* Category Accordion List (Zero emojis, clean vector icons & hairline dividers) */}
                <ul className="divide-y divide-neutral-100">
                  {categories.map((cat) => {
                    const cleanCatName = stripCategoryEmoji(cat.name);
                    const CatIcon = getCategoryVectorIcon(cat.name);
                    const subcats = Array.isArray(cat.subcategories) ? cat.subcategories : [];
                    const hasSubcats = subcats.length > 0;
                    const isExpanded = expandedCategories.includes(cat.id);

                    return (
                      <li key={cat.id} className="py-0.5">
                        {hasSubcats ? (
                          <div
                            className={`rounded-2xl transition-colors ${
                              isExpanded ? 'bg-neutral-50/90 border border-neutral-200/70 my-1.5' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleCategory(cat.id)}
                              aria-expanded={isExpanded}
                              className="w-full min-h-[54px] flex items-center justify-between px-2.5 py-2.5 text-left rounded-2xl hover:bg-neutral-50 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0 pr-2">
                                <div
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                    isExpanded
                                      ? 'bg-[#FF6A00] text-white shadow-xs'
                                      : 'bg-neutral-100/90 text-neutral-700'
                                  }`}
                                >
                                  <CatIcon size={17} strokeWidth={1.75} />
                                </div>
                                <div className="min-w-0">
                                  <span className={`block text-[14.5px] leading-snug truncate ${isExpanded ? 'font-bold text-neutral-950' : 'font-semibold text-neutral-900'}`}>
                                    {cleanCatName}
                                  </span>
                                  <span className="block text-[11px] font-medium text-neutral-400 tabular-nums mt-0.5">
                                    {subcats.length} sous-catégorie{subcats.length > 1 ? 's' : ''}
                                  </span>
                                </div>
                              </div>
                              <ChevronRight
                                size={17}
                                strokeWidth={1.75}
                                className={`shrink-0 transition-transform duration-200 ${
                                  isExpanded ? 'rotate-90 text-[#FF6A00]' : 'text-neutral-400'
                                }`}
                              />
                            </button>

                            {isExpanded && (
                              <div className="px-2.5 pb-2.5 pt-0.5">
                                {/* Direct link to parent category */}
                                <Link
                                  to={`/category/${cat.slug}`}
                                  onClick={() => setIsMenuOpen(false)}
                                  className="min-h-[42px] flex items-center justify-between px-3 py-2 mb-1 rounded-xl bg-white border border-neutral-200/70 text-[13px] font-semibold text-[#FF6A00] hover:bg-orange-50/40 transition-colors"
                                >
                                  <span className="truncate">Tout voir dans {cleanCatName}</span>
                                  <ArrowRight size={14} strokeWidth={2} className="shrink-0 ml-2" />
                                </Link>

                                {/* Subcategories */}
                                <ul className="divide-y divide-neutral-200/50">
                                  {subcats.map((sub: any) => {
                                    const cleanSubName = stripCategoryEmoji(sub.name);
                                    const subSubs = Array.isArray(sub.sub_subcategories) ? sub.sub_subcategories : [];
                                    const hasSubSubs = subSubs.length > 0;
                                    const isSubExpanded = expandedSubcategories.includes(sub.id);

                                    return (
                                      <li key={sub.id}>
                                        <div className="flex items-center justify-between min-h-[44px]">
                                          <Link
                                            to={`/category/${sub.slug}?sub=true`}
                                            onClick={() => setIsMenuOpen(false)}
                                            className="flex-1 py-2.5 pl-3 pr-2 text-[13.5px] font-medium text-neutral-800 hover:text-[#FF6A00] transition-colors leading-snug"
                                          >
                                            {cleanSubName}
                                          </Link>
                                          {hasSubSubs && (
                                            <button
                                              type="button"
                                              onClick={(e) => toggleSubcategory(sub.id, e)}
                                              aria-expanded={isSubExpanded}
                                              aria-label={`Afficher les sous-catégories de ${cleanSubName}`}
                                              className="w-11 h-11 flex items-center justify-center rounded-xl text-neutral-400 hover:text-neutral-900 hover:bg-white transition-colors shrink-0"
                                            >
                                              <ChevronRight
                                                size={15}
                                                strokeWidth={1.75}
                                                className={`transition-transform duration-200 ${
                                                  isSubExpanded ? 'rotate-90 text-[#FF6A00]' : ''
                                                }`}
                                              />
                                            </button>
                                          )}
                                        </div>

                                        {hasSubSubs && isSubExpanded && (
                                          <ul className="pl-3 pr-1 pb-2 space-y-0.5 border-t border-neutral-200/40 pt-1">
                                            {subSubs.map((subsub: any) => {
                                              const cleanSubSubName = stripCategoryEmoji(subsub.name);
                                              const level4Cats = Array.isArray(subsub.sub_sub_subcategories) ? subsub.sub_sub_subcategories : [];
                                              const hasLevel4 = level4Cats.length > 0;
                                              const isSubSubExpanded = expandedSubSubcategories.includes(subsub.id);

                                              return (
                                                <li key={subsub.id}>
                                                  <div className="flex items-center justify-between min-h-[40px] rounded-lg hover:bg-white/80 transition-colors">
                                                    <Link
                                                      to={`/category/${subsub.slug}?subsub=true`}
                                                      onClick={() => setIsMenuOpen(false)}
                                                      className="flex-1 py-2 pl-2.5 pr-2 text-[13px] font-normal text-neutral-600 hover:text-[#FF6A00] transition-colors leading-snug"
                                                    >
                                                      {cleanSubSubName}
                                                    </Link>
                                                    {hasLevel4 && (
                                                      <button
                                                        type="button"
                                                        onClick={(e) => toggleSubSubcategory(subsub.id, e)}
                                                        aria-expanded={isSubSubExpanded}
                                                        aria-label={`Afficher plus dans ${cleanSubSubName}`}
                                                        className="w-10 h-10 flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-900 transition-colors shrink-0"
                                                      >
                                                        <ChevronRight
                                                          size={14}
                                                          strokeWidth={1.75}
                                                          className={`transition-transform duration-200 ${
                                                            isSubSubExpanded ? 'rotate-90 text-[#FF6A00]' : ''
                                                          }`}
                                                        />
                                                      </button>
                                                    )}
                                                  </div>

                                                  {hasLevel4 && isSubSubExpanded && (
                                                    <ul className="pl-4 pb-1 space-y-0.5">
                                                      {level4Cats.map((sss: any) => (
                                                        <li key={sss.id}>
                                                          <Link
                                                            to={`/category/${sss.slug}?level4=true`}
                                                            onClick={() => setIsMenuOpen(false)}
                                                            className="block py-1.5 px-2.5 text-[12px] text-neutral-500 hover:text-[#FF6A00] rounded-lg hover:bg-white/70 transition-colors"
                                                          >
                                                            {stripCategoryEmoji(sss.name)}
                                                          </Link>
                                                        </li>
                                                      ))}
                                                    </ul>
                                                  )}
                                                </li>
                                              );
                                            })}
                                          </ul>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            )}
                          </div>
                        ) : (
                          <Link
                            to={`/category/${cat.slug}`}
                            onClick={() => setIsMenuOpen(false)}
                            className="min-h-[54px] flex items-center justify-between px-2.5 py-2.5 rounded-xl hover:bg-neutral-50 transition-colors group"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-neutral-100/90 text-neutral-700 group-hover:bg-orange-50 group-hover:text-[#FF6A00] flex items-center justify-center shrink-0 transition-colors">
                                <CatIcon size={17} strokeWidth={1.75} />
                              </div>
                              <span className="text-[14.5px] font-semibold text-neutral-900 group-hover:text-[#FF6A00] truncate transition-colors">
                                {cleanCatName}
                              </span>
                            </div>
                            <ChevronRight size={16} strokeWidth={1.75} className="text-neutral-300 group-hover:text-[#FF6A00] shrink-0" />
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Shortcuts & Services */}
              <div className="pt-4 border-t border-neutral-100">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-400 px-1 mb-2">
                  Services & Découverte
                </span>
                <ul className="divide-y divide-neutral-100">
                  <li>
                    <Link
                      to="/brands"
                      onClick={() => setIsMenuOpen(false)}
                      className="min-h-[44px] flex items-center justify-between px-2 py-2.5 text-[13.5px] font-medium text-neutral-800 hover:text-[#FF6A00] transition-colors"
                    >
                      <span className="flex items-center gap-3">
                        <Package size={17} strokeWidth={1.75} className="text-neutral-400" />
                        <span>Nos marques</span>
                      </span>
                      <ChevronRight size={15} className="text-neutral-300" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/blog"
                      onClick={() => setIsMenuOpen(false)}
                      className="min-h-[44px] flex items-center justify-between px-2 py-2.5 text-[13.5px] font-medium text-neutral-800 hover:text-[#FF6A00] transition-colors"
                    >
                      <span className="flex items-center gap-3">
                        <FileText size={17} strokeWidth={1.75} className="text-neutral-400" />
                        <span>Guides & Blog</span>
                      </span>
                      <ChevronRight size={15} className="text-neutral-300" />
                    </Link>
                  </li>
                  <li>
                    <a
                      href="https://play.google.com/store/apps/details?id=com.zorando.app"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsMenuOpen(false)}
                      className="min-h-[44px] flex items-center justify-between px-2 py-2.5 text-[13.5px] font-medium text-neutral-800 hover:text-[#FF6A00] transition-colors"
                    >
                      <span className="flex items-center gap-3">
                        <Smartphone size={17} strokeWidth={1.75} className="text-neutral-400" />
                        <span>Application Android</span>
                      </span>
                      <ChevronRight size={15} className="text-neutral-300" />
                    </a>
                  </li>
                </ul>
              </div>

              {/* Help Section */}
              <div className="pt-4 border-t border-neutral-100 pb-6">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-400 px-1 mb-2">
                  Assistance
                </span>
                <ul className="space-y-0.5">
                  <li>
                    <Link
                      to="/track-order"
                      className="min-h-[44px] flex items-center gap-3 px-2 py-2 text-[13.5px] text-neutral-600 hover:text-[#FF6A00] font-medium rounded-xl hover:bg-neutral-50 transition-colors"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <Truck size={17} strokeWidth={1.75} className="text-neutral-400 shrink-0" />
                      <span>Suivre ma commande</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/contact"
                      className="min-h-[44px] flex items-center gap-3 px-2 py-2 text-[13.5px] text-neutral-600 hover:text-[#FF6A00] font-medium rounded-xl hover:bg-neutral-50 transition-colors"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <LifeBuoy size={17} strokeWidth={1.75} className="text-neutral-400 shrink-0" />
                      <span>Centre d'assistance</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/retours"
                      className="min-h-[44px] flex items-center gap-3 px-2 py-2 text-[13.5px] text-neutral-600 hover:text-[#FF6A00] font-medium rounded-xl hover:bg-neutral-50 transition-colors"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <RotateCcw size={17} strokeWidth={1.75} className="text-neutral-400 shrink-0" />
                      <span>Retours et remboursements</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/modes-de-paiement"
                      className="min-h-[44px] flex items-center gap-3 px-2 py-2 text-[13.5px] text-neutral-600 hover:text-[#FF6A00] font-medium rounded-xl hover:bg-neutral-50 transition-colors"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <CreditCard size={17} strokeWidth={1.75} className="text-neutral-400 shrink-0" />
                      <span>Modes de paiement</span>
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 pt-12 pb-6 mt-12">
      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
        <div>
          <h4 className="text-white font-bold mb-4 uppercase text-sm tracking-wider">Besoin d'aide ?</h4>
          <ul className="space-y-2 text-sm">
            {footerLinks.filter(l => l.column_id === 1).map(link => (
              <li key={link.id}>
                {link.url.startsWith('http') ? (
                  <a href={link.url} target="_blank" rel="noopener noreferrer" className="hover:text-orange-500 transition-colors">{link.name}</a>
                ) : (
                  <Link to={link.url} className="hover:text-orange-500 transition-colors">{link.name}</Link>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-white font-bold mb-4 uppercase text-sm tracking-wider">À propos</h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/blog" className="hover:text-orange-500 transition-colors">Notre Blog</Link>
            </li>
            <li>
              <a 
                href="https://play.google.com/store/apps/details?id=com.zorando.app" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="hover:text-orange-500 transition-colors flex items-center gap-1.5 text-orange-400 font-medium"
              >
                <Smartphone size={14} />
                <span>Application Android</span>
              </a>
            </li>
            {footerLinks.filter(l => l.column_id === 2).map(link => (
              <li key={link.id}>
                {link.url.startsWith('http') ? (
                  <a href={link.url} target="_blank" rel="noopener noreferrer" className="hover:text-orange-500 transition-colors">{link.name}</a>
                ) : (
                  <Link to={link.url} className="hover:text-orange-500 transition-colors">{link.name}</Link>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-white font-bold mb-4 uppercase text-sm tracking-wider">Modes de paiement et livraison</h4>
          <div className="space-y-4">
            <div className="flex items-center gap-3 bg-gray-800 p-3 rounded-lg border border-gray-700">
              <div className="bg-orange-500/20 p-2 rounded-full text-orange-500">
                <Truck size={20} />
              </div>
              <span className="text-sm font-medium text-white">Paiement à la livraison uniquement</span>
            </div>
            <div className="flex items-center gap-3 bg-gray-800 p-3 rounded-lg border border-gray-700">
              <div className="bg-orange-500/20 p-2 rounded-full text-orange-500">
                <MapPin size={20} />
              </div>
              <span className="text-sm font-medium text-white">Livraison sur 58 wilayas</span>
            </div>
            <div className="pt-2">
              <h5 className="text-white font-bold mb-2 uppercase text-xs tracking-wider">Application mobile</h5>
              <a 
                href="https://play.google.com/store/apps/details?id=com.zorando.app"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 bg-gray-800 hover:bg-orange-600 p-2.5 rounded-xl border border-gray-700 hover:border-orange-500 transition-all text-white group shadow-sm"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none">
                  <path d="M3.609 1.814L13.793 12 3.61 22.186c-.378-.403-.61-.958-.61-1.586V3.4c0-.628.232-1.183.61-1.586z" fill="#4285F4"/>
                  <path d="M17.18 8.613L13.793 12l3.387 3.387 3.826-2.18c.904-.516.904-1.878 0-2.394l-3.826-2.2z" fill="#FBBC04"/>
                  <path d="M13.793 12L3.609 1.814c.266-.285.642-.464 1.066-.464.398 0 .762.158 1.042.318l11.463 6.945L13.793 12z" fill="#00E676"/>
                  <path d="M13.793 12l3.387 3.387-11.463 6.945c-.28.16-.644.318-1.042.318-.424 0-.8-.179-1.066-.464L13.793 12z" fill="#FF3D00"/>
                </svg>
                <div className="text-left leading-tight">
                  <div className="text-[9px] uppercase tracking-wider text-gray-400 group-hover:text-white transition-colors">Télécharger sur</div>
                  <div className="text-xs font-bold">Google Play Store</div>
                </div>
              </a>
            </div>
          </div>
        </div>
        <div>
          <h4 className="text-white font-bold mb-4 uppercase text-sm tracking-wider">Retrouvez-nous sur</h4>
          <div className="flex items-center gap-4">
            {settings.social_facebook_visible === '1' && settings.social_facebook && (
              <a href={settings.social_facebook} target="_blank" rel="noopener noreferrer" className="bg-gray-800 p-2 rounded-full hover:bg-[#1877F2] hover:text-white transition-colors">
                <Facebook size={20} />
              </a>
            )}
            {settings.social_instagram_visible === '1' && settings.social_instagram && (
              <a href={settings.social_instagram} target="_blank" rel="noopener noreferrer" className="bg-gray-800 p-2 rounded-full hover:bg-[#E4405F] hover:text-white transition-colors">
                <Instagram size={20} />
              </a>
            )}
            {settings.social_tiktok_visible === '1' && settings.social_tiktok && (
              <a href={settings.social_tiktok} target="_blank" rel="noopener noreferrer" className="bg-gray-800 p-2 rounded-full hover:bg-black hover:text-white transition-colors">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/></svg>
              </a>
            )}
            {settings.social_youtube_visible === '1' && settings.social_youtube && (
              <a href={settings.social_youtube} target="_blank" rel="noopener noreferrer" className="bg-gray-800 p-2 rounded-full hover:bg-[#FF0000] hover:text-white transition-colors">
                <Youtube size={20} />
              </a>
            )}
          </div>
          <div className="mt-6">
            <h4 className="text-white font-bold mb-3 uppercase text-sm tracking-wider">Contact</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              {settings.contact_email && <li>{settings.contact_email}</li>}
              {settings.contact_phone && <li>{settings.contact_phone}</li>}
              {settings.contact_address && <li>{settings.contact_address}</li>}
            </ul>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 mt-8 pt-6 border-t border-gray-800 text-center text-sm text-gray-500">
        {settings.copyright_text || `© ${new Date().getFullYear()} ZORANDO Algérie. Tous droits réservés.`}
      </div>
    </footer>
    <AppDownloadModal />
    </div>
  );
}
