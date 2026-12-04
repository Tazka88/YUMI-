export const NINJA_BRAND_SLUG = 'cuisine-ninja-algerie';
export const NINJA_BRAND_ID = 39;

export interface NormalizedFeature {
  key: string;
  value: string;
}

export interface NinjaFaqItem {
  q: string;
  a: string;
}

export interface NinjaBlogLink {
  title: string;
  slug: string;
  excerpt: string;
  badge: string;
  image: string;
}

export interface NinjaProductSeoProfile {
  h1Title: string;
  seoTitle: string;
  seoDescription: string;
  mainImageAlt: string;
  getGalleryAlt: (index: number) => string;
  modelRef?: string;
  editorialSummary: string;
  supplementaryHtml: string;
  faqItems: NinjaFaqItem[];
  relatedGuides: { title: string; href: string }[];
  categoryHref: string;
  categoryLabel: string;
}

export function isNinjaBrandSlug(slug?: string | null): boolean {
  return String(slug || '').trim().toLowerCase() === NINJA_BRAND_SLUG;
}

export function isNinjaProduct(product: any): boolean {
  if (!product) return false;
  if (isNinjaBrandSlug(product.brand_slug)) return true;
  if (Number(product.brand_id) === NINJA_BRAND_ID) return true;
  if (String(product.brand_name || '').trim().toLowerCase() === 'ninja') return true;
  return false;
}

/**
 * Normalise les caractéristiques techniques (nettoie les tabulations '\t',
 * clés vides ou fragments coupés issus des fiches techniques importées).
 */
export function normalizeProductFeatures(rawFeatures: any): NormalizedFeature[] {
  const result: NormalizedFeature[] = [];

  const pushEntry = (rawKey: any, rawVal: any) => {
    let k = String(rawKey ?? '').replace(/\s+/g, ' ').trim();
    let v = String(rawVal ?? '').replace(/\s*\r?\n\s*/g, ' ').trim();

    if (!k && v.includes('\t')) {
      const parts = v.split('\t').map(s => s.trim()).filter(Boolean);
      if (parts.length >= 2) {
        k = parts[0];
        v = parts.slice(1).join(' ');
      }
    } else if (k && v.includes('\t')) {
      const parts = v.split('\t').map(s => s.trim()).filter(Boolean);
      if (parts.length >= 2) {
        k = `${k} ${parts[0]}`.replace(/\s+/g, ' ').trim();
        v = parts.slice(1).join(' ');
      } else {
        v = v.replace(/\t+/g, ' ').trim();
      }
    } else if (k.includes('\t')) {
      k = k.replace(/\t+/g, ' ').trim();
    }

    k = k.replace(/\t+/g, ' ').replace(/\s+/g, ' ').trim();
    v = v.replace(/\t+/g, ' ').replace(/\s+/g, ' ').trim();

    // Harmoniser la casse sur quelques clés connues issues de tabulations
    if (/^base pivotante/i.test(k)) {
      k = 'Base pivotante';
    }

    if (!k || !v) return;
    if (k.toLowerCase() === 'caractéristique' && v.toLowerCase() === 'spécification') return;

    result.push({ key: k, value: v });
  };

  if (Array.isArray(rawFeatures)) {
    for (const item of rawFeatures) {
      if (item && typeof item === 'object') {
        if ('key' in item && 'value' in item) {
          pushEntry(item.key, item.value);
        } else {
          const entries = Object.entries(item);
          if (entries.length > 0) {
            pushEntry(entries[0][0], entries[0][1]);
          }
        }
      }
    }
  } else if (typeof rawFeatures === 'string' && rawFeatures.trim().length > 0) {
    try {
      const parsed = JSON.parse(rawFeatures);
      if (Array.isArray(parsed)) {
        return normalizeProductFeatures(parsed);
      }
    } catch {
      const lines = rawFeatures.split('\n');
      for (const line of lines) {
        if (line.includes(':')) {
          const idx = line.indexOf(':');
          pushEntry(line.substring(0, idx), line.substring(idx + 1));
        } else if (line.includes('\t')) {
          const parts = line.split('\t');
          if (parts.length >= 2) {
            pushEntry(parts[0], parts.slice(1).join(' '));
          }
        }
      }
    }
  }

  return result;
}

export const NINJA_BRAND_SEO = {
  title: 'Ninja Algérie : Air Fryer & Cuisine Prix DZD | Zorando',
  h1: 'Appareils Ninja en Algérie : Air Fryer et Électroménager de Cuisine',
  description:
    'Découvrez les appareils Ninja disponibles en Algérie sur Zorando : Air Fryer et bouilloires. Prix en DZD, livraison 58 wilayas et paiement à la livraison.',
  heroBadge: 'Vendeur indépendant en Algérie',
  heroSubtitle:
    'Friteuses sans huile Air Fryer Ninja (Foodi Flex, Double Stack XL, Foodi MAX, gamme en verre CRISPi) et bouilloire à température réglable. Prix transparents en dinars algériens (DZD), livraison dans les 58 wilayas et paiement à la livraison.',
  disclaimer:
    'Zorando est un site e-commerce indépendant basé en Algérie. Les appareils Ninja présentés sur cette page sont proposés à la vente selon les stocks affichés en temps réel, sans affiliation directe revendiquée avec la marque constructeur.'
};

export const NINJA_CATEGORY_SEO: Record<
  string,
  {
    title: string;
    h1: string;
    description: string;
    intro: string;
    guideTitle: string;
    guideBody: string[];
    faq: NinjaFaqItem[];
  }
