import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
import { createCatalogIntegrationRouter } from '../src/api/catalogIntegration.js';
import { authenticate } from '../src/api/routes.js';

interface SqlFragment {
  __isSqlFragment: true;
  text: string;
  values: any[];
}

function buildSqlFragment(strings: TemplateStringsArray, args: any[]): SqlFragment {
  let text = '';
  const values: any[] = [];
  for (let i = 0; i < strings.length; i++) {
    text += strings[i];
    if (i < args.length) {
      const arg = args[i];
      if (arg && typeof arg === 'object' && arg.__isSqlFragment) {
        const offset = values.length;
        const shiftedText = arg.text.replace(/\$(\d+)/g, (_m: string, n: string) => `$${Number(n) + offset}`);
        text += shiftedText;
        values.push(...arg.values);
      } else {
        values.push(arg);
        text += `$${values.length}`;
      }
    }
  }
  return { __isSqlFragment: true, text, values };
}

class InMemoryCatalogDb {
  categories = [
    { id: 1, name: 'Électroménager', slug: 'electromenager', image: 'https://cdn.example.com/cat1.webp' },
  ];
  subcategories = [
    { id: 10, category_id: 1, name: 'Cuisine', slug: 'cuisine', image: null },
  ];
  sub_subcategories = [
    { id: 100, subcategory_id: 10, name: 'Friteuses sans huile', slug: 'friteuses-sans-huile', image: null },
  ];
  sub_sub_subcategories: any[] = [];
  brands = [
    { id: 5, name: 'Ninja', slug: 'cuisine-ninja-algerie', warranty_label: 'Garantie 12 mois', image: null },
  ];
  products: any[] = [
    {
      id: 1,
      sku: 'PROD-00001',
      external_id: 'SUP-EXISTING-1',
      category_id: 1,
      subcategory_id: 10,
      sub_subcategory_id: 100,
      sub_sub_subcategory_id: null,
      brand_id: 5,
      brand_name: 'Ninja',
      name: 'Produit Existant',
      slug: 'produit-existant',
      description: 'Description existante',
      price: '15000.00',
      promo_price: null,
      promo_price_start_date: null,
      promo_price_end_date: null,
      stock: 10,
      weight: null,
      image: 'https://cdn.example.com/existing.webp',
      main_image_alt: 'Alt existant',
      video_url: null,
      is_popular: false,
      is_best_seller: false,
      is_new: false,
      is_recommended: false,
      is_fast_delivery: false,
      is_active: true,
      features: JSON.stringify([{ key: 'Puissance', value: '1800W' }]),
      key_points: JSON.stringify(['Point existant']),
      faq_q1: null,
      faq_a1: null,
      faq_q2: null,
      faq_a2: null,
      variations: JSON.stringify([]),
      seo_title: 'Produit Existant | ZORANDO',
      seo_description: 'Meta existante',
      seo_keywords: 'ninja',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ];
  product_images: any[] = [
    { id: 1, product_id: 1, image: 'https://cdn.example.com/existing.webp', is_main: true, alt_text: 'Alt existant' },
    { id: 2, product_id: 1, image: 'https://cdn.example.com/existing-2.webp', is_main: false, alt_text: 'Vue 2' },
  ];
  nextProductId = 2;
  nextImageId = 3;

  private clone<T>(v: T): T {
    return JSON.parse(JSON.stringify(v));
  }

  createSqlTag(stateOverride?: InMemoryCatalogDb): any {
    const db = stateOverride ?? this;

    const sqlFn: any = (strings: TemplateStringsArray, ...args: any[]) => {
      const frag = buildSqlFragment(strings, args);
      const isTopLevelQuery = /^\s*(SELECT|INSERT|UPDATE|DELETE)\b/i.test(frag.text);
      if (!isTopLevelQuery) {
        return frag;
      }
      return db.execute(frag.text, frag.values);
    };

    sqlFn.json = (val: any) => JSON.stringify(val);

    sqlFn.begin = async (cb: (tx: any) => Promise<any>) => {
      const snapshot = {
        products: db.clone(db.products),
        product_images: db.clone(db.product_images),
        nextProductId: db.nextProductId,
        nextImageId: db.nextImageId,
      };
      try {
        return await cb(sqlFn);
      } catch (err) {
        db.products = snapshot.products;
        db.product_images = snapshot.product_images;
        db.nextProductId = snapshot.nextProductId;
        db.nextImageId = snapshot.nextImageId;
        throw err;
      }
    };

    return sqlFn;
  }

  private async execute(rawSql: string, values: any[]): Promise<any[]> {
    const sqlText = rawSql.replace(/\s+/g, ' ').trim();

    // Taxonomy queries
    if (sqlText.startsWith('SELECT id, name, slug, image FROM categories')) {
      return this.clone(this.categories);
    }
    if (sqlText.startsWith('SELECT id, category_id, name, slug, image FROM subcategories')) {
      return this.clone(this.subcategories);
    }
    if (sqlText.startsWith('SELECT id, subcategory_id, name, slug, image FROM sub_subcategories')) {
      return this.clone(this.sub_subcategories);
    }
    if (sqlText.startsWith('SELECT id, sub_subcategory_id, name, slug, image FROM sub_sub_subcategories')) {
      return this.clone(this.sub_sub_subcategories);
    }
    if (sqlText.startsWith('SELECT id, name, slug, warranty_label, image FROM brands')) {
      return this.clone(this.brands);
    }

    // Duplicate checks
    if (sqlText.startsWith('SELECT id, sku, slug, external_id, is_active FROM products WHERE external_id = $1')) {
      const found = this.products.find((p) => p.external_id === values[0]);
      return found ? [this.clone({ id: found.id, sku: found.sku, slug: found.slug, external_id: found.external_id, is_active: found.is_active })] : [];
    }
    if (sqlText.startsWith('SELECT id, sku, slug, external_id, is_active FROM products WHERE slug = $1')) {
      const found = this.products.find((p) => p.slug === values[0]);
      return found ? [this.clone({ id: found.id, sku: found.sku, slug: found.slug, external_id: found.external_id, is_active: found.is_active })] : [];
    }
    if (sqlText.startsWith('SELECT id FROM products WHERE slug = $1 AND id <> $2')) {
      const found = this.products.find((p) => p.slug === values[0] && p.id !== values[1]);
      return found ? [{ id: found.id }] : [];
    }
    if (sqlText.startsWith('SELECT id FROM products WHERE external_id = $1 AND id <> $2')) {
      const found = this.products.find((p) => p.external_id === values[0] && p.id !== values[1]);
      return found ? [{ id: found.id }] : [];
    }

    // Product count & paginated list
    if (sqlText.startsWith('SELECT COUNT(*)::int AS count FROM products p')) {
      const filtered = this.filterProducts(sqlText, values);
      return [{ count: filtered.length }];
    }
    if (sqlText.includes('FROM products p LEFT JOIN categories c ON p.category_id = c.id') && sqlText.includes('ORDER BY p.id DESC LIMIT')) {
      const filtered = this.filterProducts(sqlText, values);
      const limit = Number(values[values.length - 2]);
      const offset = Number(values[values.length - 1]);
      const sorted = [...filtered].sort((a, b) => b.id - a.id).slice(offset, offset + limit);
      return sorted.map((p) => {
        const cat = this.categories.find((c) => c.id === p.category_id);
        const brand = this.brands.find((b) => b.id === p.brand_id);
        return this.clone({
          ...p,
          brand_name: p.brand_name || brand?.name || null,
          category_name: cat?.name || null,
        });
      });
    }

    // Product detail
    if (sqlText.includes('FROM products p LEFT JOIN categories c') && sqlText.includes('WHERE p.id =')) {
      const id = Number(values[0]);
      const p = this.products.find((row) => row.id === id);
      if (!p) return [];
      const cat = this.categories.find((c) => c.id === p.category_id);
      const sub = this.subcategories.find((s) => s.id === p.subcategory_id);
      const ss = this.sub_subcategories.find((s) => s.id === p.sub_subcategory_id);
      const brand = this.brands.find((b) => b.id === p.brand_id);
      return [
        this.clone({
          ...p,
          brand_name: p.brand_name || brand?.name || null,
          category_name: cat?.name || null,
          subcategory_name: sub?.name || null,
          sub_subcategory_name: ss?.name || null,
          sub_sub_subcategory_name: null,
        }),
      ];
    }

    if (sqlText.startsWith('SELECT id, product_id, is_main, alt_text, image FROM product_images WHERE product_id =')) {
      const pid = Number(values[0]);
      return this.clone(this.product_images.filter((img) => img.product_id === pid).sort((a, b) => a.id - b.id));
    }

    if (sqlText.startsWith('SELECT id, sku, external_id, slug, price, promo_price, stock, image, main_image_alt, is_active FROM products WHERE id =')) {
      const id = Number(values[0]);
      const p = this.products.find((row) => row.id === id);
      return p ? [this.clone(p)] : [];
    }

    if (sqlText.startsWith('SELECT id, sku, external_id, category_id,')) {
      const id = Number(values[values.length - 1]);
      const p = this.products.find((row) => row.id === id);
      return p ? [this.clone(p)] : [];
    }

    // INSERT product
    if (sqlText.startsWith('INSERT INTO products (')) {
      const [
        external_id,
        category_id,
        subcategory_id,
        sub_subcategory_id,
        sub_sub_subcategory_id,
        brand_id,
        brand_name,
        name,
        slug,
        description,
        price,
        promo_price,
        promo_price_start_date,
        promo_price_end_date,
        stock,
        image,
        main_image_alt,
        video_url,
        is_popular,
        is_best_seller,
        is_new,
        is_recommended,
        is_fast_delivery,
        weight,
        is_active,
        features,
        key_points,
        faq_q1,
        faq_a1,
        faq_q2,
        faq_a2,
        variations,
        seo_title,
        seo_description,
        seo_keywords,
      ] = values;

      if (category_id && !this.categories.some((c) => c.id === category_id)) {
        const err: any = new Error('foreign key violation');
        err.code = '23503';
        throw err;
      }
      if (this.products.some((p) => p.slug === slug)) {
        const err: any = new Error('duplicate slug');
        err.code = '23505';
        throw err;
      }
      if (external_id && this.products.some((p) => p.external_id === external_id)) {
        const err: any = new Error('duplicate external_id');
        err.code = '23505';
        throw err;
      }

      const id = this.nextProductId++;
      this.products.push({
        id,
        sku: null,
        external_id,
        category_id,
        subcategory_id,
        sub_subcategory_id,
        sub_sub_subcategory_id,
        brand_id,
        brand_name,
        name,
        slug,
        description,
        price: Number(price).toFixed(2),
        promo_price: promo_price !== null ? Number(promo_price).toFixed(2) : null,
        promo_price_start_date,
        promo_price_end_date,
        stock,
        weight,
        image,
        main_image_alt,
        video_url,
        is_popular,
        is_best_seller,
        is_new,
        is_recommended,
        is_fast_delivery,
        is_active,
        features,
        key_points,
        faq_q1,
        faq_a1,
        faq_q2,
        faq_a2,
        variations,
        seo_title,
        seo_description,
        seo_keywords,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return [{ id }];
    }

    if (sqlText.startsWith('UPDATE products SET sku =')) {
      const [sku, id] = values;
      const p = this.products.find((row) => row.id === id);
      if (p) p.sku = sku;
      return [];
    }

    if (sqlText.startsWith('INSERT INTO product_images')) {
      const isMainLiteral = sqlText.includes(', true,');
      const [product_id, image, alt_text] = values;
      const id = this.nextImageId++;
      this.product_images.push({ id, product_id, image, is_main: isMainLiteral, alt_text });
      return [{ id }];
    }

    if (sqlText.startsWith('SELECT id, alt_text FROM product_images WHERE product_id =')) {
      const pid = Number(values[0]);
      const found = this.product_images.find((img) => img.product_id === pid && img.is_main === true);
      return found ? [this.clone(found)] : [];
    }

    if (sqlText.startsWith('UPDATE product_images SET image =')) {
      const [image, alt_text, id] = values;
      const row = this.product_images.find((r) => r.id === id);
      if (row) {
        row.image = image;
        row.alt_text = alt_text;
      }
      return [];
    }

    if (sqlText.startsWith('UPDATE product_images SET alt_text =')) {
      const [alt_text, id] = values;
      const row = this.product_images.find((r) => r.id === id);
      if (row) row.alt_text = alt_text;
      return [];
    }

    if (sqlText.startsWith('DELETE FROM product_images WHERE product_id =') && sqlText.includes('is_main = false')) {
      const pid = Number(values[0]);
      this.product_images = this.product_images.filter((r) => !(r.product_id === pid && r.is_main === false));
      return [];
    }

    if (sqlText.startsWith('DELETE FROM product_images WHERE id =')) {
      const id = Number(values[0]);
      this.product_images = this.product_images.filter((r) => r.id !== id);
      return [];
    }

    if (sqlText.startsWith('UPDATE products SET ')) {
      const id = Number(values[values.length - 1]);
      const p = this.products.find((row) => row.id === id);
      if (!p) return [];
      const setSection = sqlText.slice('UPDATE products SET '.length, sqlText.lastIndexOf(' WHERE id ='));
      const assignments = setSection.split(',').map((s) => s.trim());
      for (const assign of assignments) {
        const [col, rhs] = assign.split('=').map((s) => s.trim());
        if (rhs === 'NOW()') {
          p[col] = new Date().toISOString();
          continue;
        }
        const match = rhs.match(/^\$(\d+)$/);
        if (match) {
          const valIdx = Number(match[1]) - 1;
          const v = values[valIdx];
          if (col === 'price' && v !== null && v !== undefined) {
            p[col] = Number(v).toFixed(2);
          } else if (col === 'promo_price' && v !== null && v !== undefined) {
            p[col] = Number(v).toFixed(2);
          } else {
            p[col] = v;
          }
        }
      }
      return [];
    }

    throw new Error(`Unhandled SQL in test harness: ${sqlText}`);
  }

  private filterProducts(sqlText: string, values: any[]): any[] {
    let list = [...this.products];
    const matchIsActive = sqlText.match(/p\.is_active = \$(\d+)/);
    if (matchIsActive) {
      const flag = values[Number(matchIsActive[1]) - 1];
      list = list.filter((p) => Boolean(p.is_active) === Boolean(flag));
    }
    const matchExt = sqlText.match(/p\.external_id = \$(\d+)/);
    if (matchExt) {
      const ext = values[Number(matchExt[1]) - 1];
      list = list.filter((p) => p.external_id === ext);
    }
    const matchSlug = sqlText.match(/p\.slug = \$(\d+)/);
    if (matchSlug) {
      const slug = values[Number(matchSlug[1]) - 1];
      list = list.filter((p) => p.slug === slug);
    }
    const matchSku = sqlText.match(/p\.sku = \$(\d+)/);
    if (matchSku) {
      const sku = values[Number(matchSku[1]) - 1];
      list = list.filter((p) => p.sku === sku);
    }
    return list;
  }
}

async function runTests() {
  const testApiKey = 'zor_imp_test_secret_key_example_999';
  const testApiKeyHash = crypto.createHash('sha256').update(testApiKey, 'utf8').digest('hex');

  const db = new InMemoryCatalogDb();
  const uploadedFiles = new Map<string, { buffer: Buffer; contentType: string }>();

  const mockSupabase = {
    storage: {
      from(bucket: string) {
        assert.equal(bucket, 'images');
        return {
          async upload(path: string, buffer: Buffer, opts: { contentType: string }) {
            uploadedFiles.set(path, { buffer, contentType: opts.contentType });
            return { data: { path }, error: null };
          },
          getPublicUrl(path: string) {
            return {
              data: {
                publicUrl: `https://mock-project.supabase.co/storage/v1/object/public/${bucket}/${path}`,
              },
            };
          },
        };
      },
    },
  } as any;

  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Mount real admin auth gate to prove import key cannot access admin endpoints
  app.get('/api/admin/products', authenticate, (_req, res) => {
    res.json({ ok: true });
  });
  app.get('/api/admin/orders', authenticate, (_req, res) => {
    res.json({ ok: true });
  });

  app.use(
    '/api/integrations/catalog/v1',
    createCatalogIntegrationRouter({
      sql: db.createSqlTag(),
      getStorageClient: () => mockSupabase,
      getApiKeyHash: () => testApiKeyHash,
      invalidateProductCache: async () => ({ success: true }),
      clearCache: () => {},
      rateLimitMax: 50,
    })
  );

  // Separate server instance with tight rate limit to verify 429 protection
  const rateLimitApp = express();
  rateLimitApp.use(
    '/api/integrations/catalog/v1',
    createCatalogIntegrationRouter({
      sql: db.createSqlTag(),
      getStorageClient: () => mockSupabase,
      getApiKeyHash: () => testApiKeyHash,
      rateLimitMax: 2,
      rateLimitWindowMs: 60_000,
    })
  );

  const server = http.createServer(app);
  const rlServer = http.createServer(rateLimitApp);

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  await new Promise<void>((resolve) => rlServer.listen(0, '127.0.0.1', resolve));

  const port = (server.address() as any).port;
  const rlPort = (rlServer.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const rlBaseUrl = `http://127.0.0.1:${rlPort}`;

  try {
    // 1. Missing / invalid auth
    const noAuthRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/session`);
    assert.equal(noAuthRes.status, 401);

    const badAuthRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/session`, {
      headers: { Authorization: 'Bearer wrong-key' },
    });
    assert.equal(badAuthRes.status, 401);

    // Admin JWT must NOT be accepted on integration API
    const fakeAdminJwt = jwt.sign({ id: 1, username: 'admin@admin.com' }, process.env.JWT_SECRET || 'zorando-secret-key-123');
    const jwtOnIntegrationRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/session`, {
      headers: { Authorization: `Bearer ${fakeAdminJwt}` },
    });
    assert.equal(jwtOnIntegrationRes.status, 401);

    // 2. Valid auth via Bearer and X-API-Key
    const sessionRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/session`, {
      headers: { Authorization: `Bearer ${testApiKey}` },
    });
    assert.equal(sessionRes.status, 200);
    const sessionBody = await sessionRes.json();
    assert.equal(sessionBody.authenticated, true);
    assert.ok(sessionBody.permissions.includes('products:create'));
    assert.ok(!JSON.stringify(sessionBody).includes(testApiKey));
    assert.ok(!JSON.stringify(sessionBody).includes(testApiKeyHash));

    const xKeyRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/session`, {
      headers: { 'X-API-Key': testApiKey },
    });
    assert.equal(xKeyRes.status, 200);

    // 3. Import key MUST be rejected on /api/admin/*
    const adminProductsRes = await fetch(`${baseUrl}/api/admin/products`, {
      headers: { Authorization: `Bearer ${testApiKey}` },
    });
    assert.equal(adminProductsRes.status, 401);

    const adminOrdersRes = await fetch(`${baseUrl}/api/admin/orders`, {
      headers: { Authorization: `Bearer ${testApiKey}` },
    });
    assert.equal(adminOrdersRes.status, 401);

    // 4. Taxonomy read
    const taxRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/taxonomy`, {
      headers: { 'X-API-Key': testApiKey },
    });
    assert.equal(taxRes.status, 200);
    const taxBody = await taxRes.json();
    assert.equal(taxBody.categories.length, 1);
    assert.equal(taxBody.categories[0].subcategories[0].sub_subcategories[0].id, 100);
    assert.equal(taxBody.brands[0].name, 'Ninja');

    // 5. Catalog pagination capped at 100
    const listRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/products?page=1&limit=500`, {
      headers: { 'X-API-Key': testApiKey },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.limit, 100);
    assert.equal(listBody.total, 1);

    // 6. Image upload: reject non-image, reject > 4MB, accept valid PNG -> WebP <= 1200x1200
    const badForm = new FormData();
    badForm.append('image', new Blob([Buffer.from('not-an-image')], { type: 'image/png' }), 'fake.png');
    const badUploadRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/upload`, {
      method: 'POST',
      headers: { 'X-API-Key': testApiKey },
      body: badForm,
    });
    assert.equal(badUploadRes.status, 400);

    const oversizedForm = new FormData();
    oversizedForm.append('image', new Blob([Buffer.alloc(4 * 1024 * 1024 + 512, 0xaa)], { type: 'image/png' }), 'big.png');
    const oversizedRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/upload`, {
      method: 'POST',
      headers: { 'X-API-Key': testApiKey },
      body: oversizedForm,
    });
    assert.equal(oversizedRes.status, 413);

    const largePngBuffer = await sharp({
      create: { width: 1800, height: 900, channels: 3, background: { r: 255, g: 107, b: 0 } },
    })
      .png()
      .toBuffer();

    const validForm = new FormData();
    validForm.append('customName', 'Air Fryer Test');
    validForm.append('image', new Blob([largePngBuffer], { type: 'image/png' }), 'photo.png');
    const uploadRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/upload`, {
      method: 'POST',
      headers: { 'X-API-Key': testApiKey },
      body: validForm,
    });
    assert.equal(uploadRes.status, 200);
    const uploadBody = await uploadRes.json();
    assert.equal(uploadBody.format, 'webp');
    assert.equal(uploadBody.width, 1200);
    assert.equal(uploadBody.height, 600);
    assert.ok(uploadBody.url.startsWith('https://mock-project.supabase.co/storage/v1/object/public/images/uploads/air-fryer-test-'));

