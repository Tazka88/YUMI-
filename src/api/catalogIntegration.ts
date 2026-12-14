import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import sharp from 'sharp';
import { z } from 'zod';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { sql as defaultSql } from '../db/setup.js';
import { getSupabase as defaultGetSupabase } from '../lib/supabase.js';

export const MAX_IMAGE_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 Mo (sous la limite Vercel 4.5 Mo)
export const MAX_IMAGE_DIMENSION = 1200;
export const MAX_PRODUCTS_PER_PAGE = 100;

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/heic',
  'image/heif',
]);

const ALLOWED_IMAGE_FORMATS = new Set(['jpeg', 'jpg', 'png', 'webp', 'gif', 'avif', 'heif', 'heic']);

export interface CatalogIntegrationDeps {
  sql?: any;
  getStorageClient?: () => SupabaseClient | null;
  getApiKeyHash?: () => string | undefined;
  invalidateProductCache?: (details: any) => Promise<any>;
  clearCache?: (prefix?: string) => void;
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
}

function generateSlug(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.,'"]/g, '-')
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isSafeMediaUrl(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/') && !trimmed.includes('..')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizeImageForOutput(
  table: string,
  id: number | string,
  field: string,
  image: string | null | undefined
): string | null {
  if (!image) return null;
  if (image.startsWith('http://') || image.startsWith('https://') || image.startsWith('/uploads/') || image.startsWith('/api/images/')) {
    return image;
  }
  if (image.startsWith('data:image/')) {
    const hash = image.substring(Math.max(0, image.length - 20)).replace(/[^a-zA-Z0-9]/g, '');
    return `/api/images/${table}/${id}/${field}?v=${hash}`;
  }
  return image;
}

function parseJsonField<T>(val: any, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

function sanitizeOptionalText(val: string | null | undefined): string | null {
  if (val === undefined || val === null) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function defaultStorageSupabaseClient(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (
    url &&
    serviceKey &&
    !url.includes('YOUR_PROJECT_ID') &&
    !serviceKey.includes('YOUR_') &&
    !serviceKey.startsWith('sb_secret_')
  ) {
    return createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return defaultGetSupabase();
}

const mediaUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(isSafeMediaUrl, {
    message: "URL média invalide (seules les URLs http(s) ou /uploads/ sont autorisées)",
  });

const featureItemSchema = z.object({
  key: z.string().trim().min(1).max(255),
  value: z.string().trim().min(1).max(2000),
});

const variationItemSchema = z.object({
  id: z.string().trim().max(100).optional(),
  attribute: z.string().trim().max(120).optional().default(''),
  value: z.string().trim().min(1).max(255),
  price: z.union([z.coerce.number().finite().nonnegative(), z.literal(''), z.null()]).optional(),
  stock: z.union([z.coerce.number().int().min(0), z.literal(''), z.null()]).optional(),
  image: z.union([mediaUrlSchema, z.literal(''), z.null()]).optional(),
});

const galleryImageInputSchema = z
  .object({
    url: mediaUrlSchema.optional(),
    image: mediaUrlSchema.optional(),
    alt_text: z.string().trim().max(255).nullable().optional(),
    is_main: z.boolean().optional().default(false),
  })
  .refine((item) => Boolean(item.url || item.image), {
    message: "Chaque image supplémentaire doit contenir un champ 'url' ou 'image' valide",
  });

const isoDateTimeNullableSchema = z
  .string()
  .trim()
  .refine((v) => !isNaN(Date.parse(v)), { message: 'Format de date ISO invalide' })
  .nullable()
  .optional();

const createProductSchema = z.object({
  external_id: z.string().trim().min(1).max(255).nullable().optional(),
  name: z.string().trim().min(1, 'Le nom du produit est requis').max(255),
  slug: z.string().trim().max(255).optional(),
  category_id: z.coerce.number().int().positive().nullable().optional(),
  subcategory_id: z.coerce.number().int().positive().nullable().optional(),
  sub_subcategory_id: z.coerce.number().int().positive().nullable().optional(),
  sub_sub_subcategory_id: z.coerce.number().int().positive().nullable().optional(),
  brand_id: z.coerce.number().int().positive().nullable().optional(),
  brand_name: z.string().trim().max(255).nullable().optional(),
  description: z.string().nullable().optional(),
  price: z.coerce.number().finite().nonnegative('Le prix doit être >= 0'),
  promo_price: z.coerce.number().finite().positive().nullable().optional(),
  promo_price_start_date: isoDateTimeNullableSchema,
  promo_price_end_date: isoDateTimeNullableSchema,
  stock: z.coerce.number().int().min(0).default(0),
  weight: z.coerce.number().finite().nonnegative().nullable().optional(),
  image: mediaUrlSchema.nullable().optional(),
  main_image_alt: z.string().trim().max(255).nullable().optional(),
  video_url: mediaUrlSchema.nullable().optional(),
  images: z.array(galleryImageInputSchema).max(20).optional(),
  features: z.union([z.array(featureItemSchema), z.string().trim()]).nullable().optional(),
  key_points: z.array(z.string().trim().min(1).max(500)).max(30).nullable().optional(),
  variations: z.array(variationItemSchema).max(100).nullable().optional(),
  faq_q1: z.string().trim().max(500).nullable().optional(),
  faq_a1: z.string().trim().max(3000).nullable().optional(),
  faq_q2: z.string().trim().max(500).nullable().optional(),
  faq_a2: z.string().trim().max(3000).nullable().optional(),
  seo_title: z.string().trim().max(255).nullable().optional(),
  seo_description: z.string().trim().max(1000).nullable().optional(),
  seo_keywords: z.string().trim().max(1000).nullable().optional(),
  // Par sécurité, un produit importé est créé en brouillon (false) sauf demande explicite
  is_active: z.boolean().optional().default(false),
  is_popular: z.boolean().optional().default(false),
  is_best_seller: z.boolean().optional().default(false),
  is_new: z.boolean().optional().default(false),
  is_recommended: z.boolean().optional().default(false),
  is_fast_delivery: z.boolean().optional().default(false),
});

const patchProductSchema = z
  .object({
    external_id: z.string().trim().min(1).max(255).nullable().optional(),
    name: z.string().trim().min(1).max(255).optional(),
    slug: z.string().trim().min(1).max(255).optional(),
    category_id: z.coerce.number().int().positive().nullable().optional(),
    subcategory_id: z.coerce.number().int().positive().nullable().optional(),
    sub_subcategory_id: z.coerce.number().int().positive().nullable().optional(),
    sub_sub_subcategory_id: z.coerce.number().int().positive().nullable().optional(),
    brand_id: z.coerce.number().int().positive().nullable().optional(),
    brand_name: z.string().trim().max(255).nullable().optional(),
    description: z.string().nullable().optional(),
    price: z.coerce.number().finite().nonnegative().optional(),
    promo_price: z.coerce.number().finite().positive().nullable().optional(),
    promo_price_start_date: isoDateTimeNullableSchema,
    promo_price_end_date: isoDateTimeNullableSchema,
    stock: z.coerce.number().int().min(0).optional(),
    weight: z.coerce.number().finite().nonnegative().nullable().optional(),
    image: mediaUrlSchema.nullable().optional(),
    main_image_alt: z.string().trim().max(255).nullable().optional(),
    video_url: mediaUrlSchema.nullable().optional(),
    images: z.array(galleryImageInputSchema).max(20).optional(),
    features: z.union([z.array(featureItemSchema), z.string().trim()]).nullable().optional(),
    key_points: z.array(z.string().trim().min(1).max(500)).max(30).nullable().optional(),
    variations: z.array(variationItemSchema).max(100).nullable().optional(),
    faq_q1: z.string().trim().max(500).nullable().optional(),
    faq_a1: z.string().trim().max(3000).nullable().optional(),
    faq_q2: z.string().trim().max(500).nullable().optional(),
    faq_a2: z.string().trim().max(3000).nullable().optional(),
    seo_title: z.string().trim().max(255).nullable().optional(),
    seo_description: z.string().trim().max(1000).nullable().optional(),
    seo_keywords: z.string().trim().max(1000).nullable().optional(),
    is_active: z.boolean().optional(),
    is_popular: z.boolean().optional(),
    is_best_seller: z.boolean().optional(),
    is_new: z.boolean().optional(),
    is_recommended: z.boolean().optional(),
    is_fast_delivery: z.boolean().optional(),
  })
  .strict();

function parseFeaturesInput(raw: any): Array<{ key: string; value: string }> | null {
  if (raw === null || raw === undefined) return null;
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    const lines = trimmed
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    return lines.map((line) => {
      const idx = line.indexOf(':');
      if (idx > 0) {
        return { key: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
      }
      return { key: 'Caractéristique', value: line };
    });
  }
  return null;
}

function formatZodError(err: z.ZodError) {
  return err.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

export function createCatalogIntegrationRouter(deps: CatalogIntegrationDeps = {}) {
  const sql = deps.sql ?? defaultSql;
  const getStorageClient = deps.getStorageClient ?? defaultStorageSupabaseClient;
  const getApiKeyHash = deps.getApiKeyHash ?? (() => process.env.CATALOG_IMPORTER_API_KEY_HASH);
  const invalidateProductCache =
    deps.invalidateProductCache ??
    (async (details: any) => {
      const mod = await import('../lib/cacheInvalidation.js');
      return mod.invalidateProductCache(details);
    });
  const clearCache = deps.clearCache ?? (() => {});

  const router = Router();

  const integrationLimiter = rateLimit({
    windowMs: deps.rateLimitWindowMs ?? 60 * 1000,
    max: deps.rateLimitMax ?? 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Trop de requêtes sur l'API d'importation catalogue. Veuillez patienter." },
  });

  // Forcer l'absence de cache HTTP/CDN sur toutes les routes d'intégration
  router.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
    res.setHeader('CDN-Cache-Control', 'no-store');
    next();
  });

  router.use(integrationLimiter);

  // Authentification dédiée par hash SHA-256 + timingSafeEqual (totalement isolée de /api/admin/*)
  const authenticateCatalogImporter = (req: Request, res: Response, next: NextFunction) => {
    const configuredHashRaw = (getApiKeyHash() || '').trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(configuredHashRaw)) {
      return res.status(503).json({
        error: "L'API d'importation catalogue n'est pas configurée côté serveur.",
      });
    }

    const authHeader = req.headers.authorization;
    const xApiKey = req.headers['x-api-key'];
    let providedKey = '';

    if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
      providedKey = authHeader.slice(7).trim();
    } else if (typeof xApiKey === 'string') {
      providedKey = xApiKey.trim();
    }

    if (!providedKey) {
      return res.status(401).json({ error: "Clé API d'importation manquante" });
    }

    const providedDigest = crypto.createHash('sha256').update(providedKey, 'utf8').digest();
    const expectedDigest = Buffer.from(configuredHashRaw, 'hex');

    if (providedDigest.length !== expectedDigest.length || !crypto.timingSafeEqual(providedDigest, expectedDigest)) {
      return res.status(401).json({ error: "Clé API d'importation invalide" });
    }

    next();
  };

  router.use(authenticateCatalogImporter);

  const imageUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_IMAGE_UPLOAD_BYTES,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      const mime = (file.mimetype || '').toLowerCase().split(';')[0].trim();
      if (mime === 'image/svg+xml') {
        return cb(new Error('Le format SVG n’est pas autorisé pour des raisons de sécurité.'));
      }
      if (!ALLOWED_IMAGE_MIMES.has(mime) && mime !== 'application/octet-stream') {
        return cb(new Error('Format de fichier non autorisé. Seules les images JPEG, PNG, WebP, GIF ou AVIF sont acceptées.'));
      }
      cb(null, true);
    },
  });

  // 1. GET /session : Vérifier l'authentification et retourner les permissions exactes
  router.get('/session', (_req: Request, res: Response) => {
    res.json({
      authenticated: true,
      service: 'zorando-catalog-importer',
      version: 'v1',
      permissions: [
        'taxonomy:read',
        'products:read',
        'products:create',
        'products:update_partial',
        'media:upload',
      ],
      limits: {
        max_products_per_page: MAX_PRODUCTS_PER_PAGE,
        max_upload_bytes: MAX_IMAGE_UPLOAD_BYTES,
        max_image_dimensions: `${MAX_IMAGE_DIMENSION}x${MAX_IMAGE_DIMENSION}`,
        output_format: 'webp',
      },
    });
  });

  // 2. GET /taxonomy : Catégories (4 niveaux) + Marques sans cache
  router.get('/taxonomy', async (_req: Request, res: Response) => {
    try {
      const [categories, subcategories, subSubcategories, subSubSubcategories, brands] = await Promise.all([
        sql`SELECT id, name, slug, image FROM categories ORDER BY id ASC`,
        sql`SELECT id, category_id, name, slug, image FROM subcategories ORDER BY id ASC`,
        sql`SELECT id, subcategory_id, name, slug, image FROM sub_subcategories ORDER BY id ASC`,
        sql`SELECT id, sub_subcategory_id, name, slug, image FROM sub_sub_subcategories ORDER BY id ASC`,
        sql`SELECT id, name, slug, warranty_label, image FROM brands ORDER BY name ASC`,
      ]);

      const tree = categories.map((cat: any) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        image: normalizeImageForOutput('categories', cat.id, 'image', cat.image),
        subcategories: subcategories
          .filter((sub: any) => String(sub.category_id) === String(cat.id))
          .map((sub: any) => ({
            id: sub.id,
            category_id: sub.category_id,
            name: sub.name,
            slug: sub.slug,
            image: normalizeImageForOutput('subcategories', sub.id, 'image', sub.image),
            sub_subcategories: subSubcategories
              .filter((ss: any) => String(ss.subcategory_id) === String(sub.id))
              .map((ss: any) => ({
                id: ss.id,
                subcategory_id: ss.subcategory_id,
                name: ss.name,
                slug: ss.slug,
                image: normalizeImageForOutput('sub_subcategories', ss.id, 'image', ss.image),
                sub_sub_subcategories: subSubSubcategories
                  .filter((sss: any) => String(sss.sub_subcategory_id) === String(ss.id))
                  .map((sss: any) => ({
                    id: sss.id,
                    sub_subcategory_id: sss.sub_subcategory_id,
                    name: sss.name,
                    slug: sss.slug,
                    image: normalizeImageForOutput('sub_sub_subcategories', sss.id, 'image', sss.image),
                  })),
              })),
          })),
      }));

      const formattedBrands = brands.map((b: any) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        warranty_label: b.warranty_label || null,
        image: normalizeImageForOutput('brands', b.id, 'image', b.image),
      }));

      res.json({
        categories: tree,
        brands: formattedBrands,
      });
    } catch (err) {
      console.error('[CatalogIntegration] Failed to fetch taxonomy:', err);
      res.status(500).json({ error: 'Impossible de récupérer les catégories et marques' });
    }
  });

  // 3. GET /products : Lecture paginée limitée à 100 produits par page
  router.get('/products', async (req: Request, res: Response) => {
    try {
      const pageRaw = req.query.page ? Number(req.query.page) : 1;
      const limitRaw = req.query.limit ? Number(req.query.limit) : 20;

      if (!Number.isInteger(pageRaw) || pageRaw < 1) {
        return res.status(400).json({ error: 'Le paramètre page doit être un entier >= 1' });
      }
      if (!Number.isInteger(limitRaw) || limitRaw < 1) {
        return res.status(400).json({ error: 'Le paramètre limit doit être un entier >= 1' });
      }

      const page = pageRaw;
      const limit = Math.min(limitRaw, MAX_PRODUCTS_PER_PAGE);
      const offset = (page - 1) * limit;

      const conditions: any[] = [];

      if (typeof req.query.search === 'string' && req.query.search.trim()) {
        const words = req.query.search.trim().split(/\s+/).filter(Boolean);
        if (words.length > 0) {
          const wordConds = words.map((w) => {
            const term = `%${w}%`;
            return sql`(p.name ILIKE ${term} OR p.description ILIKE ${term} OR p.sku ILIKE ${term} OR p.slug ILIKE ${term} OR p.external_id ILIKE ${term} OR p.id::text = ${w})`;
          });
          conditions.push(sql`(${wordConds.reduce((acc, c) => sql`${acc} AND ${c}`)})`);
        }
      }

      if (typeof req.query.external_id === 'string' && req.query.external_id.trim()) {
        conditions.push(sql`p.external_id = ${req.query.external_id.trim()}`);
      }

      if (typeof req.query.sku === 'string' && req.query.sku.trim()) {
        conditions.push(sql`p.sku = ${req.query.sku.trim()}`);
      }

      if (typeof req.query.slug === 'string' && req.query.slug.trim()) {
        conditions.push(sql`p.slug = ${req.query.slug.trim()}`);
      }

      if (req.query.category_id !== undefined) {
        const catId = Number(req.query.category_id);
        if (!Number.isInteger(catId) || catId < 1) {
          return res.status(400).json({ error: 'category_id invalide' });
        }
        conditions.push(sql`p.category_id = ${catId}`);
      }

      if (req.query.brand_id !== undefined) {
        const brandId = Number(req.query.brand_id);
        if (!Number.isInteger(brandId) || brandId < 1) {
          return res.status(400).json({ error: 'brand_id invalide' });
        }
        conditions.push(sql`p.brand_id = ${brandId}`);
      }

      if (req.query.is_active === 'true' || req.query.is_active === 'false') {
        conditions.push(sql`p.is_active = ${req.query.is_active === 'true'}`);
      }

      const whereClause =
        conditions.length > 0
          ? sql`WHERE ${conditions.reduce((acc, curr, idx) => (idx === 0 ? curr : sql`${acc} AND ${curr}`), sql``)}`
          : sql``;

      const [countRow] = await sql`
        SELECT COUNT(*)::int AS count
        FROM products p
        ${whereClause}
      `;
      const total = Number(countRow?.count || 0);

      const rows = await sql`
        SELECT
          p.id, p.sku, p.external_id, p.category_id, p.subcategory_id, p.sub_subcategory_id, p.sub_sub_subcategory_id,
          p.brand_id, COALESCE(p.brand_name, b.name) AS brand_name,
          p.name, p.slug, p.price, p.promo_price, p.promo_price_start_date, p.promo_price_end_date,
          p.stock, p.is_active, p.is_popular, p.is_best_seller, p.is_new, p.is_recommended, p.is_fast_delivery,
          p.image, p.variations, p.created_at, p.updated_at,
          c.name AS category_name
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        LEFT JOIN brands b ON p.brand_id = b.id
        ${whereClause}
        ORDER BY p.id DESC
        LIMIT ${limit} OFFSET ${offset}
      `;

      const products = rows.map((p: any) => ({
        ...p,
        image: normalizeImageForOutput('products', p.id, 'image', p.image),
        variations: parseJsonField<any[]>(p.variations, []),
      }));

      res.json({
        products,
        total,
        page,
        limit,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      });
    } catch (err: any) {
      if (err?.code === '42703') {
        return res.status(503).json({
          error: 'Migration SQL requise : colonne external_id manquante sur la table products',
        });
      }
      console.error('[CatalogIntegration] Failed to fetch products:', err);
      res.status(500).json({ error: 'Impossible de récupérer les produits' });
    }
  });

  // 4. GET /products/:id : Fiche produit complète
  router.get('/products/:id', async (req: Request, res: Response) => {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'ID produit invalide' });
    }

    try {
      const [product] = await sql`
        SELECT
          p.id, p.sku, p.external_id, p.category_id, p.subcategory_id, p.sub_subcategory_id, p.sub_sub_subcategory_id,
          p.brand_id, COALESCE(p.brand_name, b.name) AS brand_name,
          p.name, p.slug, p.description, p.price, p.promo_price, p.promo_price_start_date, p.promo_price_end_date,
          p.stock, p.weight, p.image, p.main_image_alt, p.video_url,
          p.is_popular, p.is_best_seller, p.is_new, p.is_recommended, p.is_fast_delivery, p.is_active,
          p.features, p.key_points, p.faq_q1, p.faq_a1, p.faq_q2, p.faq_a2, p.variations,
          p.seo_title, p.seo_description, p.seo_keywords, p.created_at, p.updated_at,
          c.name AS category_name, s.name AS subcategory_name,
          ss.name AS sub_subcategory_name, sss.name AS sub_sub_subcategory_name
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        LEFT JOIN subcategories s ON p.subcategory_id = s.id
        LEFT JOIN sub_subcategories ss ON p.sub_subcategory_id = ss.id
        LEFT JOIN sub_sub_subcategories sss ON p.sub_sub_subcategory_id = sss.id
        LEFT JOIN brands b ON p.brand_id = b.id
        WHERE p.id = ${productId}
      `;

      if (!product) {
        return res.status(404).json({ error: 'Produit introuvable' });
      }

      const imagesRows = await sql`
        SELECT id, product_id, is_main, alt_text, image
        FROM product_images
        WHERE product_id = ${product.id}
        ORDER BY id ASC
      `;

      const secondaryImages = imagesRows
        .filter((img: any) => !img.is_main)
        .map((img: any) => ({
          id: img.id,
          url: normalizeImageForOutput('product_images', img.id, 'image', img.image),
          alt_text: img.alt_text || null,
          is_main: false,
        }));

      const mainImgRow = imagesRows.find((img: any) => img.is_main);

      res.json({
        ...product,
        image: normalizeImageForOutput('products', product.id, 'image', product.image),
        main_image_alt: product.main_image_alt || mainImgRow?.alt_text || null,
        images: secondaryImages,
        features: parseJsonField<any[]>(product.features, []),
        key_points: parseJsonField<string[]>(product.key_points, []),
        variations: parseJsonField<any[]>(product.variations, []),
      });
    } catch (err: any) {
      if (err?.code === '42703') {
        return res.status(503).json({
          error: 'Migration SQL requise : colonne external_id manquante sur la table products',
        });
      }
      console.error('[CatalogIntegration] Failed to fetch product detail:', err);
      res.status(500).json({ error: 'Impossible de récupérer la fiche produit' });
    }
  });

  // 5. POST /upload : Validation image réelle <= 4 Mo + Sharp WebP 1200x1200 + Supabase Storage 'images'
  router.post(
    '/upload',
    (req: Request, res: Response, next: NextFunction) => {
      imageUpload.any()(req, res, (err: any) => {
        if (err) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({
              error: "L'image dépasse la taille maximale autorisée de 4 Mo",
            });
          }
          return res.status(400).json({
            error: err.message || "Erreur lors de la réception de l'image",
          });
        }
        next();
      });
    },
    async (req: Request, res: Response) => {
      const files = (req as any).files as Express.Multer.File[] | undefined;
      const file = files?.[0] || (req as any).file;

      if (!file || !file.buffer || file.buffer.length === 0) {
        return res.status(400).json({ error: 'Aucun fichier image reçu' });
      }

      if (file.buffer.length > MAX_IMAGE_UPLOAD_BYTES) {
        return res.status(413).json({
          error: "L'image dépasse la taille maximale autorisée de 4 Mo",
        });
      }

      try {
        // Vérification stricte de la signature binaire réelle via Sharp
        let metadata: sharp.Metadata;
        try {
          metadata = await sharp(file.buffer, { failOn: 'error' }).metadata();
        } catch {
          return res.status(400).json({
            error: 'Fichier invalide : impossible de décoder une image valide',
          });
        }

        const detectedFormat = (metadata.format || '').toLowerCase();
        if (!ALLOWED_IMAGE_FORMATS.has(detectedFormat)) {
          return res.status(400).json({
            error: `Format d'image non pris en charge (${detectedFormat || 'inconnu'}). Formats acceptés : JPEG, PNG, WebP, GIF, AVIF.`,
          });
        }

        const { data: webpBuffer, info } = await sharp(file.buffer, { failOn: 'error' })
          .rotate()
          .resize({
            width: MAX_IMAGE_DIMENSION,
            height: MAX_IMAGE_DIMENSION,
            fit: 'inside',
            withoutEnlargement: true,
          })
          .webp({ quality: 80 })
          .toBuffer({ resolveWithObject: true });

        const supabase = getStorageClient();
        if (!supabase) {
          return res.status(503).json({
            error: "Supabase Storage n'est pas configuré côté serveur",
          });
        }

        const rawCustomName = typeof req.body?.customName === 'string' ? req.body.customName : '';
        const safeCustomName = generateSlug(rawCustomName).slice(0, 80);
        const uniqueToken = crypto.randomBytes(4).toString('hex');
        const storagePath = safeCustomName
          ? `uploads/${safeCustomName}-${uniqueToken}.webp`
          : `uploads/${Date.now()}-${uniqueToken}.webp`;

        const { data, error } = await supabase.storage
          .from('images')
          .upload(storagePath, webpBuffer, {
            contentType: 'image/webp',
            cacheControl: 'public, max-age=31536000, immutable',
            upsert: false,
          });

        if (error || !data) {
          console.error('[CatalogIntegration] Supabase Storage upload failed:', error);
          return res.status(502).json({
            error: "Échec de l'envoi de l'image vers Supabase Storage",
          });
        }

        const { data: pub } = supabase.storage.from('images').getPublicUrl(storagePath);
        if (!pub?.publicUrl) {
          return res.status(502).json({
            error: "Impossible d'obtenir l'URL publique Supabase de l'image",
          });
        }

        res.json({
          url: pub.publicUrl,
          format: 'webp',
          width: info.width,
          height: info.height,
          size: info.size,
        });
      } catch (err) {
        console.error('[CatalogIntegration] Image processing error:', err);
        res.status(500).json({ error: "Erreur lors du traitement de l'image" });
      }
    }
  );

  // 6. POST /products : Création sécurisée (brouillon par défaut, SKU auto, dédoublonnage slug & external_id)
  router.post('/products', async (req: Request, res: Response) => {
    const parsed = createProductSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Données produit invalides',
        details: formatZodError(parsed.error),
      });
    }

    const input = parsed.data;
    const generatedSlug = generateSlug(input.slug || input.name);

    if (!generatedSlug) {
      return res.status(400).json({
        error: 'Impossible de générer un slug valide à partir du nom fourni',
      });
    }

    if (input.promo_price !== undefined && input.promo_price !== null && input.promo_price >= input.price) {
      return res.status(400).json({
        error: 'Le prix promotionnel doit être strictement inférieur au prix normal',
      });
    }

    try {
      // Vérification de doublon sur external_id (idempotence lors des réessais d'importation)
      if (input.external_id) {
        const [existingByExt] = await sql`
          SELECT id, sku, slug, external_id, is_active
          FROM products
          WHERE external_id = ${input.external_id}
          LIMIT 1
        `;
        if (existingByExt) {
          return res.status(409).json({
            error: 'Un produit avec cet external_id existe déjà',
            code: 'DUPLICATE_EXTERNAL_ID',
            existing_product: existingByExt,
          });
        }
      }

      // Vérification de doublon sur le slug
      const [existingBySlug] = await sql`
        SELECT id, sku, slug, external_id, is_active
        FROM products
        WHERE slug = ${generatedSlug}
        LIMIT 1
      `;
      if (existingBySlug) {
        return res.status(409).json({
          error: 'Un produit avec ce slug existe déjà',
          code: 'DUPLICATE_SLUG',
          existing_product: existingBySlug,
        });
      }

      const normalizedFeatures = parseFeaturesInput(input.features);
      const isActive = input.is_active === true; // Jamais publié automatiquement sans demande explicite

      const created = await sql.begin(async (tx: any) => {
        const [inserted] = await tx`
          INSERT INTO products (
            external_id, category_id, subcategory_id, sub_subcategory_id, sub_sub_subcategory_id,
            brand_id, brand_name, name, slug, description,
            price, promo_price, promo_price_start_date, promo_price_end_date,
            stock, image, main_image_alt, video_url,
            is_popular, is_best_seller, is_new, is_recommended, is_fast_delivery,
            weight, is_active, features, key_points,
            faq_q1, faq_a1, faq_q2, faq_a2,
            variations, seo_title, seo_description, seo_keywords
          ) VALUES (
            ${input.external_id ?? null},
            ${input.category_id ?? null},
            ${input.subcategory_id ?? null},
            ${input.sub_subcategory_id ?? null},
            ${input.sub_sub_subcategory_id ?? null},
            ${input.brand_id ?? null},
            ${sanitizeOptionalText(input.brand_name)},
            ${input.name},
            ${generatedSlug},
            ${sanitizeOptionalText(input.description)},
            ${input.price},
            ${input.promo_price ?? null},
            ${input.promo_price_start_date ?? null},
            ${input.promo_price_end_date ?? null},
            ${input.stock},
            ${input.image ?? null},
            ${sanitizeOptionalText(input.main_image_alt)},
            ${input.video_url ?? null},
            ${Boolean(input.is_popular)},
            ${Boolean(input.is_best_seller)},
            ${Boolean(input.is_new)},
            ${Boolean(input.is_recommended)},
            ${Boolean(input.is_fast_delivery)},
            ${input.weight ?? null},
            ${isActive},
            ${normalizedFeatures ? tx.json(normalizedFeatures) : null},
            ${input.key_points ? tx.json(input.key_points) : null},
            ${sanitizeOptionalText(input.faq_q1)},
            ${sanitizeOptionalText(input.faq_a1)},
            ${sanitizeOptionalText(input.faq_q2)},
            ${sanitizeOptionalText(input.faq_a2)},
            ${input.variations ? tx.json(input.variations) : null},
            ${sanitizeOptionalText(input.seo_title)},
            ${sanitizeOptionalText(input.seo_description)},
            ${sanitizeOptionalText(input.seo_keywords)}
          )
          RETURNING id
        `;

        const generatedSku = `PROD-${String(inserted.id).padStart(5, '0')}`;
        await tx`UPDATE products SET sku = ${generatedSku} WHERE id = ${inserted.id}`;

        if (input.image) {
          await tx`
            INSERT INTO product_images (product_id, image, is_main, alt_text)
            VALUES (${inserted.id}, ${input.image}, true, ${sanitizeOptionalText(input.main_image_alt)})
          `;
        }

        if (Array.isArray(input.images) && input.images.length > 0) {
          for (const img of input.images) {
            const imgUrl = (img.url || img.image || '').trim();
            if (!imgUrl) continue;
            await tx`
              INSERT INTO product_images (product_id, image, is_main, alt_text)
              VALUES (${inserted.id}, ${imgUrl}, false, ${sanitizeOptionalText(img.alt_text)})
            `;
          }
        }

        return { id: inserted.id, sku: generatedSku };
      });

      clearCache();
      await invalidateProductCache({
        productId: created.id,
        slug: generatedSlug,
        reason: 'product_update',
      }).catch(() => {});

      res.status(201).json({
        id: created.id,
        sku: created.sku,
        slug: generatedSlug,
        external_id: input.external_id ?? null,
        is_active: isActive,
        message: 'Product created',
      });
    } catch (err: any) {
      if (err?.code === '23505') {
        return res.status(409).json({
          error: 'Conflit de doublon (slug ou external_id déjà existant)',
          code: 'DUPLICATE_PRODUCT',
        });
      }
      if (err?.code === '23503') {
        return res.status(400).json({
          error: 'Référence invalide (catégorie ou marque introuvable)',
        });
      }
      if (err?.code === '42703') {
        return res.status(503).json({
          error: 'Migration SQL requise : colonne external_id manquante sur la table products',
        });
      }
      console.error('[CatalogIntegration] Failed to create product:', err);
      res.status(500).json({ error: 'Impossible de créer le produit' });
    }
  });

  // 7. PATCH /products/:id : Modification strictement partielle sans écrasement des autres champs ou images
  router.patch('/products/:id', async (req: Request, res: Response) => {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'ID produit invalide' });
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'Corps JSON invalide' });
    }

    const parsed = patchProductSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Champs de mise à jour invalides',
        details: formatZodError(parsed.error),
      });
    }

    const body = parsed.data;
    const providedKeys = Object.keys(body).filter((k) => (body as any)[k] !== undefined);
    if (providedKeys.length === 0) {
      return res.status(400).json({ error: 'Aucun champ à modifier n’a été fourni' });
    }

    try {
      const [existing] = await sql`
        SELECT id, sku, external_id, slug, price, promo_price, stock, image, main_image_alt, is_active
        FROM products
        WHERE id = ${productId}
      `;

      if (!existing) {
        return res.status(404).json({ error: 'Produit introuvable' });
      }

      const effectivePrice = body.price !== undefined ? body.price : Number(existing.price);
      const effectivePromo = body.promo_price !== undefined ? body.promo_price : (existing.promo_price !== null ? Number(existing.promo_price) : null);

      if (effectivePromo !== null && effectivePromo >= effectivePrice) {
        return res.status(400).json({
          error: 'Le prix promotionnel doit être strictement inférieur au prix normal',
        });
      }

      let nextSlug: string | undefined;
      if (body.slug !== undefined) {
        nextSlug = generateSlug(body.slug);
        if (!nextSlug) {
          return res.status(400).json({ error: 'Le slug fourni est invalide' });
        }
        const [dupSlug] = await sql`
          SELECT id FROM products WHERE slug = ${nextSlug} AND id <> ${productId} LIMIT 1
        `;
        if (dupSlug) {
          return res.status(409).json({
            error: 'Un autre produit utilise déjà ce slug',
            code: 'DUPLICATE_SLUG',
          });
        }
      }

      if (body.external_id !== undefined && body.external_id !== null) {
        const [dupExt] = await sql`
          SELECT id FROM products WHERE external_id = ${body.external_id} AND id <> ${productId} LIMIT 1
        `;
        if (dupExt) {
          return res.status(409).json({
            error: 'Un autre produit utilise déjà cet external_id',
            code: 'DUPLICATE_EXTERNAL_ID',
          });
        }
      }

      await sql.begin(async (tx: any) => {
        const setParts: any[] = [];

        if (body.external_id !== undefined) setParts.push(tx`external_id = ${body.external_id}`);
        if (body.category_id !== undefined) setParts.push(tx`category_id = ${body.category_id}`);
        if (body.subcategory_id !== undefined) setParts.push(tx`subcategory_id = ${body.subcategory_id}`);
        if (body.sub_subcategory_id !== undefined) setParts.push(tx`sub_subcategory_id = ${body.sub_subcategory_id}`);
        if (body.sub_sub_subcategory_id !== undefined) setParts.push(tx`sub_sub_subcategory_id = ${body.sub_sub_subcategory_id}`);
        if (body.brand_id !== undefined) setParts.push(tx`brand_id = ${body.brand_id}`);
        if (body.brand_name !== undefined) setParts.push(tx`brand_name = ${sanitizeOptionalText(body.brand_name)}`);
        if (body.name !== undefined) setParts.push(tx`name = ${body.name}`);
        if (nextSlug !== undefined) setParts.push(tx`slug = ${nextSlug}`);
        if (body.description !== undefined) setParts.push(tx`description = ${sanitizeOptionalText(body.description)}`);
        if (body.price !== undefined) setParts.push(tx`price = ${body.price}`);
        if (body.promo_price !== undefined) setParts.push(tx`promo_price = ${body.promo_price}`);
        if (body.promo_price_start_date !== undefined) setParts.push(tx`promo_price_start_date = ${body.promo_price_start_date}`);
        if (body.promo_price_end_date !== undefined) setParts.push(tx`promo_price_end_date = ${body.promo_price_end_date}`);
        if (body.stock !== undefined) setParts.push(tx`stock = ${body.stock}`);
        if (body.weight !== undefined) setParts.push(tx`weight = ${body.weight}`);
        if (body.image !== undefined) setParts.push(tx`image = ${body.image}`);
        if (body.main_image_alt !== undefined) setParts.push(tx`main_image_alt = ${sanitizeOptionalText(body.main_image_alt)}`);
        if (body.video_url !== undefined) setParts.push(tx`video_url = ${body.video_url}`);
        if (body.is_popular !== undefined) setParts.push(tx`is_popular = ${body.is_popular}`);
        if (body.is_best_seller !== undefined) setParts.push(tx`is_best_seller = ${body.is_best_seller}`);
        if (body.is_new !== undefined) setParts.push(tx`is_new = ${body.is_new}`);
        if (body.is_recommended !== undefined) setParts.push(tx`is_recommended = ${body.is_recommended}`);
        if (body.is_fast_delivery !== undefined) setParts.push(tx`is_fast_delivery = ${body.is_fast_delivery}`);
        if (body.is_active !== undefined) setParts.push(tx`is_active = ${body.is_active}`);
        if (body.features !== undefined) {
          const parsedFeatures = parseFeaturesInput(body.features);
          setParts.push(tx`features = ${parsedFeatures ? tx.json(parsedFeatures) : null}`);
        }
        if (body.key_points !== undefined) {
          setParts.push(tx`key_points = ${body.key_points ? tx.json(body.key_points) : null}`);
        }
        if (body.variations !== undefined) {
          setParts.push(tx`variations = ${body.variations ? tx.json(body.variations) : null}`);
        }
        if (body.faq_q1 !== undefined) setParts.push(tx`faq_q1 = ${sanitizeOptionalText(body.faq_q1)}`);
        if (body.faq_a1 !== undefined) setParts.push(tx`faq_a1 = ${sanitizeOptionalText(body.faq_a1)}`);
        if (body.faq_q2 !== undefined) setParts.push(tx`faq_q2 = ${sanitizeOptionalText(body.faq_q2)}`);
        if (body.faq_a2 !== undefined) setParts.push(tx`faq_a2 = ${sanitizeOptionalText(body.faq_a2)}`);
        if (body.seo_title !== undefined) setParts.push(tx`seo_title = ${sanitizeOptionalText(body.seo_title)}`);
        if (body.seo_description !== undefined) setParts.push(tx`seo_description = ${sanitizeOptionalText(body.seo_description)}`);
        if (body.seo_keywords !== undefined) setParts.push(tx`seo_keywords = ${sanitizeOptionalText(body.seo_keywords)}`);

        if (setParts.length > 0) {
          setParts.push(tx`updated_at = NOW()`);
          const setClause = setParts.reduce((acc, part, idx) => (idx === 0 ? part : tx`${acc}, ${part}`));
          await tx`UPDATE products SET ${setClause} WHERE id = ${productId}`;
        }

        // Ne toucher à l'image principale dans product_images QUE si image ou main_image_alt est explicitement envoyé
        if (body.image !== undefined || body.main_image_alt !== undefined) {
          const [existingMain] = await tx`
            SELECT id, alt_text FROM product_images WHERE product_id = ${productId} AND is_main = true LIMIT 1
          `;
          const nextAlt = body.main_image_alt !== undefined
            ? sanitizeOptionalText(body.main_image_alt)
            : (existingMain?.alt_text ?? existing.main_image_alt ?? null);

          if (body.image === null) {
            if (existingMain) {
              await tx`DELETE FROM product_images WHERE id = ${existingMain.id}`;
            }
          } else if (body.image !== undefined) {
            if (existingMain) {
              await tx`UPDATE product_images SET image = ${body.image}, alt_text = ${nextAlt} WHERE id = ${existingMain.id}`;
            } else {
              await tx`INSERT INTO product_images (product_id, image, is_main, alt_text) VALUES (${productId}, ${body.image}, true, ${nextAlt})`;
            }
          } else if (body.main_image_alt !== undefined && existingMain) {
            await tx`UPDATE product_images SET alt_text = ${nextAlt} WHERE id = ${existingMain.id}`;
          }
        }

        // Ne toucher aux images secondaires QUE si body.images est explicitement envoyé
        if (body.images !== undefined) {
          await tx`DELETE FROM product_images WHERE product_id = ${productId} AND is_main = false`;
          for (const img of body.images) {
            const imgUrl = (img.url || img.image || '').trim();
            if (!imgUrl) continue;
            await tx`
              INSERT INTO product_images (product_id, image, is_main, alt_text)
              VALUES (${productId}, ${imgUrl}, false, ${sanitizeOptionalText(img.alt_text)})
            `;
          }
        }
      });

      clearCache();
      await invalidateProductCache({
        productId,
        slug: nextSlug || existing.slug,
        reason: body.price !== undefined ? 'price_change' : 'product_update',
      }).catch(() => {});

      const [updated] = await sql`
        SELECT
          id, sku, external_id, category_id, subcategory_id, sub_subcategory_id, sub_sub_subcategory_id,
          brand_id, brand_name, name, slug, description, price, promo_price, promo_price_start_date, promo_price_end_date,
          stock, weight, image, main_image_alt, video_url,
          is_popular, is_best_seller, is_new, is_recommended, is_fast_delivery, is_active,
          features, key_points, faq_q1, faq_a1, faq_q2, faq_a2, variations,
          seo_title, seo_description, seo_keywords, created_at, updated_at
        FROM products
        WHERE id = ${productId}
      `;

      res.json({
        message: 'Product partially updated',
        updated_fields: providedKeys,
        product: {
          ...updated,
          image: normalizeImageForOutput('products', updated.id, 'image', updated.image),
          features: parseJsonField<any[]>(updated.features, []),
          key_points: parseJsonField<string[]>(updated.key_points, []),
          variations: parseJsonField<any[]>(updated.variations, []),
        },
      });
    } catch (err: any) {
      if (err?.code === '23505') {
        return res.status(409).json({
          error: 'Conflit de doublon (slug ou external_id déjà utilisé)',
          code: 'DUPLICATE_PRODUCT',
        });
      }
      if (err?.code === '23503') {
        return res.status(400).json({
          error: 'Référence invalide (catégorie ou marque introuvable)',
        });
      }
      if (err?.code === '42703') {
        return res.status(503).json({
          error: 'Migration SQL requise : colonne external_id manquante sur la table products',
        });
      }
      console.error('[CatalogIntegration] Failed to patch product:', err);
      res.status(500).json({ error: 'Impossible de modifier le produit' });
    }
  });

  return router;
}
