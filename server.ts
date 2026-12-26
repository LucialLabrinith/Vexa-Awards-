import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';

type TransactionStatus =
  | 'Initiated'
  | 'Pending'
  | 'Successful'
  | 'Failed'
  | 'Cancelled'
  | 'Refund pending'
  | 'Refunded';

type PaymentProductCategory =
  | 'christmas-decoration'
  | 'decoration-collection'
  | 'letter-stationery'
  | 'digital-feature';

interface PaymentProduct {
  id: string;
  name: string;
  category: PaymentProductCategory;
  description: string;
  prices: Record<string, number>; // minor units? No, major units validated strictly on server
  reusable: boolean;
  active: boolean;
  itemIds: string[]; // unlocked decoration/stationery IDs
  note?: string;
}

interface PaymentTransaction {
  id: string;
  idempotencyKey: string;
  userId: string;
  userDisplayName: string;
  productId: string;
  productName: string;
  productCategory: PaymentProductCategory;
  itemIds: string[];
  amount: number;
  currency: string;
  marketCode: string;
  paymentMethod: string;
  provider: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  providerMode: 'live' | 'test' | 'unconfigured';
  status: TransactionStatus;
  refundStatus: 'None' | 'Refund pending' | 'Refunded';
  refundReason?: string;
  tamperWarning?: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: Array<{ status: TransactionStatus; note: string; at: string }>;
}

interface PaymentWebhookLog {
  id: string;
  eventId: string;
  eventType: string;
  transactionId: string | null;
  verified: boolean;
  duplicate: boolean;
  summary: string;
  receivedAt: string;
}

interface PaymentConfigState {
  provider: string;
  providerDisplayName: string;
  supportedMarkets: Array<{
    code: string;
    label: string;
    currency: string;
    methods: string[];
    enabled: boolean;
    note: string;
  }>;
  letterRevealDate: string;
  updatedAt: string;
}