> = {
  'air-fryers': {
    title: 'Air Fryer Ninja Algérie : Prix & Modèles DZD | Zorando',
    h1: 'Air Fryer Ninja en Algérie : Modèles, Capacités et Prix en DZD',
    description:
      'Comparez les friteuses sans huile Air Fryer Ninja disponibles en Algérie sur Zorando (DualZone, Foodi Flex, Double Stack, CRISPi). Livraison 58 wilayas.',
    intro:
      'Retrouvez les friteuses sans huile Ninja disponibles sur Zorando en Algérie : modèles mono-tiroir 6,2 L, double compartiment DualZone 7,6 L et 9,5 L, format vertical Double Stack XL, MegaZone 10,4 L Foodi Flex et gamme modulaire en verre CRISPi.',
    guideTitle: 'Comment choisir votre Air Fryer Ninja sur Zorando ?',
    guideBody: [
      'Pour un foyer de 2 à 4 personnes ou un plan de travail compact, le modèle Ninja MAX AF180EU (6,2 L, 2000 W) ou la version portable en verre Ninja CRISPi FN202EU (1700 W) offrent un format pratique au quotidien.',
      'Pour cuisiner deux aliments à la fois à des températures différentes, orientez-vous vers les modèles DualZone à double tiroir (AF451EU 9,5 L avec thermosonde intégrée ou SL400EU Double Stack XL vertical 9,5 L) ou vers le Foodi Flex AF500EU (10,4 L convertibles en 2 zones de 5,2 L ou 1 grande MegaZone).',
      'Pour les utilisateurs recherchant des cuves en verre borosilicate sans revêtement antiadhésif (sans PFAS ni PTFE selon les fiches techniques), la gamme Ninja CRISPi (FN202EU, AS090EU PRO XL et DD102EU DualZone) permet de cuire, servir et conserver dans les mêmes plats en verre.'
    ],
    faq: [
      {
        q: 'Quel Air Fryer Ninja choisir pour une famille de 5 à 8 personnes en Algérie ?',
        a: 'Les modèles grand format disponibles sur Zorando sont le Ninja Foodi Flex AF500EU (10,4 L avec séparateur amovible MegaZone), le Ninja Foodi MAX AF451EU (9,5 L avec thermosonde Smart Cook) et le Ninja Double Stack XL SL400EU (9,5 L superposés jusqu’à 4 niveaux).'
      },
      {
        q: 'Quelle est la différence entre le Ninja AF500EU et le Ninja Double Stack SL400EU ?',
        a: 'Le Ninja Foodi Flex AF500EU (10,4 L, 2470 W) dispose d’un grand tiroir unique modulable en 2 zones de 5,2 L ou 1 MegaZone pour de grosses pièces, ainsi que 7 programmes dont Prove. Le Ninja Double Stack XL SL400EU (9,5 L, 2470 W) empile 2 tiroirs verticaux de 4,75 L avec grilles pour cuire sur 4 hauteurs tout en prenant moins de largeur sur le plan de travail.'
      },
      {
        q: 'Comment fonctionne le paiement et la livraison pour un Air Fryer Ninja en Algérie ?',
        a: 'Zorando expédie les commandes dans les 58 wilayas d’Algérie (à domicile ou en point relais). Chaque commande est confirmée par téléphone avant expédition et vous réglez en espèces au moment de la livraison.'
      }
    ]
  },
  bouilloires: {
    title: 'Bouilloire Ninja Algérie : Prix & Modèles DZD | Zorando',
    h1: 'Bouilloires Électriques Ninja en Algérie : Température Réglable & Prix DZD',
    description:
      'Découvrez les bouilloires électriques Ninja à température réglable disponibles en Algérie sur Zorando (modèle KT200EU 1,7 L 3000 W). Livraison 58 wilayas.',
    intro:
      'Consultez les bouilloires électriques à contrôle de température disponibles dans l’espace Ninja sur Zorando, dont la bouilloire Ninja Perfect Temperature KT200EU 1,7 L avec écran numérique LED et 6 niveaux de chauffe.',
    guideTitle: 'Pourquoi utiliser une bouilloire à température réglable ?',
    guideBody: [
      'Une bouilloire à thermostat réglable évite de faire bouillir systématiquement l’eau à 100 °C : vous sélectionnez la température adaptée aux thés verts (70–80 °C), infusions, café filtre ou préparations instantanées.',
      'Le modèle Ninja KT200EU propose 6 températures préréglées de 60 à 100 °C, un réglage manuel par paliers de 5 °C entre 40 et 100 °C, une fonction maintien au chaud de 30 minutes, une base pivotante à 360° et un filtre antitartre amovible.'
    ],
    faq: [
      {
        q: 'Quelle bouilloire Ninja est disponible sur Zorando en Algérie ?',
        a: 'La bouilloire électrique Ninja Perfect Temperature KT200EU (1,7 L, 2520 à 3000 W, finition noire mate avec écran LED et maintien au chaud 30 minutes) est référencée sur cette page au prix affiché en dinars algériens.'
      },
      {
        q: 'Peut-on régler manuellement la température sur la bouilloire Ninja KT200EU ?',
        a: 'Oui, en plus des 6 niveaux préréglés (60 à 100 °C), la Ninja KT200EU permet un réglage manuel de 40 à 100 °C par paliers de 5 °C et affiche la température en temps réel sur son écran LED.'
      },
      {
        q: 'La livraison est-elle disponible hors d’Alger pour les bouilloires Ninja ?',
        a: 'Oui, Zorando assure l’expédition dans les 58 wilayas d’Algérie avec validation téléphonique préalable et paiement à la livraison.'
      }
    ]
  }
};

export interface NinjaAirFryerComparisonSpec {
  productId: number;
  slug: string;
  modelName: string;
  reference: string;
  capacity: string;
  power: string;
  configuration: string;
  programs: string;
}

export const NINJA_AIRFRYER_COMPARISON_SPECS: NinjaAirFryerComparisonSpec[] = [
  {
    productId: 969,
    slug: 'friteuse-sans-huile-ninja-max-6-2-l-2000-w-avec-6-programmes-de-cuisson',
    modelName: 'Ninja MAX',
    reference: 'AF180EU',
    capacity: '6,2 L',
    power: '2000 W',
    configuration: '1 tiroir amovible (plaque ajustable)',
    programs: '6 programmes (40 à 240 °C)'
  },
  {
    productId: 972,
    slug: 'friteuse-sans-huile-portable-ninja-crispi-4-en-1-avec-recipients-en-verre',
    modelName: 'Ninja CRISPi Portable',
    reference: 'FN202EU',
    capacity: '2,3 L + 3,8 L',
    power: '1700 W',
    configuration: '2 récipients verre borosilicate (sans PFAS)',
    programs: '4 fonctions (PowerPod portable)'
  },
  {
    productId: 973,
    slug: 'air-fryer-ninja-crispi-pro-xl-5-en-1-avec-recipients-en-verre',
    modelName: 'Ninja CRISPi PRO XL',
    reference: 'AS090EU',
    capacity: '5,7 L + 2,3 L',
    power: '2050 W',
    configuration: '2 récipients verre sans PFAS + base ajustable',
    programs: '5-en-1 (Air Fry, Max Crisp, Re-Crisp, Bake, Prove)'
  },
  {
    productId: 1005,
    slug: 'friteuse-sans-huile-ninja-crispi-dualzone-double-cuve-en-verre-7-6-litres',
    modelName: 'Ninja CRISPi DualZone',
    reference: 'DD102EU',
    capacity: '7,6 L (2 × 3,8 L)',
    power: '2460 W (max 2860 W)',
    configuration: 'Double cuve en verre sans PFAS / PTFE',
    programs: '8 modes (Smart Finish & Match Cook, 35–240 °C)'
  },
  {
    productId: 350,
    slug: 'friteuse-air-fryer-6-en-1-sans-huile-76l-2470w-double-tiroirs-et-bacs-avec-ecran-tactile-6-programmes-dual-zone-foodi-dual-zone',
    modelName: 'Ninja Foodi Dual Zone',
    reference: 'AF300EU (selon fiche)',
    capacity: '7,6 L (2 × 3,8 L)',
    power: '2470 W (2400 W pts clés)',
    configuration: '2 tiroirs indépendants antiadhésifs',
    programs: '6 modes (40 à 240 °C)'
  },
  {
    productId: 968,
    slug: 'air-fryer-ninja-double-stack-xl-sl400eu-9-5-l-a-double-compartiment',
    modelName: 'Ninja Double Stack XL',
    reference: 'SL400EU',
    capacity: '9,5 L (2 × 4,75 L)',
    power: '2470 W',
    configuration: '2 tiroirs verticaux + 2 grilles (4 niveaux)',
    programs: '6 programmes (SYNC & MATCH, 40–240 °C)'
  },
  {
    productId: 971,
    slug: 'friteuse-sans-huile-ninja-foodi-max-9-5-l-double-compartiment-et-2470-w',
    modelName: 'Ninja Foodi MAX DualZone',
    reference: 'AF451EU',
    capacity: '9,5 L (2 tiroirs)',
    power: '2470 W',
    configuration: '2 tiroirs + thermosonde numérique Smart Cook',
    programs: '6 programmes (SYNC & MATCH, jusqu’à 240 °C)'
  },
  {
    productId: 970,
    slug: 'friteuse-sans-huile-ninja-foodi-flex-10-4-l-2470-w-7-programmes',
    modelName: 'Ninja Foodi Flex',
    reference: 'AF500EU',
    capacity: '10,4 L (2 × 5,2 L / MegaZone)',
    power: '2470 W',
    configuration: 'Tiroir MegaZone avec séparateur amovible',
    programs: '7 programmes (dont Prove / levée de pâte)'
  }
];

