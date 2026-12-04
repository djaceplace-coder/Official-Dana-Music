import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral HMAC key unless provided via server environment
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 32
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const ADMIN_TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const FAN_REMEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const FAN_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const ADMIN_PASSWORD_MIN_LEN = 4;
const ADMIN_PASSWORD_MAX_LEN = 64;
const RECOVERY_WORD_MIN_LEN = 3;
const RECOVERY_WORD_MAX_LEN = 128;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const VALID_MEMBER_ROLES = new Set([
  'member',
  'fan_support',
  'tour_admin',
  'content_admin',
  'partnerships',
  'super_admin',
]);

const VALID_ORDER_TYPES = new Set([
  'merch_order',
  'vinyl_preorder',
  'ticket_order',
  'vip_experience',
  'offer_claim',
  'custom_request',
]);

const VALID_ORDER_STATUSES = new Set([
  'pending_review',
  'awaiting_payment',
  'confirmed',
  'fulfilled',
  'cancelled',
]);

const VALID_INQUIRY_CATEGORIES = new Set(['fans', 'press', 'booking']);
const VALID_INQUIRY_STATUSES = new Set([
  'new',
  'contacted',
  'hold',
  'offer_sent',
  'booked',
  'declined',
  'closed',
]);

const VALID_CMS_SECTIONS = new Set([
  'artistProfile',
  'siteSettings',
  'releases',
  'tracks',
  'cities',
  'venues',
  'shows',
  'offers',
  'newsPosts',
  'copyItems',
  'merchItems',
]);

const DATA_DIR = path.join(process.cwd(), '.data');
const LOCK_STORE_PATH = path.join(DATA_DIR, 'admin-lock.json');
const MEMBERS_STORE_PATH = path.join(DATA_DIR, 'members-auth.json');
const CHATS_STORE_PATH = path.join(DATA_DIR, 'chats-store.json');
const ORDERS_STORE_PATH = path.join(DATA_DIR, 'orders-store.json');
const INQUIRIES_STORE_PATH = path.join(DATA_DIR, 'inquiries-store.json');
const NOTIFICATIONS_STORE_PATH = path.join(DATA_DIR, 'notifications-store.json');
const AUDIT_STORE_PATH = path.join(DATA_DIR, 'audit-store.json');
const CMS_STORE_PATH = path.join(DATA_DIR, 'cms-store.json');

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
  } catch {
    // Ignore if filesystem is read-only; in-memory state still operates
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw) as T;
      if (parsed !== null && parsed !== undefined) {
        return parsed;
      }
    }
  } catch {
    // Fall back to default state on corrupt/missing file
  }
  return fallback;
}

function writeJsonFile(filePath: string, value: unknown): void {
  ensureDataDir();
  try {
    fs.writeFileSync(filePath, JSON.stringify(value), { mode: 0o600 });
  } catch {
    // Keep in-memory state active even if disk write is restricted
  }
}

interface AdminLockRecord {
  enabled: boolean;
  passwordSalt?: string;
  passwordHash?: string;
  recoverySalt?: string;
  recoveryHash?: string;
  updatedAt: string | null;
  version: number;
}

interface StoredMemberProfile {
  uid: string;
  email: string;
  displayName: string;
  role:
    | 'member'
    | 'super_admin'
    | 'content_admin'
    | 'tour_admin'
    | 'fan_support'
    | 'partnerships';
  cityId?: string;
  segments: string[];
  confirmed18Plus: boolean;
  confirmed18PlusAt?: string;
  language: string;
  notificationPrefs: {
    shows: boolean;
    presales: boolean;
    music: boolean;
    offers: boolean;
    messages: boolean;
  };
  status: 'active' | 'suspended' | 'removed';
  adminNotes?: string;
  lastLoginAt?: string;
  createdAt: string;
  createdByAdmin?: boolean;
}

interface StoredMemberAuthRecord {
  uid: string;
  email: string;
  salt: string;
  hash: string;
  member: StoredMemberProfile;
}

interface StoredChatConversation {
  id: string;
  memberUid: string;
  memberName: string;
  memberEmail?: string;
  subject: string;
  status: 'open' | 'waiting' | 'closed';
  initiatedByAdmin?: boolean;
  requestedByMember?: boolean;
  assigneeUid?: string;
  cityId?: string | null;
  segmentSnapshot?: string[];
  lastMessage?: string;
  lastMessageAt?: string;
  createdAt: string;
}

interface StoredChatMessage {
  id: string;
  convId: string;
  senderUid: string;
  senderRole: 'member' | 'team';
  senderName: string;
  body: string;
  createdAt: string;
  mediaAttachment?: unknown;
  documentAttachment?: unknown;
  hidden?: boolean;
  hiddenReason?: string;
}

interface StoredOrderRequest {
  id: string;
  referenceCode: string;
  orderType:
    | 'merch_order'
    | 'vinyl_preorder'
    | 'ticket_order'
    | 'vip_experience'
    | 'offer_claim'
    | 'custom_request';
  itemId?: string;
  itemTitle: string;
  quantity: number;
  priceLabel?: string;
  city?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress?: string;
  notes?: string;
  memberUid?: string;
  status: 'pending_review' | 'awaiting_payment' | 'confirmed' | 'fulfilled' | 'cancelled';
  adminNotes?: string;
  fulfillmentCode?: string;
  conversationId?: string;
  createdAt: string;
  updatedAt?: string;
}

interface StoredInquiry {
  id: string;
  category: 'fans' | 'press' | 'booking';
  name: string;
  email: string;
  city?: string;
  topic?: string;
  message: string;
  outlet?: string;
  deadline?: string;
  requestType?: string;
  proposedDate?: string;
  venueName?: string;
  capacity?: string;
  budgetRange?: string;
  status: 'new' | 'contacted' | 'hold' | 'offer_sent' | 'booked' | 'declined' | 'closed';
  assigneeUid?: string;
  internalNotes?: string;
  createdAt: string;
}

interface StoredNotification {
  id: string;
  uid: string;
  type:
    | 'show_on_sale'
    | 'low_tickets'
    | 'sold_out'
    | 'show_cancelled'
    | 'new_release'
    | 'news'
    | 'offer'
    | 'message_reply'
    | 'presale';
  title: string;
  body: string;
  link?: string;
  channel: 'in_app' | 'email';
  createdAt: string;
  readAt?: string;
}

interface StoredAuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetCollection: string;
  targetId: string;
  details?: Record<string, unknown>;
  timestamp: string;
}

function hashSecret(secret: string, salt: string): string {
  return crypto.scryptSync(secret, salt, 64).toString('hex');
}