interface PaymentStore {
  config: PaymentConfigState;
  products: PaymentProduct[];
  transactions: PaymentTransaction[];
  webhookLogs: PaymentWebhookLog[];
  processedEventIds: string[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'vexa_payments.json');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PORT = Number(process.env.PORT) || 3000;
const IS_DEV_EXPLICIT =
  process.env.NODE_ENV === 'development' || process.env.DISABLE_HMR === 'true';
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  (!IS_DEV_EXPLICIT && fs.existsSync(path.join(DIST_DIR, 'index.html')));

const RAZORPAY_KEY_ID = (process.env.RAZORPAY_KEY_ID || '').trim();
const RAZORPAY_KEY_SECRET = (process.env.RAZORPAY_KEY_SECRET || '').trim();
const RAZORPAY_WEBHOOK_SECRET = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
const ADMIN_API_TOKEN = (process.env.ADMIN_API_TOKEN || '').trim();
const CONFIGURED_PROVIDER = (process.env.PAYMENT_PROVIDER || 'razorpay').trim().toLowerCase();

const IS_RAZORPAY_READY = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
const IS_RAZORPAY_TEST_MODE = RAZORPAY_KEY_ID.startsWith('rzp_test_');
const IS_WEBHOOK_READY = Boolean(RAZORPAY_WEBHOOK_SECRET);

const DEFAULT_PRODUCTS: PaymentProduct[] = [
  {
    id: 'bundle-crystal',
    name: 'Crystal Collection Bundle',
    category: 'decoration-collection',
    description: 'Includes Crystal Star, Glass Orb, and Diamond Drop reusable tree ornaments.',
    prices: { INR: 649, USD: 8, EUR: 7.5, THB: 279, PHP: 459, SGD: 10.9 },
    reusable: true,
    active: true,
    itemIds: ['prem-crys-star', 'prem-crys-orb', 'prem-crys-dia'],
    note: 'Cosmetic only — zero voting advantage.',
  },
  {
    id: 'bundle-royal-purple',
    name: 'Royal Purple Collection Bundle',
    category: 'decoration-collection',
    description: 'Includes Amethyst Gem, Lavender Glass, and Orchid Ribbon reusable ornaments.',
    prices: { INR: 649, USD: 8, EUR: 7.5, THB: 279, PHP: 459, SGD: 10.9 },
    reusable: true,
    active: true,
    itemIds: ['prem-pur-gem', 'prem-pur-orb', 'prem-pur-rib'],
    note: 'Cosmetic only — zero voting advantage.',
  },
  {
    id: 'bundle-velvet',
    name: 'Velvet Collection Bundle',
    category: 'decoration-collection',
    description: 'Includes Velvet Bauble, Gala Gift Box, and Heirloom Bell reusable ornaments.',
    prices: { INR: 749, USD: 9, EUR: 8.5, THB: 319, PHP: 519, SGD: 12.2 },
    reusable: true,
    active: true,
    itemIds: ['prem-vel-orb', 'prem-vel-gift', 'prem-vel-bell'],
    note: 'Cosmetic only — zero voting advantage.',
  },
  {
    id: 'bundle-winter-fantasy',
    name: 'Winter Fantasy Collection Bundle',
    category: 'decoration-collection',
    description: 'Includes Holo Snowflake, Aurora Orb, and Solstice Crown reusable ornaments.',
    prices: { INR: 849, USD: 10, EUR: 9.5, THB: 349, PHP: 579, SGD: 13.5 },
    reusable: true,
    active: true,
    itemIds: ['prem-wf-snow', 'prem-wf-orb', 'prem-wf-star'],
    note: 'Cosmetic only — zero voting advantage.',
  },
  {
    id: 'prem-crys-star',
    name: 'Crystal Star Ornament',
    category: 'christmas-decoration',
    description: 'Soft prism glow ornament reusable across any artist tree.',
    prices: { INR: 199, USD: 2.5, EUR: 2.3, THB: 89, PHP: 149, SGD: 3.4 },
    reusable: true,
    active: true,
    itemIds: ['prem-crys-star'],
  },
  {
    id: 'prem-crys-orb',
    name: 'Glass Orb Ornament',
    category: 'christmas-decoration',
    description: 'Refractive glass sheen ornament reusable across any artist tree.',
    prices: { INR: 169, USD: 2, EUR: 1.9, THB: 75, PHP: 119, SGD: 2.8 },
    reusable: true,
    active: true,
    itemIds: ['prem-crys-orb'],
  },
  {
    id: 'prem-crys-dia',
    name: 'Diamond Drop Ornament',
    category: 'christmas-decoration',
    description: 'Sparkle pulse drop ornament reusable across any artist tree.',
    prices: { INR: 249, USD: 3, EUR: 2.8, THB: 109, PHP: 179, SGD: 4.1 },
    reusable: true,
    active: true,
    itemIds: ['prem-crys-dia'],
  },
  {
    id: 'prem-pur-gem',
    name: 'Amethyst Gem Ornament',
    category: 'christmas-decoration',
    description: 'Orchid aura gemstone ornament reusable across any artist tree.',
    prices: { INR: 199, USD: 2.5, EUR: 2.3, THB: 89, PHP: 149, SGD: 3.4 },
    reusable: true,
    active: true,
    itemIds: ['prem-pur-gem'],
  },
  {
    id: 'prem-pur-orb',
    name: 'Lavender Glass Ornament',
    category: 'christmas-decoration',
    description: 'Warm twilight orb ornament reusable across any artist tree.',
    prices: { INR: 169, USD: 2, EUR: 1.9, THB: 75, PHP: 119, SGD: 2.8 },
    reusable: true,
    active: true,
    itemIds: ['prem-pur-orb'],
  },
  {
    id: 'prem-pur-rib',
    name: 'Orchid Ribbon Ornament',
    category: 'christmas-decoration',
    description: 'Silk shimmer bow ornament reusable across any artist tree.',
    prices: { INR: 199, USD: 2.5, EUR: 2.3, THB: 89, PHP: 149, SGD: 3.4 },
    reusable: true,
    active: true,
    itemIds: ['prem-pur-rib'],
  },
  {
    id: 'prem-vel-orb',
    name: 'Velvet Bauble Ornament',
    category: 'christmas-decoration',
    description: 'Deep red velvet matte bauble reusable across any artist tree.',
    prices: { INR: 199, USD: 2.5, EUR: 2.3, THB: 89, PHP: 149, SGD: 3.4 },
    reusable: true,
    active: true,
    itemIds: ['prem-vel-orb'],
  },
  {
    id: 'prem-vel-gift',
    name: 'Gala Gift Box Ornament',
    category: 'christmas-decoration',
    description: 'Gold foil edge gift ornament reusable across any artist tree.',
    prices: { INR: 249, USD: 3, EUR: 2.8, THB: 109, PHP: 179, SGD: 4.1 },
    reusable: true,
    active: true,
    itemIds: ['prem-vel-gift'],
  },
  {
    id: 'prem-vel-bell',
    name: 'Heirloom Bell Ornament',
    category: 'christmas-decoration',
    description: 'Brass glint bell ornament reusable across any artist tree.',
    prices: { INR: 199, USD: 2.5, EUR: 2.3, THB: 89, PHP: 149, SGD: 3.4 },
    reusable: true,
    active: true,
    itemIds: ['prem-vel-bell'],
  },
  {
    id: 'prem-wf-snow',
    name: 'Holo Snowflake Ornament',
    category: 'christmas-decoration',
    description: 'Iridescent drift snowflake ornament reusable across any artist tree.',
    prices: { INR: 249, USD: 3, EUR: 2.8, THB: 109, PHP: 179, SGD: 4.1 },
    reusable: true,
    active: true,
    itemIds: ['prem-wf-snow'],
  },
  {
    id: 'prem-wf-orb',
    name: 'Aurora Orb Ornament',
    category: 'christmas-decoration',
    description: 'Aurora tint ornament reusable across any artist tree.',
    prices: { INR: 249, USD: 3, EUR: 2.8, THB: 109, PHP: 179, SGD: 4.1 },
    reusable: true,
    active: true,
    itemIds: ['prem-wf-orb'],
  },
  {
    id: 'prem-wf-star',
    name: 'Solstice Crown Topper',
    category: 'christmas-decoration',
    description: 'Topper shimmer crown reusable across any artist tree.',
    prices: { INR: 249, USD: 3, EUR: 2.8, THB: 109, PHP: 179, SGD: 4.1 },
    reusable: true,
    active: true,
    itemIds: ['prem-wf-star'],
  },
  {
    id: 'stat-gilded-winter',
    name: 'Gilded Winter Foil Stationery',
    category: 'letter-stationery',
    description: 'Champagne foil parchment & snowflake wax seal for Letters to the Stars. Cosmetic only — zero delivery priority.',
    prices: { INR: 149, USD: 1.99, EUR: 1.85, THB: 69, PHP: 115, SGD: 2.6 },
    reusable: true,
    active: true,
    itemIds: ['stat-gilded-winter'],
    note: 'Basic letters remain 100% free. Cosmetic stationery never grants delivery priority.',
  },
];

const DEFAULT_CONFIG: PaymentConfigState = {
  provider: CONFIGURED_PROVIDER,
  providerDisplayName: CONFIGURED_PROVIDER === 'razorpay' ? 'Razorpay (Unified Checkout)' : CONFIGURED_PROVIDER,
  supportedMarkets: [
    {
      code: 'IN',
      label: 'India',
      currency: 'INR',
      methods: ['UPI', 'Debit/Credit Cards', 'Net Banking', 'Supported Wallets'],
      enabled: true,
      note: 'Domestic Razorpay checkout once merchant KYC & API keys are active.',
    },
    {
      code: 'TH',
      label: 'Thailand',
      currency: 'THB',
      methods: ['International Cards', 'Supported Wallets'],
      enabled: true,
      note: 'Requires International Payments enabled on the merchant Razorpay account.',
    },
    {
      code: 'PH',
      label: 'Philippines',
      currency: 'PHP',
      methods: ['International Cards', 'Supported Wallets'],
      enabled: true,
      note: 'Requires International Payments enabled on the merchant Razorpay account.',
    },
    {
      code: 'SG',
      label: 'Singapore',
      currency: 'SGD',
      methods: ['International Cards', 'Supported Wallets'],
      enabled: true,
      note: 'Requires International Payments enabled on the merchant Razorpay account.',
    },
    {
      code: 'EU',
      label: 'Europe (EUR)',
      currency: 'EUR',
      methods: ['International Cards'],
      enabled: true,
      note: 'Requires International Payments enabled on the merchant Razorpay account.',
    },
    {
      code: 'INTL',
      label: 'Global / International (USD)',
      currency: 'USD',
      methods: ['International Cards', 'Supported Wallets'],
      enabled: true,
      note: 'Requires International Payments enabled on the merchant Razorpay account.',
    },
  ],
  letterRevealDate: '2026-12-31T23:59:59Z',
  updatedAt: new Date().toISOString(),
};

function loadStore(): PaymentStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<PaymentStore>;
      if (parsed.config && Array.isArray(parsed.products) && Array.isArray(parsed.transactions)) {
        const migratedConfig = {
          ...parsed.config,
          provider: CONFIGURED_PROVIDER,
          providerDisplayName:
            CONFIGURED_PROVIDER === 'razorpay' ? 'Razorpay (Unified Checkout)' : parsed.config.providerDisplayName,
          supportedMarkets: DEFAULT_CONFIG.supportedMarkets,
          letterRevealDate:
            !parsed.config.letterRevealDate || parsed.config.letterRevealDate.startsWith('2026-12-25')
              ? '2027-01-02T00:00:00Z'
              : parsed.config.letterRevealDate,
        };
        return {
          config: migratedConfig,
          products: parsed.products,
          transactions: parsed.transactions,
          webhookLogs: Array.isArray(parsed.webhookLogs) ? parsed.webhookLogs : [],
          processedEventIds: Array.isArray(parsed.processedEventIds) ? parsed.processedEventIds : [],
        };
      }
    }
  } catch (err) {
    console.error('[payments] Failed reading store, initializing fresh defaults:', err);
  }
  return {
    config: DEFAULT_CONFIG,
    products: DEFAULT_PRODUCTS,
    transactions: [],
    webhookLogs: [],
    processedEventIds: [],
  };
}