export const NINJA_BRAND_BLOGS: NinjaBlogLink[] = [
  {
    title: 'Ninja CRISPi DualZone double cuve en verre 7,6 L (DD102EU) : test, Smart Finish et prix',
    slug: 'ninja-crispi-dualzone-double-cuve-verre-7-6l-dd102eu-avis-prix-algerie',
    excerpt:
      'Analyse du modèle Ninja DD102EU : deux cuves en verre CleanCrisp de 3,8 L sans PFAS, fonctions Smart Finish & Match Cook et 8 modes de cuisson.',
    badge: 'Test CRISPi DD102EU',
    image:
      'https://evvbhalgyffagsesmvhu.supabase.co/storage/v1/object/public/images/uploads/friteuse-sans-huile-ninja-crispi-dualzone-double-cuve-en-verre-76-litres-1-cezd1m.webp'
  },
  {
    title: 'Air Fryer Ninja CRISPi PRO XL 5-en-1 (AS090EU) : test et avis sur les plats en verre',
    slug: 'air-fryer-ninja-crispi-pro-xl-5-en-1-as090eu-avis-prix-algerie',
    excerpt:
      'Découverte de l’AS090EU : 2050 W, deux plats en verre borosilicate (5,7 L et 2,3 L), base modulaire ajustable et 5 programmes dont Prove.',
    badge: 'Test CRISPi AS090EU',
    image:
      'https://evvbhalgyffagsesmvhu.supabase.co/storage/v1/object/public/images/uploads/air-fryer-ninja-crispi-pro-xl-5-en-1-avec-recipients-en-verre-1-roefa.webp'
  },
  {
    title: 'Ninja Air Fryer : comment choisir la bonne friteuse sans huile ?',
    slug: 'ninja-air-fryer-comment-choisir-friteuse-sans-huile',
    excerpt:
      'Comparatif entre DualZone 7,6 L / 9,5 L, Foodi Flex MegaZone 10,4 L, Double Stack vertical et gamme CRISPi en verre selon la taille de votre foyer.',
    badge: 'Comparatif Air Fryers',
    image:
      'https://evvbhalgyffagsesmvhu.supabase.co/storage/v1/object/public/images/uploads/friteuse-sans-huile-ninja-foodi-max-95-l-double-compartiment-et-2470-w-1-9ls7n.webp'
  },
  {
    title: 'Appareils Ninja : quel équipement choisir pour sa cuisine en Algérie ?',
    slug: 'appareils-ninja-quel-equipement-choisir-cuisine-algerie',
    excerpt:
      'Tour d’horizon des friteuses sans huile Ninja et de la bouilloire de précision KT200EU pour équiper une cuisine moderne en Algérie.',
    badge: 'Guide Cuisine Ninja',
    image:
      'https://evvbhalgyffagsesmvhu.supabase.co/storage/v1/object/public/images/uploads/friteuse-sans-huile-ninja-foodi-flex-104-l-2470-w-7-programmes-1-u5h9aq.webp'
  }
];

export const NINJA_BRAND_FAQ: NinjaFaqItem[] = [
  {
    q: 'Quels appareils Ninja sont disponibles sur Zorando en Algérie ?',
    a: 'Zorando propose actuellement une sélection d’appareils Ninja centrée sur les friteuses sans huile Air Fryer (AF180EU 6,2 L, Double Stack XL SL400EU 9,5 L, Foodi MAX AF451EU 9,5 L, Foodi Flex AF500EU 10,4 L, et la gamme en verre CRISPi FN202EU, AS090EU et DD102EU) ainsi que la bouilloire électrique à température réglable KT200EU 1,7 L. Les références et quantités en stock sont mises à jour directement sur chaque fiche produit.'
  },
  {
    q: 'Quel est le prix des Air Fryers Ninja en Algérie sur Zorando ?',
    a: 'Selon les tarifs affichés sur le catalogue Zorando, les Air Fryers Ninja démarrent autour de 34 200 DZD en promotion pour le modèle Ninja MAX AF180EU (6,2 L), se situent entre 41 000 DZD et 74 000 DZD pour les modèles CRISPi FN202EU, Foodi Flex AF500EU (10,4 L), Foodi MAX AF451EU (9,5 L), Double Stack XL SL400EU (9,5 L) et CRISPi PRO XL AS090EU, et atteignent 138 000 DZD en promotion pour la double cuve en verre CRISPi DualZone DD102EU. Les prix exacts en temps réel figurent sur chaque fiche.'
  },
  {
    q: 'Zorando est-il la boutique officielle Ninja en Algérie ?',
    a: 'Non. Zorando est une boutique e-commerce indépendante en Algérie qui propose à la vente les appareils Ninja présents dans son stock, en toute transparence, sans se présenter comme le distributeur officiel ou le représentant agréé du fabricant.'
  },
  {
    q: 'Quelle différence entre le Ninja AF500EU Foodi Flex, le SL400EU Double Stack et le AF451EU Foodi MAX ?',
    a: 'Le Ninja Foodi Flex AF500EU (10,4 L) offre un tiroir MegaZone avec séparateur amovible permettant de cuire un très grand plat unique ou deux préparations séparées, avec 7 programmes dont la fonction Prove. Le Ninja Double Stack XL SL400EU (9,5 L) superpose ses deux tiroirs à la verticale pour réduire la largeur sur le comptoir et permet de cuire sur 4 niveaux avec ses grilles. Le Ninja Foodi MAX AF451EU (9,5 L) ajoute une thermosonde numérique Smart Cook intégrée pour suivre la cuisson des viandes.'
  },
  {
    q: 'Pourquoi choisir un Air Fryer Ninja CRISPi avec récipients en verre (FN202EU, AS090EU, DD102EU) ?',
    a: 'La gamme Ninja CRISPi utilise des plats ou cuves en verre borosilicate CleanCrisp dont les surfaces en contact avec les aliments sont annoncées sans PFAS ni PTFE. Cela permet de voir les aliments pendant la cuisson, de servir directement à table et de fermer le récipient avec les couvercles de conservation inclus pour ranger les restes.'
  },
  {
    q: 'Les blenders Ninja, machines à café Ninja ou Ninja CREAMi sont-ils disponibles sur Zorando ?',
    a: 'Pour le moment, le catalogue Ninja actif sur Zorando est composé exclusivement de friteuses sans huile Air Fryer et de bouilloires à température réglable. Aucun blender Ninja, machine à café ou sorbetière Ninja CREAMi n’est actuellement référencé en stock sur cette page.'
  },
  {
    q: 'Comment fonctionne la livraison et le paiement pour commander un appareil Ninja en Algérie ?',
    a: 'Vous commandez directement en ligne sans carte bancaire requise : notre équipe vous appelle pour confirmer la commande, puis le colis est expédié à domicile ou en point relais dans l’une des 58 wilayas d’Algérie. Le paiement s’effectue en espèces à la livraison.'
  },
  {
    q: 'Quelle est la politique de retour et de vérification chez Zorando ?',
    a: 'Chaque appareil est vérifié avant expédition et confirmé par téléphone. Conformément à la politique affichée sur Zorando, vous disposez d’un délai de retour de 7 jours en cas de défaut constaté ou de non-conformité par rapport à la fiche produit.'
  }
];