function verifySecret(candidate: string, salt: string, expectedHex: string): boolean {
  if (!salt || !expectedHex || expectedHex.length !== 128) return false;
  const candidateHex = hashSecret(candidate, salt);
  const candidateBuf = Buffer.from(candidateHex, 'hex');
  const storedBuf = Buffer.from(expectedHex, 'hex');
  if (candidateBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}

function normalizeRecoveryWord(word: string): string {
  return word.trim().toLowerCase();
}

function loadAdminLockRecord(): AdminLockRecord {
  try {
    if (fs.existsSync(LOCK_STORE_PATH)) {
      const raw = fs.readFileSync(LOCK_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AdminLockRecord>;
      const hasValidPassword =
        typeof parsed.passwordSalt === 'string' &&
        parsed.passwordSalt.length >= 16 &&
        typeof parsed.passwordHash === 'string' &&
        parsed.passwordHash.length === 128;
      const hasValidRecovery =
        typeof parsed.recoverySalt === 'string' &&
        parsed.recoverySalt.length >= 16 &&
        typeof parsed.recoveryHash === 'string' &&
        parsed.recoveryHash.length === 128;

      return {
        enabled: Boolean(parsed.enabled) && hasValidPassword,
        ...(hasValidPassword
          ? { passwordSalt: parsed.passwordSalt, passwordHash: parsed.passwordHash }
          : {}),
        ...(hasValidRecovery
          ? { recoverySalt: parsed.recoverySalt, recoveryHash: parsed.recoveryHash }
          : {}),
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
        version: typeof parsed.version === 'number' && parsed.version >= 1 ? parsed.version : 1,
      };
    }
  } catch {
    // Default to unlocked when no lock file exists
  }

  return {
    enabled: false,
    updatedAt: null,
    version: 1,
  };
}

function saveAdminLockRecord(record: AdminLockRecord): void {
  writeJsonFile(LOCK_STORE_PATH, record);
}

const LEGACY_FAKE_MEMBER_UIDS = new Set([
  'member-lea-biel',
  'member-noah-zurich',
  'member-clara-berlin',
]);

function loadMembersStore(): StoredMemberAuthRecord[] {
  const parsed = readJsonFile<{ users?: StoredMemberAuthRecord[] }>(MEMBERS_STORE_PATH, {});
  const users = Array.isArray(parsed.users) ? parsed.users : [];
  const cleaned = users.filter(
    (u) =>
      !LEGACY_FAKE_MEMBER_UIDS.has(u.uid) &&
      !/@example\.(ch|de)$/i.test(u.email || '')
  );
  if (cleaned.length !== users.length) {
    writeJsonFile(MEMBERS_STORE_PATH, { users: cleaned });
  }
  return cleaned;
}

function saveMembersStore(users: StoredMemberAuthRecord[]): void {
  writeJsonFile(MEMBERS_STORE_PATH, { users });
}

function loadChatsStore(): {
  conversations: StoredChatConversation[];
  messages: StoredChatMessage[];
} {
  const parsed = readJsonFile<{
    conversations?: StoredChatConversation[];
    messages?: StoredChatMessage[];
  }>(CHATS_STORE_PATH, {});
  return {
    conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
  };
}

function saveChatsStore(store: {
  conversations: StoredChatConversation[];
  messages: StoredChatMessage[];
}): void {
  writeJsonFile(CHATS_STORE_PATH, store);
}

function loadOrdersStore(): StoredOrderRequest[] {
  const parsed = readJsonFile<{ orders?: StoredOrderRequest[] }>(ORDERS_STORE_PATH, {});
  return Array.isArray(parsed.orders) ? parsed.orders : [];
}

function saveOrdersStore(orders: StoredOrderRequest[]): void {
  writeJsonFile(ORDERS_STORE_PATH, { orders });
}

function loadInquiriesStore(): StoredInquiry[] {
  const parsed = readJsonFile<{ inquiries?: StoredInquiry[] }>(INQUIRIES_STORE_PATH, {});
  return Array.isArray(parsed.inquiries) ? parsed.inquiries : [];
}

function saveInquiriesStore(inquiries: StoredInquiry[]): void {
  writeJsonFile(INQUIRIES_STORE_PATH, { inquiries });
}

function loadNotificationsStore(): StoredNotification[] {
  const parsed = readJsonFile<{ notifications?: StoredNotification[] }>(
    NOTIFICATIONS_STORE_PATH,
    {}
  );
  return Array.isArray(parsed.notifications) ? parsed.notifications : [];
}

function saveNotificationsStore(notifications: StoredNotification[]): void {
  writeJsonFile(NOTIFICATIONS_STORE_PATH, { notifications: notifications.slice(0, 1000) });
}

function loadAuditStore(): StoredAuditLog[] {
  const parsed = readJsonFile<{ logs?: StoredAuditLog[] }>(AUDIT_STORE_PATH, {});
  return Array.isArray(parsed.logs) ? parsed.logs : [];
}

function saveAuditStore(logs: StoredAuditLog[]): void {
  writeJsonFile(AUDIT_STORE_PATH, { logs: logs.slice(0, 1000) });
}

function loadCmsStore(): Record<string, unknown> {
  const parsed = readJsonFile<{ cms?: Record<string, unknown> }>(CMS_STORE_PATH, {});
  return parsed.cms && typeof parsed.cms === 'object' ? parsed.cms : {};
}

function saveCmsStore(cms: Record<string, unknown>): void {
  writeJsonFile(CMS_STORE_PATH, { cms });
}

let activeAdminLock: AdminLockRecord = loadAdminLockRecord();
let passcodeVersion = activeAdminLock.version || 1;
const memberRecords: StoredMemberAuthRecord[] = loadMembersStore();
const chatStore = loadChatsStore();
const ordersStore: StoredOrderRequest[] = loadOrdersStore();
const inquiriesStore: StoredInquiry[] = loadInquiriesStore();
const notificationsStore: StoredNotification[] = loadNotificationsStore();
const auditStore: StoredAuditLog[] = loadAuditStore();
const cmsStore: Record<string, unknown> = loadCmsStore();
const revokedTokenIds = new Set<string>();

function appendAudit(entry: Omit<StoredAuditLog, 'id' | 'timestamp'>): StoredAuditLog {
  const log: StoredAuditLog = {
    id: `aud-${crypto.randomBytes(6).toString('hex')}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  auditStore.unshift(log);
  saveAuditStore(auditStore);
  return log;
}

function createOrderReference(orderType: StoredOrderRequest['orderType']): string {
  const prefixMap: Record<StoredOrderRequest['orderType'], string> = {
    ticket_order: 'TIX',
    vinyl_preorder: 'VNL',
    vip_experience: 'VIP',
    offer_claim: 'OFR',
    merch_order: 'ORD',
    custom_request: 'REQ',
  };
  const prefix = prefixMap[orderType] || 'ORD';
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${code}`;
}

function verifyPasswordAgainstActive(candidate: string): boolean {
  if (!activeAdminLock.enabled || !activeAdminLock.passwordSalt || !activeAdminLock.passwordHash) {
    return false;
  }
  return verifySecret(candidate, activeAdminLock.passwordSalt, activeAdminLock.passwordHash);
}

function verifyRecoveryWordAgainstActive(candidate: string): boolean {
  const normalized = normalizeRecoveryWord(candidate);
  if (
    normalized.length < RECOVERY_WORD_MIN_LEN ||
    !activeAdminLock.recoverySalt ||
    !activeAdminLock.recoveryHash
  ) {
    return false;
  }
  return verifySecret(normalized, activeAdminLock.recoverySalt, activeAdminLock.recoveryHash);
}

interface AdminTokenPayload {
  sub: 'dana_admin';
  role: 'super_admin';
  ver: number;
  jti: string;
  iat: number;
  exp: number;
}

interface FanTokenPayload {
  sub: 'dana_member';
  uid: string;
  email: string;
  jti: string;
  iat: number;
  exp: number;
}

function signAdminToken(): { token: string; expiresAt: string } {
  const now = Date.now();
  const payload: AdminTokenPayload = {
    sub: 'dana_admin',
    role: 'super_admin',
    ver: passcodeVersion,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + ADMIN_TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(payload.exp).toISOString(),
  };
}

function signFanToken(uid: string, email: string, rememberMe: boolean): {
  token: string;
  expiresAt: string;
} {
  const now = Date.now();
  const ttl = rememberMe ? FAN_REMEMBER_TTL_MS : FAN_SESSION_TTL_MS;
  const payload: FanTokenPayload = {
    sub: 'dana_member',
    uid,
    email,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + ttl,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(payload.exp).toISOString(),
  };
}

function verifySignedToken<T extends { jti: string; exp: number }>(
  token: string | undefined
): T | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
    if (typeof payload.exp !== 'number' || Date.now() > payload.exp) return null;
    if (revokedTokenIds.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

function verifyAdminToken(token: string | undefined): AdminTokenPayload | null {
  const payload = verifySignedToken<AdminTokenPayload>(token);
  if (!payload || payload.sub !== 'dana_admin') return null;
  if (payload.ver !== passcodeVersion) return null;
  return payload;
}

function verifyFanToken(token: string | undefined): FanTokenPayload | null {
  const payload = verifySignedToken<FanTokenPayload>(token);
  if (!payload || payload.sub !== 'dana_member') return null;
  return payload;
}

function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function isFanOwner(
  fanPayload: FanTokenPayload,
  ownerUid?: string | null,
  ownerEmail?: string | null
): boolean {
  if (ownerUid && ownerUid === fanPayload.uid) return true;
  if (
    ownerEmail &&
    fanPayload.email &&
    ownerEmail.trim().toLowerCase() === fanPayload.email.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

// Per-IP sliding-window brute-force rate limiter for passcode & login verification
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 25;
const failedAttemptsByIp = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const timestamps = (failedAttemptsByIp.get(key) || []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS
  );
  failedAttemptsByIp.set(key, timestamps);
  return timestamps.length >= RATE_LIMIT_MAX_ATTEMPTS;
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const timestamps = (failedAttemptsByIp.get(key) || []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS
  );
  timestamps.push(now);
  failedAttemptsByIp.set(key, timestamps);
}

function clearFailedAttempts(key: string): void {
  failedAttemptsByIp.delete(key);
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Admin session expired. Please unlock the console again.' });
    return;
  }
  res.locals.adminSession = payload;
  next();
}

function requireFanAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const payload = verifyFanToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Your member session has expired. Please sign in again.' });
    return;
  }
  res.locals.fanSession = payload;
  next();
}

function normalizeMemberStatus(status: unknown): StoredMemberProfile['status'] {
  if (status === 'removed') return 'removed';
  if (status === 'suspended' || status === 'banned') return 'suspended';
  return 'active';
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '5mb' }));

  // =========================================================
  // Health & Readiness Endpoint
  // =========================================================
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      status: 'ready',
      domain: 'officialdanamusic.online',
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // =========================================================
  // Fan / Diary Club Email & Password Authentication Routes
  // =========================================================
  app.post('/api/auth/signup', (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const displayName =
      typeof req.body?.displayName === 'string' ? req.body.displayName.trim().slice(0, 100) : '';
    const cityId =
      typeof req.body?.cityId === 'string' && req.body.cityId.trim()
        ? req.body.cityId.trim().slice(0, 100)
        : undefined;
    const segments = Array.isArray(req.body?.segments)
      ? req.body.segments.filter((s: unknown): s is string => typeof s === 'string').slice(0, 10)
      : ['diary_club'];
    const rememberMe = req.body?.rememberMe !== false;
    const confirmed18Plus = Boolean(req.body?.confirmed18Plus);

    if (!EMAIL_REGEX.test(email) || email.length > 150) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 200) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }
    if (!displayName) {
      res.status(400).json({ error: 'Please enter your name for your Diary Club member pass.' });
      return;
    }

    const existing = memberRecords.find((r) => r.email === email);
    if (existing) {
      res.status(409).json({
        error: 'An account with this email already exists. Please sign in instead.',
      });
      return;
    }

    const now = new Date().toISOString();
    const uid = `dc-${crypto.randomBytes(10).toString('hex')}`;
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSecret(password, salt);

    const member: StoredMemberProfile = {
      uid,
      email,
      displayName,
      role: 'member',
      ...(cityId ? { cityId } : {}),
      segments: segments.length > 0 ? segments : ['diary_club'],
      confirmed18Plus,
      ...(confirmed18Plus ? { confirmed18PlusAt: now } : {}),
      language: 'en',
      notificationPrefs: {
        shows: true,
        presales: true,
        music: true,
        offers: false,
        messages: true,
      },
      status: 'active',
      lastLoginAt: now,
      createdAt: now,
    };

    memberRecords.push({ uid, email, salt, hash, member });
    saveMembersStore(memberRecords);
    appendAudit({
      actorUid: uid,
      actorEmail: email,
      actorRole: 'member',
      action: 'MEMBER_SIGNUP',
      targetCollection: 'members',
      targetId: uid,
      details: {
        email,
        displayName,
        ...(cityId ? { cityId } : {}),
        source: 'direct_signup',
      },
    });

    const { token, expiresAt } = signFanToken(uid, email, rememberMe);
    res.status(201).json({
      authenticated: true,
      token,
      expiresAt,
      member,
    });
  });

  app.post('/api/auth/signin', (req: Request, res: Response) => {
    const ipKey = `fan:${getClientIp(req)}`;
    if (isRateLimited(ipKey)) {
      res.status(429).json({
        error: 'Too many login attempts. Please wait a few minutes and try again.',
      });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rememberMe = req.body?.rememberMe !== false;

    if (!EMAIL_REGEX.test(email) || !password) {
      res.status(400).json({ error: 'Please enter both a valid email address and password.' });
      return;
    }

    const record = memberRecords.find((r) => r.email === email);
    if (!record || !verifySecret(password, record.salt, record.hash)) {
      recordFailedAttempt(ipKey);
      res.status(401).json({
        error: 'Incorrect email address or password. Please check your credentials and try again.',
      });
      return;
    }

    const normalizedStatus = normalizeMemberStatus(record.member.status);
    if (normalizedStatus !== 'active') {
      res.status(403).json({ error: 'This Diary Club account has been suspended.' });
      return;
    }

    clearFailedAttempts(ipKey);
    record.member.lastLoginAt = new Date().toISOString();
    saveMembersStore(memberRecords);
    appendAudit({
      actorUid: record.uid,
      actorEmail: record.email,
      actorRole: record.member.role || 'member',
      action: 'MEMBER_LOGIN',
      targetCollection: 'members',
      targetId: record.uid,
      details: { email: record.email, source: 'direct_signin' },
    });

    const { token, expiresAt } = signFanToken(record.uid, record.email, rememberMe);
    res.json({
      authenticated: true,
      token,
      expiresAt,
      member: record.member,
    });
  });

  // Sync Firebase Auth member profile into server member directory (never elevates role/status)
  app.post('/api/auth/sync-member', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const uid = typeof body.uid === 'string' ? body.uid.trim().slice(0, 128) : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const event = typeof body.event === 'string' ? body.event : '';
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 100)
        : email.split('@')[0] || 'Diary Club Member';

    if (!uid || !EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Valid uid and email required for profile sync.' });
      return;
    }

    const now = new Date().toISOString();
    const existing = memberRecords.find((r) => r.uid === uid || r.email === email);
    if (existing) {
      if (/^[a-zA-Z0-9_-]{4,128}$/.test(uid) && existing.uid !== uid) {
        existing.uid = uid;
        existing.member.uid = uid;
      }
      existing.member.displayName = displayName || existing.member.displayName;
      if (typeof body.cityId === 'string' && body.cityId.trim()) {
        existing.member.cityId = body.cityId.trim().slice(0, 100);
      }
      if (Array.isArray(body.segments) && body.segments.length > 0) {
        existing.member.segments = body.segments
          .filter((s): s is string => typeof s === 'string')
          .slice(0, 10);
      }
      existing.member.lastLoginAt = now;
      saveMembersStore(memberRecords);
      if (
        event === 'signup' &&
        !auditStore.some((l) => l.targetId === existing.uid && l.action === 'MEMBER_SIGNUP')
      ) {
        appendAudit({
          actorUid: existing.uid,
          actorEmail: existing.email,
          actorRole: existing.member.role || 'member',
          action: 'MEMBER_SIGNUP',
          targetCollection: 'members',
          targetId: existing.uid,
          details: {
            email: existing.email,
            displayName: existing.member.displayName,
            ...(existing.member.cityId ? { cityId: existing.member.cityId } : {}),
            source: 'firebase_signup',
          },
        });
      } else if (event === 'signin') {
        appendAudit({
          actorUid: existing.uid,
          actorEmail: existing.email,
          actorRole: existing.member.role || 'member',
          action: 'MEMBER_LOGIN',
          targetCollection: 'members',
          targetId: existing.uid,
          details: { email: existing.email, source: 'firebase_signin' },
        });
      }
      res.json({ synced: true, member: existing.member });
      return;
    }

    const cityId =
      typeof body.cityId === 'string' && body.cityId.trim()
        ? body.cityId.trim().slice(0, 100)
        : undefined;
    const segments = Array.isArray(body.segments)
      ? body.segments.filter((s): s is string => typeof s === 'string').slice(0, 10)
      : ['diary_club'];

    const member: StoredMemberProfile = {
      uid,
      email,
      displayName,
      role: 'member',
      ...(cityId ? { cityId } : {}),
      segments: segments.length > 0 ? segments : ['diary_club'],
      confirmed18Plus: Boolean(body.confirmed18Plus),
      language: typeof body.language === 'string' ? body.language.slice(0, 10) : 'en',
      notificationPrefs: {
        shows: true,
        presales: true,
        music: true,
        offers: false,
        messages: true,
      },
      status: 'active',
      lastLoginAt: now,
      createdAt: now,
    };

    // Unusable placeholder credentials (auth handled by Firebase for this account)
    memberRecords.push({ uid, email, salt: '', hash: '', member });
    saveMembersStore(memberRecords);
    appendAudit({
      actorUid: uid,
      actorEmail: email,
      actorRole: 'member',
      action: 'MEMBER_SIGNUP',
      targetCollection: 'members',
      targetId: uid,
      details: {
        email,
        displayName,
        ...(cityId ? { cityId } : {}),
        source: 'firebase_signup',
      },
    });
    res.status(201).json({ synced: true, member });
  });

  app.get('/api/auth/session', requireFanAuth, (_req: Request, res: Response) => {
    const payload = res.locals.fanSession as FanTokenPayload;
    const record = memberRecords.find((r) => r.uid === payload.uid);
    if (!record || normalizeMemberStatus(record.member.status) !== 'active') {
      res.status(401).json({ error: 'Account not found or suspended.' });
      return;
    }
    res.json({
      authenticated: true,
      member: record.member,
    });
  });

  app.patch('/api/auth/profile', requireFanAuth, (req: Request, res: Response) => {
    const payload = res.locals.fanSession as FanTokenPayload;
    const record = memberRecords.find((r) => r.uid === payload.uid);
    if (!record) {
      res.status(404).json({ error: 'Member profile not found.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.displayName === 'string' && body.displayName.trim()) {
      record.member.displayName = body.displayName.trim().slice(0, 100);
    }
    if (typeof body.cityId === 'string') {
      record.member.cityId = body.cityId.trim().slice(0, 100) || undefined;
    }
    if (Array.isArray(body.segments)) {
      record.member.segments = body.segments
        .filter((s): s is string => typeof s === 'string')
        .slice(0, 10);
    }
    if (typeof body.confirmed18Plus === 'boolean') {
      record.member.confirmed18Plus = body.confirmed18Plus;
      if (body.confirmed18Plus) {
        record.member.confirmed18PlusAt = new Date().toISOString();
      }
    }
    if (typeof body.language === 'string' && body.language.trim()) {
      record.member.language = body.language.trim().slice(0, 10);
    }
    if (body.notificationPrefs && typeof body.notificationPrefs === 'object') {
      const prefs = body.notificationPrefs as Record<string, unknown>;
      record.member.notificationPrefs = {
        shows:
          typeof prefs.shows === 'boolean' ? prefs.shows : record.member.notificationPrefs.shows,
        presales:
          typeof prefs.presales === 'boolean'
            ? prefs.presales
            : record.member.notificationPrefs.presales,
        music:
          typeof prefs.music === 'boolean' ? prefs.music : record.member.notificationPrefs.music,
        offers:
          typeof prefs.offers === 'boolean' ? prefs.offers : record.member.notificationPrefs.offers,
        messages:
          typeof prefs.messages === 'boolean'
            ? prefs.messages
            : record.member.notificationPrefs.messages,
      };
    }

    saveMembersStore(memberRecords);
    res.json({ member: record.member });
  });

  app.post('/api/auth/change-password', requireFanAuth, (req: Request, res: Response) => {
    const payload = res.locals.fanSession as FanTokenPayload;
    const record = memberRecords.find((r) => r.uid === payload.uid);
    if (!record) {
      res.status(404).json({ error: 'Member account not found.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (newPassword.length < 6 || newPassword.length > 200) {
      res.status(400).json({ error: 'New password must be between 6 and 200 characters.' });
      return;
    }

    if (record.hash && record.salt) {
      if (!currentPassword || !verifySecret(currentPassword, record.salt, record.hash)) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }
    }

    const nextSalt = crypto.randomBytes(16).toString('hex');
    record.salt = nextSalt;
    record.hash = hashSecret(newPassword, nextSalt);
    saveMembersStore(memberRecords);
    appendAudit({
      actorUid: record.uid,
      actorEmail: record.email,
      actorRole: record.member.role || 'member',
      action: 'MEMBER_PASSWORD_CHANGED',
      targetCollection: 'members',
      targetId: record.uid,
      details: { email: record.email },
    });
    res.json({ updated: true });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const payload = verifyFanToken(token);
    if (payload) {
      revokedTokenIds.add(payload.jti);
    }
    res.json({ loggedOut: true });
  });

  // =========================================================
  // Admin Member CRUD Routes
  // =========================================================
  app.get('/api/admin/members', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({
      members: memberRecords.map((r) => ({
        ...r.member,
        status: normalizeMemberStatus(r.member.status),
      })),
    });
  });

  app.post('/api/admin/members', requireAdminAuth, (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const displayName =
      typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 100) : '';
    const roleRaw = typeof body.role === 'string' ? body.role : 'member';
    const role = (VALID_MEMBER_ROLES.has(roleRaw) ? roleRaw : 'member') as StoredMemberProfile['role'];
    const cityId =
      typeof body.cityId === 'string' && body.cityId.trim()
        ? body.cityId.trim().slice(0, 100)
        : undefined;
    const segments = Array.isArray(body.segments)
      ? body.segments.filter((s): s is string => typeof s === 'string').slice(0, 10)
      : ['diary_club'];
    const adminNotes =
      typeof body.adminNotes === 'string' ? body.adminNotes.trim().slice(0, 1000) : undefined;
    const password = typeof body.password === 'string' ? body.password : '';

    if (!EMAIL_REGEX.test(email) || !displayName) {
      res.status(400).json({ error: 'Valid display name and email are required.' });
      return;
    }

    const existing = memberRecords.find((r) => r.email === email);
    if (existing) {
      res.status(409).json({ error: 'A member with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const requestedUid = typeof body.uid === 'string' ? body.uid.trim() : '';
    const uid = /^[a-zA-Z0-9_-]{4,128}$/.test(requestedUid)
      ? requestedUid
      : `dc-adm-${crypto.randomBytes(8).toString('hex')}`;
    const salt = password.length >= 6 ? crypto.randomBytes(16).toString('hex') : '';
    const hash = password.length >= 6 ? hashSecret(password, salt) : '';

    const member: StoredMemberProfile = {
      uid,
      email,
      displayName,
      role,
      ...(cityId ? { cityId } : {}),
      segments: segments.length > 0 ? segments : ['diary_club'],
      confirmed18Plus: Boolean(body.confirmed18Plus),
      language: typeof body.language === 'string' ? body.language.slice(0, 10) : 'en',
      notificationPrefs: {
        shows: true,
        presales: true,
        music: true,
        offers: true,
        messages: true,
      },
      status: normalizeMemberStatus(body.status),
      ...(adminNotes ? { adminNotes } : {}),
      createdByAdmin: true,
      createdAt: now,
    };

    memberRecords.unshift({ uid, email, salt, hash, member });
    saveMembersStore(memberRecords);
    appendAudit({
      actorUid: 'dana-admin',
      actorEmail: 'management@officialdanamusic.online',
      actorRole: 'super_admin',
      action: 'CREATE_MEMBER',
      targetCollection: 'members',
      targetId: uid,
      details: { email, role },
    });

    res.status(201).json({ member });
  });

  app.patch('/api/admin/members/:uid', requireAdminAuth, (req: Request, res: Response) => {
    const { uid } = req.params;
    const record = memberRecords.find((r) => r.uid === uid);
    if (!record) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.displayName === 'string' && body.displayName.trim()) {
      record.member.displayName = body.displayName.trim().slice(0, 100);
    }
    if (typeof body.email === 'string' && EMAIL_REGEX.test(body.email.trim())) {
      const nextEmail = body.email.trim().toLowerCase();
      record.email = nextEmail;
      record.member.email = nextEmail;
    }
    if (typeof body.role === 'string' && VALID_MEMBER_ROLES.has(body.role)) {
      record.member.role = body.role as StoredMemberProfile['role'];
    }
    if (typeof body.status === 'string') {
      record.member.status = normalizeMemberStatus(body.status);
    }
    if (typeof body.cityId === 'string') {
      record.member.cityId = body.cityId.trim().slice(0, 100) || undefined;
    }
    if (Array.isArray(body.segments)) {
      record.member.segments = body.segments
        .filter((s): s is string => typeof s === 'string')
        .slice(0, 10);
    }
    if (typeof body.adminNotes === 'string') {
      record.member.adminNotes = body.adminNotes.trim().slice(0, 1000);
    }

    saveMembersStore(memberRecords);
    appendAudit({
      actorUid: 'dana-admin',
      actorEmail: 'management@officialdanamusic.online',
      actorRole: 'super_admin',
      action: 'UPDATE_MEMBER',
      targetCollection: 'members',
      targetId: uid,
      details: { role: record.member.role, status: record.member.status },
    });

    res.json({ member: record.member });
  });

  app.delete('/api/admin/members/:uid', requireAdminAuth, (req: Request, res: Response) => {
    const { uid } = req.params;
    const idx = memberRecords.findIndex((r) => r.uid === uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    const [removed] = memberRecords.splice(idx, 1);
    saveMembersStore(memberRecords);
    appendAudit({
      actorUid: 'dana-admin',
      actorEmail: 'management@officialdanamusic.online',
      actorRole: 'super_admin',
      action: 'DELETE_MEMBER',
      targetCollection: 'members',
      targetId: uid,
      details: { email: removed.email },
    });
    res.json({ deleted: true, uid });
  });

  // =========================================================
  // Orders, Tickets & Reservation Requests (Visitor/Fan -> Admin)
  // =========================================================
  app.post('/api/orders', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const fanPayload = verifyFanToken(token);
    const body = (req.body || {}) as Record<string, unknown>;

    const orderTypeRaw = typeof body.orderType === 'string' ? body.orderType : 'merch_order';
    const orderType = (
      VALID_ORDER_TYPES.has(orderTypeRaw) ? orderTypeRaw : 'merch_order'
    ) as StoredOrderRequest['orderType'];

    const itemTitle =
      typeof body.itemTitle === 'string' ? body.itemTitle.trim().slice(0, 250) : '';
    const quantityNum = Number(body.quantity ?? 1);
    const quantity = Number.isFinite(quantityNum)
      ? Math.min(20, Math.max(1, Math.round(quantityNum)))
      : 1;
    const customerName =
      typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 120) : '';
    const customerEmail =
      typeof body.customerEmail === 'string' ? body.customerEmail.trim().toLowerCase() : '';

    if (!itemTitle) {
      res.status(400).json({ error: 'Item or event title is required.' });
      return;
    }
    if (!customerName) {
      res.status(400).json({ error: 'Please provide your full name.' });
      return;
    }
    if (!EMAIL_REGEX.test(customerEmail) || customerEmail.length > 150) {
      res.status(400).json({ error: 'Please enter a valid email address for order confirmation.' });
      return;
    }

    const matchedMember = memberRecords.find((r) => r.email === customerEmail);
    const resolvedMemberUid =
      fanPayload?.uid ||
      (typeof body.memberUid === 'string' && body.memberUid.trim()
        ? body.memberUid.trim().slice(0, 128)
        : matchedMember?.uid);

    const now = new Date().toISOString();
    const orderId = `ord-${crypto.randomBytes(8).toString('hex')}`;
    const referenceCode = createOrderReference(orderType);

    const priceLabel =
      typeof body.priceLabel === 'string' && body.priceLabel.trim()
        ? body.priceLabel.trim().slice(0, 100)
        : undefined;
    const city =
      typeof body.city === 'string' && body.city.trim()
        ? body.city.trim().slice(0, 100)
        : undefined;
    const customerPhone =
      typeof body.customerPhone === 'string' && body.customerPhone.trim()
        ? body.customerPhone.trim().slice(0, 50)
        : undefined;
    const shippingAddress =
      typeof body.shippingAddress === 'string' && body.shippingAddress.trim()
        ? body.shippingAddress.trim().slice(0, 500)
        : undefined;
    const notes =
      typeof body.notes === 'string' && body.notes.trim()
        ? body.notes.trim().slice(0, 2000)
        : undefined;
    const itemId =
      typeof body.itemId === 'string' && body.itemId.trim()
        ? body.itemId.trim().slice(0, 128)
        : undefined;

    let createdConversation: StoredChatConversation | null = null;
    const shouldOpenChat = Boolean(body.openChat ?? true);

    if (shouldOpenChat) {
      const convId = `conv-${crypto.randomBytes(8).toString('hex')}`;
      const threadMemberUid = resolvedMemberUid || `visitor-${crypto.randomBytes(6).toString('hex')}`;
      const summaryLines = [
        `New ${orderType.replace('_', ' ').toUpperCase()} submitted via officialdanamusic.online`,
        `Reference: ${referenceCode}`,
        `Item / Show: ${itemTitle}`,
        `Quantity: ${quantity}${priceLabel ? ` (${priceLabel})` : ''}`,
        city ? `City / Region: ${city}` : null,
        customerPhone ? `Phone: ${customerPhone}` : null,
        shippingAddress ? `Shipping Address: ${shippingAddress}` : null,
        notes ? `Notes: ${notes}` : null,
      ]
        .filter(Boolean)
        .join('\n');

      createdConversation = {
        id: convId,
        memberUid: threadMemberUid,
        memberName: customerName,
        memberEmail: customerEmail,
        subject: `${referenceCode} · ${itemTitle}`.slice(0, 200),
        status: 'open',
        requestedByMember: true,
        initiatedByAdmin: false,
        lastMessage: summaryLines.slice(0, 300),
        lastMessageAt: now,
        createdAt: now,
      };
      chatStore.conversations.unshift(createdConversation);
      chatStore.messages.push({
        id: `msg-${crypto.randomBytes(8).toString('hex')}`,
        convId,
        senderUid: threadMemberUid,
        senderRole: 'member',
        senderName: customerName,
        body: summaryLines,
        createdAt: now,
      });
      saveChatsStore(chatStore);
    }

    const order: StoredOrderRequest = {
      id: orderId,
      referenceCode,
      orderType,
      ...(itemId ? { itemId } : {}),
      itemTitle,
      quantity,
      ...(priceLabel ? { priceLabel } : {}),
      ...(city ? { city } : {}),
      customerName,
      customerEmail,
      ...(customerPhone ? { customerPhone } : {}),
      ...(shippingAddress ? { shippingAddress } : {}),
      ...(notes ? { notes } : {}),
      ...(resolvedMemberUid ? { memberUid: resolvedMemberUid } : {}),
      status: 'pending_review',
      ...(createdConversation ? { conversationId: createdConversation.id } : {}),
      createdAt: now,
      updatedAt: now,
    };

    ordersStore.unshift(order);
    saveOrdersStore(ordersStore);

    if (resolvedMemberUid) {
      notificationsStore.unshift({
        id: `ntf-${crypto.randomBytes(6).toString('hex')}`,
        uid: resolvedMemberUid,
        type: orderType === 'ticket_order' || orderType === 'vip_experience' ? 'show_on_sale' : 'offer',
        title: `Request Routed to Management: ${referenceCode}`,
        body: `Your request for "${itemTitle}" (x${quantity}) is queued for confirmation at officialdanamusic.online.`,
        link: '/account',
        channel: 'in_app',
        createdAt: now,
      });
      saveNotificationsStore(notificationsStore);
    }

    appendAudit({
      actorUid: resolvedMemberUid || 'visitor',
      actorEmail: customerEmail,
      actorRole: resolvedMemberUid ? 'member' : 'visitor',
      action: 'ORDER_SUBMITTED',
      targetCollection: 'orders',
      targetId: orderId,
      details: { referenceCode, orderType, itemTitle, quantity },
    });

    res.status(201).json({ order, conversation: createdConversation });
  });

  app.get('/api/orders', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const adminPayload = verifyAdminToken(token);
    if (adminPayload) {
      res.json({ orders: ordersStore });
      return;
    }
    const fanPayload = verifyFanToken(token);
    if (fanPayload) {
      res.json({
        orders: ordersStore.filter((o) =>
          isFanOwner(fanPayload, o.memberUid, o.customerEmail)
        ),
      });
      return;
    }
    res.status(401).json({ error: 'Authentication required to inspect orders.' });
  });

  app.patch('/api/orders/:id', requireAdminAuth, (req: Request, res: Response) => {
    const order = ordersStore.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order request not found.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.status === 'string' && VALID_ORDER_STATUSES.has(body.status)) {
      order.status = body.status as StoredOrderRequest['status'];
    }
    if (typeof body.adminNotes === 'string') {
      order.adminNotes = body.adminNotes.trim().slice(0, 2000);
    }
    if (typeof body.fulfillmentCode === 'string') {
      order.fulfillmentCode = body.fulfillmentCode.trim().slice(0, 120);
    }
    order.updatedAt = new Date().toISOString();
    saveOrdersStore(ordersStore);

    if (order.memberUid) {
      notificationsStore.unshift({
        id: `ntf-${crypto.randomBytes(6).toString('hex')}`,
        uid: order.memberUid,
        type: 'message_reply',
        title: `Order ${order.referenceCode}: ${order.status.replace('_', ' ').toUpperCase()}`,
        body:
          order.adminNotes ||
          `Your request for ${order.itemTitle} is now marked "${order.status.replace('_', ' ')}".`,
        link: '/account',
        channel: 'in_app',
        createdAt: order.updatedAt,
      });
      saveNotificationsStore(notificationsStore);
    }

    appendAudit({
      actorUid: 'dana-admin',
      actorEmail: 'management@officialdanamusic.online',
      actorRole: 'super_admin',
      action: 'ORDER_UPDATED',
      targetCollection: 'orders',
      targetId: order.id,
      details: {
        referenceCode: order.referenceCode,
        status: order.status,
        fulfillmentCode: order.fulfillmentCode,
      },
    });

    res.json({ order });
  });

  app.delete('/api/orders/:id', requireAdminAuth, (req: Request, res: Response) => {
    const idx = ordersStore.findIndex((o) => o.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Order request not found.' });
      return;
    }
    const [removed] = ordersStore.splice(idx, 1);
    saveOrdersStore(ordersStore);
    appendAudit({
      actorUid: 'dana-admin',
      actorEmail: 'management@officialdanamusic.online',
      actorRole: 'super_admin',
      action: 'ORDER_DELETED',
      targetCollection: 'orders',
      targetId: removed.id,
      details: { referenceCode: removed.referenceCode },
    });
    res.json({ deleted: true, id: removed.id });
  });

  // =========================================================
  // Inquiries Routes (Fans, Press, Booking -> Admin)
  // =========================================================
  app.post('/api/inquiries', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const categoryRaw = typeof body.category === 'string' ? body.category : 'fans';
    const category = (
      VALID_INQUIRY_CATEGORIES.has(categoryRaw) ? categoryRaw : 'fans'
    ) as StoredInquiry['category'];

    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 100) : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 3000) : '';

    if (!name || !EMAIL_REGEX.test(email) || !message) {
      res.status(400).json({ error: 'Name, valid email, and message are required.' });
      return;
    }

    const now = new Date().toISOString();
    const inquiry: StoredInquiry = {
      id: `inq-${crypto.randomBytes(8).toString('hex')}`,
      category,
      name,
      email,
      ...(typeof body.city === 'string' && body.city.trim()
        ? { city: body.city.trim().slice(0, 100) }
        : {}),
      ...(typeof body.topic === 'string' && body.topic.trim()
        ? { topic: body.topic.trim().slice(0, 120) }
        : {}),
      message,
      ...(typeof body.outlet === 'string' && body.outlet.trim()
        ? { outlet: body.outlet.trim().slice(0, 150) }
        : {}),
      ...(typeof body.deadline === 'string' && body.deadline.trim()
        ? { deadline: body.deadline.trim().slice(0, 50) }
        : {}),
      ...(typeof body.requestType === 'string' && body.requestType.trim()
        ? { requestType: body.requestType.trim().slice(0, 100) }
        : {}),
      ...(typeof body.proposedDate === 'string' && body.proposedDate.trim()
        ? { proposedDate: body.proposedDate.trim().slice(0, 50) }
        : {}),
      ...(typeof body.venueName === 'string' && body.venueName.trim()
        ? { venueName: body.venueName.trim().slice(0, 150) }
        : {}),
      ...(typeof body.capacity === 'string' && body.capacity.trim()
        ? { capacity: body.capacity.trim().slice(0, 50) }
        : {}),
      ...(typeof body.budgetRange === 'string' && body.budgetRange.trim()
        ? { budgetRange: body.budgetRange.trim().slice(0, 100) }
        : {}),
      status: 'new',
      createdAt: now,
    };

    inquiriesStore.unshift(inquiry);
    saveInquiriesStore(inquiriesStore);
    appendAudit({
      actorUid: 'visitor',
      actorEmail: email,
      actorRole: 'visitor',
      action: 'INQUIRY_SUBMITTED',
      targetCollection: 'inquiries',
      targetId: inquiry.id,
      details: { category, name },
    });

    res.status(201).json({ inquiry });
  });

  app.get('/api/inquiries', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const adminPayload = verifyAdminToken(token);
    if (adminPayload) {
      res.json({ inquiries: inquiriesStore });
      return;
    }
    const fanPayload = verifyFanToken(token);
    if (fanPayload) {
      res.json({
        inquiries: inquiriesStore.filter(
          (i) => i.email.trim().toLowerCase() === fanPayload.email.trim().toLowerCase()
        ),
      });
      return;
    }
    res.status(401).json({ error: 'Authentication required.' });
  });

  app.patch('/api/inquiries/:id', requireAdminAuth, (req: Request, res: Response) => {
    const inq = inquiriesStore.find((i) => i.id === req.params.id);
    if (!inq) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.status === 'string' && VALID_INQUIRY_STATUSES.has(body.status)) {
      inq.status = body.status as StoredInquiry['status'];
    }
    if (typeof body.internalNotes === 'string') {
      inq.internalNotes = body.internalNotes.trim().slice(0, 2000);
    }
    if (typeof body.assigneeUid === 'string') {
      inq.assigneeUid = body.assigneeUid.trim().slice(0, 128);
    }
    saveInquiriesStore(inquiriesStore);
    appendAudit({
      actorUid: 'dana-admin',
      actorEmail: 'management@officialdanamusic.online',
      actorRole: 'super_admin',
      action: 'INQUIRY_UPDATED',
      targetCollection: 'inquiries',
      targetId: inq.id,
      details: { status: inq.status },
    });
    res.json({ inquiry: inq });
  });

  app.delete('/api/inquiries/:id', requireAdminAuth, (req: Request, res: Response) => {
    const idx = inquiriesStore.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    const [removed] = inquiriesStore.splice(idx, 1);
    saveInquiriesStore(inquiriesStore);
    appendAudit({
      actorUid: 'dana-admin',
      actorEmail: 'management@officialdanamusic.online',
      actorRole: 'super_admin',
      action: 'INQUIRY_DELETED',
      targetCollection: 'inquiries',
      targetId: removed.id,
    });
    res.json({ deleted: true, id: removed.id });
  });

  // =========================================================
  // Notifications Routes
  // =========================================================
  app.get('/api/notifications', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const adminPayload = verifyAdminToken(token);
    if (adminPayload) {
      res.json({ notifications: notificationsStore.slice(0, 500) });
      return;
    }
    const fanPayload = verifyFanToken(token);
    if (fanPayload) {
      res.json({
        notifications: notificationsStore.filter((n) => n.uid === fanPayload.uid),
      });
      return;
    }
    res.status(401).json({ error: 'Authentication required.' });
  });

  app.post('/api/notifications', requireAdminAuth, (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const uid = typeof body.uid === 'string' ? body.uid.trim().slice(0, 128) : '';
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 200) : '';
    const msgBody = typeof body.body === 'string' ? body.body.trim().slice(0, 1000) : '';
    if (!uid || !title || !msgBody) {
      res.status(400).json({ error: 'Recipient uid, title, and body are required.' });
      return;
    }
    const notif: StoredNotification = {
      id: `ntf-${crypto.randomBytes(6).toString('hex')}`,
      uid,
      type: (typeof body.type === 'string' ? body.type : 'news') as StoredNotification['type'],
      title,
      body: msgBody,
      ...(typeof body.link === 'string' && body.link.trim()
        ? { link: body.link.trim().slice(0, 300) }
        : {}),
      channel: 'in_app',
      createdAt: new Date().toISOString(),
    };
    notificationsStore.unshift(notif);
    saveNotificationsStore(notificationsStore);
    res.status(201).json({ notification: notif });
  });

  app.post('/api/notifications/broadcast', requireAdminAuth, (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 200) : '';
    const msgBody = typeof body.body === 'string' ? body.body.trim().slice(0, 1000) : '';
    const cityId = typeof body.cityId === 'string' ? body.cityId.trim() : '';
    const segment = typeof body.segment === 'string' ? body.segment.trim() : '';

    if (!title || !msgBody) {
      res.status(400).json({ error: 'Title and message body are required.' });
      return;
    }

    const targets = memberRecords
      .map((r) => r.member)
      .filter((m) => normalizeMemberStatus(m.status) === 'active')
      .filter((m) => (!cityId || m.cityId === cityId) && (!segment || m.segments.includes(segment)));

    const now = new Date().toISOString();
    const created: StoredNotification[] = targets.map((m) => ({
      id: `ntf-${crypto.randomBytes(6).toString('hex')}`,
      uid: m.uid,
      type: (typeof body.type === 'string' ? body.type : 'news') as StoredNotification['type'],
      title,
      body: msgBody,
      ...(typeof body.link === 'string' && body.link.trim()
        ? { link: body.link.trim().slice(0, 300) }
        : {}),
      channel: 'in_app',
      createdAt: now,
    }));

    notificationsStore.unshift(...created);
    saveNotificationsStore(notificationsStore);
    appendAudit({
      actorUid: 'dana-admin',
      actorEmail: 'management@officialdanamusic.online',
      actorRole: 'super_admin',
      action: 'BROADCAST_NOTIFICATION',
      targetCollection: 'notifications',
      targetId: 'broadcast',
      details: { count: created.length, cityId, segment },
    });

    res.status(201).json({ count: created.length, notifications: created });
  });

  app.patch('/api/notifications/:id/read', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const adminPayload = verifyAdminToken(token);
    const fanPayload = verifyFanToken(token);
    if (!adminPayload && !fanPayload) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const notif = notificationsStore.find((n) => n.id === req.params.id);
    if (!notif) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    if (!adminPayload && fanPayload && notif.uid !== fanPayload.uid) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    notif.readAt = new Date().toISOString();
    saveNotificationsStore(notificationsStore);
    res.json({ notification: notif });
  });

  // =========================================================
  // Audit Log & CMS Overrides Routes
  // =========================================================
  app.get('/api/audit-logs', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ logs: auditStore.slice(0, 500) });
  });

  app.post('/api/audit-logs', requireAdminAuth, (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const log = appendAudit({
      actorUid: typeof body.actorUid === 'string' ? body.actorUid : 'dana-admin',
      actorEmail:
        typeof body.actorEmail === 'string'
          ? body.actorEmail
          : 'management@officialdanamusic.online',
      actorRole: typeof body.actorRole === 'string' ? body.actorRole : 'super_admin',
      action: typeof body.action === 'string' ? body.action.slice(0, 100) : 'ADMIN_ACTION',
      targetCollection:
        typeof body.targetCollection === 'string'
          ? body.targetCollection.slice(0, 100)
          : 'cms',
      targetId: typeof body.targetId === 'string' ? body.targetId.slice(0, 128) : 'global',
      details:
        body.details && typeof body.details === 'object'
          ? (body.details as Record<string, unknown>)
          : undefined,
    });
    res.status(201).json({ log });
  });

  app.get('/api/cms', (_req: Request, res: Response) => {
    res.json({ cms: cmsStore });
  });

  app.put('/api/cms/:section', requireAdminAuth, (req: Request, res: Response) => {
    const section = req.params.section;
    if (!VALID_CMS_SECTIONS.has(section)) {
      res.status(400).json({ error: 'Unknown CMS section.' });
      return;
    }
    const payload = (req.body || {}) as { data?: unknown };
    if (payload.data === undefined) {
      res.status(400).json({ error: 'Missing CMS data payload.' });
      return;
    }
    cmsStore[section] = payload.data;
    saveCmsStore(cmsStore);
    res.json({ section, data: cmsStore[section] });
  });

  // =========================================================
  // Server-backed Chat & Document Sync (Admin / Member)
  // =========================================================
  app.get('/api/chats', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const adminPayload = verifyAdminToken(token);
    if (adminPayload) {
      res.json({ conversations: chatStore.conversations });
      return;
    }
    const fanPayload = verifyFanToken(token);
    if (fanPayload) {
      res.json({
        conversations: chatStore.conversations.filter((c) =>
          isFanOwner(fanPayload, c.memberUid, c.memberEmail)
        ),
      });
      return;
    }
    res.status(401).json({ error: 'Authentication required.' });
  });

  app.get('/api/chats/:convId/messages', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const adminPayload = verifyAdminToken(token);
    const fanPayload = verifyFanToken(token);
    const conv = chatStore.conversations.find((c) => c.id === req.params.convId);
    if (!conv) {
      res.json({ messages: [] });
      return;
    }
    if (
      !adminPayload &&
      (!fanPayload || !isFanOwner(fanPayload, conv.memberUid, conv.memberEmail))
    ) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    res.json({
      messages: chatStore.messages
        .filter((m) => m.convId === conv.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    });
  });

  app.post('/api/chats', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const adminPayload = verifyAdminToken(token);
    const fanPayload = verifyFanToken(token);
    if (!adminPayload && !fanPayload) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const memberUid = adminPayload
      ? String(body.memberUid || '')
      : (fanPayload as FanTokenPayload).uid;
    const subject =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 200)
        : 'Diary Club Support & Inquiry';
    const initialBody = typeof body.message === 'string' ? body.message.trim().slice(0, 4000) : '';

    if (!memberUid) {
      res.status(400).json({ error: 'Missing member identifier.' });
      return;
    }

    const now = new Date().toISOString();
    const convId = `conv-${crypto.randomBytes(8).toString('hex')}`;
    const conv: StoredChatConversation = {
      id: convId,
      memberUid,
      memberName:
        typeof body.memberName === 'string' && body.memberName.trim()
          ? body.memberName.trim().slice(0, 100)
          : 'Diary Club Member',
      memberEmail:
        typeof body.memberEmail === 'string'
          ? body.memberEmail.trim().slice(0, 150)
          : fanPayload?.email || '',
      subject,
      status: 'open',
      initiatedByAdmin: Boolean(adminPayload),
      requestedByMember: Boolean(!adminPayload),
      cityId: typeof body.cityId === 'string' ? body.cityId : null,
      segmentSnapshot: Array.isArray(body.segmentSnapshot) ? body.segmentSnapshot : [],
      lastMessage: initialBody,
      lastMessageAt: now,
      createdAt: now,
    };

    chatStore.conversations.unshift(conv);

    if (initialBody || body.mediaAttachment || body.documentAttachment) {
      chatStore.messages.push({
        id: `msg-${crypto.randomBytes(8).toString('hex')}`,
        convId,
        senderUid: adminPayload ? 'admin' : memberUid,
        senderRole: adminPayload ? 'team' : 'member',
        senderName: adminPayload
          ? 'DANA Official Management'
          : conv.memberName || 'Diary Club Member',
        body: initialBody,
        createdAt: now,
        ...(body.mediaAttachment ? { mediaAttachment: body.mediaAttachment } : {}),
        ...(body.documentAttachment ? { documentAttachment: body.documentAttachment } : {}),
      });
    }

    saveChatsStore(chatStore);
    res.status(201).json({ conversation: conv });
  });

  app.patch('/api/chats/:convId', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const adminPayload = verifyAdminToken(token);
    const fanPayload = verifyFanToken(token);
    const conv = chatStore.conversations.find((c) => c.id === req.params.convId);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    if (
      !adminPayload &&
      (!fanPayload || !isFanOwner(fanPayload, conv.memberUid, conv.memberEmail))
    ) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.status === 'string' && ['open', 'waiting', 'closed'].includes(body.status)) {
      if (adminPayload || body.status !== 'closed') {
        conv.status = body.status as StoredChatConversation['status'];
      }
    }
    if (adminPayload && typeof body.subject === 'string' && body.subject.trim()) {
      conv.subject = body.subject.trim().slice(0, 200);
    }
    saveChatsStore(chatStore);
    res.json({ conversation: conv });
  });

  app.delete('/api/chats/:convId', requireAdminAuth, (req: Request, res: Response) => {
    const idx = chatStore.conversations.findIndex((c) => c.id === req.params.convId);
    if (idx === -1) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    const [removed] = chatStore.conversations.splice(idx, 1);
    chatStore.messages = chatStore.messages.filter((m) => m.convId !== removed.id);
    saveChatsStore(chatStore);
    res.json({ deleted: true, id: removed.id });
  });

  app.post('/api/chats/:convId/messages', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const adminPayload = verifyAdminToken(token);
    const fanPayload = verifyFanToken(token);
    const conv = chatStore.conversations.find((c) => c.id === req.params.convId);

    if (!conv) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    if (
      !adminPayload &&
      (!fanPayload || !isFanOwner(fanPayload, conv.memberUid, conv.memberEmail))
    ) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const msgText = typeof body.body === 'string' ? body.body.trim().slice(0, 4000) : '';
    if (!msgText && !body.mediaAttachment && !body.documentAttachment) {
      res.status(400).json({ error: 'Message content cannot be empty.' });
      return;
    }

    const now = new Date().toISOString();
    const msg: StoredChatMessage = {
      id: `msg-${crypto.randomBytes(8).toString('hex')}`,
      convId: conv.id,
      senderUid: adminPayload ? 'admin' : (fanPayload as FanTokenPayload).uid,
      senderRole: adminPayload ? 'team' : 'member',
      senderName:
        typeof body.senderName === 'string' && body.senderName.trim()
          ? body.senderName.trim().slice(0, 120)
          : adminPayload
          ? 'DANA Official Management'
          : conv.memberName || 'Diary Club Member',
      body: msgText,
      createdAt: now,
      ...(body.mediaAttachment ? { mediaAttachment: body.mediaAttachment } : {}),
      ...(body.documentAttachment ? { documentAttachment: body.documentAttachment } : {}),
    };

    chatStore.messages.push(msg);
    conv.lastMessage = msgText || '[Attachment]';
    conv.lastMessageAt = now;
    conv.status = adminPayload ? 'waiting' : 'open';
    saveChatsStore(chatStore);

    if (adminPayload && conv.memberUid) {
      notificationsStore.unshift({
        id: `ntf-${crypto.randomBytes(6).toString('hex')}`,
        uid: conv.memberUid,
        type: 'message_reply',
        title: `New Management Reply: ${conv.subject}`,
        body: msgText.slice(0, 160) || 'DANA Official Management sent you an official document or update.',
        link: '/account',
        channel: 'in_app',
        createdAt: now,
      });
      saveNotificationsStore(notificationsStore);
    }

    res.status(201).json({ message: msg, conversation: conv });
  });

  app.patch('/api/chats/:convId/messages/:msgId', requireAdminAuth, (req: Request, res: Response) => {
    const msg = chatStore.messages.find(
      (m) => m.convId === req.params.convId && m.id === req.params.msgId
    );
    if (!msg) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.hidden === 'boolean') {
      msg.hidden = body.hidden;
    }
    if (typeof body.hiddenReason === 'string') {
      msg.hiddenReason = body.hiddenReason.trim().slice(0, 200);
    }
    saveChatsStore(chatStore);
    res.json({ message: msg });
  });

  // =========================================================
  // Optional Admin Console Password Lock, Reset & Recovery
  // =========================================================
  app.get('/api/admin/lock-status', (_req: Request, res: Response) => {
    res.json({
      enabled: activeAdminLock.enabled,
      hasPassword: Boolean(activeAdminLock.passwordHash),
      hasRecoveryWord: Boolean(activeAdminLock.recoveryHash),
      updatedAt: activeAdminLock.updatedAt,
    });
  });

  app.post('/api/admin/open-session', (_req: Request, res: Response) => {
    if (activeAdminLock.enabled && activeAdminLock.passwordHash) {
      res.status(403).json({
        error: 'Admin password protection is currently enabled.',
        lockEnabled: true,
      });
      return;
    }

    const { token, expiresAt } = signAdminToken();
    res.json({
      authenticated: true,
      lockEnabled: false,
      token,
      expiresAt,
      passcodeUpdatedAt: activeAdminLock.updatedAt,
    });
  });

  app.post('/api/admin/verify-passcode', (req: Request, res: Response) => {
    if (!activeAdminLock.enabled || !activeAdminLock.passwordHash) {
      const { token, expiresAt } = signAdminToken();
      res.json({
        authenticated: true,
        lockEnabled: false,
        token,
        expiresAt,
        passcodeUpdatedAt: activeAdminLock.updatedAt,
      });
      return;
    }

    const ipKey = `admin:${getClientIp(req)}`;
    if (isRateLimited(ipKey)) {
      res.status(429).json({
        error: 'Too many incorrect password attempts. Please wait 5 minutes or use your recovery word.',
      });
      return;
    }

    const rawPassword =
      typeof req.body?.password === 'string'
        ? req.body.password
        : typeof req.body?.passcode === 'string'
        ? req.body.passcode
        : typeof req.body?.passcode === 'number'
        ? String(req.body.passcode)
        : '';

    if (rawPassword.length < ADMIN_PASSWORD_MIN_LEN || rawPassword.length > ADMIN_PASSWORD_MAX_LEN) {
      res.status(400).json({
        error: `Admin password must be between ${ADMIN_PASSWORD_MIN_LEN} and ${ADMIN_PASSWORD_MAX_LEN} characters.`,
      });
      return;
    }

    if (!verifyPasswordAgainstActive(rawPassword)) {
      recordFailedAttempt(ipKey);
      res.status(401).json({
        error: 'Incorrect admin password. Please check and try again, or use your recovery word.',
      });
      return;
    }

    clearFailedAttempts(ipKey);
    const { token, expiresAt } = signAdminToken();
    res.json({
      authenticated: true,
      lockEnabled: true,
      token,
      expiresAt,
      passcodeUpdatedAt: activeAdminLock.updatedAt,
    });
  });

  app.post('/api/admin/recover-password', (req: Request, res: Response) => {
    if (!activeAdminLock.enabled || !activeAdminLock.recoveryHash) {
      res.status(400).json({
        error: 'No recovery word is configured on this admin lock.',
      });
      return;
    }

    const ipKey = `admin-recovery:${getClientIp(req)}`;
    if (isRateLimited(ipKey)) {
      res.status(429).json({
        error: 'Too many recovery attempts. Please wait 5 minutes before trying again.',
      });
      return;
    }

    const recoveryWord =
      typeof req.body?.recoveryWord === 'string' ? req.body.recoveryWord : '';
    const action = req.body?.action === 'disable_lock' ? 'disable_lock' : 'reset_password';

    if (!verifyRecoveryWordAgainstActive(recoveryWord)) {
      recordFailedAttempt(ipKey);
      res.status(401).json({
        error: 'Recovery word did not match. Check spelling and try again.',
      });
      return;
    }

    clearFailedAttempts(ipKey);
    const now = new Date().toISOString();

    if (action === 'disable_lock') {
      const nextVer = passcodeVersion + 1;
      activeAdminLock = {
        enabled: false,
        updatedAt: now,
        version: nextVer,
      };
      passcodeVersion = nextVer;
      saveAdminLockRecord(activeAdminLock);

      appendAudit({
        actorUid: 'dana-admin',
        actorEmail: 'management@officialdanamusic.online',
        actorRole: 'super_admin',
        action: 'RECOVER_DISABLE_ADMIN_LOCK',
        targetCollection: 'admin_security',
        targetId: 'admin_lock',
        details: { enabled: false },
      });

      const { token, expiresAt } = signAdminToken();
      res.json({
        recovered: true,
        lockEnabled: false,
        hasPassword: false,
        hasRecoveryWord: false,
        token,
        expiresAt,
        passcodeUpdatedAt: now,
      });
      return;
    }

    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';
    const newRecoveryWord =
      typeof req.body?.newRecoveryWord === 'string' ? req.body.newRecoveryWord : '';

    if (newPassword.length < ADMIN_PASSWORD_MIN_LEN || newPassword.length > ADMIN_PASSWORD_MAX_LEN) {
      res.status(400).json({
        error: `New password must be between ${ADMIN_PASSWORD_MIN_LEN} and ${ADMIN_PASSWORD_MAX_LEN} characters.`,
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'New password and confirmation do not match.' });
      return;
    }

    const nextVer = passcodeVersion + 1;
    const passwordSalt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashSecret(newPassword, passwordSalt);

    let recoverySalt = activeAdminLock.recoverySalt;
    let recoveryHash = activeAdminLock.recoveryHash;
    if (newRecoveryWord.trim().length >= RECOVERY_WORD_MIN_LEN) {
      const norm = normalizeRecoveryWord(newRecoveryWord);
      if (norm.length <= RECOVERY_WORD_MAX_LEN) {
        recoverySalt = crypto.randomBytes(16).toString('hex');
        recoveryHash = hashSecret(norm, recoverySalt);
      }
    }

    activeAdminLock = {
      enabled: true,
      passwordSalt,
      passwordHash,
      recoverySalt,
      recoveryHash,
      updatedAt: now,
      version: nextVer,
    };
    passcodeVersion = nextVer;
    saveAdminLockRecord(activeAdminLock);

    appendAudit({
      actorUid: 'dana-admin',
      actorEmail: 'management@officialdanamusic.online',
      actorRole: 'super_admin',
      action: 'RECOVER_RESET_ADMIN_PASSWORD',
      targetCollection: 'admin_security',
      targetId: 'admin_lock',
      details: { enabled: true },
    });

    const { token, expiresAt } = signAdminToken();
    res.json({
      recovered: true,
      lockEnabled: true,
      hasPassword: true,
      hasRecoveryWord: true,
      token,
      expiresAt,
      passcodeUpdatedAt: now,
    });
  });

  app.get('/api/admin/session', requireAdminAuth, (_req: Request, res: Response) => {
    const payload = res.locals.adminSession as AdminTokenPayload;
    res.json({
      authenticated: true,
      role: payload.role,
      lockEnabled: activeAdminLock.enabled,
      hasPassword: Boolean(activeAdminLock.passwordHash),
      hasRecoveryWord: Boolean(activeAdminLock.recoveryHash),
      expiresAt: new Date(payload.exp).toISOString(),
      passcodeUpdatedAt: activeAdminLock.updatedAt,
    });
  });

  app.post('/api/admin/lock-settings', requireAdminAuth, (req: Request, res: Response) => {
    const action = typeof req.body?.action === 'string' ? req.body.action : 'set';
    const now = new Date().toISOString();

    if (action === 'clear') {
      const nextVer = passcodeVersion + 1;
      activeAdminLock = {
        enabled: false,
        updatedAt: now,
        version: nextVer,
      };
      passcodeVersion = nextVer;
      saveAdminLockRecord(activeAdminLock);

      appendAudit({
        actorUid: 'dana-admin',
        actorEmail: 'management@officialdanamusic.online',
        actorRole: 'super_admin',
        action: 'CLEAR_ADMIN_PASSWORD',
        targetCollection: 'admin_security',
        targetId: 'admin_lock',
        details: { enabled: false },
      });

      const { token, expiresAt } = signAdminToken();
      res.json({
        updated: true,
        lockEnabled: false,
        hasPassword: false,
        hasRecoveryWord: false,
        token,
        expiresAt,
        passcodeUpdatedAt: now,
      });
      return;
    }

    if (action === 'disable') {
      const nextVer = passcodeVersion + 1;
      activeAdminLock = {
        ...activeAdminLock,
        enabled: false,
        updatedAt: now,
        version: nextVer,
      };
      passcodeVersion = nextVer;
      saveAdminLockRecord(activeAdminLock);

      appendAudit({
        actorUid: 'dana-admin',
        actorEmail: 'management@officialdanamusic.online',
        actorRole: 'super_admin',
        action: 'DISABLE_ADMIN_LOCK',
        targetCollection: 'admin_security',
        targetId: 'admin_lock',
        details: { enabled: false },
      });

      const { token, expiresAt } = signAdminToken();
      res.json({
        updated: true,
        lockEnabled: false,
        hasPassword: Boolean(activeAdminLock.passwordHash),
        hasRecoveryWord: Boolean(activeAdminLock.recoveryHash),
        token,
        expiresAt,
        passcodeUpdatedAt: now,
      });
      return;
    }

    if (action === 'enable') {
      if (!activeAdminLock.passwordHash || !activeAdminLock.recoveryHash) {
        res.status(400).json({
          error: 'Please set an admin password and recovery word first before turning lock ON.',
        });
        return;
      }
      const nextVer = passcodeVersion + 1;
      activeAdminLock = {
        ...activeAdminLock,
        enabled: true,
        updatedAt: now,
        version: nextVer,
      };
      passcodeVersion = nextVer;
      saveAdminLockRecord(activeAdminLock);

      appendAudit({
        actorUid: 'dana-admin',
        actorEmail: 'management@officialdanamusic.online',
        actorRole: 'super_admin',
        action: 'ENABLE_ADMIN_LOCK',
        targetCollection: 'admin_security',
        targetId: 'admin_lock',
        details: { enabled: true },
      });

      const { token, expiresAt } = signAdminToken();
      res.json({
        updated: true,
        lockEnabled: true,
        hasPassword: true,
        hasRecoveryWord: true,
        token,
        expiresAt,
        passcodeUpdatedAt: now,
      });
      return;
    }

    if (action === 'update_recovery') {
      const recoveryWordRaw =
        typeof req.body?.recoveryWord === 'string' ? req.body.recoveryWord : '';
      const normalizedRecovery = normalizeRecoveryWord(recoveryWordRaw);
      if (normalizedRecovery.length < RECOVERY_WORD_MIN_LEN) {
        res.status(400).json({
          error: `Recovery phrase must be at least ${RECOVERY_WORD_MIN_LEN} characters.`,
        });
        return;
      }
      if (normalizedRecovery.length > RECOVERY_WORD_MAX_LEN) {
        res.status(400).json({
          error: `Recovery phrase cannot exceed ${RECOVERY_WORD_MAX_LEN} characters.`,
        });
        return;
      }

      const nextVer = passcodeVersion + 1;
      const recoverySalt = crypto.randomBytes(16).toString('hex');
      const recoveryHash = hashSecret(normalizedRecovery, recoverySalt);

      activeAdminLock = {
        ...activeAdminLock,
        recoverySalt,
        recoveryHash,
        updatedAt: now,
        version: nextVer,
      };
      passcodeVersion = nextVer;
      saveAdminLockRecord(activeAdminLock);

      appendAudit({
        actorUid: 'dana-admin',
        actorEmail: 'management@officialdanamusic.online',
        actorRole: 'super_admin',
        action: 'UPDATE_ADMIN_RECOVERY_PHRASE',
        targetCollection: 'admin_security',
        targetId: 'admin_lock',
        details: { enabled: activeAdminLock.enabled },
      });

      const { token, expiresAt } = signAdminToken();
      res.json({
        updated: true,
        lockEnabled: activeAdminLock.enabled,
        hasPassword: Boolean(activeAdminLock.passwordHash),
        hasRecoveryWord: true,
        token,
        expiresAt,
        passcodeUpdatedAt: now,
      });
      return;
    }

    // action === 'set' (set or reset password + recovery word)
    const password =
      typeof req.body?.password === 'string'
        ? req.body.password
        : typeof req.body?.newPasscode === 'string'
        ? req.body.newPasscode
        : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string'
        ? req.body.confirmPassword
        : typeof req.body?.confirmPasscode === 'string'
        ? req.body.confirmPasscode
        : '';
    const recoveryWordRaw =
      typeof req.body?.recoveryWord === 'string' ? req.body.recoveryWord : '';
    const normalizedRecovery = normalizeRecoveryWord(recoveryWordRaw);

    if (password.length < ADMIN_PASSWORD_MIN_LEN || password.length > ADMIN_PASSWORD_MAX_LEN) {
      res.status(400).json({
        error: `Admin password must be between ${ADMIN_PASSWORD_MIN_LEN} and ${ADMIN_PASSWORD_MAX_LEN} characters.`,
      });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Password and confirmation password do not match.' });
      return;
    }

    const hasExistingRecovery = Boolean(activeAdminLock.recoverySalt && activeAdminLock.recoveryHash);
    if (!hasExistingRecovery && normalizedRecovery.length < RECOVERY_WORD_MIN_LEN) {
      res.status(400).json({
        error: `Please enter a recovery word (at least ${RECOVERY_WORD_MIN_LEN} characters) so you can recover access if needed.`,
      });
      return;
    }
    if (normalizedRecovery.length > 0 && normalizedRecovery.length < RECOVERY_WORD_MIN_LEN) {
      res.status(400).json({
        error: `Recovery word must be at least ${RECOVERY_WORD_MIN_LEN} characters.`,
      });
      return;
    }
    if (normalizedRecovery.length > RECOVERY_WORD_MAX_LEN) {
      res.status(400).json({
        error: `Recovery word cannot exceed ${RECOVERY_WORD_MAX_LEN} characters.`,
      });
      return;
    }

    const nextVer = passcodeVersion + 1;
    const passwordSalt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashSecret(password, passwordSalt);

    let recoverySalt = activeAdminLock.recoverySalt;
    let recoveryHash = activeAdminLock.recoveryHash;
    if (normalizedRecovery.length >= RECOVERY_WORD_MIN_LEN) {
      recoverySalt = crypto.randomBytes(16).toString('hex');
      recoveryHash = hashSecret(normalizedRecovery, recoverySalt);
    }

    activeAdminLock = {
      enabled: true,
      passwordSalt,
      passwordHash,
      recoverySalt,
      recoveryHash,
      updatedAt: now,
      version: nextVer,
    };
    passcodeVersion = nextVer;
    saveAdminLockRecord(activeAdminLock);

    appendAudit({
      actorUid: 'dana-admin',
      actorEmail: 'management@officialdanamusic.online',
      actorRole: 'super_admin',
      action: 'SET_ADMIN_PASSWORD',
      targetCollection: 'admin_security',
      targetId: 'admin_lock',
      details: { enabled: true },
    });

    const { token, expiresAt } = signAdminToken();
    res.json({
      updated: true,
      lockEnabled: true,
      hasPassword: true,
      hasRecoveryWord: true,
      token,
      expiresAt,
      passcodeUpdatedAt: now,
    });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const payload = verifyAdminToken(token);
    if (payload) {
      revokedTokenIds.add(payload.jti);
    }
    res.json({ loggedOut: true });
  });

  // Return clean JSON 404 for unknown /api routes instead of falling through to SPA HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Global Express JSON / payload error middleware
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (req.path.startsWith('/api')) {
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const message =
        status === 413
          ? 'Uploaded payload is too large (max 5MB).'
          : status === 400
          ? 'Malformed JSON request body.'
          : 'Internal server error processing request.';
      res.status(status).json({ error: message });
      return;
    }
    next(err);
  });

  // Attach Vite in middleware mode asynchronously so port 3000 listens immediately
  // and /api/* requests never fail with "Failed to fetch" during Vite startup.
  if (!IS_PROD) {
    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      })
    );
    app.use(async (req: Request, res: Response, next: NextFunction) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `DANA Official server (officialdanamusic.online) listening on http://0.0.0.0:${PORT} [adminLock=${activeAdminLock.enabled ? 'ON' : 'OFF'} v${passcodeVersion}]`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