let store: PaymentStore = loadStore();

function saveStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('[payments] Failed persisting payment store:', err);
  }
}

function makeTxId(): string {
  return `VEXA-TX-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function isAdminAuthorized(req: Request): boolean {
  const tokenHeader = String(req.headers['x-vexa-admin-token'] || '').trim();
  if (ADMIN_API_TOKEN && tokenHeader && tokenHeader.length === ADMIN_API_TOKEN.length) {
    const a = Buffer.from(tokenHeader);
    const b = Buffer.from(ADMIN_API_TOKEN);
    if (crypto.timingSafeEqual(a, b)) return true;
  }
  // Never allow unauthenticated admin overrides in production
  if (!IS_PROD && !ADMIN_API_TOKEN && String(req.headers['x-vexa-admin-preview'] || '') === 'true') {
    return true;
  }
  return false;
}

function getOwnedItemIdsForUser(userId: string): string[] {
  const owned = new Set<string>();
  for (const tx of store.transactions) {
    if (tx.userId === userId && tx.status === 'Successful' && tx.refundStatus !== 'Refunded') {
      for (const itemId of tx.itemIds) owned.add(itemId);
    }
  }
  return Array.from(owned);
}

function verifyRazorpaySignature(rawBody: Buffer, signatureHeader: string): boolean {
  if (!RAZORPAY_WEBHOOK_SECRET || !signatureHeader) return false;
  const expected = crypto
    .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');
  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function applyStatusTransition(
  tx: PaymentTransaction,
  nextStatus: TransactionStatus,
  note: string
): void {
  tx.status = nextStatus;
  tx.updatedAt = new Date().toISOString();
  if (nextStatus === 'Refund pending') tx.refundStatus = 'Refund pending';
  if (nextStatus === 'Refunded') tx.refundStatus = 'Refunded';
  tx.statusHistory.push({ status: nextStatus, note, at: tx.updatedAt });
}

function buildPublicConfigResponse() {
  const missingCredentials: string[] = [];
  if (!RAZORPAY_KEY_ID) missingCredentials.push('RAZORPAY_KEY_ID');
  if (!RAZORPAY_KEY_SECRET) missingCredentials.push('RAZORPAY_KEY_SECRET');
  if (!RAZORPAY_WEBHOOK_SECRET) missingCredentials.push('RAZORPAY_WEBHOOK_SECRET');

  return {
    provider: store.config.provider,
    providerDisplayName: store.config.providerDisplayName,
    configured: IS_RAZORPAY_READY,
    webhookConfigured: IS_WEBHOOK_READY,
    mode: IS_RAZORPAY_READY ? (IS_RAZORPAY_TEST_MODE ? 'test' : 'live') : 'unconfigured',
    publicKeyId: IS_RAZORPAY_READY ? RAZORPAY_KEY_ID : null,
    missingCredentials,
    supportedMarkets: store.config.supportedMarkets,
    products: store.products.filter((p) => p.active),
    letterRevealDate: store.config.letterRevealDate,
    notice: IS_RAZORPAY_READY
      ? IS_RAZORPAY_TEST_MODE
        ? 'Razorpay Test Mode keys detected. Verify webhooks before switching to live keys.'
        : 'Razorpay Live Mode configured.'
      : 'Razorpay credentials are not yet configured on the server. Checkout sessions record safely as Initiated/Cancelled without charging or faking payment success.',
    updatedAt: store.config.updatedAt,
  };
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Webhook endpoint MUST receive the raw Buffer for HMAC-SHA256 verification
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json', limit: '1mb' }),
    (req: Request, res: Response) => {
      if (!IS_WEBHOOK_READY) {
        res.status(503).json({
          ok: false,
          error: 'Webhook secret (RAZORPAY_WEBHOOK_SECRET) is not configured on the server.',
        });
        return;
      }

      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
      const signature = String(req.headers['x-razorpay-signature'] || '').trim();
      const verified = verifyRazorpaySignature(rawBody, signature);

      if (!verified) {
        store.webhookLogs.unshift({
          id: `wh-${crypto.randomBytes(4).toString('hex')}`,
          eventId: String(req.headers['x-razorpay-event-id'] || 'unknown'),
          eventType: 'signature_verification_failed',
          transactionId: null,
          verified: false,
          duplicate: false,
          summary: 'Rejected webhook with invalid or missing HMAC-SHA256 signature.',
          receivedAt: new Date().toISOString(),
        });
        store.webhookLogs = store.webhookLogs.slice(0, 100);
        saveStore();
        res.status(401).json({ ok: false, error: 'Invalid webhook signature.' });
        return;
      }

      let payload: Record<string, unknown>;
      try {
        payload = JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>;
      } catch {
        res.status(400).json({ ok: false, error: 'Malformed JSON payload.' });
        return;
      }

      const eventType = String(payload.event || 'unknown');
      const headerEventId = String(req.headers['x-razorpay-event-id'] || '').trim();
      const eventHash = crypto.createHash('sha256').update(rawBody).digest('hex').slice(0, 24);
      const eventId = headerEventId || `${eventType}:${eventHash}`;

      if (store.processedEventIds.includes(eventId)) {
        store.webhookLogs.unshift({
          id: `wh-${crypto.randomBytes(4).toString('hex')}`,
          eventId,
          eventType,
          transactionId: null,
          verified: true,
          duplicate: true,
          summary: 'Ignored duplicate webhook event (idempotent protection).',
          receivedAt: new Date().toISOString(),
        });
        store.webhookLogs = store.webhookLogs.slice(0, 100);
        saveStore();
        res.status(200).json({ ok: true, duplicate: true });
        return;
      }

      const paymentEntity = (
        ((payload.payload as Record<string, unknown> | undefined)?.payment as Record<string, unknown> | undefined)
          ?.entity as Record<string, unknown> | undefined
      );
      const refundEntity = (
        ((payload.payload as Record<string, unknown> | undefined)?.refund as Record<string, unknown> | undefined)
          ?.entity as Record<string, unknown> | undefined
      );

      const providerOrderId = String(paymentEntity?.order_id || '');
      const providerPaymentId = String(paymentEntity?.id || refundEntity?.payment_id || '');
      const notesTxId = String(
        ((paymentEntity?.notes as Record<string, unknown> | undefined)?.transactionId || '')
      );

      const tx = store.transactions.find(
        (t) =>
          (notesTxId && t.id === notesTxId) ||
          (providerOrderId && t.providerOrderId === providerOrderId) ||
          (providerPaymentId && t.providerPaymentId === providerPaymentId)
      );

      let summary = `Verified webhook "${eventType}"`;
      if (tx) {
        if (providerPaymentId && !tx.providerPaymentId) tx.providerPaymentId = providerPaymentId;
        if (eventType === 'payment.captured' || eventType === 'order.paid') {
          if (tx.status !== 'Successful') {
            applyStatusTransition(tx, 'Successful', `Confirmed via verified webhook (${eventType}).`);
            summary = `Marked ${tx.id} Successful via ${eventType} and granted ownership.`;
          } else {
            summary = `Ignored repeat capture for already-Successful ${tx.id}.`;
          }
        } else if (eventType === 'payment.authorized') {
          if (tx.status === 'Initiated') {
            applyStatusTransition(tx, 'Pending', 'Payment authorized; awaiting final capture.');
            summary = `Marked ${tx.id} Pending.`;
          }
        } else if (eventType === 'payment.failed') {
          if (tx.status !== 'Successful') {
            applyStatusTransition(tx, 'Failed', 'Payment failed at gateway.');
            summary = `Marked ${tx.id} Failed (no items granted).`;
          }
        } else if (eventType === 'refund.created') {
          applyStatusTransition(tx, 'Refund pending', 'Gateway initiated refund.');
          summary = `Marked ${tx.id} Refund pending.`;
        } else if (eventType === 'refund.processed') {
          applyStatusTransition(tx, 'Refunded', 'Gateway completed refund.');
          summary = `Marked ${tx.id} Refunded.`;
        }
      } else {
        summary = `Verified webhook "${eventType}", no matching local transaction found.`;
      }

      store.processedEventIds.push(eventId);
      if (store.processedEventIds.length > 500) {
        store.processedEventIds = store.processedEventIds.slice(-500);
      }

      store.webhookLogs.unshift({
        id: `wh-${crypto.randomBytes(4).toString('hex')}`,
        eventId,
        eventType,
        transactionId: tx?.id || null,
        verified: true,
        duplicate: false,
        summary,
        receivedAt: new Date().toISOString(),
      });
      store.webhookLogs = store.webhookLogs.slice(0, 100);
      saveStore();
      res.status(200).json({ ok: true, transactionId: tx?.id || null });
    }
  );

  // JSON parser for all other API routes
  app.use('/api', express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'vexa-api', time: new Date().toISOString() });
  });

  app.get('/api/payments/config', (_req: Request, res: Response) => {
    res.json(buildPublicConfigResponse());
  });

  app.post('/api/payments/config', (req: Request, res: Response) => {
    if (!isAdminAuthorized(req)) {
      res.status(403).json({
        ok: false,
        error: 'Administrator authorization required to update payment or reveal configuration.',
      });
      return;
    }
    const body = req.body as Record<string, unknown>;
    if (typeof body.letterRevealDate === 'string') {
      const parsedDate = Date.parse(body.letterRevealDate);
      if (!Number.isFinite(parsedDate)) {
        res.status(400).json({ ok: false, error: 'Invalid letterRevealDate ISO timestamp.' });
        return;
      }
      store.config.letterRevealDate = new Date(parsedDate).toISOString();
    }
    if (Array.isArray(body.productUpdates)) {
      for (const upd of body.productUpdates as Array<Record<string, unknown>>) {
        const product = store.products.find((p) => p.id === String(upd.id || ''));
        if (!product) continue;
        if (typeof upd.active === 'boolean') product.active = upd.active;
        if (upd.prices && typeof upd.prices === 'object') {
          for (const [curr, val] of Object.entries(upd.prices as Record<string, unknown>)) {
            const num = Number(val);
            if (Number.isFinite(num) && num > 0 && num <= 100000) {
              product.prices[curr.toUpperCase()] = Math.round(num * 100) / 100;
            }
          }
        }
      }
    }
    store.config.updatedAt = new Date().toISOString();
    saveStore();
    res.json({ ok: true, config: buildPublicConfigResponse() });
  });

  app.post('/api/payments/checkout', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const productId = String(body.productId || '').trim();
    const marketCode = String(body.marketCode || 'IN').trim().toUpperCase();
    const requestedMethod = String(body.paymentMethod || '').trim();
    const userId = String(body.userId || '').trim();
    const userDisplayName = String(body.userDisplayName || 'VEXA Member').trim().slice(0, 80);
    const idempotencyKey = String(body.idempotencyKey || '').trim().slice(0, 120);
    const clientExpectedAmount = body.expectedAmount !== undefined ? Number(body.expectedAmount) : null;

    if (!userId || userId.length > 128) {
      res.status(400).json({ ok: false, error: 'Valid signed-in userId is required.' });
      return;
    }

    const product = store.products.find((p) => p.id === productId && p.active);
    if (!product) {
      res.status(404).json({ ok: false, error: 'Selected product is unavailable or inactive.' });
      return;
    }

    const market = store.config.supportedMarkets.find((m) => m.code === marketCode && m.enabled);
    if (!market) {
      res.status(400).json({
        ok: false,
        error: `Market "${marketCode}" is not currently supported by the configured payment provider.`,
      });
      return;
    }

    const authoritativeAmount = product.prices[market.currency] ?? product.prices.USD;
    const authoritativeCurrency = product.prices[market.currency] !== undefined ? market.currency : 'USD';
    if (!authoritativeAmount || authoritativeAmount <= 0) {
      res.status(400).json({ ok: false, error: 'No valid server price configured for this currency.' });
      return;
    }

    if (requestedMethod && !market.methods.includes(requestedMethod)) {
      res.status(400).json({
        ok: false,
        error: `Payment method "${requestedMethod}" is not available in ${market.label}.`,
      });
      return;
    }

    const effectiveMethod = requestedMethod || market.methods[0];

    // Idempotency protection: avoid creating duplicate active sessions for the same request key
    if (idempotencyKey) {
      const existing = store.transactions.find(
        (t) =>
          t.idempotencyKey === idempotencyKey &&
          t.userId === userId &&
          (t.status === 'Initiated' || t.status === 'Pending' || t.status === 'Successful')
      );
      if (existing) {
        res.status(200).json({
          ok: true,
          reused: true,
          configured: IS_RAZORPAY_READY,
          publicKeyId: IS_RAZORPAY_READY ? RAZORPAY_KEY_ID : null,
          transaction: existing,
        });
        return;
      }
    }

    // Never trust client-supplied prices; flag any discrepancy
    const tamperWarning =
      clientExpectedAmount !== null &&
      Number.isFinite(clientExpectedAmount) &&
      Math.abs(clientExpectedAmount - authoritativeAmount) > 0.01
        ? `Ignored client price (${clientExpectedAmount}); enforced server price (${authoritativeCurrency} ${authoritativeAmount}).`
        : undefined;

    const txId = makeTxId();
    const now = new Date().toISOString();
    let providerOrderId: string | null = null;
    let providerError: string | null = null;

    if (IS_RAZORPAY_READY) {
      try {
        const authToken = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
        const rpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: Math.round(authoritativeAmount * 100),
            currency: authoritativeCurrency,
            receipt: txId,
            notes: {
              transactionId: txId,
              productId: product.id,
              userId,
              marketCode: market.code,
            },
          }),
        });
        if (rpRes.ok) {
          const rpData = (await rpRes.json()) as { id?: string };
          providerOrderId = rpData.id || null;
        } else {
          const errText = await rpRes.text();
          providerError = `Gateway order creation returned ${rpRes.status}.`;
          console.error('[payments] Razorpay order error:', rpRes.status, errText.slice(0, 300));
        }
      } catch (err) {
        providerError = 'Could not reach Razorpay API from server.';
        console.error('[payments] Razorpay network error:', err);
      }
    }

    const tx: PaymentTransaction = {
      id: txId,
      idempotencyKey: idempotencyKey || `${userId}:${product.id}:${crypto.randomBytes(4).toString('hex')}`,
      userId,
      userDisplayName,
      productId: product.id,
      productName: product.name,
      productCategory: product.category,
      itemIds: [...product.itemIds],
      amount: authoritativeAmount,
      currency: authoritativeCurrency,
      marketCode: market.code,
      paymentMethod: effectiveMethod,
      provider: store.config.provider,
      providerOrderId,
      providerPaymentId: null,
      providerMode: IS_RAZORPAY_READY ? (IS_RAZORPAY_TEST_MODE ? 'test' : 'live') : 'unconfigured',
      status: providerError ? 'Failed' : 'Initiated',
      refundStatus: 'None',
      tamperWarning,
      createdAt: now,
      updatedAt: now,
      statusHistory: [
        {
          status: providerError ? 'Failed' : 'Initiated',
          note: providerError
            ? providerError
            : IS_RAZORPAY_READY
              ? `Checkout session initialized with ${store.config.providerDisplayName}. Awaiting verified payment completion.`
              : 'Checkout session logged as Initiated. Real payment capture requires RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET.',
          at: now,
        },
      ],
    };

    store.transactions.unshift(tx);
    store.transactions = store.transactions.slice(0, 500);
    saveStore();

    if (providerError) {
      res.status(502).json({
        ok: false,
        configured: IS_RAZORPAY_READY,
        error: providerError,
        transaction: tx,
      });
      return;
    }

    res.status(201).json({
      ok: true,
      configured: IS_RAZORPAY_READY,
      publicKeyId: IS_RAZORPAY_READY ? RAZORPAY_KEY_ID : null,
      mode: tx.providerMode,
      transaction: tx,
      message: IS_RAZORPAY_READY
        ? 'Razorpay checkout session ready. Items are granted only after verified webhook confirmation.'
        : 'Razorpay is not configured with live/test API keys yet. No charge was made and no item was granted.',
    });
  });

  app.post('/api/payments/transactions/:id/cancel', (req: Request, res: Response) => {
    const userId = String((req.body as Record<string, unknown>)?.userId || '').trim();
    const tx = store.transactions.find((t) => t.id === req.params.id);
    if (!tx) {
      res.status(404).json({ ok: false, error: 'Transaction not found.' });
      return;
    }
    if (tx.userId !== userId && !isAdminAuthorized(req)) {
      res.status(403).json({ ok: false, error: 'Not authorized to cancel this transaction.' });
      return;
    }
    if (tx.status === 'Successful' || tx.status === 'Refunded') {
      res.status(409).json({ ok: false, error: 'Completed transactions cannot be cancelled.' });
      return;
    }
    applyStatusTransition(tx, 'Cancelled', 'Cancelled by user before verified payment completion. No items granted.');
    saveStore();
    res.json({ ok: true, transaction: tx });
  });

  app.post('/api/payments/transactions/:id/refund-request', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const userId = String(body.userId || '').trim();
    const reason = String(body.reason || 'Customer requested refund review').trim().slice(0, 240);
    const tx = store.transactions.find((t) => t.id === req.params.id);
    if (!tx) {
      res.status(404).json({ ok: false, error: 'Transaction not found.' });
      return;
    }
    if (tx.userId !== userId && !isAdminAuthorized(req)) {
      res.status(403).json({ ok: false, error: 'Not authorized to request a refund for this transaction.' });
      return;
    }
    if (tx.status !== 'Successful') {
      res.status(409).json({ ok: false, error: 'Only Successful transactions are eligible for refund review.' });
      return;
    }
    tx.refundReason = reason;
    applyStatusTransition(tx, 'Refund pending', `Refund requested: ${reason}`);
    saveStore();
    res.json({ ok: true, transaction: tx });
  });

  app.get('/api/payments/transactions', (req: Request, res: Response) => {
    const userId = String(req.query.userId || '').trim();
    const isAdmin = isAdminAuthorized(req);
    if (isAdmin && !userId) {
      res.json({
        ok: true,
        transactions: store.transactions.slice(0, 100),
        webhookLogs: store.webhookLogs.slice(0, 30),
      });
      return;
    }
    if (!userId) {
      res.status(400).json({ ok: false, error: 'userId query parameter is required.' });
      return;
    }
    res.json({
      ok: true,
      transactions: store.transactions.filter((t) => t.userId === userId),
      ownedItemIds: getOwnedItemIdsForUser(userId),
    });
  });

  app.get('/api/payments/transactions/:id', (req: Request, res: Response) => {
    const userId = String(req.query.userId || '').trim();
    const tx = store.transactions.find((t) => t.id === req.params.id);
    if (!tx) {
      res.status(404).json({ ok: false, error: 'Transaction not found.' });
      return;
    }
    if (tx.userId !== userId && !isAdminAuthorized(req)) {
      res.status(403).json({ ok: false, error: 'Not authorized to view this transaction.' });
      return;
    }
    res.json({ ok: true, transaction: tx });
  });

  app.get('/api/payments/ownership/:userId', (req: Request, res: Response) => {
    const userId = String(req.params.userId || '').trim();
    res.json({ ok: true, userId, ownedItemIds: getOwnedItemIdsForUser(userId) });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get(/.*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[vexa] Server running on http://0.0.0.0:${PORT} (mode=${IS_PROD ? 'prod' : 'dev'}, paymentProvider=${store.config.provider}, razorpayConfigured=${IS_RAZORPAY_READY})`
    );
  });
}

createServer().catch((err) => {
  console.error('[vexa] Fatal server startup error:', err);
  process.exit(1);
});