function extractNumericPrice(product: any): number {
  const promo = Number(product?.promo_price);
  const price = Number(product?.price);
  if (!isNaN(promo) && promo > 0 && promo < price) return promo;
  return !isNaN(price) ? price : 0;
}

function formatDzd(amount: number): string {
  if (!amount || isNaN(amount)) return '';
  return `${Math.round(amount).toLocaleString('fr-FR')} DZD`;
}

export function getNinjaProductSeoProfile(product: any): NinjaProductSeoProfile | null {
  if (!isNinjaProduct(product)) return null;

  const id = Number(product.id);
  const slug = String(product.slug || '');
  const priceNum = extractNumericPrice(product);
  const priceText = formatDzd(priceNum);
  const inStock = Number(product.stock) > 0;
  const stockLabel = inStock ? `en stock (${product.stock} disponible${Number(product.stock) > 1 ? 's' : ''})` : 'actuellement en rupture de stock';

  const makeFaq = (specific: NinjaFaqItem[]): NinjaFaqItem[] => [
    ...specific,
    {
      q: 'Comment commander ce modèle Ninja en Algérie et quel est le mode de paiement ?',
      a: `Vous pouvez commander directement sur Zorando sans paiement en ligne préalable. Après confirmation téléphonique, la livraison est assurée dans les 58 wilayas d’Algérie (à domicile ou en point relais) avec paiement en espèces à la réception (${priceText ? `tarif affiché : ${priceText}` : 'tarif affiché sur la fiche'}).`
    },
    {
      q: 'Quelles sont les conditions de retour en cas de problème ?',
      a: 'Zorando vérifie l’état des commandes avant envoi et applique une politique de retour ou d’échange sous 7 jours si le produit livré présente un défaut ou ne correspond pas à la fiche commandée.'
    }
  ];

  // 1. #1005 - Ninja CRISPi DualZone DD102EU
  if (id === 1005 || slug.includes('crispi-dualzone-double-cuve-en-verre')) {
    return {
      h1Title: 'Friteuse Sans Huile Ninja CRISPi DualZone DD102EU – Double Cuve en Verre 7,6 L',
      seoTitle: 'Ninja CRISPi DualZone DD102EU 7,6 L Verre | Zorando',
      seoDescription:
        'Ninja CRISPi DualZone DD102EU 7,6 L en Algérie sur Zorando : 2 cuves en verre 3,8 L sans PFAS, Smart Finish, 8 modes. Livraison 58 wilayas.',
      mainImageAlt: 'Friteuse sans huile Ninja CRISPi DualZone DD102EU double cuve en verre 7,6 L',
      getGalleryAlt: (idx) => `Ninja CRISPi DualZone DD102EU double cuve en verre 7,6 L – vue ${idx + 2}`,
      modelRef: 'DD102EU',
      categoryHref: `/brands/${NINJA_BRAND_SLUG}/air-fryers`,
      categoryLabel: 'Air Fryers Ninja',
      editorialSummary:
        'La friteuse sans huile Ninja CRISPi DualZone (référence série DD102EU) combine deux cuves indépendantes en verre de 3,8 L chacune (7,6 L au total) sans revêtement PFAS ni PTFE, avec une puissance nominale annoncée de 2 460 W (jusqu’à 2 860 W max) et 8 modes de cuisson de 35 à 240 °C.',
      supplementaryHtml: `
        <div class="mt-6 p-4 rounded-xl bg-orange-50/50 border border-orange-100">
          <h3>Points clés d’utilisation — Ninja CRISPi DualZone DD102EU</h3>
          <ul>
            <li><strong>Double zone en verre :</strong> deux cuves de 3,8 L permettent de cuire un plat principal et un accompagnement simultanément grâce aux fonctions <em>Smart Finish</em> (fin synchronisée) et <em>Match Cook</em>.</li>
            <li><strong>Cuisson, service et conservation :</strong> les cuves en verre CleanCrisp sans PFAS/PTFE sont accompagnées de 2 plaques et 2 couvercles de conservation compatibles lave-vaisselle.</li>
            <li><strong>Comparatif rapide :</strong> par rapport au CRISPi AS090EU (base modulaire 5,7 L + 2,3 L), le DD102EU propose deux zones indépendantes simultanées en verre de 3,8 L.</li>
          </ul>
        </div>`,
      faqItems: makeFaq([
        {
          q: 'Quelles sont la capacité et la puissance du Ninja CRISPi DualZone DD102EU ?',
          a: 'Le modèle offre une capacité totale de 7,6 L répartie en deux cuves en verre de 3,8 L. Sa fiche technique indique une puissance nominale annoncée de 2 460 W (jusqu’à 2 860 W max) et 8 modes de cuisson réglables de 35 à 240 °C.'
        },
        {
          q: 'Les cuves en verre du Ninja DD102EU contiennent-elles du PFAS ou du PTFE ?',
          a: 'Non. D’après les caractéristiques renseignées sur la fiche produit, les deux cuves en verre sont conçues sans PFAS ni PTFE et sont livrées avec deux plaques de cuisson et deux couvercles de conservation.'
        }
      ]),
      relatedGuides: [
        {
          title: 'Test & avis complet Ninja CRISPi DualZone DD102EU en Algérie',
          href: '/blog/ninja-crispi-dualzone-double-cuve-verre-7-6l-dd102eu-avis-prix-algerie'
        },
        {
          title: 'Comparatif : comment choisir votre Air Fryer Ninja ?',
          href: '/blog/ninja-air-fryer-comment-choisir-friteuse-sans-huile'
        }
      ]
    };
  }

  // 2. #973 - Ninja CRISPi PRO XL AS090EU
  if (id === 973 || slug.includes('crispi-pro-xl-5-en-1')) {
    return {
      h1Title: 'Air Fryer Ninja CRISPi PRO XL AS090EU – 5-en-1 2050 W avec Récipients en Verre',
      seoTitle: 'Ninja CRISPi PRO XL AS090EU 5-en-1 Verre | Zorando',
      seoDescription:
        'Air Fryer Ninja CRISPi PRO XL AS090EU 2050 W en Algérie sur Zorando : plats en verre 5,7 L et 2,3 L sans PFAS, 5 modes dont Prove. Livraison 58 wilayas.',
      mainImageAlt: 'Air Fryer Ninja CRISPi PRO XL AS090EU 5-en-1 avec récipients en verre 5,7 L et 2,3 L',
      getGalleryAlt: (idx) => `Air Fryer Ninja CRISPi PRO XL AS090EU avec plats en verre – vue ${idx + 2}`,
      modelRef: 'AS090EU',
      categoryHref: `/brands/${NINJA_BRAND_SLUG}/air-fryers`,
      categoryLabel: 'Air Fryers Ninja',
      editorialSummary:
        'Le Ninja CRISPi PRO XL (référence AS090EU) est un système de cuisson 5-en-1 de 2050 W reposant sur une base modulaire ajustable et deux récipients en verre CleanCrisp sans PFAS de 5,7 L et 2,3 L, incluant les modes Air Fry, Max Crisp, Re-Crisp, Bake et Prove.',
      supplementaryHtml: `
        <div class="mt-6 p-4 rounded-xl bg-orange-50/50 border border-orange-100">
          <h3>À retenir sur le Ninja CRISPi PRO XL (AS090EU)</h3>
          <ul>
            <li><strong>Deux formats en verre inclus :</strong> grand plat de 5,7 L pour les repas familiaux et petit plat de 2,3 L pour les portions rapides ou accompagnements.</li>
            <li><strong>5 programmes dont Prove :</strong> Air Fry, Max Crisp, Re-Crisp, Bake et Prove (levée de pâte), avec surfaces en contact avec les aliments sans PFAS.</li>
            <li><strong>Praticité :</strong> 2 plaques de cuisson amovibles et 2 couvercles de conservation compatibles lave-vaisselle.</li>
          </ul>
        </div>`,
      faqItems: makeFaq([
        {
          q: 'Quelles contenances de plats en verre sont fournies avec le Ninja AS090EU ?',
          a: 'Le Ninja CRISPi PRO XL AS090EU est livré avec deux récipients en verre CleanCrisp sans PFAS : un grand récipient de 5,7 L et un petit récipient de 2,3 L, accompagnés de 2 plaques de cuisson et 2 couvercles de conservation.'
        },
        {
          q: 'Quelle est la différence entre le Ninja AS090EU et le modèle portable FN202EU ?',
          a: 'Le AS090EU CRISPi PRO XL offre une puissance supérieure (2050 W contre 1700 W), un grand plat de 5,7 L (contre 3,8 L sur le FN202EU), une base modulaire ajustable et 5 programmes incluant la fonction Prove.'
        }
      ]),
      relatedGuides: [
        {
          title: 'Test & avis Ninja CRISPi PRO XL AS090EU en Algérie',
          href: '/blog/air-fryer-ninja-crispi-pro-xl-5-en-1-as090eu-avis-prix-algerie'
        },
        {
          title: 'Voir tous les appareils Ninja sur Zorando',
          href: `/brands/${NINJA_BRAND_SLUG}`
        }
      ]
    };
  }

  // 3. #972 - Ninja CRISPi Portable FN202EU
  if (id === 972 || slug.includes('portable-ninja-crispi-4-en-1')) {
    return {
      h1Title: 'Friteuse Sans Huile Portable Ninja CRISPi FN202EU – 4-en-1 en Verre Borosilicate',
      seoTitle: 'Ninja CRISPi FN202EU 4-en-1 Verre Portable | Zorando',
      seoDescription:
        'Ninja CRISPi FN202EU 1700 W en Algérie sur Zorando : Air Fryer portable en verre borosilicate (2,3 L et 3,8 L) sans PFAS ni PTFE. Livraison 58 wilayas.',
      mainImageAlt: 'Friteuse sans huile portable Ninja CRISPi FN202EU 4-en-1 avec récipients en verre borosilicate',
      getGalleryAlt: (idx) => `Friteuse sans huile portable Ninja CRISPi FN202EU en verre – vue ${idx + 2}`,
      modelRef: 'FN202EU',
      categoryHref: `/brands/${NINJA_BRAND_SLUG}/air-fryers`,
      categoryLabel: 'Air Fryers Ninja',
      editorialSummary:
        'La friteuse sans huile portable Ninja CRISPi FN202EU (1700 W, 4,23 kg) utilise la technologie PowerPod amovible directement posée sur deux récipients en verre borosilicate de 2,3 L et 3,8 L sans PFAS ni PTFE.',
      supplementaryHtml: `
        <div class="mt-6 p-4 rounded-xl bg-orange-50/50 border border-orange-100">
          <h3>Points clés du Ninja CRISPi FN202EU</h3>
          <ul>
            <li><strong>Format compact et léger :</strong> dimensions de 29,79 × 24,89 × 29,79 cm pour 4,23 kg, facile à ranger après usage.</li>
            <li><strong>Double format de verre :</strong> récipient de 2,3 L et récipient de 3,8 L en verre borosilicate CleanCrisp, avec 2 plaques et 2 couvercles de conservation.</li>
            <li><strong>Usage tout-en-un :</strong> préparation, cuisson à 1700 W (4 fonctions), service à table et conservation au réfrigérateur dans le même contenant.</li>
          </ul>
        </div>`,
      faqItems: makeFaq([
        {
          q: 'Quelles sont les capacités des deux récipients du Ninja CRISPi FN202EU ?',
          a: 'Le modèle FN202EU inclut un petit récipient de 2,3 L et un grand récipient de 3,8 L en verre borosilicate sans PFAS ni PTFE, avec deux plaques et deux couvercles de conservation.'
        },
        {
          q: 'Quelle est la puissance du Ninja CRISPi portable FN202EU ?',
          a: 'Son bloc PowerPod développe 1700 W avec 4 fonctions de cuisson pour un encombrement compact de 4,23 kg.'
        }
      ]),
      relatedGuides: [
        {
          title: 'Comment choisir votre Air Fryer Ninja en Algérie ?',
          href: '/blog/ninja-air-fryer-comment-choisir-friteuse-sans-huile'
        },
        {
          title: 'Guide d’achat appareils Ninja sur Zorando',
          href: '/blog/appareils-ninja-quel-equipement-choisir-cuisine-algerie'
        }
      ]
    };
  }

  // 4. #971 - Ninja Foodi MAX AF451EU
  if (id === 971 || slug.includes('ninja-foodi-max-9-5-l')) {
    return {
      h1Title: 'Friteuse Sans Huile Ninja Foodi MAX AF451EU – DualZone 9,5 L 2470 W avec Thermosonde',
      seoTitle: 'Ninja Foodi MAX AF451EU 9,5 L 2470 W | Zorando',
      seoDescription:
        'Ninja Foodi MAX AF451EU 9,5 L en Algérie sur Zorando : 2 tiroirs 2470 W, thermosonde Smart Cook, SYNC & MATCH, 6 programmes. Livraison 58 wilayas.',
      mainImageAlt: 'Friteuse sans huile Ninja Foodi MAX AF451EU 9,5 L double compartiment 2470 W',
      getGalleryAlt: (idx) => `Ninja Foodi MAX AF451EU double tiroir 9,5 L – vue ${idx + 2}`,
      modelRef: 'AF451EU',
      categoryHref: `/brands/${NINJA_BRAND_SLUG}/air-fryers`,
      categoryLabel: 'Air Fryers Ninja',
      editorialSummary:
        'Le Ninja Foodi MAX DualZone AF451EU (9,5 L, 2470 W) réunit deux tiroirs indépendants, 6 modes de cuisson jusqu’à 240 °C, les fonctions SYNC et MATCH ainsi qu’une thermosonde numérique intégrée Smart Cook pour contrôler la cuisson à cœur.',
      supplementaryHtml: `
        <div class="mt-6 p-4 rounded-xl bg-orange-50/50 border border-orange-100">
          <h3>Pourquoi choisir le Ninja Foodi MAX AF451EU ?</h3>
          <ul>
            <li><strong>Thermosonde Smart Cook intégrée :</strong> surveille la température interne des viandes et volailles sans ouvrir les tiroirs.</li>
            <li><strong>Synchronisation SYNC & MATCH :</strong> lancez deux cuissons différentes qui se terminent exactement au même moment, ou dupliquez les réglages sur les 9,5 L.</li>
            <li><strong>6 modes polyvalents :</strong> Air Fry, Max Crisp, Roast, Bake, Reheat et Dehydrate jusqu’à 240 °C, avec éléments amovibles compatibles lave-vaisselle.</li>
          </ul>
        </div>`,
      faqItems: makeFaq([
        {
          q: 'À quoi sert la thermosonde numérique Smart Cook sur le Ninja AF451EU ?',
          a: 'La thermosonde numérique intégrée mesure la température à cœur des aliments pendant la cuisson afin d’éviter la sous-cuisson ou le dessèchement des pièces de viande et volailles.'
        },
        {
          q: 'Quelle capacité offre le Ninja Foodi MAX AF451EU ?',
          a: 'Il dispose d’une capacité totale de 9,5 L répartie sur 2 tiroirs indépendants avec une puissance de 2470 W.'
        }
      ]),
      relatedGuides: [
        {
          title: 'Comparatif Air Fryers Ninja : DualZone 9,5 L vs Foodi Flex vs Double Stack',
          href: '/blog/ninja-air-fryer-comment-choisir-friteuse-sans-huile'
        },
        {
          title: 'Voir tous les Air Fryers Ninja disponibles',
          href: `/brands/${NINJA_BRAND_SLUG}/air-fryers`
        }
      ]
    };
  }

  // 5. #970 - Ninja Foodi Flex AF500EU
  if (id === 970 || slug.includes('ninja-foodi-flex-10-4-l')) {
    return {
      h1Title: 'Friteuse Sans Huile Ninja Foodi Flex AF500EU – 10,4 L MegaZone 2470 W 7-en-1',
      seoTitle: 'Ninja Foodi Flex AF500EU 10,4 L 2470 W | Zorando',
      seoDescription:
        'Ninja Foodi Flex AF500EU 10,4 L en Algérie sur Zorando : MegaZone ou 2 zones 5,2 L, 2470 W, 7 programmes dont Prove. Livraison 58 wilayas.',
      mainImageAlt: 'Friteuse sans huile Ninja Foodi Flex AF500EU 10,4 L MegaZone à séparateur amovible',
      getGalleryAlt: (idx) => `Ninja Foodi Flex AF500EU 10,4 L MegaZone – vue ${idx + 2}`,
      modelRef: 'AF500EU',
      categoryHref: `/brands/${NINJA_BRAND_SLUG}/air-fryers`,
      categoryLabel: 'Air Fryers Ninja',
      editorialSummary:
        'Le Ninja Foodi Flex AF500EU (2470 W) propose une capacité de 10,4 L modulable grâce à son séparateur amovible : deux zones indépendantes de 5,2 L avec synchronisation, ou une seule MegaZone de 10,4 L pour les grandes pièces, avec 7 programmes incluant Prove.',
      supplementaryHtml: `
        <div class="mt-6 p-4 rounded-xl bg-orange-50/50 border border-orange-100">
          <h3>Points forts du Ninja Foodi Flex AF500EU (10,4 L)</h3>
          <ul>
            <li><strong>Modularité MegaZone + DualZone :</strong> utilisez le séparateur pour deux cuissons séparées (2 × 5,2 L) ou retirez-le pour exploiter tout le tiroir de 10,4 L.</li>
            <li><strong>7 programmes de cuisson :</strong> Max Crisp, Air Fry, Roast, Bake, Reheat, Dehydrate et <em>Prove</em> pour faire lever les pâtes à pain ou brioches.</li>
            <li><strong>Équipement inclus :</strong> 2 plaques de cuisson antiadhésives amovibles et éléments compatibles lave-vaisselle (9,4 kg).</li>
          </ul>
        </div>`,
      faqItems: makeFaq([
        {
          q: 'Comment fonctionne le séparateur amovible du Ninja Foodi Flex AF500EU ?',
          a: 'Avec le séparateur en place, vous disposez de deux zones de 5,2 L contrôlables séparément avec synchronisation des fins de cuisson. En retirant le séparateur, le tiroir devient une MegaZone unique de 10,4 L.'
        },
        {
          q: 'Quels sont les 7 programmes disponibles sur le Ninja AF500EU ?',
          a: 'Il propose les modes Max Crisp, Air Fry, Roast, Bake, Reheat, Dehydrate et Prove (idéal pour la pousse des pâtes).'
        }
      ]),
      relatedGuides: [
        {
          title: 'Ninja Air Fryer : comment choisir entre Foodi Flex 10,4 L et DualZone ?',
          href: '/blog/ninja-air-fryer-comment-choisir-friteuse-sans-huile'
        },
        {
          title: 'Guide d’achat électroménager Ninja en Algérie',
          href: '/blog/appareils-ninja-quel-equipement-choisir-cuisine-algerie'
        }
      ]
    };
  }

  // 6. #969 - Ninja MAX AF180EU
  if (id === 969 || slug.includes('ninja-max-6-2-l')) {
    return {
      h1Title: 'Friteuse Sans Huile Ninja MAX AF180EU – 6,2 L 2000 W avec 6 Programmes',
      seoTitle: 'Ninja MAX AF180EU 6,2 L 2000 W Prix Algérie | Zorando',
      seoDescription:
        'Air Fryer Ninja MAX AF180EU 6,2 L 2000 W en Algérie sur Zorando : 6 programmes 40 à 240 °C, plaque ajustable, tiroir lave-vaisselle. Livraison 58 wilayas.',
      mainImageAlt: 'Friteuse sans huile Ninja MAX AF180EU noir 6,2 L 2000 W 6 programmes',
      getGalleryAlt: (idx) => `Friteuse sans huile Ninja MAX AF180EU 6,2 L – vue ${idx + 2}`,
      modelRef: 'AF180EU',
      categoryHref: `/brands/${NINJA_BRAND_SLUG}/air-fryers`,
      categoryLabel: 'Air Fryers Ninja',
      editorialSummary:
        'Le Ninja MAX AF180EU (6,2 L, 2000 W, env. 5,2 kg) est un Air Fryer mono-tiroir compact avec plage thermique de 40 à 240 °C (mode Max Crisp inclus), 6 programmes de cuisson et plaque ajustable en hauteur.',
      supplementaryHtml: `
        <div class="mt-6 p-4 rounded-xl bg-orange-50/50 border border-orange-100">
          <h3>À qui convient le Ninja MAX AF180EU (6,2 L) ?</h3>
          <ul>
            <li><strong>Idéal au quotidien :</strong> format compact (30,5 × 28 × 36 cm) avec un tiroir spacieux de 6,2 L adapté aux foyers de 2 à 4 personnes.</li>
            <li><strong>Température jusqu’à 240 °C :</strong> 6 modes (Air Fry, Max Crisp, Roast, Bake, Reheat, Dehydrate) avec réglage de 40 à 240 °C et minuterie numérique.</li>
            <li><strong>Entretien simplifié :</strong> tiroir et plaque à hauteur ajustable compatibles lave-vaisselle.</li>
          </ul>
        </div>`,
      faqItems: makeFaq([
        {
          q: 'Quelle est la plage de température du Ninja MAX AF180EU ?',
          a: 'Le Ninja AF180EU permet un réglage de 40 à 240 °C grâce au mode Max Crisp à haute chaleur et dispose d’une minuterie numérique avec arrêt automatique.'
        },
        {
          q: 'Le Ninja MAX AF180EU possède-t-il un ou deux tiroirs ?',
          a: 'Le modèle AF180EU est équipé d’un tiroir unique amovible de 6,2 L avec une plaque de cuisson à hauteur ajustable.'
        }
      ]),
      relatedGuides: [
        {
          title: 'Comparatif des Air Fryers Ninja disponibles sur Zorando',
          href: '/blog/ninja-air-fryer-comment-choisir-friteuse-sans-huile'
        },
        {
          title: 'Voir tous les Air Fryers Ninja',
          href: `/brands/${NINJA_BRAND_SLUG}/air-fryers`
        }
      ]
    };
  }

  // 7. #968 - Ninja Double Stack XL SL400EU
  if (id === 968 || slug.includes('double-stack-xl-sl400eu')) {
    return {
      h1Title: 'Air Fryer Ninja Double Stack XL SL400EU – 9,5 L Double Compartiment Vertical 2470 W',
      seoTitle: 'Ninja Double Stack XL SL400EU 9,5 L | Zorando',
      seoDescription:
        'Air Fryer Ninja Double Stack XL SL400EU 9,5 L en Algérie sur Zorando : format vertical 4 couches, 2470 W, SYNC & MATCH. Livraison 58 wilayas.',
      mainImageAlt: 'Air Fryer vertical Ninja Double Stack XL SL400EU 9,5 L à double tiroir superposé',
      getGalleryAlt: (idx) => `Air Fryer Ninja Double Stack XL SL400EU 9,5 L – vue ${idx + 2}`,
      modelRef: 'SL400EU',
      categoryHref: `/brands/${NINJA_BRAND_SLUG}/air-fryers`,
      categoryLabel: 'Air Fryers Ninja',
      editorialSummary:
        'Le Ninja Double Stack XL SL400EU (9,5 L, 2470 W) superpose deux tiroirs de 4,75 L à la verticale pour économiser de la place en largeur et permet de cuire jusqu’à 4 couches d’aliments grâce aux deux grilles superposables incluses.',
      supplementaryHtml: `
        <div class="mt-6 p-4 rounded-xl bg-orange-50/50 border border-orange-100">
          <h3>L’avantage du format vertical Double Stack SL400EU</h3>
          <ul>
            <li><strong>Gain de place sur le plan de travail :</strong> conception empilée (28 cm de largeur env.) tout en offrant 9,5 L répartis en 2 tiroirs de 4,75 L.</li>
            <li><strong>Cuisson sur 4 niveaux :</strong> livré avec 2 plaques antiadhésives et 2 grilles superposables pour cuire quatre préparations en même temps.</li>
            <li><strong>Technologies DualZone :</strong> fonctions SYNC et MATCH et 6 modes de cuisson de 40 à 240 °C (Air Fry, Max Crisp, Roast, Bake, Reheat, Dehydrate).</li>
          </ul>
        </div>`,
      faqItems: makeFaq([
        {
          q: 'Peut-on vraiment cuire 4 couches d’aliments dans le Ninja Double Stack SL400EU ?',
          a: 'Oui, chaque tiroir de 4,75 L accueille une plaque de base et une grille superposable incluse, permettant de répartir jusqu’à 4 niveaux de cuisson sur les deux compartiments.'
        },
        {
          q: 'Quelles sont les dimensions du Ninja SL400EU ?',
          a: 'La fiche technique indique environ 47 × 28 × 38,5 cm (H × L × P) pour un poids d’environ 10,3 kg et une puissance de 2470 W.'
        }
      ]),
      relatedGuides: [
        {
          title: 'Ninja Double Stack SL400EU vs Foodi Flex : lequel choisir ?',
          href: '/blog/ninja-air-fryer-comment-choisir-friteuse-sans-huile'
        },
        {
          title: 'Voir tous les appareils Ninja sur Zorando',
          href: `/brands/${NINJA_BRAND_SLUG}`
        }
      ]
    };
  }

  // 8. #350 - Ninja Foodi Dual Zone 7.6L (currently stock 0)
  if (id === 350 || slug.includes('friteuse-air-fryer-6-en-1-sans-huile-76l')) {
    return {
      h1Title: 'Friteuse Sans Huile Ninja Foodi Dual Zone – 7,6 L 2470 W Double Tiroir 6-en-1',
      seoTitle: 'Ninja Foodi Dual Zone 7,6 L 2470 W 6-en-1 | Zorando',
      seoDescription:
        'Friteuse sans huile Ninja Foodi Dual Zone 7,6 L (2 × 3,8 L) 6-en-1 sur Zorando Algérie : fonctions SYNC & MATCH, 40 à 240 °C. Vérifiez le stock et alternatives.',
      mainImageAlt: 'Friteuse sans huile Ninja Foodi Dual Zone 7,6 L double tiroir 3,8 L + 3,8 L',
      getGalleryAlt: (idx) => `Friteuse Ninja Foodi Dual Zone 7,6 L double compartiment – vue ${idx + 2}`,
      modelRef: 'AF300EU (selon description)',
      categoryHref: `/brands/${NINJA_BRAND_SLUG}/air-fryers`,
      categoryLabel: 'Air Fryers Ninja',
      editorialSummary:
        `Cette friteuse sans huile Ninja Foodi Dual Zone de 7,6 L (2 bacs de 3,8 L) offre 6 programmes de cuisson de 40 °C à 240 °C (dont Max Crisp). Elle est ${stockLabel} ; des modèles Ninja DualZone et Double Stack en stock sont accessibles dans la gamme Air Fryers Ninja.`,
      supplementaryHtml: `
        <div class="mt-6 p-4 rounded-xl bg-amber-50/70 border border-amber-200">
          <h3>Présentation technique & alternatives Ninja en stock</h3>
          <p>La fiche renseigne deux compartiments indépendants de 3,8 L (soit 7,6 L au total), 2 grilles de cuisson amovibles, 6 modes (Max Crisp, frire sans huile, rôtir, déshydrater, réchauffer, cuire au four), un minuteur et une température réglable de 40 °C à 240 °C (dimensions 31,5 × 37,5 × 35 cm). Note technique de fiche : le titre mentionne 2470 W et les points clés 2400 W.</p>
          ${
            !inStock
              ? `<p><strong>Disponibilité actuelle :</strong> cet article est temporairement en rupture de stock. Pour un format double compartiment immédiatement disponible en Algérie, consultez le <a href="/product/friteuse-sans-huile-ninja-foodi-max-9-5-l-double-compartiment-et-2470-w">Ninja Foodi MAX 9,5 L (AF451EU)</a>, le <a href="/product/air-fryer-ninja-double-stack-xl-sl400eu-9-5-l-a-double-compartiment">Ninja Double Stack XL 9,5 L (SL400EU)</a> ou le <a href="/product/friteuse-sans-huile-ninja-crispi-dualzone-double-cuve-en-verre-7-6-litres">Ninja CRISPi DualZone 7,6 L en verre (DD102EU)</a>.</p>`
              : ''
          }
        </div>`,
      faqItems: makeFaq([
        {
          q: 'Ce modèle Ninja Foodi Dual Zone 7,6 L est-il actuellement disponible ?',
          a: `Ce produit est ${stockLabel}. Si vous recherchez un Air Fryer Ninja double bac disponible immédiatement, vous pouvez consulter les modèles Foodi MAX 9,5 L (AF451EU), Double Stack XL 9,5 L (SL400EU) ou Foodi Flex 10,4 L (AF500EU) sur la page Air Fryers Ninja.`
        },
        {
          q: 'Quels programmes intègre cette friteuse Ninja Foodi Dual Zone 7,6 L ?',
          a: 'Elle intègre 6 modes de cuisson : Max Crisp, frire sans huile, rôtir, déshydrater, réchauffer et cuire au four, avec deux tiroirs de 3,8 L réglables entre 40 °C et 240 °C.'
        }
      ]),
      relatedGuides: [
        {
          title: 'Voir les Air Fryers Ninja en stock sur Zorando',
          href: `/brands/${NINJA_BRAND_SLUG}/air-fryers`
        },
        {
          title: 'Comparatif des Air Fryers Ninja en Algérie',
          href: '/blog/ninja-air-fryer-comment-choisir-friteuse-sans-huile'
        }
      ]
    };
  }

  // 9. #976 - Bouilloire Ninja KT200EU
  if (id === 976 || slug.includes('bouilloire-electrique-ninja-1-7-l')) {
    return {
      h1Title: 'Bouilloire Électrique Ninja KT200EU – 1,7 L à Température Réglable & Écran LED',
      seoTitle: 'Bouilloire Ninja KT200EU 1,7 L 3000 W | Zorando',
      seoDescription:
        'Bouilloire Ninja KT200EU 1,7 L 2520-3000 W en Algérie sur Zorando : 6 températures (60-100 °C), réglage manuel 40-100 °C, maintien au chaud 30 min.',
      mainImageAlt: 'Bouilloire électrique Ninja Perfect Temperature KT200EU 1,7 L noir mat avec écran LED',
      getGalleryAlt: (idx) => `Bouilloire électrique Ninja KT200EU 1,7 L à température réglable – vue ${idx + 2}`,
      modelRef: 'KT200EU',
      categoryHref: `/brands/${NINJA_BRAND_SLUG}/bouilloires`,
      categoryLabel: 'Bouilloires Ninja',
      editorialSummary:
        'La bouilloire Ninja Perfect Temperature KT200EU (1,7 L, 2520 à 3000 W) associe 6 températures préréglées de 60 à 100 °C, un réglage manuel par paliers de 5 °C dès 40 °C, un écran LED en temps réel et une fonction maintien au chaud de 30 minutes.',
      supplementaryHtml: `
        <div class="mt-6 p-4 rounded-xl bg-orange-50/50 border border-orange-100">
          <h3>Points forts de la bouilloire Ninja KT200EU</h3>
          <ul>
            <li><strong>Contrôle précis de 40 à 100 °C :</strong> 6 préréglages (60–100 °C) plus réglage manuel par incréments de 5 °C sur la poignée/socle avec écran LED.</li>
            <li><strong>Montée en température rapide :</strong> puissance annoncée de 2520 à 3000 W, maintien au chaud de 30 minutes et base pivotante à 360°.</li>
            <li><strong>Sécurité et entretien :</strong> protection contre l’ébullition à sec, filtre antitartre amovible et matériaux sans BPA selon le fabricant.</li>
          </ul>
        </div>`,
      faqItems: makeFaq([
        {
          q: 'Combien de températures propose la bouilloire Ninja KT200EU ?',
          a: 'Elle offre 6 températures préréglées de 60 à 100 °C ainsi qu’un réglage manuel de 40 à 100 °C par paliers de 5 °C, avec maintien au chaud pendant 30 minutes.'
        },
        {
          q: 'Quelle est la capacité et la puissance de la Ninja KT200EU ?',
          a: 'Sa capacité est de 1,7 litre pour une puissance comprise entre 2520 et 3000 W (version européenne), avec socle pivotant à 360° et filtre antitartre amovible.'
        }
      ]),
      relatedGuides: [
        {
          title: 'Voir toutes les bouilloires Ninja sur Zorando',
          href: `/brands/${NINJA_BRAND_SLUG}/bouilloires`
        },
        {
          title: 'Guide d’équipement Ninja pour la cuisine en Algérie',
          href: '/blog/appareils-ninja-quel-equipement-choisir-cuisine-algerie'
        }
      ]
    };
  }

  // 10. #291 - Bouilloire 3000W (associée marque Ninja en base, sans nom Ninja dans titre brut)
  if (id === 291 || slug.includes('bouilloire-electrique-sans-fil-a-temperature-reglable-3000w')) {
    return {
      h1Title: 'Bouilloire Électrique Sans Fil à Température Réglable 3000 W – Filtre Anticalcaire (Gamme Ninja)',
      seoTitle: 'Bouilloire Température Réglable 3000 W Ninja | Zorando',
      seoDescription:
        'Bouilloire électrique sans fil 3000 W à température réglable sur Zorando Algérie : maintien au chaud 30 min, filtre antitartre et arrêt automatique.',
      mainImageAlt: 'Bouilloire électrique sans fil noire 3000 W à température réglable avec socle et écran',
      getGalleryAlt: (idx) => `Bouilloire électrique 3000 W à température réglable – vue ${idx + 2}`,
      categoryHref: `/brands/${NINJA_BRAND_SLUG}/bouilloires`,
      categoryLabel: 'Bouilloires Ninja',
      editorialSummary:
        'Cette bouilloire électrique noire sans fil de 3000 W à température réglable (classée sous la marque Ninja sur Zorando) propose un maintien au chaud jusqu’à 30 minutes, un filtre antitartre amovible et un arrêt automatique.',
      supplementaryHtml: `
        <div class="mt-6 p-4 rounded-xl bg-gray-50 border border-gray-200">
          <h3>Précisions techniques constatées sur cette fiche</h3>
          <ul>
            <li><strong>Équipement :</strong> coloris noir, puissance annoncée de 3000 W, filtre antitartre amovible, arrêt automatique et maintien au chaud jusqu’à 30 minutes.</li>
            <li><strong>Transparence sur la contenance :</strong> le titre de cette fiche mentionne « 1.7L » tandis qu’un point fort importé indique « Capacité 0,7 l ». Nous recommandons de comparer également la fiche complète de la <a href="/product/bouilloire-electrique-ninja-1-7-l-a-temperature-reglable-avec-ecran-led">Bouilloire Ninja KT200EU 1,7 L</a> ou de contacter notre support WhatsApp pour vérification visuelle avant expédition.</li>
          </ul>
        </div>`,
      faqItems: makeFaq([
        {
          q: 'Quelles fonctionnalités inclut cette bouilloire électrique 3000 W ?',
          a: 'Elle intègre le réglage de température, une fonction maintien au chaud jusqu’à 30 minutes, un filtre antitartre amovible et l’arrêt automatique, en finition noire.'
        },
        {
          q: 'Comment vérifier les détails de cette bouilloire avant la livraison ?',
          a: 'Vous pouvez contacter notre service client par téléphone ou WhatsApp avant l’expédition pour obtenir toute précision complémentaire ou comparer avec le modèle Ninja KT200EU.'
        }
      ]),
      relatedGuides: [
        {
          title: 'Comparer avec la Bouilloire Ninja KT200EU 1,7 L',
          href: '/product/bouilloire-electrique-ninja-1-7-l-a-temperature-reglable-avec-ecran-led'
        },
        {
          title: 'Toutes les bouilloires de la sélection Ninja',
          href: `/brands/${NINJA_BRAND_SLUG}/bouilloires`
        }
      ]
    };
  }

  return null;
}
