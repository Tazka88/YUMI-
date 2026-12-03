import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingCart, Search, Menu, User, MessageCircle, X, Phone, LayoutDashboard, Facebook, Instagram, Youtube, Truck, MapPin, ChevronRight, HelpCircle, Package, ClipboardList, Heart, LogOut, LifeBuoy, RotateCcw, CreditCard, FileText, Smartphone } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { useAuth } from '../lib/AuthContext';
import React, { useState, useEffect } from 'react';
import { fetchWithCache } from '../lib/utils';
import TopBar from './TopBar';
import AppDownloadModal from './AppDownloadModal';
import { toast } from 'react-hot-toast';

const categoryEmojis: Record<string, string> = {
  "Mode & Vêtements": "👗",
  "Beauté & Santé": "💄",
  "Électroménager": "🔌",
  "Informatique": "💻",
  "Sports & Loisirs": "⚽",
  "Bébé & Jouets": "🧸",
  "Téléphone & Tablette": "📱",
  "Accessoire Auto Moto": "🚗",
  "Jouets et Jeux": "🎲",
  "Maison, cuisine & bureau": "🏠"
};

export const getCategoryWithEmoji = (name: string) => {
  // Check if the name already starts with an emoji to avoid duplication
  if (!name) return name;
  const emoji = categoryEmojis[name];
  if (emoji && !name.startsWith(emoji)) {
    return `${emoji} ${name}`;
  }
  return name;
};