    // 7. Create draft product (omit is_active -> defaults to false, AND test explicit is_active: false)
    const createRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/products`, {
      method: 'POST',
      headers: {
        'X-API-Key': testApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        external_id: 'SUP-ITEM-9001',
        name: 'Friteuse Ninja Exemple 9L',
        category_id: 1,
        subcategory_id: 10,
        sub_subcategory_id: 100,
        brand_id: 5,
        price: 25000,
        promo_price: 21500,
        stock: 12,
        image: uploadBody.url,
        main_image_alt: 'Friteuse Ninja Exemple 9L',
        images: [{ url: uploadBody.url, alt_text: 'Vue de côté' }],
        description: '<p>Description complète préservée</p>',
        features: [{ key: 'Capacité', value: '9 L' }],
        key_points: ['Double bac', '2400W'],
        variations: [{ id: 'v1', attribute: 'Couleur', value: 'Noir', price: '', stock: 12, image: '' }],
        seo_title: 'Friteuse Ninja Exemple 9L | ZORANDO',
        seo_description: 'Meta SEO préservée',
        is_active: false,
      }),
    });
    assert.equal(createRes.status, 201);
    const createBody = await createRes.json();
    assert.equal(createBody.id, 2);
    assert.equal(createBody.sku, 'PROD-00002');
    assert.equal(createBody.is_active, false);
    assert.equal(createBody.external_id, 'SUP-ITEM-9001');

    // Also confirm omitting is_active defaults to false (never auto-published)
    const createDefaultDraftRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/products`, {
      method: 'POST',
      headers: {
        'X-API-Key': testApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        external_id: 'SUP-ITEM-9002',
        name: 'Brouillon Sans Flag',
        category_id: 1,
        price: 9900,
      }),
    });
    assert.equal(createDefaultDraftRes.status, 201);
    const createDefaultDraftBody = await createDefaultDraftRes.json();
    assert.equal(createDefaultDraftBody.is_active, false);

    // 8. Fetch immediately via GET /products/:id
    const detailRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/products/${createBody.id}`, {
      headers: { 'X-API-Key': testApiKey },
    });
    assert.equal(detailRes.status, 200);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.sku, 'PROD-00002');
    assert.equal(detailBody.image, uploadBody.url);
    assert.equal(detailBody.images.length, 1);
    assert.equal(detailBody.features[0].key, 'Capacité');
    assert.deepEqual(detailBody.key_points, ['Double bac', '2400W']);

    // 9. Duplicate external_id and duplicate slug -> 409 Conflict
    const dupExtRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/products`, {
      method: 'POST',
      headers: {
        'X-API-Key': testApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        external_id: 'SUP-ITEM-9001',
        name: 'Autre Nom Completement Different',
        price: 12000,
      }),
    });
    assert.equal(dupExtRes.status, 409);
    const dupExtBody = await dupExtRes.json();
    assert.equal(dupExtBody.code, 'DUPLICATE_EXTERNAL_ID');

    const dupSlugRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/products`, {
      method: 'POST',
      headers: {
        'X-API-Key': testApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        external_id: 'SUP-ITEM-NEW',
        name: 'Friteuse Ninja Exemple 9L',
        price: 25000,
      }),
    });
    assert.equal(dupSlugRes.status, 409);
    const dupSlugBody = await dupSlugRes.json();
    assert.equal(dupSlugBody.code, 'DUPLICATE_SLUG');

    // Invalid promo_price >= price -> 400
    const badPromoRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/products`, {
      method: 'POST',
      headers: {
        'X-API-Key': testApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Produit Promo Invalide',
        price: 5000,
        promo_price: 6000,
      }),
    });
    assert.equal(badPromoRes.status, 400);

    // 10. Partial PATCH without wiping description, SEO, features, variations, or images
    const patchRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/products/${createBody.id}`, {
      method: 'PATCH',
      headers: {
        'X-API-Key': testApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        stock: 7,
        promo_price: 19900,
      }),
    });
    assert.equal(patchRes.status, 200);
    const patchBody = await patchRes.json();
    assert.deepEqual(patchBody.updated_fields.sort(), ['promo_price', 'stock']);
    assert.equal(patchBody.product.stock, 7);
    assert.equal(patchBody.product.promo_price, '19900.00');
    // Verify unrelated fields & images remain untouched
    assert.equal(patchBody.product.description, '<p>Description complète préservée</p>');
    assert.equal(patchBody.product.seo_title, 'Friteuse Ninja Exemple 9L | ZORANDO');
    assert.equal(patchBody.product.image, uploadBody.url);
    assert.equal(patchBody.product.is_active, false);
    assert.equal(patchBody.product.features[0].value, '9 L');

    const afterPatchDetailRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/products/${createBody.id}`, {
      headers: { 'X-API-Key': testApiKey },
    });
    const afterPatchDetail = await afterPatchDetailRes.json();
    assert.equal(afterPatchDetail.images.length, 1);

    // PATCH on non-existent ID -> 404
    const patch404Res = await fetch(`${baseUrl}/api/integrations/catalog/v1/products/99999`, {
      method: 'PATCH',
      headers: {
        'X-API-Key': testApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ stock: 5 }),
    });
    assert.equal(patch404Res.status, 404);

    // PATCH unknown field -> 400 strict validation
    const patchUnknownFieldRes = await fetch(`${baseUrl}/api/integrations/catalog/v1/products/${createBody.id}`, {
      method: 'PATCH',
      headers: {
        'X-API-Key': testApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ unknown_field: 123 }),
    });
    assert.equal(patchUnknownFieldRes.status, 400);

    // 11. Dedicated rate limiter test (max 2 requests -> 3rd returns 429)
    const rl1 = await fetch(`${rlBaseUrl}/api/integrations/catalog/v1/session`, { headers: { 'X-API-Key': testApiKey } });
    const rl2 = await fetch(`${rlBaseUrl}/api/integrations/catalog/v1/session`, { headers: { 'X-API-Key': testApiKey } });
    const rl3 = await fetch(`${rlBaseUrl}/api/integrations/catalog/v1/session`, { headers: { 'X-API-Key': testApiKey } });
    assert.equal(rl1.status, 200);
    assert.equal(rl2.status, 200);
    assert.equal(rl3.status, 429);

    console.log('ALL CATALOG INTEGRATION API TESTS PASSED (11/11 scenarios)');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await new Promise<void>((resolve) => rlServer.close(() => resolve()));
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
