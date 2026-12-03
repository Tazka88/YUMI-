import React, { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpToLine,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  GripVertical,
  LayoutGrid,
  Layers,
  Monitor,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Shuffle,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  Trophy,
  X,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import { formatPrice } from '../../utils/formatPrice';
import { invalidateFetchCache } from '../../lib/utils';

export type HomeSectionType =
  | 'flash_sales'
  | 'best_sellers'
  | 'popular'
  | 'new'
  | 'random'
  | 'custom'
  | 'category'
  | 'subcategory'
  | 'brand';

export type DesktopLayoutMode = 'grid' | 'carousel';
export type SectionAccentStyle = 'default' | 'auto' | 'orange' | 'dark' | 'warm' | 'white';

const resolvePreviewTheme = (
  accentStyle: SectionAccentStyle | undefined,
  visibleIdx: number,
  isFlashSale = false
): 'orange' | 'dark' | 'white' | 'warm' => {
  if (accentStyle === 'orange' || accentStyle === 'dark' || accentStyle === 'white' || accentStyle === 'warm') {
    return accentStyle;
  }
  if (isFlashSale) return 'dark';
  const cycle: Array<'orange' | 'dark' | 'white'> = ['orange', 'dark', 'white'];
  return cycle[visibleIdx % cycle.length];
};

export interface HomeSection {
  id: string;
  type: HomeSectionType;
  title: string;
  subtitle?: string;
  emoji?: string;
  badge?: string;
  isVisible: boolean;
  productIds?: string[];
  categoryId?: number | string;
  subcategoryId?: number | string;
  brandId?: number | string;
  isCarouselOnMobile?: boolean;
  desktopLayout?: DesktopLayoutMode;
  maxItems?: number;
  customLink?: string;
  ctaText?: string;
  accentStyle?: SectionAccentStyle;
}

export const DEFAULT_HOME_SECTIONS: HomeSection[] = [
  { id: 'flash_sales', type: 'flash_sales', title: 'Ventes Flash', emoji: '⚡', isVisible: true, maxItems: 10, isCarouselOnMobile: true, desktopLayout: 'carousel', accentStyle: 'dark' },
  { id: 'best_sellers', type: 'best_sellers', title: 'Meilleures Ventes', emoji: '🏆', isVisible: true, maxItems: 10, isCarouselOnMobile: true, desktopLayout: 'carousel', accentStyle: 'auto' },
  { id: 'popular', type: 'popular', title: 'Produits Populaires', emoji: '🔥', isVisible: true, maxItems: 10, isCarouselOnMobile: true, desktopLayout: 'carousel', accentStyle: 'auto' },
  { id: 'new', type: 'new', title: 'Nouveautés', emoji: '🆕', isVisible: true, maxItems: 10, isCarouselOnMobile: true, desktopLayout: 'carousel', accentStyle: 'auto' },
  { id: 'random', type: 'random', title: 'Découverte Aléatoire', emoji: '🎲', isVisible: true, maxItems: 10, isCarouselOnMobile: true, desktopLayout: 'carousel', accentStyle: 'auto' },
];

const SYSTEM_TYPES: HomeSectionType[] = ['flash_sales', 'best_sellers', 'popular', 'new', 'random'];

interface HomeSectionsAdminProps {
  categories: any[];
  brands: any[];
}

function getSectionTypeLabel(type: HomeSectionType): string {
  switch (type) {
    case 'flash_sales': return 'Ventes Flash';
    case 'best_sellers': return 'Meilleures Ventes';
    case 'popular': return 'Populaires';
    case 'new': return 'Nouveautés';
    case 'random': return 'Aléatoire';
    case 'custom': return 'Sélection manuelle';
    case 'category': return 'Catégorie';
    case 'subcategory': return 'Sous-catégorie';
    case 'brand': return 'Marque';
    default: return type;
  }
}

function getSectionDefaultEmoji(type: HomeSectionType): string {
  switch (type) {
    case 'flash_sales': return '⚡';
    case 'best_sellers': return '🏆';
    case 'popular': return '🔥';
    case 'new': return '🆕';
    case 'random': return '🎲';
    case 'category': return '📦';
    case 'subcategory': return '🧩';
    case 'brand': return '🏷️';
    case 'custom':
    default:
      return '✨';
  }
}

function renderSectionTypeIcon(type: HomeSectionType) {
  switch (type) {
    case 'flash_sales': return <Zap className="w-4 h-4 text-amber-500" />;
    case 'best_sellers': return <Trophy className="w-4 h-4 text-orange-500" />;
    case 'popular': return <Flame className="w-4 h-4 text-rose-500" />;
    case 'new': return <Sparkles className="w-4 h-4 text-emerald-600" />;
    case 'random': return <Shuffle className="w-4 h-4 text-indigo-500" />;
    case 'category':
    case 'subcategory':
      return <Layers className="w-4 h-4 text-sky-600" />;
    case 'brand':
      return <Tag className="w-4 h-4 text-violet-600" />;
    case 'custom':
    default:
      return <ShoppingBag className="w-4 h-4 text-orange-600" />;
  }
}

export default function HomeSectionsAdmin({ categories, brands }: HomeSectionsAdminProps) {
  const [homeSections, setHomeSections] = useState<HomeSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [showPreview, setShowPreview] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Add new section state
  const [isAddExpanded, setIsAddExpanded] = useState(false);
  const [newSectionType, setNewSectionType] = useState<'custom' | 'category' | 'subcategory' | 'brand'>('custom');
  const [newSectionCategoryId, setNewSectionCategoryId] = useState('');
  const [newSectionTargetId, setNewSectionTargetId] = useState('');
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionSubtitle, setNewSectionSubtitle] = useState('');
  const [newSectionEmoji, setNewSectionEmoji] = useState('✨');
  const [newSectionBadge, setNewSectionBadge] = useState('');
  const [newSectionMaxItems, setNewSectionMaxItems] = useState<number>(10);
  const [newSectionIsCarousel, setNewSectionIsCarousel] = useState(true);
  const [newSectionDesktopLayout, setNewSectionDesktopLayout] = useState<DesktopLayoutMode>('carousel');
  const [newSectionAccentStyle, setNewSectionAccentStyle] = useState<SectionAccentStyle>('auto');

  // Edit section modal state
  const [editingSection, setEditingSection] = useState<HomeSection | null>(null);
  const [editCategoryForSub, setEditCategoryForSub] = useState('');

  // Delete confirmation modal state
  const [deletingSection, setDeletingSection] = useState<HomeSection | null>(null);

  // Curated product picker modal state
  const [editingSectionProductsId, setEditingSectionProductsId] = useState<string | null>(null);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedProductDetails, setSelectedProductDetails] = useState<any[]>([]);
  const [loadingSelectedProducts, setLoadingSelectedProducts] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [debouncedProductSearch, setDebouncedProductSearch] = useState('');
  const [modalFilters, setModalFilters] = useState({
    category_id: '',
    brand_id: '',
    max_price: '',
    in_stock_only: false,
  });
  const [modalProducts, setModalProducts] = useState<any[]>([]);
  const [loadingModalProducts, setLoadingModalProducts] = useState(false);

  // Serialized save queue so rapid reorders/toggles never race
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());

  const loadSections = async (showToast = false) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const res = token
        ? await fetch(`/api/admin/settings?t=${Date.now()}`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
          })
        : await fetch(`/api/settings?t=${Date.now()}`, { cache: 'no-store' });

      if (!res.ok) throw new Error('Erreur chargement paramètres');
      const data = await res.json();
      if (data.home_sections) {
        const parsed: HomeSection[] = JSON.parse(data.home_sections);
        const normalized = Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_HOME_SECTIONS;
        // Include 'random' visually if absent from older settings so admin can manage/hide/move it
        const withRandom = normalized.some((s) => s.type === 'random')
          ? normalized
          : [
              ...normalized,
              {
                id: 'random',
                type: 'random' as const,
                title: 'Découverte Aléatoire',
                emoji: '🎲',
                isVisible: true,
                maxItems: 10,
                isCarouselOnMobile: true,
                desktopLayout: 'carousel' as const,
                accentStyle: 'auto' as const,
              },
            ];
        setHomeSections(withRandom);
      } else {
        setHomeSections(DEFAULT_HOME_SECTIONS);
      }
      if (showToast) toast.success('Sections actualisées depuis le serveur');
    } catch (err) {
      console.error('Failed to load home_sections:', err);
      setHomeSections(DEFAULT_HOME_SECTIONS);
      if (showToast) toast.error('Impossible de charger les sections');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSections(false);
  }, []);

  const persistSections = (nextSections: HomeSection[], successMessage?: string) => {
    setHomeSections(nextSections);
    setSyncState('saving');

    saveQueueRef.current = saveQueueRef.current.then(async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setSyncState('error');
        toast.error('Session expirée, veuillez vous reconnecter');
        return;
      }

      try {
        const res = await fetch('/api/admin/settings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ home_sections: JSON.stringify(nextSections) }),
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        // Invalidate client caches so storefront refreshes immediately
        invalidateFetchCache('/api/settings');
        try {
          localStorage.removeItem('zorando_settings_cache');
          localStorage.setItem('zorando_sections_updated_at', String(Date.now()));
        } catch {
          // ignore storage quota error
        }
        window.dispatchEvent(new Event('zorando_sections_updated'));

        setSyncState('saved');
        if (successMessage) toast.success(successMessage);
      } catch (err) {
        console.error('Failed to save home sections:', err);
        setSyncState('error');
        toast.error("Erreur lors de l'enregistrement des sections");
      }
    });
  };

  // Debounce catalog search inside product picker modal
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedProductSearch(productSearch);
    }, 350);
    return () => clearTimeout(timer);
  }, [productSearch]);

  // Fetch catalog search results for product picker modal
  useEffect(() => {
    if (!editingSectionProductsId) return;
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    setLoadingModalProducts(true);
    const searchParams = new URLSearchParams();
    searchParams.append('limit', '60');
    if (debouncedProductSearch.trim()) searchParams.append('search', debouncedProductSearch.trim());
    if (modalFilters.category_id) searchParams.append('category_id', modalFilters.category_id);
    if (modalFilters.brand_id) searchParams.append('brand_id', modalFilters.brand_id);
    if (modalFilters.max_price) searchParams.append('max_price', modalFilters.max_price);

    fetch(`/api/admin/products?${searchParams.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((res) => res.json())
      .then((data) => {
        let list = Array.isArray(data?.products) ? data.products : Array.isArray(data) ? data : [];
        if (modalFilters.in_stock_only) {
          list = list.filter((p: any) => Number(p.stock) > 0 && p.is_active !== false);
        }
        setModalProducts(list);
      })
      .catch(console.error)
      .finally(() => setLoadingModalProducts(false));
  }, [editingSectionProductsId, debouncedProductSearch, modalFilters]);

  // Fetch exact currently selected products when product picker opens
  useEffect(() => {
    if (!editingSectionProductsId) return;
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    if (selectedProductIds.length === 0) {
      setSelectedProductDetails([]);
      return;
    }

    // Check if we already have all selected IDs cached in selectedProductDetails or modalProducts
    const knownMap = new Map<string, any>();
    selectedProductDetails.forEach((p) => knownMap.set(String(p.id), p));
    modalProducts.forEach((p) => knownMap.set(String(p.id), p));

    const missingIds = selectedProductIds.filter((id) => !knownMap.has(String(id)));
    if (missingIds.length === 0) {
      setSelectedProductDetails(
        selectedProductIds.map((id) => knownMap.get(String(id))).filter(Boolean)
      );
      return;
    }

    setLoadingSelectedProducts(true);
    fetch(`/api/admin/products?ids=${selectedProductIds.join(',')}&limit=200`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((res) => res.json())
      .then((data) => {
        const fetched = Array.isArray(data?.products) ? data.products : Array.isArray(data) ? data : [];
        fetched.forEach((p: any) => knownMap.set(String(p.id), p));
        setSelectedProductDetails(
          selectedProductIds.map((id) => knownMap.get(String(id))).filter(Boolean)
        );
      })
      .catch(console.error)
      .finally(() => setLoadingSelectedProducts(false));
  }, [editingSectionProductsId, selectedProductIds]);

  const openProductPicker = (section: HomeSection) => {
    setEditingSectionProductsId(section.id);
    setSelectedProductIds((section.productIds || []).map((id) => String(id)));
    setProductSearch('');
    setDebouncedProductSearch('');
    setModalFilters({ category_id: '', brand_id: '', max_price: '', in_stock_only: false });
  };

  const toggleProductInSelection = (product: any) => {
    const idStr = String(product.id);
    setSelectedProductIds((prev) => {
      if (prev.includes(idStr)) {
        return prev.filter((id) => id !== idStr);
      }
      setSelectedProductDetails((details) => {
        if (details.some((d) => String(d.id) === idStr)) return details;
        return [...details, product];
      });
      return [...prev, idStr];
    });
  };

  const moveSelectedProduct = (index: number, action: 'up' | 'down' | 'top') => {
    setSelectedProductIds((prev) => {
      const next = [...prev];
      if (action === 'top') {
        if (index === 0) return prev;
        const [item] = next.splice(index, 1);
        next.unshift(item);
        return next;
      }
      const targetIndex = action === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= next.length) return prev;
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  };

  const handleMoveSection = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= homeSections.length) return;
    const next = [...homeSections];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    persistSections(next);
  };

  const handleDropSection = (dropIndex: number) => {
    if (dragIndex === null || dragIndex === dropIndex) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }
    const next = [...homeSections];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(dropIndex, 0, moved);
    setDragIndex(null);
    setDragOverIndex(null);
    persistSections(next, 'Ordre des sections mis à jour');
  };

  const handleToggleVisible = (id: string) => {
    const target = homeSections.find((s) => s.id === id);
    const next = homeSections.map((s) => (s.id === id ? { ...s, isVisible: !s.isVisible } : s));
    persistSections(next, target?.isVisible ? 'Section masquée du site' : 'Section activée sur le site');
  };

  const handleToggleMobileCarousel = (id: string) => {
    const next = homeSections.map((s) =>
      s.id === id ? { ...s, isCarouselOnMobile: !(s.isCarouselOnMobile ?? true) } : s
    );
    persistSections(next);
  };

  const handleToggleDesktopLayout = (id: string) => {
    const next = homeSections.map((s) =>
      s.id === id
        ? { ...s, desktopLayout: s.desktopLayout === 'grid' ? ('carousel' as const) : ('grid' as const) }
        : s
    );
    persistSections(next);
  };

  const handleDuplicateSection = (section: HomeSection) => {
    const copy: HomeSection = {
      ...section,
      id: Date.now().toString(),
      title: `${section.title.trim()} (Copie)`,
      isVisible: false,
      productIds: section.productIds ? [...section.productIds] : undefined,
    };
    const idx = homeSections.findIndex((s) => s.id === section.id);
    const next = [...homeSections];
    next.splice(idx + 1, 0, copy);
    persistSections(next, 'Section dupliquée (masquée par défaut)');
  };

  const handleRestoreMissingDefaults = () => {
    const existingTypes = new Set(homeSections.map((s) => s.type));
    const missing = DEFAULT_HOME_SECTIONS.filter((d) => !existingTypes.has(d.type));
    if (missing.length === 0) {
      toast('Toutes les sections standard sont déjà présentes');
      return;
    }
    persistSections([...homeSections, ...missing], `${missing.length} section(s) standard restaurée(s)`);
  };

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSectionType === 'category' && !newSectionTargetId) {
      toast.error('Veuillez sélectionner une catégorie');
      return;
    }
    if (newSectionType === 'subcategory' && !newSectionTargetId) {
      toast.error('Veuillez sélectionner une sous-catégorie');
      return;
    }
    if (newSectionType === 'brand' && !newSectionTargetId) {
      toast.error('Veuillez sélectionner une marque');
      return;
    }
    if (!newSectionTitle.trim()) {
      toast.error('Veuillez saisir un titre pour la section');
      return;
    }

    const created: HomeSection = {
      id: Date.now().toString(),
      type: newSectionType,
      title: newSectionTitle.trim(),
      subtitle: newSectionSubtitle.trim() || undefined,
      emoji: newSectionEmoji.trim() || getSectionDefaultEmoji(newSectionType),
      badge: newSectionBadge.trim() || undefined,
      isVisible: true,
      productIds: [],
      ...(newSectionType === 'category' ? { categoryId: newSectionTargetId } : {}),
      ...(newSectionType === 'subcategory'
        ? { categoryId: newSectionCategoryId || undefined, subcategoryId: newSectionTargetId }
        : {}),
      ...(newSectionType === 'brand' ? { brandId: newSectionTargetId } : {}),
      isCarouselOnMobile: newSectionIsCarousel,
      desktopLayout: newSectionDesktopLayout,
      maxItems: newSectionMaxItems,
      accentStyle: newSectionAccentStyle,
    };

    persistSections([...homeSections, created], 'Nouvelle section ajoutée');
    setNewSectionTitle('');
    setNewSectionSubtitle('');
    setNewSectionBadge('');
    setNewSectionEmoji('✨');
    setNewSectionCategoryId('');
    setNewSectionTargetId('');
    setNewSectionMaxItems(10);
    setNewSectionIsCarousel(true);
    setNewSectionDesktopLayout('carousel');
    setNewSectionAccentStyle('auto');
    setIsAddExpanded(false);

    if (created.type === 'custom') {
      openProductPicker(created);
    }
  };

  const handleSaveEditedSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;
    if (!editingSection.title.trim()) {
      toast.error('Le titre ne peut pas être vide');
      return;
    }
    if (editingSection.type === 'category' && !editingSection.categoryId) {
      toast.error('Veuillez sélectionner une catégorie');
      return;
    }
    if (editingSection.type === 'subcategory' && !editingSection.subcategoryId) {
      toast.error('Veuillez sélectionner une sous-catégorie');
      return;
    }
    if (editingSection.type === 'brand' && !editingSection.brandId) {
      toast.error('Veuillez sélectionner une marque');
      return;
    }

    const cleaned: HomeSection = {
      ...editingSection,
      title: editingSection.title.trim(),
      subtitle: editingSection.subtitle?.trim() || undefined,
      emoji: editingSection.emoji?.trim() || undefined,
      badge: editingSection.badge?.trim() || undefined,
      customLink: editingSection.customLink?.trim() || undefined,
      ctaText: editingSection.ctaText?.trim() || undefined,
      maxItems: Number(editingSection.maxItems) || 10,
      desktopLayout: editingSection.desktopLayout || 'carousel',
      accentStyle: editingSection.accentStyle || 'auto',
    };

    const next = homeSections.map((s) => (s.id === cleaned.id ? cleaned : s));
    persistSections(next, 'Section mise à jour');
    setEditingSection(null);
  };

  const getTargetLabel = (section: HomeSection): string => {
    if (section.type === 'category') {
      const cat = categories.find((c) => String(c.id) === String(section.categoryId));
      return cat ? cat.name : `Catégorie #${section.categoryId}`;
    }
    if (section.type === 'subcategory') {
      for (const cat of categories) {
        const sub = (cat.subcategories || []).find((s: any) => String(s.id) === String(section.subcategoryId));
        if (sub) return `${cat.name} / ${sub.name}`;
      }
      return `Sous-catégorie #${section.subcategoryId}`;
    }
    if (section.type === 'brand') {
      const brand = brands.find((b) => String(b.id) === String(section.brandId));
      return brand ? brand.name : `Marque #${section.brandId}`;
    }
    if (section.type === 'custom') {
      const count = section.productIds?.length || 0;
      return `${count} produit${count > 1 ? 's' : ''} épinglé${count > 1 ? 's' : ''}`;
    }
    return 'Automatique';
  };

  // Summary KPIs
  const stats = useMemo(() => {
    const active = homeSections.filter((s) => s.isVisible).length;
    const hidden = homeSections.length - active;
    const mobileCarousels = homeSections.filter((s) => s.isVisible && (s.isCarouselOnMobile ?? true)).length;
    const desktopCarousels = homeSections.filter((s) => s.isVisible && s.desktopLayout !== 'grid').length;
    const pinnedProducts = homeSections.reduce((acc, s) => acc + (s.productIds?.length || 0), 0);
    return { active, hidden, total: homeSections.length, mobileCarousels, desktopCarousels, pinnedProducts };
  }, [homeSections]);

  const missingDefaultsCount = useMemo(() => {
    const existingTypes = new Set(homeSections.map((s) => s.type));
    return DEFAULT_HOME_SECTIONS.filter((d) => !existingTypes.has(d.type)).length;
  }, [homeSections]);

  const availableSubcategoriesForAdd = useMemo(() => {
    const cat = categories.find((c) => String(c.id) === String(newSectionCategoryId));
    return cat?.subcategories || [];
  }, [categories, newSectionCategoryId]);

  const availableSubcategoriesForEdit = useMemo(() => {
    const cat = categories.find((c) => String(c.id) === String(editCategoryForSub));
    return cat?.subcategories || [];
  }, [categories, editCategoryForSub]);

  const openEditModal = (section: HomeSection) => {
    if (section.type === 'subcategory' && section.subcategoryId) {
      let parentCatId = section.categoryId ? String(section.categoryId) : '';
      if (!parentCatId) {
        for (const cat of categories) {
          if ((cat.subcategories || []).some((sub: any) => String(sub.id) === String(section.subcategoryId))) {
            parentCatId = String(cat.id);
            break;
          }
        }
      }
      setEditCategoryForSub(parentCatId);
    } else {
      setEditCategoryForSub('');
    }
    setEditingSection({
      ...section,
      maxItems: section.maxItems || 10,
      isCarouselOnMobile: section.isCarouselOnMobile ?? true,
      desktopLayout: section.desktopLayout || 'carousel',
      accentStyle: section.accentStyle || 'auto',
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Seller Center Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              Gestion des Sections de la Page d'Accueil
            </h2>
            <span
              className={`text-xs font-medium tabular-nums ${
                syncState === 'saving'
                  ? 'text-amber-600'
                  : syncState === 'error'
                  ? 'text-red-600'
                  : 'text-emerald-600'
              }`}
            >
              ·{' '}
              {syncState === 'saving'
                ? 'Enregistrement...'
                : syncState === 'error'
                ? 'Erreur de synchronisation'
                : 'Synchronisé site & mobile'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Organisez l'ordre, le style visuel, les produits épinglés et l'affichage Desktop / Mobile sur ZORANDO.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition whitespace-nowrap shrink-0 cursor-pointer ${
              showPreview
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Eye size={16} />
            <span>{showPreview ? "Fermer l'aperçu" : 'Aperçu en direct'}</span>
          </button>

          {missingDefaultsCount > 0 && (
            <button
              type="button"
              onClick={handleRestoreMissingDefaults}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition whitespace-nowrap shrink-0 cursor-pointer"
              title="Restaurer les sections par défaut manquantes"
            >
              <RotateCcw size={15} />
              <span>Restaurer ({missingDefaultsCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => loadSections(true)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 transition whitespace-nowrap shrink-0 cursor-pointer"
            title="Recharger depuis le serveur"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Actualiser</span>
          </button>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white text-orange-600 border border-orange-200 hover:bg-orange-50 transition whitespace-nowrap shrink-0"
          >
            <span>Voir le site</span>
            <ExternalLink size={14} />
          </a>

          <button
            type="button"
            onClick={() => setIsAddExpanded((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus size={16} />
            <span>Nouvelle section</span>
          </button>
        </div>
      </div>

      {/* Compact Single-Elevation Metrics Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden">
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Sections actives
          </div>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-bold text-slate-900">{stats.active}</span>
            <span className="text-xs text-slate-500">/ {stats.total} configurées</span>
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Sections masquées
          </div>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-bold text-slate-900">{stats.hidden}</span>
            <span className="text-xs text-slate-500">en réserve</span>
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Mode Carrousel
          </div>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-bold text-slate-900">{stats.mobileCarousels}</span>
            <span className="text-xs text-slate-500">mobile · {stats.desktopCarousels} desktop</span>
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Produits épinglés
          </div>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-bold text-slate-900">{stats.pinnedProducts}</span>
            <span className="text-xs text-slate-500">dans les sélections</span>
          </div>
        </div>
      </div>

      {/* Live Storefront Preview (Desktop / Mobile Toggle) */}
      {showPreview && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Eye size={16} className="text-orange-500" />
                Aperçu structurel de la Page d'Accueil ({stats.active} sections visibles)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Visualisez l'ordre exact, les styles d'en-tête et le mode grille/carrousel tels qu'ils s'affichent aux clients.
              </p>
            </div>
            <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  previewDevice === 'desktop' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Monitor size={14} />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  previewDevice === 'mobile' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone size={14} />
                Mobile App / Web
              </button>
            </div>
          </div>

          <div
            className={`mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden transition-all ${
              previewDevice === 'mobile' ? 'max-w-[375px] border-4 border-slate-800 rounded-[2rem] p-3' : 'w-full p-5'
            }`}
          >
            {/* Fixed Storefront Top Blocks Indicator */}
            <div className="mb-4 pb-3 border-b border-dashed border-slate-200 flex items-center justify-between text-[11px] text-slate-400 font-medium">
              <span>En-tête · Vidéo Hero · Catégories · Marques</span>
              <span className="tabular-nums">Bloc fixe supérieur</span>
            </div>

            <div className="space-y-4">
              {homeSections.filter((s) => s.isVisible).length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Aucune section active. Activez au moins une section pour l'afficher sur le site.
                </div>
              ) : (
                homeSections
                  .filter((s) => s.isVisible)
                  .map((section, idx) => {
                    const isCarousel =
                      previewDevice === 'mobile'
                        ? section.isCarouselOnMobile ?? true
                        : section.desktopLayout !== 'grid';
                    const cardCount = previewDevice === 'mobile' ? (isCarousel ? 3 : 4) : Math.min(6, section.maxItems || 10);
                    const theme = resolvePreviewTheme(section.accentStyle, idx, section.type === 'flash_sales');
                    const isLightSurface = theme === 'white' || theme === 'warm';
                    const showcaseBg =
                      theme === 'orange'
                        ? 'bg-gradient-to-r from-[#FF7000] to-[#F68B1E] text-white border-transparent'
                        : theme === 'dark'
                        ? 'bg-[#4A4A4F] text-white border-transparent'
                        : theme === 'warm'
                        ? 'bg-orange-50 text-slate-900 border-orange-200'
                        : 'bg-white text-slate-900 border-slate-200';

                    return (
                      <div key={section.id} className={`rounded-2xl border p-3 sm:p-4 space-y-2.5 ${showcaseBg}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              {section.badge && (
                                <span
                                  className={`text-[10px] font-bold uppercase tracking-wider ${
                                    isLightSurface ? 'text-orange-600' : 'text-white/90'
                                  }`}
                                >
                                  {section.badge} ·
                                </span>
                              )}
                              <span className="text-xs sm:text-sm font-bold truncate">
                                {section.emoji ? `${section.emoji} ` : ''}
                                {section.title}
                              </span>
                            </div>
                            {section.subtitle && (
                              <p
                                className={`text-[11px] truncate mt-0.5 ${
                                  isLightSurface ? 'text-slate-500' : 'text-white/85'
                                }`}
                              >
                                {section.subtitle}
                              </p>
                            )}
                          </div>
                          <span
                            className={`text-[11px] font-bold shrink-0 px-2.5 py-1 rounded-full ${
                              isLightSurface
                                ? 'bg-orange-50 text-orange-600 border border-orange-200'
                                : 'bg-white text-slate-900'
                            }`}
                          >
                            {section.ctaText || 'Voir plus'} →
                          </span>
                        </div>

                        <div
                          className={
                            isCarousel
                              ? 'flex gap-2 overflow-hidden'
                              : previewDevice === 'mobile'
                              ? 'grid grid-cols-2 gap-2'
                              : 'grid grid-cols-5 gap-2'
                          }
                        >
                          {Array.from({ length: cardCount }).map((_, cIdx) => (
                            <div
                              key={cIdx}
                              className={`border border-slate-200/80 rounded-xl p-2 bg-white text-slate-900 ${
                                isCarousel ? 'w-[120px] shrink-0' : ''
                              }`}
                            >
                              <div className="h-14 bg-slate-100 rounded-lg mb-1.5" />
                              <div className="h-2.5 bg-slate-200 rounded w-4/5 mb-1" />
                              <div className="h-2.5 bg-orange-300 rounded w-1/2" />
                            </div>
                          ))}
                        </div>
                        <div className={`text-[10px] flex items-center justify-between tabular-nums ${isLightSurface ? 'text-slate-400' : 'text-white/75'}`}>
                          <span>Position #{idx + 1} · {getTargetLabel(section)}</span>
                          <span>
                            {isCarousel ? 'Carrousel horizontal' : 'Grille'} · max {section.maxItems || 10} produits
                          </span>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Expandable Add New Section Builder */}
      {isAddExpanded && (
        <form
          onSubmit={handleAddSection}
          className="bg-white border border-orange-200 rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Créer une nouvelle section d'accueil</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Choisissez la source des produits et personnalisez son apparence sur le site.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAddExpanded(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Type Selector Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(
              [
                { id: 'custom', label: 'Sélection manuelle', desc: 'Produits choisis à la main' },
                { id: 'category', label: 'Catégorie', desc: 'Toute une catégorie' },
                { id: 'subcategory', label: 'Sous-catégorie', desc: 'Rayon ciblé' },
                { id: 'brand', label: 'Marque officielle', desc: 'Ex: Hoco, KitchenLab...' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setNewSectionType(opt.id);
                  setNewSectionCategoryId('');
                  setNewSectionTargetId('');
                  setNewSectionEmoji(getSectionDefaultEmoji(opt.id));
                }}
                className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                  newSectionType === opt.id
                    ? 'border-orange-500 bg-orange-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="text-xs sm:text-sm font-bold text-slate-900">{opt.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>

          {/* Target Picker if needed */}
          {newSectionType === 'category' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Catégorie cible *</label>
              <select
                value={newSectionTargetId}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewSectionTargetId(val);
                  const cat = categories.find((c) => String(c.id) === val);
                  if (cat && !newSectionTitle.trim()) {
                    setNewSectionTitle(cat.name);
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-white"
              >
                <option value="">Sélectionner une catégorie...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {newSectionType === 'subcategory' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">1. Catégorie parente *</label>
                <select
                  value={newSectionCategoryId}
                  onChange={(e) => {
                    setNewSectionCategoryId(e.target.value);
                    setNewSectionTargetId('');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500 bg-white"
                >
                  <option value="">Choisir une catégorie...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">2. Sous-catégorie *</label>
                <select
                  value={newSectionTargetId}
                  disabled={!newSectionCategoryId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewSectionTargetId(val);
                    const sub = availableSubcategoriesForAdd.find((s: any) => String(s.id) === val);
                    if (sub && !newSectionTitle.trim()) {
                      setNewSectionTitle(sub.name);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500 bg-white disabled:bg-slate-50"
                >
                  <option value="">Choisir une sous-catégorie...</option>
                  {availableSubcategoriesForAdd.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {newSectionType === 'brand' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Marque cible *</label>
              <select
                value={newSectionTargetId}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewSectionTargetId(val);
                  const brand = brands.find((b) => String(b.id) === val);
                  if (brand && !newSectionTitle.trim()) {
                    setNewSectionTitle(`Nos produits ${brand.name}`);
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-white"
              >
                <option value="">Sélectionner une marque...</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Title, Emoji, Subtitle, Badge */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Titre affiché sur le site *</label>
              <input
                type="text"
                placeholder="Ex : Cafetières & Machines Espresso"
                value={newSectionTitle}
                onChange={(e) => setNewSectionTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Emoji</label>
              <input
                type="text"
                placeholder="✨"
                value={newSectionEmoji}
                onChange={(e) => setNewSectionEmoji(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-center focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Étiquette optionnelle</label>
              <input
                type="text"
                placeholder="Ex : Sélection Pro"
                value={newSectionBadge}
                onChange={(e) => setNewSectionBadge(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Sous-titre (optionnel)</label>
              <input
                type="text"
                placeholder="Ex : Livraison rapide 58 wilayas · Garantie officielle"
                value={newSectionSubtitle}
                onChange={(e) => setNewSectionSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Produits max</label>
              <select
                value={newSectionMaxItems}
                onChange={(e) => setNewSectionMaxItems(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-orange-500"
              >
                {[5, 8, 10, 12, 15, 20].map((n) => (
                  <option key={n} value={n}>
                    {n} produits
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mode Desktop</label>
              <select
                value={newSectionDesktopLayout}
                onChange={(e) => setNewSectionDesktopLayout(e.target.value as DesktopLayoutMode)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-orange-500"
              >
                <option value="grid">Grille 5 col.</option>
                <option value="carousel">Carrousel</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Style de vitrine</label>
              <select
                value={newSectionAccentStyle}
                onChange={(e) => setNewSectionAccentStyle(e.target.value as SectionAccentStyle)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-orange-500"
              >
                <option value="auto">Alternance auto (Orange / Sombre / Blanc)</option>
                <option value="orange">Vitrine Orange vif</option>
                <option value="dark">Vitrine Gris Anthracite</option>
                <option value="white">Vitrine Blanche</option>
                <option value="warm">Vitrine Crème</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newSectionIsCarousel}
                onChange={(e) => setNewSectionIsCarousel(e.target.checked)}
                className="w-4 h-4 rounded text-orange-500 focus:ring-orange-500"
              />
              <span>Activer le défilement carrousel sur mobile</span>
            </label>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsAddExpanded(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white transition cursor-pointer"
              >
                {newSectionType === 'custom' ? 'Créer et choisir les produits' : 'Créer la section'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Main Sections List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/70">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Ordre d'affichage (Glisser-déposer ou flèches)
          </div>
          <div className="text-xs text-slate-500 tabular-nums hidden sm:block">
            {homeSections.length} sections au total
          </div>
        </div>

        {loading && homeSections.length === 0 ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : homeSections.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-600">Aucune section configurée pour la page d'accueil.</p>
            <button
              type="button"
              onClick={handleRestoreMissingDefaults}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 cursor-pointer"
            >
              <RotateCcw size={15} />
              Restaurer les sections par défaut
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {homeSections.map((section, index) => {
              const isSystem = SYSTEM_TYPES.includes(section.type);
              const isDragging = dragIndex === index;
              const isDragTarget = dragOverIndex === index && dragIndex !== index;
              const mobileCarousel = section.isCarouselOnMobile ?? true;
              const desktopMode = section.desktopLayout === 'grid' ? 'grid' : 'carousel';
              const maxItems = section.maxItems || 10;

              return (
                <div
                  key={section.id}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverIndex !== index) setDragOverIndex(index);
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === index) setDragOverIndex(null);
                  }}
                  onDrop={() => handleDropSection(index)}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`p-4 sm:px-6 transition-colors ${
                    isDragging
                      ? 'opacity-50 bg-orange-50/40'
                      : isDragTarget
                      ? 'bg-orange-50/70 ring-2 ring-inset ring-orange-400'
                      : section.isVisible
                      ? 'bg-white hover:bg-slate-50/60'
                      : 'bg-slate-50/80 opacity-75'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Left: Reorder + Identity + Clean Unboxed Metadata */}
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div className="flex items-center gap-1.5 shrink-0 pt-0.5 sm:pt-0">
                        <span
                          className="hidden sm:inline-flex text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing p-1"
                          title="Glisser pour réorganiser"
                        >
                          <GripVertical size={16} />
                        </span>
                        <div className="flex flex-col border border-slate-200 rounded-lg overflow-hidden bg-white">
                          <button
                            type="button"
                            onClick={() => handleMoveSection(index, 'up')}
                            disabled={index === 0}
                            className="p-1 text-slate-500 hover:text-orange-600 hover:bg-orange-50 disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                            title="Monter"
                            aria-label="Monter la section"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveSection(index, 'down')}
                            disabled={index === homeSections.length - 1}
                            className="p-1 border-t border-slate-200 text-slate-500 hover:text-orange-600 hover:bg-orange-50 disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                            title="Descendre"
                            aria-label="Descendre la section"
                          >
                            <ArrowDown size={13} />
                          </button>
                        </div>
                        <span className="w-7 text-center text-xs font-bold text-slate-400 tabular-nums">
                          #{String(index + 1).padStart(2, '0')}
                        </span>
                      </div>

                      <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-lg">
                        {section.emoji ? section.emoji : renderSectionTypeIcon(section.type)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm sm:text-base text-slate-900 truncate">
                            {section.title.trim() || 'Sans titre'}
                          </span>
                          {section.badge && (
                            <span className="text-[11px] font-semibold text-orange-600">
                              · {section.badge}
                            </span>
                          )}
                          {!section.isVisible && (
                            <span className="text-[11px] font-semibold text-slate-500">
                              · Masquée
                            </span>
                          )}
                        </div>

                        {section.subtitle && (
                          <p className="text-xs text-slate-500 truncate mt-0.5">{section.subtitle}</p>
                        )}

                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 tabular-nums">
                          <span className="font-medium text-slate-700">{getSectionTypeLabel(section.type)}</span>
                          <span>·</span>
                          <span>{getTargetLabel(section)}</span>
                          <span>·</span>
                          <span>Max {maxItems}</span>
                          <span>·</span>
                          <button
                            type="button"
                            onClick={() => handleToggleMobileCarousel(section.id)}
                            className="hover:text-orange-600 transition cursor-pointer inline-flex items-center gap-1"
                            title="Basculer le mode mobile (Carrousel / Grille)"
                          >
                            <Smartphone size={12} />
                            <span>{mobileCarousel ? 'Carrousel' : 'Grille'}</span>
                          </button>
                          <span>·</span>
                          <button
                            type="button"
                            onClick={() => handleToggleDesktopLayout(section.id)}
                            className="hover:text-orange-600 transition cursor-pointer inline-flex items-center gap-1"
                            title="Basculer le mode Desktop (Grille / Carrousel)"
                          >
                            <Monitor size={12} />
                            <span>{desktopMode === 'carousel' ? 'Carrousel' : 'Grille'}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Right: Crisp Action Buttons (Responsive wrap on mobile Seller Center) */}
                    <div className="flex flex-wrap items-center gap-2 pl-0 lg:pl-4 shrink-0">
                      {section.type === 'custom' && (
                        <button
                          type="button"
                          onClick={() => openProductPicker(section)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 transition whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
                        >
                          <ShoppingBag size={14} />
                          <span>Produits ({section.productIds?.length || 0})</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditModal(section)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition whitespace-nowrap shrink-0 cursor-pointer"
                        title="Modifier le titre, sous-titre, limite et style"
                      >
                        <Pencil size={13} />
                        <span>Modifier</span>
                      </button>

                      {!isSystem && (
                        <button
                          type="button"
                          onClick={() => handleDuplicateSection(section)}
                          className="p-1.5 rounded-lg text-slate-500 border border-slate-200 bg-white hover:text-slate-800 hover:bg-slate-50 transition cursor-pointer"
                          title="Dupliquer cette section"
                        >
                          <Copy size={14} />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleVisible(section.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition whitespace-nowrap shrink-0 cursor-pointer ${
                          section.isVisible
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {section.isVisible ? <Eye size={14} /> : <EyeOff size={14} />}
                        <span>{section.isVisible ? 'Visible' : 'Masquée'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (isSystem) {
                            toast('Les sections système peuvent être masquées mais pas supprimées');
                            return;
                          }
                          setDeletingSection(section);
                        }}
                        disabled={isSystem}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-red-600 hover:bg-red-50 hover:border-red-200 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                        title={
                          isSystem
                            ? 'Section système (utilisez Visible / Masquée)'
                            : 'Supprimer cette section'
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Section Modal */}
      {editingSection && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Modifier la section : {editingSection.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Type : {getSectionTypeLabel(editingSection.type)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEditedSection} className="p-6 overflow-y-auto space-y-4">
              {/* Target selector if category / subcategory / brand */}
              {editingSection.type === 'category' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Catégorie cible</label>
                  <select
                    value={editingSection.categoryId || ''}
                    onChange={(e) => setEditingSection({ ...editingSection, categoryId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">Sélectionner une catégorie...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {editingSection.type === 'subcategory' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Catégorie parente</label>
                    <select
                      value={editCategoryForSub}
                      onChange={(e) => {
                        setEditCategoryForSub(e.target.value);
                        setEditingSection({ ...editingSection, categoryId: e.target.value, subcategoryId: '' });
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="">Choisir une catégorie...</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Sous-catégorie</label>
                    <select
                      value={editingSection.subcategoryId || ''}
                      onChange={(e) => setEditingSection({ ...editingSection, subcategoryId: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="">Choisir une sous-catégorie...</option>
                      {availableSubcategoriesForEdit.map((s: any) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {editingSection.type === 'brand' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Marque cible</label>
                  <select
                    value={editingSection.brandId || ''}
                    onChange={(e) => setEditingSection({ ...editingSection, brandId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">Sélectionner une marque...</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-7">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Titre *</label>
                  <input
                    type="text"
                    value={editingSection.title}
                    onChange={(e) => setEditingSection({ ...editingSection, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Emoji</label>
                  <input
                    type="text"
                    value={editingSection.emoji || ''}
                    onChange={(e) => setEditingSection({ ...editingSection, emoji: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-center focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Étiquette</label>
                  <input
                    type="text"
                    placeholder="Ex : Pro"
                    value={editingSection.badge || ''}
                    onChange={(e) => setEditingSection({ ...editingSection, badge: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Sous-titre (optionnel)</label>
                <input
                  type="text"
                  placeholder="Ex : Sélection certifiée · Livraison 48h"
                  value={editingSection.subtitle || ''}
                  onChange={(e) => setEditingSection({ ...editingSection, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Produits max affichés</label>
                  <select
                    value={editingSection.maxItems || 10}
                    onChange={(e) => setEditingSection({ ...editingSection, maxItems: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-orange-500"
                  >
                    {[5, 8, 10, 12, 15, 20].map((n) => (
                      <option key={n} value={n}>
                        {n} produits
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Affichage Desktop</label>
                  <select
                    value={editingSection.desktopLayout || 'carousel'}
                    onChange={(e) =>
                      setEditingSection({ ...editingSection, desktopLayout: e.target.value as DesktopLayoutMode })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="grid">Grille 5 colonnes</option>
                    <option value="carousel">Carrousel horizontal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Style de vitrine</label>
                  <select
                    value={editingSection.accentStyle || 'auto'}
                    onChange={(e) =>
                      setEditingSection({ ...editingSection, accentStyle: e.target.value as SectionAccentStyle })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="auto">Alternance auto (Orange / Sombre / Blanc)</option>
                    <option value="default">Alternance auto (Standard)</option>
                    <option value="orange">Vitrine Orange vif</option>
                    <option value="dark">Vitrine Gris Anthracite</option>
                    <option value="white">Vitrine Blanche</option>
                    <option value="warm">Vitrine Crème</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Texte du lien (optionnel)</label>
                  <input
                    type="text"
                    placeholder="Voir tout"
                    value={editingSection.ctaText || ''}
                    onChange={(e) => setEditingSection({ ...editingSection, ctaText: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Lien personnalisé (optionnel)</label>
                  <input
                    type="text"
                    placeholder="Ex : /brands/hoco ou /category/electromenager"
                    value={editingSection.customLink || ''}
                    onChange={(e) => setEditingSection({ ...editingSection, customLink: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingSection.isCarouselOnMobile ?? true}
                    onChange={(e) =>
                      setEditingSection({ ...editingSection, isCarouselOnMobile: e.target.checked })
                    }
                    className="w-4 h-4 rounded text-orange-500 focus:ring-orange-500"
                  />
                  <span>Carrousel horizontal sur mobile</span>
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingSection.isVisible}
                    onChange={(e) => setEditingSection({ ...editingSection, isVisible: e.target.checked })}
                    className="w-4 h-4 rounded text-orange-500 focus:ring-orange-500"
                  />
                  <span>Section visible sur la page d'accueil</span>
                </label>
              </div>

              {/* Mini Showcase Live Preview */}
              {(() => {
                const editIdx = Math.max(0, homeSections.findIndex((s) => s.id === editingSection.id));
                const previewTheme = resolvePreviewTheme(
                  editingSection.accentStyle,
                  editIdx,
                  editingSection.type === 'flash_sales'
                );
                const isLightSurface = previewTheme === 'white' || previewTheme === 'warm';
                const showcaseClass =
                  previewTheme === 'orange'
                    ? 'bg-gradient-to-r from-[#FF7000] to-[#F68B1E] text-white border-transparent'
                    : previewTheme === 'dark'
                    ? 'bg-[#4A4A4F] text-white border-transparent'
                    : previewTheme === 'warm'
                    ? 'bg-orange-50 text-slate-900 border-orange-200'
                    : 'bg-white text-slate-900 border-slate-200';

                return (
                  <div className="pt-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Aperçu de la vitrine sur le site
                    </div>
                    <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${showcaseClass}`}>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {editingSection.badge && (
                            <span
                              className={`text-[11px] font-bold uppercase tracking-wider ${
                                isLightSurface ? 'text-orange-600' : 'text-white/90'
                              }`}
                            >
                              {editingSection.badge} ·
                            </span>
                          )}
                          <span className="font-bold text-base truncate">
                            {editingSection.emoji ? `${editingSection.emoji} ` : ''}
                            {editingSection.title || 'Titre de section'}
                          </span>
                        </div>
                        {editingSection.subtitle && (
                          <p
                            className={`text-xs mt-0.5 truncate ${
                              isLightSurface ? 'text-slate-500' : 'text-white/85'
                            }`}
                          >
                            {editingSection.subtitle}
                          </p>
                        )}
                      </div>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full shrink-0 ${
                          isLightSurface
                            ? 'bg-orange-50 text-orange-600 border border-orange-200'
                            : 'bg-white text-slate-900'
                        }`}
                      >
                        {editingSection.ctaText || 'Voir plus'} →
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingSection(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold cursor-pointer"
                >
                  <CheckCircle2 size={16} />
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingSection && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Supprimer cette section ?</h3>
                <p className="text-sm text-slate-600 mt-1">
                  La section <strong>{deletingSection.title}</strong> sera retirée de la page d'accueil. Vos produits restent dans le catalogue.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingSection(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = homeSections.filter((s) => s.id !== deletingSection.id);
                  persistSections(next, 'Section supprimée');
                  setDeletingSection(null);
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upgraded Curated Product Manager Modal */}
      {editingSectionProductsId && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <ShoppingBag size={18} className="text-orange-500" />
                  Produits de la section :{' '}
                  {homeSections.find((s) => s.id === editingSectionProductsId)?.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {selectedProductIds.length} produit(s) sélectionné(s) · L'ordre ci-contre détermine exactement l'ordre sur le site.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSectionProductsId(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Dual-Pane Workspace */}
            <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              {/* Left Pane: Selected Products in Exact Order */}
              <div className="lg:col-span-5 flex flex-col overflow-hidden bg-slate-50/70">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-white">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 tabular-nums">
                    Sélection actuelle ({selectedProductIds.length})
                  </span>
                  {selectedProductIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProductIds([]);
                        setSelectedProductDetails([]);
                      }}
                      className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      Tout retirer
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {loadingSelectedProducts && selectedProductDetails.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-500">
                      Chargement des produits sélectionnés...
                    </div>
                  ) : selectedProductIds.length === 0 ? (
                    <div className="py-12 px-4 text-center text-xs text-slate-500">
                      Aucun produit sélectionné. Cliquez sur un produit dans le catalogue pour l'ajouter ici.
                    </div>
                  ) : (
                    selectedProductIds.map((idStr, idx) => {
                      const product = selectedProductDetails.find((p) => String(p.id) === idStr);
                      const isOut = product && Number(product.stock) <= 0;
                      const isInactive = product && product.is_active === false;

                      return (
                        <div
                          key={idStr}
                          className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center gap-2.5"
                        >
                          <span className="text-[11px] font-bold text-slate-400 w-5 text-center tabular-nums shrink-0">
                            {idx + 1}
                          </span>
                          <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                            {product?.image ? (
                              <img src={product.image} alt="" className="w-full h-full object-contain" />
                            ) : (
                              <Package size={16} className="m-auto mt-2.5 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {product ? product.name : `Produit #${idStr}`}
                            </div>
                            <div className="text-[11px] text-slate-500 tabular-nums flex items-center gap-1.5">
                              {product && (
                                <span>
                                  {formatPrice(product.promo_price || product.price)}
                                </span>
                              )}
                              {isInactive && (
                                <span className="text-red-600 font-semibold inline-flex items-center gap-0.5">
                                  · <AlertTriangle size={10} /> Inactif
                                </span>
                              )}
                              {!isInactive && isOut && (
                                <span className="text-amber-600 font-semibold">· Rupture</span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveSelectedProduct(idx, 'top')}
                              disabled={idx === 0}
                              className="p-1 text-slate-400 hover:text-orange-600 disabled:opacity-25 cursor-pointer"
                              title="Mettre en 1er"
                            >
                              <ArrowUpToLine size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSelectedProduct(idx, 'up')}
                              disabled={idx === 0}
                              className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-25 cursor-pointer"
                              title="Monter"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSelectedProduct(idx, 'down')}
                              disabled={idx === selectedProductIds.length - 1}
                              className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-25 cursor-pointer"
                              title="Descendre"
                            >
                              <ArrowDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedProductIds((prev) => prev.filter((id) => id !== idStr))
                              }
                              className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                              title="Retirer"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Pane: Searchable ZORANDO Catalog */}
              <div className="lg:col-span-7 flex flex-col overflow-hidden bg-white">
                <div className="p-3.5 border-b border-slate-200 space-y-2.5 bg-slate-50/50">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-5 relative">
                      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Nom, SKU ou ID..."
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        value={modalFilters.category_id}
                        onChange={(e) => setModalFilters({ ...modalFilters, category_id: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-orange-500"
                      >
                        <option value="">Catégories</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <select
                        value={modalFilters.brand_id}
                        onChange={(e) => setModalFilters({ ...modalFilters, brand_id: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-orange-500"
                      >
                        <option value="">Marques</option>
                        {brands.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        placeholder="Prix max"
                        value={modalFilters.max_price}
                        onChange={(e) => setModalFilters({ ...modalFilters, max_price: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={modalFilters.in_stock_only}
                        onChange={(e) =>
                          setModalFilters({ ...modalFilters, in_stock_only: e.target.checked })
                        }
                        className="rounded text-orange-500 focus:ring-orange-500"
                      />
                      <span>En stock uniquement</span>
                    </label>
                    <div className="flex items-center gap-3 tabular-nums">
                      <span className="text-slate-500">{modalProducts.length} résultats</span>
                      <button
                        type="button"
                        onClick={() => {
                          const visibleIds = modalProducts.map((p) => String(p.id));
                          setSelectedProductIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
                          setSelectedProductDetails((prev) => {
                            const map = new Map(prev.map((p) => [String(p.id), p]));
                            modalProducts.forEach((p) => map.set(String(p.id), p));
                            return Array.from(map.values());
                          });
                        }}
                        className="font-semibold text-orange-600 hover:underline cursor-pointer"
                      >
                        Tout ajouter
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3.5">
                  {loadingModalProducts ? (
                    <div className="py-16 flex items-center justify-center">
                      <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-orange-500" />
                    </div>
                  ) : modalProducts.length === 0 ? (
                    <div className="py-16 text-center text-sm text-slate-500">
                      Aucun produit trouvé pour ces critères.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {modalProducts.map((product) => {
                        const isSelected = selectedProductIds.includes(String(product.id));
                        return (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => toggleProductInSelection(product)}
                            className={`text-left flex items-center gap-3 p-2.5 rounded-xl border transition cursor-pointer ${
                              isSelected
                                ? 'border-orange-500 bg-orange-50/70'
                                : 'border-slate-200 bg-white hover:bg-slate-50'
                            }`}
                          >
                            <div
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'bg-orange-500 border-orange-500 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {isSelected && <Check size={13} />}
                            </div>
                            <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                              {product.image && (
                                <img src={product.image} alt="" className="w-full h-full object-contain" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-slate-900 truncate">
                                {product.name}
                              </div>
                              <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                                {formatPrice(product.promo_price || product.price)} · Stock:{' '}
                                <span
                                  className={
                                    Number(product.stock) > 0 ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'
                                  }
                                >
                                  {product.stock}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setEditingSectionProductsId(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = homeSections.map((s) =>
                    s.id === editingSectionProductsId ? { ...s, productIds: selectedProductIds } : s
                  );
                  persistSections(next, `${selectedProductIds.length} produit(s) enregistré(s)`);
                  setEditingSectionProductsId(null);
                }}
                className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold cursor-pointer tabular-nums"
              >
                Enregistrer les produits ({selectedProductIds.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