export const CategoryNameDisplay = ({ name, className = "" }: { name: string, className?: string }) => {
  if (!name) return null;
  const emoji = categoryEmojis[name];
  
  // If the name already has the emoji at the start, we can try to split it for alignment
  if (emoji && name.startsWith(emoji)) {
    const textWithoutEmoji = name.substring(emoji.length).trim();
    return (
      <span className={`flex items-start gap-2 ${className}`}>
        <span className="shrink-0">{emoji}</span>
        <span>{textWithoutEmoji}</span>
      </span>
    );
  }
  
  // If it doesn't have the emoji but should
  if (emoji) {
    return (
      <span className={`flex items-start gap-2 ${className}`}>
        <span className="shrink-0">{emoji}</span>
        <span>{name}</span>
      </span>
    );
  }
  
  // No emoji
  return <span className={className}>{name}</span>;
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
  const [expandedSubcategories, setExpandedSubcategories] = useState<number[]>([]);
  const [expandedSubSubcategories, setExpandedSubSubcategories] = useState<number[]>([]);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
  const { settings, fetched: isSettingsLoaded, fetchSettings } = useSettingsStore();
  const [footerLinks, setFooterLinks] = useState<any[]>([]);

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

        {/* Desktop Categories Navigation (Mega Menu) - Displayed only when viewing a product */}
        {location.pathname.startsWith('/product') && (
          <div className="hidden lg:block bg-white border-t border-gray-100 relative group/nav">
            <div className="container mx-auto px-4">
              <ul className="flex items-center flex-wrap gap-x-8 gap-y-2 py-2">
                {categories.map((cat) => (
                  <li key={cat.id} className="group static">
                    <Link
                      to={`/category/${cat.slug}`}
                      className="text-[14px] font-bold text-gray-700 group-hover:text-orange-600 transition-colors flex items-center gap-2 py-2"
                    >
                      <CategoryNameDisplay name={cat.name} />
                    </Link>
                    
                    {/* Premium Mega Menu Dropdown */}
                    {cat.subcategories && cat.subcategories.length > 0 && (
                      <div className="absolute top-full left-0 w-full bg-white border-t border-gray-100 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 transform -translate-y-2 group-hover:translate-y-0 z-50">
                        <div className="container mx-auto px-4 py-8">
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-8">
                            {cat.subcategories.map((sub: any) => (
                              <div key={sub.id} className="flex flex-col">
                                <Link 
                                  to={`/category/${sub.slug}?sub=true`} 
                                  className="font-bold text-gray-900 mb-3 hover:text-orange-600 transition-colors border-b border-gray-100 pb-2 flex items-center gap-1"
                                >
                                  <CategoryNameDisplay name={sub.name} />
                                  <ChevronRight size={14} className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </Link>
                                {sub.sub_subcategories && sub.sub_subcategories.length > 0 && (
                                  <ul className="space-y-2.5">
                                    {sub.sub_subcategories.map((subsub: any) => (
                                      <li key={subsub.id}>
                                        <Link 
                                          to={`/category/${subsub.slug}?subsub=true`}
                                          className="text-[13px] font-medium text-gray-600 hover:text-orange-500 transition-colors block"
                                        >
                                          <CategoryNameDisplay name={subsub.name} />
                                        </Link>
                                        {subsub.sub_sub_subcategories && subsub.sub_sub_subcategories.length > 0 && (
                                          <ul className="pl-2 mt-1 space-y-1 border-l border-gray-100">
                                            {subsub.sub_sub_subcategories.map((sss: any) => (
                                              <li key={sss.id}>
                                                <Link 
                                                  to={`/category/${sss.slug}?level4=true`}
                                                  className="text-[12px] text-gray-500 hover:text-orange-500 transition-colors block py-0.5"
                                                >
                                                  <CategoryNameDisplay name={sss.name} />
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
                ))}
              </ul>
            </div>
          </div>
        )}
      </header>


      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 lg:hidden" onClick={() => setIsMenuOpen(false)}>
          <div className="bg-white w-64 h-full overflow-y-auto p-4" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h3 className="font-bold text-lg text-gray-900">Catégories</h3>
              <button onClick={() => setIsMenuOpen(false)} className="p-1 text-gray-500 hover:text-gray-800">
                <X size={20} />
              </button>
            </div>
            
            {user && (
              <div className="mb-6 p-4 bg-orange-50 rounded-xl border border-orange-100">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center border border-orange-200">
                    <User className="text-orange-500" size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">{profile?.first_name || profile?.firstName || user?.user_metadata?.first_name || 'Client'}</h4>
                    <Link to="/account/dashboard" onClick={() => setIsMenuOpen(false)} className="text-xs text-orange-600 font-bold hover:underline">Accéder à mon espace</Link>
                  </div>
                </div>
                <button
                  onClick={handleLogoutClick}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 mt-2 border border-red-200 bg-red-50 text-red-600 text-xs font-bold rounded-lg hover:bg-red-100 transition-colors"
                >
                  <LogOut size={14} />
                  Déconnexion
                </button>
              </div>
            )}

            {!user && (
              <div className="mb-6 grid grid-cols-2 gap-2">
                <Link to="/account/login" onClick={() => setIsMenuOpen(false)} className="flex items-center justify-center px-4 py-2 bg-orange-600 text-white text-xs font-bold rounded-lg truncate">Connexion</Link>
                <Link to="/account/register" onClick={() => setIsMenuOpen(false)} className="flex items-center justify-center px-4 py-2 border border-orange-600 text-orange-600 text-xs font-bold rounded-lg truncate">Inscription</Link>
              </div>
            )}

            <div className="mb-6">
              <Link 
                to="/blog" 
                className="flex items-center gap-3 py-3 px-4 bg-orange-50 rounded-xl text-orange-600 font-bold hover:bg-orange-100 transition-colors border border-orange-100"
                onClick={() => setIsMenuOpen(false)}
              >
                <FileText size={20} />
                Notre Blog
              </Link>
            </div>

            <div className="mb-4">
              <a 
                href="https://play.google.com/store/apps/details?id=com.zorando.app" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all"
                onClick={() => setIsMenuOpen(false)}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                    <Smartphone size={18} className="text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-[10px] font-medium text-orange-100 uppercase tracking-wider">Application Android</div>
                    <div className="text-xs font-bold leading-tight">Télécharger ZORANDO</div>
                  </div>
                </div>
                <ChevronRight size={16} className="text-white/80 shrink-0" />
              </a>
            </div>

            <ul className="space-y-4">
              {categories.map(cat => (
                <li key={cat.id}>
                  <Link 
                    to={`/category/${cat.slug}`} 
                    className="block font-bold text-[15px] text-gray-800 hover:text-orange-500 mb-2"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <CategoryNameDisplay name={cat.name} />
                  </Link>
                  {cat.subcategories && cat.subcategories.length > 0 && (
                    <ul className="pl-4 space-y-2 border-l-2 border-gray-100">
                      {cat.subcategories.map((sub: any) => (
                        <li key={sub.id}>
                          <div className="flex items-center justify-between">
                            <Link 
                              to={`/category/${sub.slug}?sub=true`} 
                              className="block font-semibold text-[14px] text-gray-700 hover:text-orange-500 py-1 flex-1"
                              onClick={() => setIsMenuOpen(false)}
                            >
                              <CategoryNameDisplay name={sub.name} />
                            </Link>
                            {sub.sub_subcategories && sub.sub_subcategories.length > 0 && (
                              <button 
                                onClick={(e) => toggleSubcategory(sub.id, e)}
                                className="p-2 text-gray-400 hover:text-orange-500"
                              >
                                <ChevronRight size={16} className={`transition-transform duration-200 ${expandedSubcategories.includes(sub.id) ? 'rotate-90' : ''}`} />
                              </button>
                            )}
                          </div>
                          {sub.sub_subcategories && sub.sub_subcategories.length > 0 && expandedSubcategories.includes(sub.id) && (
                            <ul className="pl-4 mt-1 space-y-2 border-l-2 border-gray-100">
                              {sub.sub_subcategories.map((subsub: any) => (
                                <li key={subsub.id}>
                                  <div className="flex items-center justify-between">
                                    <Link 
                                      to={`/category/${subsub.slug}?subsub=true`} 
                                      className="block font-medium text-[13px] font-sans text-gray-700 hover:text-orange-500 py-1 flex-1"
                                      onClick={() => setIsMenuOpen(false)}
                                    >
                                      <CategoryNameDisplay name={subsub.name} />
                                    </Link>
                                    {subsub.sub_sub_subcategories && subsub.sub_sub_subcategories.length > 0 && (
                                      <button 
                                        onClick={(e) => toggleSubSubcategory(subsub.id, e)}
                                        className="p-1.5 text-gray-400 hover:text-orange-500"
                                      >
                                        <ChevronRight size={14} className={`transition-transform duration-200 ${expandedSubSubcategories.includes(subsub.id) ? 'rotate-90' : ''}`} />
                                      </button>
                                    )}
                                  </div>
                                  {subsub.sub_sub_subcategories && subsub.sub_sub_subcategories.length > 0 && expandedSubSubcategories.includes(subsub.id) && (
                                    <ul className="pl-3 mt-1 space-y-1.5 border-l-2 border-orange-100">
                                      {subsub.sub_sub_subcategories.map((sss: any) => (
                                        <li key={sss.id}>
                                          <Link 
                                            to={`/category/${sss.slug}?level4=true`} 
                                            className="block font-normal text-[12px] text-gray-500 hover:text-orange-500 py-0.5"
                                            onClick={() => setIsMenuOpen(false)}
                                          >
                                            <CategoryNameDisplay name={sss.name} />
                                          </Link>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>

            <div className="mt-10 pt-6 border-t border-gray-100">
              <h3 className="font-bold text-lg text-gray-900 mb-4">Besoin d'aide ?</h3>
              <ul className="space-y-2">
                <li>
                  <Link 
                    to="/track-order" 
                    className="flex items-center gap-3 py-2 text-gray-600 hover:text-orange-600 font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <Truck size={18} />
                    Suivre ma commande
                  </Link>
                </li>
                <li>
                  <Link 
                    to="/contact" 
                    className="flex items-center gap-3 py-2 text-gray-600 hover:text-orange-600 font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <LifeBuoy size={18} />
                    Centre d'assistance
                  </Link>
                </li>
                <li>
                  <Link 
                    to="/retours" 
                    className="flex items-center gap-3 py-2 text-gray-600 hover:text-orange-600 font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <RotateCcw size={18} />
                    Retours et remboursements
                  </Link>
                </li>
                <li>
                  <Link 
                    to="/modes-de-paiement" 
                    className="flex items-center gap-3 py-2 text-gray-600 hover:text-orange-600 font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <CreditCard size={18} />
                    Modes de paiement
                  </Link>
                </li>
              </ul>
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
