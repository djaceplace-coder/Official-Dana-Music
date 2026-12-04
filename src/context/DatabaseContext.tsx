import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  collection,
  onSnapshot,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  query,
  where,
  getDoc,
  getDocs,
  DocumentData,
  DocumentSnapshot,
  QuerySnapshot,
} from 'firebase/firestore';
import { createUserWithEmailAndPassword, updateProfile as fbUpdateProfile } from 'firebase/auth';
import { auth, checkFirestoreConnection, db, isOwnerAdminEmail, withSecondaryAuth } from '../firebase/config';
import {
  OperationType,
  formatFirebaseErrorMessage,
  reportNonFatalFirestoreError,
} from '../firebase/errors';
import {
  ArtistProfile,
  AuditLogEntry,
  ChatDocumentAttachment,
  ChatMediaAttachment,
  City,
  Conversation,
  CopyItem,
  Inquiry,
  Member,
  MerchItem,
  NewsPost,
  NotificationItem,
  OrderRequest,
  OrderStatus,
  OrderType,
  PartnerOffer,
  Release,
  Show,
  SiteSettings,
  Track,
  Venue,
} from '../types/database';
import {
  LEGACY_DOC_IDS,
  SEED_ARTIST_PROFILE,
  SEED_CITIES,
  SEED_COPY_ITEMS,
  SEED_MERCH_ITEMS,
  SEED_NEWS_POSTS,
  SEED_OFFERS,
  SEED_RELEASES,
  SEED_SHOWS,
  SEED_SITE_SETTINGS,
  SEED_TRACKS,
  SEED_VENUES,
} from '../data/seed-data';
import { useAuth } from './AuthContext';

export interface AdminChatSendOptions {
  senderName?: string;
  documentAttachment?: ChatDocumentAttachment;
  mediaAttachment?: ChatMediaAttachment;
}

export interface OrderModalPayload {
  orderType: OrderType;
  itemId?: string;
  itemTitle: string;
  priceLabel?: string;
  city?: string;
  defaultQuantity?: number;
  defaultNotes?: string;
}

export interface SubmitOrderInput {
  orderType: OrderType;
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
  openChat?: boolean;
}

interface DatabaseContextType {
  artistProfile: ArtistProfile;
  releases: Release[];
  tracks: Track[];
  cities: City[];
  venues: Venue[];
  shows: Show[];
  offers: PartnerOffer[];
  newsPosts: NewsPost[];
  copyItems: CopyItem[];
  merchItems: MerchItem[];
  siteSettings: SiteSettings;
  members: Member[];
  inquiries: Inquiry[];
  orders: OrderRequest[];
  conversations: Conversation[];
  auditLogs: AuditLogEntry[];
  notifications: NotificationItem[];
  orderModalPayload: OrderModalPayload | null;
  loading: boolean;
  isLiveConnected: boolean;
  isSyncingMembers: boolean;
  lastMemberSyncAt: string | null;
  syncAllRegisteredUsers: (options?: {
    connectCloudIfNeeded?: boolean;
  }) => Promise<{
    totalMembers: number;
    cloudCount: number;
    serverCount: number;
    cloudConnected: boolean;
    warning?: string;
  }>;
  openOrderRequest: (payload: OrderModalPayload) => void;
  closeOrderRequest: () => void;
  submitOrderRequest: (
    input: SubmitOrderInput
  ) => Promise<{ order: OrderRequest; conversation: Conversation | null }>;
  updateOrderStatus: (
    id: string,
    status: OrderStatus,
    adminNotes?: string,
    fulfillmentCode?: string
  ) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;
  syncSeedDataToFirestore: () => Promise<void>;
  updateArtistProfile: (updates: Partial<ArtistProfile>) => Promise<void>;
  updateSiteSettings: (updates: Partial<SiteSettings>) => Promise<void>;
  createMemberFromAdmin: (
    memberData: Omit<Member, 'uid' | 'createdAt'>,
    password?: string
  ) => Promise<string>;
  updateMemberFromAdmin: (uid: string, updates: Partial<Member>) => Promise<void>;
  deleteMemberFromAdmin: (uid: string) => Promise<void>;
  addRelease: (release: Omit<Release, 'id'>) => Promise<string>;
  updateRelease: (id: string, updates: Partial<Release>) => Promise<void>;
  deleteRelease: (id: string) => Promise<void>;
  addTrack: (track: Omit<Track, 'id'>) => Promise<string>;
  updateTrack: (id: string, updates: Partial<Track>) => Promise<void>;
  deleteTrack: (id: string) => Promise<void>;
  addShow: (show: Omit<Show, 'id'>) => Promise<string>;
  updateShow: (id: string, updates: Partial<Show>) => Promise<void>;
  deleteShow: (id: string) => Promise<void>;
  addVenue: (venue: Omit<Venue, 'id'>) => Promise<string>;
  updateVenue: (id: string, updates: Partial<Venue>) => Promise<void>;
  deleteVenue: (id: string) => Promise<void>;
  addCity: (city: Omit<City, 'id'>) => Promise<string>;
  updateCity: (id: string, updates: Partial<City>) => Promise<void>;
  deleteCity: (id: string) => Promise<void>;
  addOffer: (offer: Omit<PartnerOffer, 'id'>) => Promise<string>;
  updateOffer: (id: string, updates: Partial<PartnerOffer>) => Promise<void>;
  deleteOffer: (id: string) => Promise<void>;
  addMerchItem: (item: Omit<MerchItem, 'id'>) => Promise<string>;
  updateMerchItem: (id: string, updates: Partial<MerchItem>) => Promise<void>;
  deleteMerchItem: (id: string) => Promise<void>;
  addNewsPost: (post: Omit<NewsPost, 'id'>) => Promise<string>;
  updateNewsPost: (id: string, updates: Partial<NewsPost>) => Promise<void>;
  deleteNewsPost: (id: string) => Promise<void>;
  addCopyItem: (item: Omit<CopyItem, 'id'>) => Promise<string>;
  updateCopyItem: (id: string, updates: Partial<CopyItem>) => Promise<void>;
  updateCopyStatus: (id: string, status: CopyItem['status']) => Promise<void>;
  submitInquiry: (inquiry: Omit<Inquiry, 'id' | 'createdAt' | 'status'>) => Promise<void>;
  updateInquiryStatus: (id: string, status: Inquiry['status'], internalNotes?: string) => Promise<void>;
  deleteInquiry: (id: string) => Promise<void>;
  sendAdminChatMessage: (convId: string, body: string, options?: AdminChatSendOptions) => Promise<void>;
  promptMemberChatFromAdmin: (
    member: Member,
    initialMessage: string,
    subject?: string,
    options?: AdminChatSendOptions
  ) => Promise<string>;
  updateConversationStatus: (convId: string, status: Conversation['status']) => Promise<void>;
  sendNotificationToMember: (
    uid: string,
    title: string,
    body: string,
    type?: NotificationItem['type'],
    link?: string
  ) => Promise<void>;
  broadcastNotification: (
    title: string,
    body: string,
    targetFilter?: { cityId?: string; segment?: string },
    type?: NotificationItem['type']
  ) => Promise<number>;
  markNotificationRead: (id: string) => Promise<void>;
  recordTicketClick: (showId: string, cityId: string) => void;
  recordOfferClick: (offerId: string) => void;
  logAuditAction: (
    action: string,
    targetCollection: string,
    targetId: string,
    details?: Record<string, unknown>
  ) => Promise<void>;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(undefined);

const LEGACY_RELEASE_SET = new Set<string>(LEGACY_DOC_IDS.releases);
const LEGACY_CITY_SET = new Set<string>(LEGACY_DOC_IDS.cities);
const LEGACY_VENUE_SET = new Set<string>(LEGACY_DOC_IDS.venues);
const LEGACY_SHOW_SET = new Set<string>(LEGACY_DOC_IDS.shows);
const LEGACY_OFFER_SET = new Set<string>(LEGACY_DOC_IDS.offers);
const LEGACY_NEWS_SET = new Set<string>(LEGACY_DOC_IDS.news);
const LEGACY_MERCH_SET = new Set<string>(LEGACY_DOC_IDS.merch);
const LEGACY_MEMBER_SET = new Set<string>(LEGACY_DOC_IDS.members);

function sanitizeFooterText(raw: string | undefined): string {
  if (!raw || !raw.trim()) return SEED_SITE_SETTINGS.footerText;
  return raw.replace(/officialdanamusic\.ch/gi, 'officialdanamusic.online');
}

const ADMIN_ROLE_SET = new Set([
  'super_admin',
  'content_admin',
  'tour_admin',
  'fan_support',
  'partnerships',
]);

function isAdminRole(role?: string | null): boolean {
  return Boolean(role && ADMIN_ROLE_SET.has(role));
}

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentUser,
    role,
    isAdmin,
    isFirestoreAdmin,
    adminToken,
    fanToken,
    isLoading: authLoading,
    syncFirestoreWithOneClick,
    ensureServerAdminSession,
  } = useAuth();
  const [artistProfile, setArtistProfile] = useState<ArtistProfile>(SEED_ARTIST_PROFILE);
  const [releases, setReleases] = useState<Release[]>(SEED_RELEASES);
  const [tracks, setTracks] = useState<Track[]>(SEED_TRACKS);
  const [cities, setCities] = useState<City[]>(SEED_CITIES);
  const [venues, setVenues] = useState<Venue[]>(SEED_VENUES);
  const [shows, setShows] = useState<Show[]>(SEED_SHOWS);
  const [offers, setOffers] = useState<PartnerOffer[]>(SEED_OFFERS);
  const [newsPosts, setNewsPosts] = useState<NewsPost[]>(SEED_NEWS_POSTS);
  const [copyItems, setCopyItems] = useState<CopyItem[]>(SEED_COPY_ITEMS);
  const [merchItems, setMerchItems] = useState<MerchItem[]>(SEED_MERCH_ITEMS);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(SEED_SITE_SETTINGS);
  const [members, setMembers] = useState<Member[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [orders, setOrders] = useState<OrderRequest[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [orderModalPayload, setOrderModalPayload] = useState<OrderModalPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [isSyncingMembers, setIsSyncingMembers] = useState(false);
  const [lastMemberSyncAt, setLastMemberSyncAt] = useState<string | null>(null);

  const hasAutoSyncedRef = useRef(false);
  const catalogHydratedRef = useRef(false);

  const openOrderRequest = (payload: OrderModalPayload) => {
    setOrderModalPayload(payload);
  };

  const closeOrderRequest = () => {
    setOrderModalPayload(null);
  };

  const saveCmsSectionToServer = (section: string, data: unknown) => {
    if (!adminToken) return;
    fetch(`/api/cms/${section}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ data }),
    }).catch(() => {});
  };

  // Hydrate server-persisted CMS overrides on mount
  useEffect(() => {
    fetch('/api/cms')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { cms?: Record<string, unknown> } | null) => {
        const cms = payload?.cms;
        if (!cms || typeof cms !== 'object') return;
        if (cms.artistProfile && typeof cms.artistProfile === 'object') {
          setArtistProfile((prev) => ({ ...prev, ...(cms.artistProfile as ArtistProfile) }));
        }
        if (cms.siteSettings && typeof cms.siteSettings === 'object') {
          const s = cms.siteSettings as SiteSettings;
          setSiteSettings((prev) => ({
            ...prev,
            ...s,
            footerText: sanitizeFooterText(s.footerText),
            socialLinks: { ...prev.socialLinks, ...(s.socialLinks || {}) },
          }));
        }
        if (Array.isArray(cms.releases) && cms.releases.length > 0) {
          setReleases(cms.releases as Release[]);
        }
        if (Array.isArray(cms.tracks) && cms.tracks.length > 0) {
          setTracks(cms.tracks as Track[]);
        }
        if (Array.isArray(cms.cities) && cms.cities.length > 0) {
          setCities(cms.cities as City[]);
        }
        if (Array.isArray(cms.venues) && cms.venues.length > 0) {
          setVenues(cms.venues as Venue[]);
        }
        if (Array.isArray(cms.shows) && cms.shows.length > 0) {
          setShows(cms.shows as Show[]);
        }
        if (Array.isArray(cms.offers) && cms.offers.length > 0) {
          setOffers(cms.offers as PartnerOffer[]);
        }
        if (Array.isArray(cms.newsPosts) && cms.newsPosts.length > 0) {
          setNewsPosts(cms.newsPosts as NewsPost[]);
        }
        if (Array.isArray(cms.copyItems) && cms.copyItems.length > 0) {
          setCopyItems(cms.copyItems as CopyItem[]);
        }
        if (Array.isArray(cms.merchItems) && cms.merchItems.length > 0) {
          setMerchItems(cms.merchItems as MerchItem[]);
        }
      })
      .catch(() => {});
  }, []);

  // Verify Firestore connectivity on mount
  useEffect(() => {
    let active = true;
    checkFirestoreConnection().then((connected) => {
      if (active) {
        setIsLiveConnected(connected);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const syncSeedDataToFirestore = async () => {
    setLoading(true);
    try {
      const cleanupOps = [
        ...LEGACY_DOC_IDS.releases.map((id) => deleteDoc(doc(db, 'releases', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.cities.map((id) => deleteDoc(doc(db, 'cities', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.venues.map((id) => deleteDoc(doc(db, 'venues', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.shows.map((id) => deleteDoc(doc(db, 'shows', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.offers.map((id) => deleteDoc(doc(db, 'offers', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.news.map((id) => deleteDoc(doc(db, 'news_posts', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.merch.map((id) => deleteDoc(doc(db, 'merch_items', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.members.map((uid) => deleteDoc(doc(db, 'members', uid)).catch(() => {})),
      ];
      await Promise.all(cleanupOps);

      await setDoc(doc(db, 'artist_profile', 'main'), SEED_ARTIST_PROFILE);
      await setDoc(doc(db, 'site_settings', 'global'), SEED_SITE_SETTINGS);

      for (const rel of SEED_RELEASES) {
        await setDoc(doc(db, 'releases', rel.id), rel, { merge: true });
      }
      for (const trk of SEED_TRACKS) {
        await setDoc(doc(db, 'tracks', trk.id), trk, { merge: true });
      }
      for (const city of SEED_CITIES) {
        await setDoc(doc(db, 'cities', city.id), city, { merge: true });
      }
      for (const venue of SEED_VENUES) {
        await setDoc(doc(db, 'venues', venue.id), venue, { merge: true });
      }
      for (const show of SEED_SHOWS) {
        await setDoc(doc(db, 'shows', show.id), show, { merge: true });
      }
      for (const offer of SEED_OFFERS) {
        await setDoc(doc(db, 'offers', offer.id), offer, { merge: true });
      }
      for (const post of SEED_NEWS_POSTS) {
        await setDoc(doc(db, 'news_posts', post.id), post, { merge: true });
      }
      for (const copy of SEED_COPY_ITEMS) {
        await setDoc(doc(db, 'copy_items', copy.id), copy, { merge: true });
      }
      for (const merch of SEED_MERCH_ITEMS) {
        await setDoc(doc(db, 'merch_items', merch.id), merch, { merge: true });
      }
    } catch (e) {
      console.warn('Firestore catalog sync skipped (using local state):', e);
    } finally {
      setLoading(false);
    }
  };

  // Public catalog hydration (single one-time fetch per session to preserve Firestore read quota)
  useEffect(() => {
    if (!isLiveConnected || catalogHydratedRef.current) return;
    catalogHydratedRef.current = true;

    let cancelled = false;

    const mergeWithSeed = <T,>(
      remoteItems: T[],
      seedItems: T[],
      getId: (item: T) => string
    ): T[] => {
      const seen = new Set(remoteItems.map(getId));
      const extras = seedItems.filter((item) => !seen.has(getId(item)));
      return [...remoteItems, ...extras];
    };

    const handleProfileSnap = (snap: DocumentSnapshot<DocumentData>) => {
      if (cancelled) return;
      if (snap.exists()) {
        const data = { id: snap.id, ...snap.data() } as ArtistProfile;
        if (data.displayName === 'DANA') {
          setArtistProfile({
            ...SEED_ARTIST_PROFILE,
            ...data,
            longBio:
              (data.longBio || '').includes('Like A Girl') ? data.longBio : SEED_ARTIST_PROFILE.longBio,
            shortBio:
              (data.shortBio || '').includes('Like A Girl') ? data.shortBio : SEED_ARTIST_PROFILE.shortBio,
          });
        } else if (isFirestoreAdmin && auth.currentUser && !hasAutoSyncedRef.current) {
          hasAutoSyncedRef.current = true;
          syncSeedDataToFirestore().catch(() => {});
        }
      } else if (isFirestoreAdmin && auth.currentUser && !hasAutoSyncedRef.current) {
        hasAutoSyncedRef.current = true;
        syncSeedDataToFirestore().catch(() => {});
      }
    };

    const handleSettingsSnap = (snap: DocumentSnapshot<DocumentData>) => {
      if (cancelled || !snap.exists()) return;
      const data = { id: snap.id, ...snap.data() } as SiteSettings;
      if ((data.footerText || '').includes('DANA') || (data.footerText || '').includes('officialdanamusic')) {
        const rawLinks = {
          ...SEED_SITE_SETTINGS.socialLinks,
          ...(data.socialLinks || {}),
        };
        const mergedLinks = {
          ...rawLinks,
          spotify: (rawLinks.spotify || '').includes('/search/')
            ? SEED_SITE_SETTINGS.socialLinks.spotify
            : rawLinks.spotify,
          youtube:
            (rawLinks.youtube || '').includes('results?search_query=') ||
            (rawLinks.youtube || '').includes('youtube.com/user/')
              ? SEED_SITE_SETTINGS.socialLinks.youtube
              : rawLinks.youtube,
        };
        setSiteSettings({
          ...SEED_SITE_SETTINGS,
          ...data,
          footerText: sanitizeFooterText(data.footerText),
          socialLinks: mergedLinks,
        });
      }
    };

    const handleReleasesSnap = (snapshot: QuerySnapshot<DocumentData>) => {
      if (cancelled) return;
      const remote = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() } as Release))
        .filter((r) => !LEGACY_RELEASE_SET.has(r.id));
      if (remote.length > 0) {
        const merged = mergeWithSeed(remote, SEED_RELEASES, (r) => r.id);
        setReleases(merged.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)));
      }
    };

    const handleTracksSnap = (snapshot: QuerySnapshot<DocumentData>) => {
      if (cancelled) return;
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() } as Track))
        .filter((t) => !LEGACY_RELEASE_SET.has(t.releaseId));
      if (items.length > 0) {
        setTracks(items.sort((a, b) => a.trackNumber - b.trackNumber));
      }
    };

    const handleShowsSnap = (snapshot: QuerySnapshot<DocumentData>) => {
      if (cancelled) return;
      const remote = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() } as Show))
        .filter((s) => !LEGACY_SHOW_SET.has(s.id) && !LEGACY_CITY_SET.has(s.cityId));
      if (remote.length > 0) {
        const merged = mergeWithSeed(remote, SEED_SHOWS, (s) => s.id);
        setShows(merged.sort((a, b) => a.date.localeCompare(b.date)));
      }
    };

    const handleCitiesSnap = (snapshot: QuerySnapshot<DocumentData>) => {
      if (cancelled) return;
      const remote = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() } as City))
        .filter((c) => !LEGACY_CITY_SET.has(c.id));
      if (remote.length > 0) {
        const merged = mergeWithSeed(remote, SEED_CITIES, (c) => c.id);
        setCities(merged.sort((a, b) => a.priorityTier - b.priorityTier));
      }
    };

    const handleVenuesSnap = (snapshot: QuerySnapshot<DocumentData>) => {
      if (cancelled) return;
      const remote = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() } as Venue))
        .filter((v) => !LEGACY_VENUE_SET.has(v.id));
      if (remote.length > 0) {
        setVenues(mergeWithSeed(remote, SEED_VENUES, (v) => v.id));
      }
    };

    const handleOffersSnap = (snapshot: QuerySnapshot<DocumentData>) => {
      if (cancelled) return;
      const remote = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() } as PartnerOffer))
        .filter((o) => !LEGACY_OFFER_SET.has(o.id));
      if (remote.length > 0) {
        setOffers(mergeWithSeed(remote, SEED_OFFERS, (o) => o.id));
      }
    };

    const handleNewsSnap = (snapshot: QuerySnapshot<DocumentData>) => {
      if (cancelled) return;
      const remote = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() } as NewsPost))
        .filter((p) => !LEGACY_NEWS_SET.has(p.id));
      if (remote.length > 0) {
        const merged = mergeWithSeed(remote, SEED_NEWS_POSTS, (p) => p.id);
        setNewsPosts(merged.sort((a, b) => (b.publishAt || '').localeCompare(a.publishAt || '')));
      }
    };

    const handleCopySnap = (snapshot: QuerySnapshot<DocumentData>) => {
      if (cancelled) return;
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() } as CopyItem))
        .filter((c) => !(c.body || '').toLowerCase().includes('beastmode'));
      if (items.length > 0) {
        setCopyItems(items);
      }
    };

    const handleMerchSnap = (snapshot: QuerySnapshot<DocumentData>) => {
      if (cancelled) return;
      const remote = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() } as MerchItem))
        .filter((m) => !LEGACY_MERCH_SET.has(m.id));
      if (remote.length > 0) {
        const merged = mergeWithSeed(remote, SEED_MERCH_ITEMS, (m) => m.id);
        setMerchItems(merged.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)));
      }
    };

    Promise.allSettled([
      getDoc(doc(db, 'artist_profile', 'main')).then(handleProfileSnap),
      getDoc(doc(db, 'site_settings', 'global')).then(handleSettingsSnap),
      getDocs(collection(db, 'releases')).then(handleReleasesSnap),
      getDocs(collection(db, 'tracks')).then(handleTracksSnap),
      getDocs(collection(db, 'shows')).then(handleShowsSnap),
      getDocs(collection(db, 'cities')).then(handleCitiesSnap),
      getDocs(collection(db, 'venues')).then(handleVenuesSnap),
      getDocs(collection(db, 'offers')).then(handleOffersSnap),
      getDocs(collection(db, 'news_posts')).then(handleNewsSnap),
      getDocs(collection(db, 'copy_items')).then(handleCopySnap),
      getDocs(collection(db, 'merch_items')).then(handleMerchSnap),
    ]).catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isLiveConnected, isFirestoreAdmin]);

  // Protected Firestore listeners (best-effort alongside authoritative server sync)
  useEffect(() => {
    if (!currentUser?.uid && !isAdmin) {
      setInquiries([]);
      setOrders([]);
      setConversations([]);
      setAuditLogs([]);
      setNotifications([]);
      return;
    }

    if (authLoading || !auth.currentUser) {
      return;
    }

    const unsubs: Array<() => void> = [];

    if (isFirestoreAdmin && auth.currentUser) {
      unsubs.push(
        onSnapshot(
          collection(db, 'members'),
          (snapshot) => {
            setIsLiveConnected(true);
            const items = snapshot.docs
              .map((d) => {
                const raw = d.data() as Partial<Member>;
                return {
                  ...raw,
                  uid: raw.uid || d.id,
                  displayName: raw.displayName || raw.email?.split('@')[0] || 'Diary Club Member',
                  role: raw.role || 'member',
                  status: raw.status || 'active',
                  segments: Array.isArray(raw.segments) ? raw.segments : ['diary_club'],
                  notificationPrefs: raw.notificationPrefs || {
                    shows: true,
                    presales: true,
                    music: true,
                    offers: false,
                    messages: true,
                  },
                  confirmed18Plus: Boolean(raw.confirmed18Plus),
                  language: raw.language || 'en',
                  createdAt: raw.createdAt || raw.lastLoginAt || '',
                } as Member;
              })
              .filter((m) => !LEGACY_MEMBER_SET.has(m.uid));
            setMembers((prev) => {
              const map = new Map<string, Member>();
              prev.filter((m) => !LEGACY_MEMBER_SET.has(m.uid)).forEach((m) => map.set(m.uid, m));
              items.forEach((m) => map.set(m.uid, m));
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          },
          (err) => reportNonFatalFirestoreError(err, OperationType.LIST, 'members')
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'inquiries'),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Inquiry));
            setInquiries((prev) => {
              const map = new Map<string, Inquiry>();
              prev.forEach((i) => map.set(i.id, i));
              items.forEach((i) => map.set(i.id, i));
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          },
          (err) => reportNonFatalFirestoreError(err, OperationType.LIST, 'inquiries')
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'orders'),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as OrderRequest));
            setOrders((prev) => {
              const map = new Map<string, OrderRequest>();
              prev.forEach((o) => map.set(o.id, o));
              items.forEach((o) => map.set(o.id, o));
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          },
          (err) => reportNonFatalFirestoreError(err, OperationType.LIST, 'orders')
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'conversations'),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Conversation));
            setConversations((prev) => {
              const map = new Map<string, Conversation>();
              prev.forEach((c) => map.set(c.id, c));
              items.forEach((c) => map.set(c.id, c));
              return Array.from(map.values()).sort((a, b) =>
                (b.lastMessageAt || b.createdAt || '').localeCompare(
                  a.lastMessageAt || a.createdAt || ''
                )
              );
            });
          },
          (err) => reportNonFatalFirestoreError(err, OperationType.LIST, 'conversations')
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'audit_log'),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as AuditLogEntry));
            setAuditLogs((prev) => {
              const map = new Map<string, AuditLogEntry>();
              prev.forEach((l) => map.set(l.id, l));
              items.forEach((l) => map.set(l.id, l));
              return Array.from(map.values()).sort((a, b) =>
                (b.timestamp || '').localeCompare(a.timestamp || '')
              );
            });
          },
          (err) => reportNonFatalFirestoreError(err, OperationType.LIST, 'audit_log')
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'notifications'),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as NotificationItem));
            setNotifications((prev) => {
              const map = new Map<string, NotificationItem>();
              prev.forEach((n) => map.set(n.id, n));
              items.forEach((n) => map.set(n.id, n));
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          },
          (err) => reportNonFatalFirestoreError(err, OperationType.LIST, 'notifications')
        )
      );
    } else if (currentUser?.uid && auth.currentUser) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'conversations'), where('memberUid', '==', currentUser.uid)),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Conversation));
            setConversations((prev) => {
              const map = new Map<string, Conversation>();
              prev.forEach((c) => map.set(c.id, c));
              items.forEach((c) => map.set(c.id, c));
              return Array.from(map.values()).sort((a, b) =>
                (b.lastMessageAt || b.createdAt || '').localeCompare(
                  a.lastMessageAt || a.createdAt || ''
                )
              );
            });
          },
          (err) => reportNonFatalFirestoreError(err, OperationType.LIST, 'conversations')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'notifications'), where('uid', '==', currentUser.uid)),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as NotificationItem));
            setNotifications((prev) => {
              const map = new Map<string, NotificationItem>();
              prev.forEach((n) => map.set(n.id, n));
              items.forEach((n) => map.set(n.id, n));
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          },
          (err) => reportNonFatalFirestoreError(err, OperationType.LIST, 'notifications')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'orders'), where('memberUid', '==', currentUser.uid)),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as OrderRequest));
            setOrders((prev) => {
              const map = new Map<string, OrderRequest>();
              prev.forEach((o) => map.set(o.id, o));
              items.forEach((o) => map.set(o.id, o));
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          },
          (err) => reportNonFatalFirestoreError(err, OperationType.LIST, 'orders')
        )
      );

      if (currentUser.email) {
        unsubs.push(
          onSnapshot(
            query(collection(db, 'inquiries'), where('email', '==', currentUser.email.toLowerCase())),
            (snapshot) => {
              const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Inquiry));
              setInquiries((prev) => {
                const map = new Map<string, Inquiry>();
                prev.forEach((i) => map.set(i.id, i));
                items.forEach((i) => map.set(i.id, i));
                return Array.from(map.values()).sort((a, b) =>
                  (b.createdAt || '').localeCompare(a.createdAt || '')
                );
              });
            },
            (err) => reportNonFatalFirestoreError(err, OperationType.LIST, 'inquiries')
          )
        );
      }
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [currentUser?.uid, currentUser?.email, isFirestoreAdmin, authLoading]);

  const normalizeFirestoreMember = (id: string, raw: Partial<Member>): Member => ({
    ...raw,
    uid: raw.uid || id,
    displayName: raw.displayName || raw.email?.split('@')[0] || 'Diary Club Member',
    role: raw.role || 'member',
    status: raw.status || 'active',
    segments: Array.isArray(raw.segments) ? raw.segments : ['diary_club'],
    notificationPrefs: raw.notificationPrefs || {
      shows: true,
      presales: true,
      music: true,
      offers: false,
      messages: true,
    },
    confirmed18Plus: Boolean(raw.confirmed18Plus),
    language: raw.language || 'en',
    createdAt: raw.createdAt || raw.lastLoginAt || '',
  });

  const syncAllRegisteredUsers = async (options?: {
    connectCloudIfNeeded?: boolean;
  }): Promise<{
    totalMembers: number;
    cloudCount: number;
    serverCount: number;
    cloudConnected: boolean;
    warning?: string;
  }> => {
    setIsSyncingMembers(true);
    let cloudWarning: string | undefined;
    let cloudMembers: Member[] = [];
    let serverMembers: Member[] = [];
    let cloudConnected = isFirestoreAdmin;

    try {
      const activeToken = adminToken || (await ensureServerAdminSession());

      if (options?.connectCloudIfNeeded && !cloudConnected) {
        try {
          await syncFirestoreWithOneClick();
          cloudConnected = true;
          setIsLiveConnected(true);
        } catch (err) {
          cloudWarning = err instanceof Error ? err.message : 'Cloud sync popup did not complete.';
        }
      }

      if (!cloudConnected && auth.currentUser) {
        const emailLower = (auth.currentUser.email || '').trim().toLowerCase();
        const isOwner = isOwnerAdminEmail(emailLower) && Boolean(auth.currentUser.emailVerified);
        if (isOwner) {
          cloudConnected = true;
        } else {
          const admSnap = await getDoc(doc(db, 'admins', auth.currentUser.uid)).catch(() => null);
          if (admSnap?.exists()) {
            cloudConnected = true;
          }
        }
      }

      // 1) Pull authoritative Express server stores (if running on AI Studio / Node server)
      if (activeToken) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
          const headers = { Authorization: `Bearer ${activeToken}` };
          const [membersRes, logsRes, ordersRes, inqRes, chatsRes, notifRes] =
            await Promise.allSettled([
              fetch('/api/admin/members', { headers, signal: controller.signal }),
              fetch('/api/audit-logs', { headers, signal: controller.signal }),
              fetch('/api/orders', { headers, signal: controller.signal }),
              fetch('/api/inquiries', { headers, signal: controller.signal }),
              fetch('/api/chats', { headers, signal: controller.signal }),
              fetch('/api/notifications', { headers, signal: controller.signal }),
            ]);

          const safeJson = async <T,>(
            r: PromiseSettledResult<Response>
          ): Promise<T | null> => {
            if (r.status !== 'fulfilled' || !r.value.ok) return null;
            const ct = (r.value.headers.get('content-type') || '').toLowerCase();
            if (!ct.includes('application/json')) return null;
            return (await r.value.json().catch(() => null)) as T | null;
          };

          const mData = await safeJson<{ members?: Member[] }>(membersRes);
          if (Array.isArray(mData?.members)) {
            serverMembers = mData.members.filter((m) => !LEGACY_MEMBER_SET.has(m.uid));
          }
          const lData = await safeJson<{ logs?: AuditLogEntry[] }>(logsRes);
          if (Array.isArray(lData?.logs)) {
            setAuditLogs((prev) => {
              const map = new Map<string, AuditLogEntry>();
              lData.logs!.forEach((l) => map.set(l.id, l));
              prev.forEach((l) => {
                if (!map.has(l.id)) map.set(l.id, l);
              });
              return Array.from(map.values()).sort((a, b) =>
                (b.timestamp || '').localeCompare(a.timestamp || '')
              );
            });
          }
          const oData = await safeJson<{ orders?: OrderRequest[] }>(ordersRes);
          if (Array.isArray(oData?.orders)) {
            setOrders((prev) => {
              const map = new Map<string, OrderRequest>();
              oData.orders!.forEach((o) => map.set(o.id, o));
              prev.forEach((o) => {
                if (!map.has(o.id)) map.set(o.id, o);
              });
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          }
          const iData = await safeJson<{ inquiries?: Inquiry[] }>(inqRes);
          if (Array.isArray(iData?.inquiries)) {
            setInquiries((prev) => {
              const map = new Map<string, Inquiry>();
              iData.inquiries!.forEach((i) => map.set(i.id, i));
              prev.forEach((i) => {
                if (!map.has(i.id)) map.set(i.id, i);
              });
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          }
          const cData = await safeJson<{ conversations?: Conversation[] }>(chatsRes);
          if (Array.isArray(cData?.conversations)) {
            setConversations((prev) => {
              const map = new Map<string, Conversation>();
              cData.conversations!.forEach((c) => map.set(c.id, c));
              prev.forEach((c) => {
                if (!map.has(c.id)) map.set(c.id, c);
              });
              return Array.from(map.values()).sort((a, b) =>
                (b.lastMessageAt || b.createdAt || '').localeCompare(
                  a.lastMessageAt || a.createdAt || ''
                )
              );
            });
          }
          const nData = await safeJson<{ notifications?: NotificationItem[] }>(notifRes);
          if (Array.isArray(nData?.notifications)) {
            setNotifications((prev) => {
              const map = new Map<string, NotificationItem>();
              nData.notifications!.forEach((n) => map.set(n.id, n));
              prev.forEach((n) => {
                if (!map.has(n.id)) map.set(n.id, n);
              });
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          }
        } catch {
          // Server unreachable on static Vercel deployment
        } finally {
          clearTimeout(timer);
        }
      }

      // 2) Explicitly pull Cloud Firestore collections so all historical + new records appear immediately
      if (cloudConnected && auth.currentUser) {
        const [mRes, aRes, oRes, iRes, cRes, nRes] = await Promise.allSettled([
          getDocs(collection(db, 'members')),
          getDocs(collection(db, 'audit_log')),
          getDocs(collection(db, 'orders')),
          getDocs(collection(db, 'inquiries')),
          getDocs(collection(db, 'conversations')),
          getDocs(collection(db, 'notifications')),
        ]);

        if (mRes.status === 'fulfilled') {
          setIsLiveConnected(true);
          cloudMembers = mRes.value.docs
            .map((d) => normalizeFirestoreMember(d.id, d.data() as Partial<Member>))
            .filter((m) => !LEGACY_MEMBER_SET.has(m.uid));
        } else {
          cloudWarning = cloudWarning || formatFirebaseErrorMessage(mRes.reason);
        }

        if (aRes.status === 'fulfilled') {
          const cloudLogs = aRes.value.docs.map(
            (d) => ({ id: d.id, ...d.data() } as AuditLogEntry)
          );
          setAuditLogs((prev) => {
            const map = new Map<string, AuditLogEntry>();
            prev.forEach((l) => map.set(l.id, l));
            cloudLogs.forEach((l) => map.set(l.id, l));
            return Array.from(map.values()).sort((a, b) =>
              (b.timestamp || '').localeCompare(a.timestamp || '')
            );
          });
        }

        if (oRes.status === 'fulfilled') {
          const cloudOrders = oRes.value.docs.map(
            (d) => ({ id: d.id, ...d.data() } as OrderRequest)
          );
          setOrders((prev) => {
            const map = new Map<string, OrderRequest>();
            prev.forEach((o) => map.set(o.id, o));
            cloudOrders.forEach((o) => map.set(o.id, o));
            return Array.from(map.values()).sort((a, b) =>
              (b.createdAt || '').localeCompare(a.createdAt || '')
            );
          });
        }

        if (iRes.status === 'fulfilled') {
          const cloudInq = iRes.value.docs.map((d) => ({ id: d.id, ...d.data() } as Inquiry));
          setInquiries((prev) => {
            const map = new Map<string, Inquiry>();
            prev.forEach((i) => map.set(i.id, i));
            cloudInq.forEach((i) => map.set(i.id, i));
            return Array.from(map.values()).sort((a, b) =>
              (b.createdAt || '').localeCompare(a.createdAt || '')
            );
          });
        }

        if (cRes.status === 'fulfilled') {
          const cloudConvs = cRes.value.docs.map(
            (d) => ({ id: d.id, ...d.data() } as Conversation)
          );
          setConversations((prev) => {
            const map = new Map<string, Conversation>();
            prev.forEach((c) => map.set(c.id, c));
            cloudConvs.forEach((c) => map.set(c.id, c));
            return Array.from(map.values()).sort((a, b) =>
              (b.lastMessageAt || b.createdAt || '').localeCompare(
                a.lastMessageAt || a.createdAt || ''
              )
            );
          });
        }

        if (nRes.status === 'fulfilled') {
          const cloudNotifs = nRes.value.docs.map(
            (d) => ({ id: d.id, ...d.data() } as NotificationItem)
          );
          setNotifications((prev) => {
            const map = new Map<string, NotificationItem>();
            prev.forEach((n) => map.set(n.id, n));
            cloudNotifs.forEach((n) => map.set(n.id, n));
            return Array.from(map.values()).sort((a, b) =>
              (b.createdAt || '').localeCompare(a.createdAt || '')
            );
          });
        }
      }

      // 3) Merge Cloud + Server members cleanly without duplicates (deduplicating by uid and normalized email)
      const mergedByUid = new Map<string, Member>();
      serverMembers.forEach((m) => mergedByUid.set(m.uid, m));
      cloudMembers.forEach((m) => mergedByUid.set(m.uid, m));

      let finalTotal = mergedByUid.size;
      setMembers((prev) => {
        const nextMap = new Map<string, Member>();
        prev
          .filter((m) => !LEGACY_MEMBER_SET.has(m.uid))
          .forEach((m) => nextMap.set(m.uid, m));
        mergedByUid.forEach((m, uid) => nextMap.set(uid, m));
        const sorted = Array.from(nextMap.values()).sort((a, b) =>
          (b.createdAt || '').localeCompare(a.createdAt || '')
        );
        finalTotal = sorted.length;
        return sorted;
      });

      // 4) Bidirectional reconciliation between Express and Cloud Firestore when both are active
      if (cloudConnected && activeToken) {
        const serverUids = new Set(serverMembers.map((m) => m.uid));
        const serverEmails = new Set(
          serverMembers.map((m) => (m.email || '').trim().toLowerCase()).filter(Boolean)
        );
        const cloudUids = new Set(cloudMembers.map((m) => m.uid));
        const cloudEmails = new Set(
          cloudMembers.map((m) => (m.email || '').trim().toLowerCase()).filter(Boolean)
        );

        const missingOnServer = cloudMembers.filter(
          (m) =>
            m.email &&
            !serverUids.has(m.uid) &&
            !serverEmails.has(m.email.trim().toLowerCase())
        );
        const missingInCloud = serverMembers.filter(
          (m) =>
            m.email &&
            !cloudUids.has(m.uid) &&
            !cloudEmails.has(m.email.trim().toLowerCase())
        );

        await Promise.allSettled([
          ...missingOnServer.map((m) =>
            fetch('/api/auth/sync-member', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                uid: m.uid,
                email: m.email,
                displayName: m.displayName,
                cityId: m.cityId,
                segments: m.segments,
                confirmed18Plus: m.confirmed18Plus,
              }),
            })
          ),
          ...missingInCloud.map((m) => setDoc(doc(db, 'members', m.uid), m, { merge: true })),
        ]);
      }

      setLastMemberSyncAt(new Date().toISOString());
      return {
        totalMembers: finalTotal,
        cloudCount: cloudMembers.length,
        serverCount: serverMembers.length,
        cloudConnected,
        ...(cloudWarning ? { warning: cloudWarning } : {}),
      };
    } finally {
      setIsSyncingMembers(false);
    }
  };

  // Authoritative server sync for Members, Chats, Orders, Inquiries, Notifications & Audit Logs
  useEffect(() => {
    const authToken = isAdmin && adminToken ? adminToken : fanToken;
    if (!authToken) return;

    let cancelled = false;

    const syncAllServerStores = async () => {
      const headers = { Authorization: `Bearer ${authToken}` };

      const readJsonIfOk = async <T,>(r: Response): Promise<T | null> => {
        if (!r.ok) return null;
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (!ct.includes('application/json')) return null;
        return (await r.json().catch(() => null)) as T | null;
      };

      if (isAdmin && adminToken) {
        fetch('/api/admin/members', { headers })
          .then(readJsonIfOk<{ members?: Member[] }>)
          .then((data) => {
            if (!cancelled && Array.isArray(data?.members)) {
              const cleanServerMembers = data.members.filter((m) => !LEGACY_MEMBER_SET.has(m.uid));
              setMembers((prev) => {
                const map = new Map<string, Member>();
                prev
                  .filter((m) => !LEGACY_MEMBER_SET.has(m.uid))
                  .forEach((m) => map.set(m.uid, m));
                cleanServerMembers.forEach((m) => {
                  const existing = map.get(m.uid);
                  if (
                    !existing ||
                    (m.lastLoginAt || m.createdAt || '') >=
                      (existing.lastLoginAt || existing.createdAt || '')
                  ) {
                    map.set(m.uid, existing ? { ...existing, ...m } : m);
                  }
                });
                return Array.from(map.values()).sort((a, b) =>
                  (b.createdAt || '').localeCompare(a.createdAt || '')
                );
              });
            }
          })
          .catch(() => {});

        fetch('/api/audit-logs', { headers })
          .then(readJsonIfOk<{ logs?: AuditLogEntry[] }>)
          .then((data) => {
            if (!cancelled && Array.isArray(data?.logs)) {
              setAuditLogs((prev) => {
                const map = new Map<string, AuditLogEntry>();
                data.logs!.forEach((l) => map.set(l.id, l));
                prev.forEach((l) => {
                  if (!map.has(l.id)) map.set(l.id, l);
                });
                return Array.from(map.values()).sort((a, b) =>
                  (b.timestamp || '').localeCompare(a.timestamp || '')
                );
              });
            }
          })
          .catch(() => {});
      }

      fetch('/api/chats', { headers })
        .then(readJsonIfOk<{ conversations?: Conversation[] }>)
        .then((data) => {
          if (!cancelled && Array.isArray(data?.conversations)) {
            setConversations((prev) => {
              const map = new Map<string, Conversation>();
              data.conversations!.forEach((c) => map.set(c.id, c));
              prev.forEach((c) => {
                if (!map.has(c.id)) map.set(c.id, c);
              });
              return Array.from(map.values()).sort((a, b) =>
                (b.lastMessageAt || b.createdAt || '').localeCompare(
                  a.lastMessageAt || a.createdAt || ''
                )
              );
            });
          }
        })
        .catch(() => {});

      fetch('/api/orders', { headers })
        .then(readJsonIfOk<{ orders?: OrderRequest[] }>)
        .then((data) => {
          if (!cancelled && Array.isArray(data?.orders)) {
            setOrders((prev) => {
              const map = new Map<string, OrderRequest>();
              data.orders!.forEach((o) => map.set(o.id, o));
              prev.forEach((o) => {
                if (!map.has(o.id)) map.set(o.id, o);
              });
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          }
        })
        .catch(() => {});

      fetch('/api/inquiries', { headers })
        .then(readJsonIfOk<{ inquiries?: Inquiry[] }>)
        .then((data) => {
          if (!cancelled && Array.isArray(data?.inquiries)) {
            setInquiries((prev) => {
              const map = new Map<string, Inquiry>();
              data.inquiries!.forEach((i) => map.set(i.id, i));
              prev.forEach((i) => {
                if (!map.has(i.id)) map.set(i.id, i);
              });
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          }
        })
        .catch(() => {});

      fetch('/api/notifications', { headers })
        .then(readJsonIfOk<{ notifications?: NotificationItem[] }>)
        .then((data) => {
          if (!cancelled && Array.isArray(data?.notifications)) {
            setNotifications((prev) => {
              const map = new Map<string, NotificationItem>();
              data.notifications!.forEach((n) => map.set(n.id, n));
              prev.forEach((n) => {
                if (!map.has(n.id)) map.set(n.id, n);
              });
              return Array.from(map.values()).sort((a, b) =>
                (b.createdAt || '').localeCompare(a.createdAt || '')
              );
            });
          }
        })
        .catch(() => {});
    };

    syncAllServerStores();
    const timer = setInterval(syncAllServerStores, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isAdmin, adminToken, fanToken]);

  useEffect(() => {
    if (!isAdmin || !isFirestoreAdmin) return;
    syncAllRegisteredUsers({ connectCloudIfNeeded: false }).catch(() => {});
  }, [isAdmin, isFirestoreAdmin]);

  const logAuditAction = async (
    action: string,
    targetCollection: string,
    targetId: string,
    details?: Record<string, unknown>
  ) => {
    const entry = {
      actorUid: currentUser?.uid || 'admin',
      actorEmail: currentUser?.email || 'management@officialdanamusic.online',
      actorRole: role || 'super_admin',
      action,
      targetCollection,
      targetId,
      details: details || {},
      timestamp: new Date().toISOString(),
    };

    if (adminToken) {
      fetch('/api/audit-logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(entry),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { log?: AuditLogEntry } | null) => {
          if (d?.log) {
            setAuditLogs((prev) => [d.log!, ...prev.filter((l) => l.id !== d.log!.id)]);
          }
        })
        .catch(() => {});
    }

    try {
      await addDoc(collection(db, 'audit_log'), entry);
    } catch {
      // Best-effort Firestore write when Firebase Admin Auth is active
    }
  };

  // =========================================================
  // Orders & Ticket Request Workflows
  // =========================================================
  const submitOrderRequest = async (input: SubmitOrderInput) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (fanToken) {
      headers.Authorization = `Bearer ${fanToken}`;
    }

    let handledByServer = false;
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...input,
          memberUid: currentUser?.uid,
        }),
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (res.status !== 404 && ct.includes('application/json')) {
        handledByServer = true;
        const data = (await res.json().catch(() => ({}))) as {
          order?: OrderRequest;
          conversation?: Conversation | null;
          error?: string;
        };

        if (!res.ok || !data.order) {
          throw new Error(data.error || 'Could not submit your request. Please check your details.');
        }

        setOrders((prev) => [data.order!, ...prev.filter((o) => o.id !== data.order!.id)]);
        if (data.conversation) {
          setConversations((prev) => [
            data.conversation!,
            ...prev.filter((c) => c.id !== data.conversation!.id),
          ]);
        }

        const fbUid = auth.currentUser?.uid;
        const mirrorPayload: Record<string, unknown> = {
          referenceCode: data.order.referenceCode,
          orderType: data.order.orderType,
          ...(data.order.itemId ? { itemId: data.order.itemId } : {}),
          itemTitle: data.order.itemTitle,
          quantity: data.order.quantity,
          ...(data.order.priceLabel ? { priceLabel: data.order.priceLabel } : {}),
          ...(data.order.city ? { city: data.order.city } : {}),
          customerName: data.order.customerName,
          customerEmail: data.order.customerEmail.toLowerCase(),
          ...(data.order.customerPhone ? { customerPhone: data.order.customerPhone } : {}),
          ...(data.order.shippingAddress ? { shippingAddress: data.order.shippingAddress } : {}),
          ...(data.order.notes ? { notes: data.order.notes } : {}),
          ...(fbUid ? { memberUid: fbUid } : {}),
          status: 'pending_review',
          ...(data.order.conversationId ? { conversationId: data.order.conversationId } : {}),
          createdAt: data.order.createdAt,
        };
        setDoc(doc(db, 'orders', data.order.id), mirrorPayload).catch((err) => {
          reportNonFatalFirestoreError(err, OperationType.CREATE, `orders/${data.order!.id}`);
        });

        return { order: data.order, conversation: data.conversation || null };
      }
    } catch (err) {
      if (handledByServer) {
        throw err;
      }
    }

    // Direct Firestore fallback (e.g. static GitHub -> Vercel hosting)
    const now = new Date().toISOString();
    const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const referenceCode = `DANA-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const fbUid = auth.currentUser?.uid;
    let createdConv: Conversation | null = null;

    if (input.openChat && fbUid) {
      const convId = `conv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const msgText = `Order Request ${referenceCode}: ${input.itemTitle} (Qty x${input.quantity})${
        input.notes ? ` — Notes: ${input.notes}` : ''
      }`;
      const convPayload: Record<string, unknown> = {
        memberUid: fbUid,
        memberName: input.customerName.trim(),
        memberEmail: input.customerEmail.trim().toLowerCase(),
        subject: `Order ${referenceCode}: ${input.itemTitle.slice(0, 140)}`,
        status: 'open',
        requestedByMember: true,
        ...(input.city ? { cityId: input.city } : {}),
        segmentSnapshot: ['diary_club'],
        lastMessage: msgText,
        lastMessageAt: now,
        createdAt: now,
      };
      try {
        await setDoc(doc(db, 'conversations', convId), convPayload);
        await addDoc(collection(db, 'conversations', convId, 'messages'), {
          senderUid: fbUid,
          senderRole: 'member',
          senderName: input.customerName.trim(),
          body: msgText,
          createdAt: now,
        });
        createdConv = {
          id: convId,
          memberUid: fbUid,
          memberName: input.customerName.trim(),
          memberEmail: input.customerEmail.trim().toLowerCase(),
          subject: String(convPayload.subject),
          status: 'open',
          requestedByMember: true,
          lastMessage: msgText,
          lastMessageAt: now,
          createdAt: now,
        };
        setConversations((prev) => [createdConv!, ...prev.filter((c) => c.id !== convId)]);
      } catch (convErr) {
        reportNonFatalFirestoreError(convErr, OperationType.CREATE, `conversations/${convId}`);
      }
    }

    const fbOrderPayload: Record<string, unknown> = {
      referenceCode,
      orderType: input.orderType,
      ...(input.itemId ? { itemId: input.itemId } : {}),
      itemTitle: input.itemTitle.trim(),
      quantity: Math.min(20, Math.max(1, Number(input.quantity) || 1)),
      ...(input.priceLabel ? { priceLabel: input.priceLabel } : {}),
      ...(input.city ? { city: input.city.trim() } : {}),
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.trim().toLowerCase(),
      ...(input.customerPhone ? { customerPhone: input.customerPhone.trim() } : {}),
      ...(input.shippingAddress ? { shippingAddress: input.shippingAddress.trim() } : {}),
      ...(input.notes ? { notes: input.notes.trim() } : {}),
      ...(fbUid ? { memberUid: fbUid } : {}),
      ...(createdConv ? { conversationId: createdConv.id } : {}),
      status: 'pending_review',
      createdAt: now,
    };

    try {
      await setDoc(doc(db, 'orders', orderId), fbOrderPayload);
    } catch (err) {
      reportNonFatalFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
      throw new Error(formatFirebaseErrorMessage(err));
    }

    const newOrder: OrderRequest = {
      id: orderId,
      referenceCode,
      orderType: input.orderType,
      itemId: input.itemId,
      itemTitle: input.itemTitle.trim(),
      quantity: Number(fbOrderPayload.quantity),
      priceLabel: input.priceLabel,
      city: input.city?.trim(),
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.trim().toLowerCase(),
      customerPhone: input.customerPhone?.trim(),
      shippingAddress: input.shippingAddress?.trim(),
      notes: input.notes?.trim(),
      memberUid: fbUid,
      conversationId: createdConv?.id,
      status: 'pending_review',
      createdAt: now,
    };
    setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== orderId)]);
    return { order: newOrder, conversation: createdConv };
  };

  const updateOrderStatus = async (
    id: string,
    status: OrderStatus,
    adminNotes?: string,
    fulfillmentCode?: string
  ) => {
    const now = new Date().toISOString();
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id
          ? {
              ...o,
              status,
              ...(adminNotes !== undefined ? { adminNotes } : {}),
              ...(fulfillmentCode !== undefined ? { fulfillmentCode } : {}),
              updatedAt: now,
            }
          : o
      )
    );

    if (adminToken) {
      const res = await fetch(`/api/orders/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status, adminNotes, fulfillmentCode }),
      });
      if (res.ok) {
        const data = (await res.json()) as { order?: OrderRequest };
        if (data.order) {
          setOrders((prev) => prev.map((o) => (o.id === id ? data.order! : o)));
        }
      }
    }

    setDoc(
      doc(db, 'orders', id),
      {
        status,
        ...(adminNotes !== undefined ? { adminNotes } : {}),
        ...(fulfillmentCode !== undefined ? { fulfillmentCode } : {}),
        updatedAt: now,
      },
      { merge: true }
    ).catch((err) => reportNonFatalFirestoreError(err, OperationType.UPDATE, `orders/${id}`));
  };

  const deleteOrder = async (id: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== id));
    if (adminToken) {
      await fetch(`/api/orders/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    deleteDoc(doc(db, 'orders', id)).catch((err) =>
      reportNonFatalFirestoreError(err, OperationType.DELETE, `orders/${id}`)
    );
  };

  const updateArtistProfile = async (updates: Partial<ArtistProfile>) => {
    const nextProfile = { ...artistProfile, ...updates, approvedAt: new Date().toISOString() };
    setArtistProfile(nextProfile);
    saveCmsSectionToServer('artistProfile', nextProfile);
    try {
      await setDoc(doc(db, 'artist_profile', 'main'), nextProfile, { merge: true });
      await logAuditAction('update_artist_profile', 'artist_profile', 'main', updates);
    } catch {
      // Non-fatal
    }
  };

  const updateSiteSettings = async (updates: Partial<SiteSettings>) => {
    const nextSettings = {
      ...siteSettings,
      ...updates,
      footerText: sanitizeFooterText(updates.footerText ?? siteSettings.footerText),
      updatedAt: new Date().toISOString(),
    };
    setSiteSettings(nextSettings);
    saveCmsSectionToServer('siteSettings', nextSettings);
    try {
      await setDoc(doc(db, 'site_settings', 'global'), nextSettings, { merge: true });
      await logAuditAction('update_site_settings', 'site_settings', 'global', updates);
    } catch {
      // Non-fatal
    }
  };

  const createMemberFromAdmin = async (
    memberData: Omit<Member, 'uid' | 'createdAt'>,
    password?: string
  ) => {
    const cleanEmail = (memberData.email || '').trim().toLowerCase();
    const cleanName = memberData.displayName.trim();
    const cleanPassword = (password || '').trim();
    const now = new Date().toISOString();

    if (cleanPassword && cleanPassword.length < 6) {
      throw new Error('Password must be at least 6 characters so this account can sign in.');
    }

    let uid = `member-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    let bootstrappedViaSecondary = false;

    // Create real Firebase Auth user via secondary app so admin stays signed in
    if (cleanPassword.length >= 6 && cleanEmail) {
      try {
        const createdUid = await withSecondaryAuth(async (secAuth, secDb) => {
          const cred = await createUserWithEmailAndPassword(secAuth, cleanEmail, cleanPassword);
          if (cleanName) {
            await fbUpdateProfile(cred.user, { displayName: cleanName }).catch(() => {});
          }
          // When admin is passcode-only (no active Firebase Admin session), self-bootstrap the new member
          // profile and signup audit log as the newly signed-in user within Firestore rules.
          if (!isFirestoreAdmin && (memberData.role || 'member') === 'member') {
            const safeCity = memberData.cityId?.trim().slice(0, 100) || undefined;
            const safeSegs =
              Array.isArray(memberData.segments) && memberData.segments.length > 0
                ? memberData.segments.map((s) => s.trim()).filter(Boolean).slice(0, 10)
                : ['diary_club'];
            const safeName = cleanName.slice(0, 100) || 'Diary Club Member';
            const selfProfile: Record<string, unknown> = {
              uid: cred.user.uid,
              email: cleanEmail.slice(0, 150),
              displayName: safeName,
              role: 'member',
              ...(safeCity ? { cityId: safeCity } : {}),
              segments: safeSegs.length > 0 ? safeSegs : ['diary_club'],
              confirmed18Plus: Boolean(memberData.confirmed18Plus),
              ...(memberData.confirmed18Plus ? { confirmed18PlusAt: now } : {}),
              language: (memberData.language || 'en').slice(0, 10),
              notificationPrefs: memberData.notificationPrefs || {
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
            await setDoc(doc(secDb, 'members', cred.user.uid), selfProfile);
            await setDoc(doc(secDb, 'audit_log', `signup_${cred.user.uid}`), {
              actorUid: cred.user.uid,
              actorEmail: cleanEmail.slice(0, 150),
              actorRole: 'member',
              action: 'MEMBER_SIGNUP',
              targetCollection: 'members',
              targetId: cred.user.uid,
              details: {
                email: cleanEmail.slice(0, 150),
                displayName: safeName,
                ...(safeCity ? { cityId: safeCity } : {}),
                source: 'admin_created',
              },
              timestamp: now,
            }).catch(() => {});
            bootstrappedViaSecondary = true;
          }
          return cred.user.uid;
        });
        uid = createdUid;
      } catch (authErr) {
        const msg = formatFirebaseErrorMessage(authErr);
        reportNonFatalFirestoreError(authErr, OperationType.CREATE, `auth/${cleanEmail}`);
        throw new Error(msg);
      }
    }

    let newMember: Member = {
      ...memberData,
      uid,
      email: cleanEmail,
      displayName: cleanName,
      createdByAdmin: true,
      ...(cleanPassword ? { passwordUpdatedAt: now } : {}),
      createdAt: now,
    };

    if (adminToken) {
      try {
        const res = await fetch('/api/admin/members', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            ...newMember,
            ...(cleanPassword ? { password: cleanPassword } : {}),
          }),
        });
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = (await res.json()) as { member?: Member };
          if (data.member) {
            newMember = {
              ...data.member,
              uid: cleanPassword ? uid : data.member.uid,
            };
            uid = newMember.uid;
          }
        }
      } catch {
        // Continue to Firestore
      }
    }

    setMembers((prev) => [newMember, ...prev.filter((m) => m.uid !== uid)]);

    if (isFirestoreAdmin || !bootstrappedViaSecondary) {
      try {
        await setDoc(doc(db, 'members', uid), newMember, { merge: true });
        if (isAdminRole(newMember.role)) {
          await setDoc(
            doc(db, 'admins', uid),
            {
              email: cleanEmail,
              role: newMember.role,
              grantedAt: now,
            },
            { merge: true }
          );
        }
      } catch (fsErr) {
        reportNonFatalFirestoreError(fsErr, OperationType.CREATE, `members/${uid}`);
        if (!adminToken && !bootstrappedViaSecondary) {
          throw new Error(formatFirebaseErrorMessage(fsErr));
        }
      }
    }

    await logAuditAction('create_member', 'members', uid, {
      email: cleanEmail,
      role: newMember.role || 'member',
      withAuthPassword: Boolean(cleanPassword),
    });
    return uid;
  };

  const updateMemberFromAdmin = async (uid: string, updates: Partial<Member>) => {
    setMembers((prev) => prev.map((m) => (m.uid === uid ? { ...m, ...updates } : m)));
    if (adminToken) {
      await fetch(`/api/admin/members/${uid}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(updates),
      }).catch(() => {});
    }

    try {
      await setDoc(doc(db, 'members', uid), updates, { merge: true });
      if (updates.role) {
        const targetMember = members.find((m) => m.uid === uid);
        if (isAdminRole(updates.role)) {
          await setDoc(
            doc(db, 'admins', uid),
            {
              email: updates.email || targetMember?.email || '',
              role: updates.role,
              grantedAt: new Date().toISOString(),
            },
            { merge: true }
          );
        } else {
          await deleteDoc(doc(db, 'admins', uid)).catch(() => {});
        }
      }
    } catch (err) {
      reportNonFatalFirestoreError(err, OperationType.UPDATE, `members/${uid}`);
    }
  };

  const deleteMemberFromAdmin = async (uid: string) => {
    setMembers((prev) => prev.filter((m) => m.uid !== uid));
    if (adminToken) {
      await fetch(`/api/admin/members/${uid}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    deleteDoc(doc(db, 'members', uid)).catch((err) =>
      reportNonFatalFirestoreError(err, OperationType.DELETE, `members/${uid}`)
    );
    deleteDoc(doc(db, 'admins', uid)).catch(() => {});
  };

  const addRelease = async (releaseData: Omit<Release, 'id'>) => {
    const now = new Date().toISOString();
    const fallbackId = `rel-${Date.now()}`;
    let createdId = fallbackId;
    try {
      const docRef = await addDoc(collection(db, 'releases'), {
        ...releaseData,
        createdAt: now,
        updatedAt: now,
      });
      createdId = docRef.id;
    } catch {
      // Fallback ID used
    }
    const nextList = [{ ...releaseData, id: createdId }, ...releases.filter((r) => r.id !== createdId)];
    setReleases(nextList);
    saveCmsSectionToServer('releases', nextList);
    await logAuditAction('create_release', 'releases', createdId, { title: releaseData.title });
    return createdId;
  };

  const updateRelease = async (id: string, updates: Partial<Release>) => {
    const nextList = releases.map((r) => (r.id === id ? { ...r, ...updates } : r));
    setReleases(nextList);
    saveCmsSectionToServer('releases', nextList);
    setDoc(doc(db, 'releases', id), { ...updates, updatedAt: new Date().toISOString() }, { merge: true }).catch(
      () => {}
    );
    await logAuditAction('update_release', 'releases', id, updates);
  };

  const deleteRelease = async (id: string) => {
    const nextList = releases.filter((r) => r.id !== id);
    setReleases(nextList);
    saveCmsSectionToServer('releases', nextList);
    deleteDoc(doc(db, 'releases', id)).catch(() => {});
    await logAuditAction('delete_release', 'releases', id, {});
  };

  const addTrack = async (trackData: Omit<Track, 'id'>) => {
    const fallbackId = `trk-${Date.now()}`;
    let createdId = fallbackId;
    try {
      const docRef = await addDoc(collection(db, 'tracks'), {
        ...trackData,
        createdAt: new Date().toISOString(),
      });
      createdId = docRef.id;
    } catch {
      // Fallback
    }
    const nextList = [...tracks, { ...trackData, id: createdId }];
    setTracks(nextList);
    saveCmsSectionToServer('tracks', nextList);
    await logAuditAction('create_track', 'tracks', createdId, { title: trackData.title });
    return createdId;
  };

  const updateTrack = async (id: string, updates: Partial<Track>) => {
    const nextList = tracks.map((t) => (t.id === id ? { ...t, ...updates } : t));
    setTracks(nextList);
    saveCmsSectionToServer('tracks', nextList);
    setDoc(doc(db, 'tracks', id), updates, { merge: true }).catch(() => {});
    await logAuditAction('update_track', 'tracks', id, updates);
  };

  const deleteTrack = async (id: string) => {
    const nextList = tracks.filter((t) => t.id !== id);
    setTracks(nextList);
    saveCmsSectionToServer('tracks', nextList);
    deleteDoc(doc(db, 'tracks', id)).catch(() => {});
    await logAuditAction('delete_track', 'tracks', id, {});
  };

  const addShow = async (showData: Omit<Show, 'id'>) => {
    const now = new Date().toISOString();
    const fallbackId = `show-${Date.now()}`;
    let createdId = fallbackId;
    try {
      const docRef = await addDoc(collection(db, 'shows'), {
        ...showData,
        createdAt: now,
        updatedAt: now,
      });
      createdId = docRef.id;
    } catch {
      // Fallback
    }
    const nextList = [...shows, { ...showData, id: createdId }].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    setShows(nextList);
    saveCmsSectionToServer('shows', nextList);
    await logAuditAction('create_show', 'shows', createdId, {
      date: showData.date,
      cityId: showData.cityId,
    });
    return createdId;
  };

  const updateShow = async (id: string, updates: Partial<Show>) => {
    const nextList = shows.map((s) => (s.id === id ? { ...s, ...updates } : s));
    setShows(nextList);
    saveCmsSectionToServer('shows', nextList);
    setDoc(doc(db, 'shows', id), { ...updates, updatedAt: new Date().toISOString() }, { merge: true }).catch(
      () => {}
    );
    await logAuditAction('update_show', 'shows', id, updates);
  };

  const deleteShow = async (id: string) => {
    const nextList = shows.filter((s) => s.id !== id);
    setShows(nextList);
    saveCmsSectionToServer('shows', nextList);
    deleteDoc(doc(db, 'shows', id)).catch(() => {});
    await logAuditAction('delete_show', 'shows', id, {});
  };

  const addVenue = async (venueData: Omit<Venue, 'id'>) => {
    const fallbackId = `venue-${Date.now()}`;
    let createdId = fallbackId;
    try {
      const docRef = await addDoc(collection(db, 'venues'), venueData);
      createdId = docRef.id;
    } catch {
      // Fallback
    }
    const nextList = [...venues, { ...venueData, id: createdId }];
    setVenues(nextList);
    saveCmsSectionToServer('venues', nextList);
    await logAuditAction('create_venue', 'venues', createdId, { name: venueData.name });
    return createdId;
  };

  const updateVenue = async (id: string, updates: Partial<Venue>) => {
    const nextList = venues.map((v) => (v.id === id ? { ...v, ...updates } : v));
    setVenues(nextList);
    saveCmsSectionToServer('venues', nextList);
    setDoc(doc(db, 'venues', id), updates, { merge: true }).catch(() => {});
    await logAuditAction('update_venue', 'venues', id, updates);
  };

  const deleteVenue = async (id: string) => {
    const nextList = venues.filter((v) => v.id !== id);
    setVenues(nextList);
    saveCmsSectionToServer('venues', nextList);
    deleteDoc(doc(db, 'venues', id)).catch(() => {});
    await logAuditAction('delete_venue', 'venues', id, {});
  };

  const addCity = async (cityData: Omit<City, 'id'>) => {
    const fallbackId = `city-${Date.now()}`;
    let createdId = fallbackId;
    try {
      const docRef = await addDoc(collection(db, 'cities'), cityData);
      createdId = docRef.id;
    } catch {
      // Fallback
    }
    const nextList = [...cities, { ...cityData, id: createdId }];
    setCities(nextList);
    saveCmsSectionToServer('cities', nextList);
    await logAuditAction('create_city', 'cities', createdId, { name: cityData.name });
    return createdId;
  };

  const updateCity = async (id: string, updates: Partial<City>) => {
    const nextList = cities.map((c) => (c.id === id ? { ...c, ...updates } : c));
    setCities(nextList);
    saveCmsSectionToServer('cities', nextList);
    setDoc(doc(db, 'cities', id), updates, { merge: true }).catch(() => {});
    await logAuditAction('update_city', 'cities', id, updates);
  };

  const deleteCity = async (id: string) => {
    const nextList = cities.filter((c) => c.id !== id);
    setCities(nextList);
    saveCmsSectionToServer('cities', nextList);
    deleteDoc(doc(db, 'cities', id)).catch(() => {});
    await logAuditAction('delete_city', 'cities', id, {});
  };

  const addOffer = async (offerData: Omit<PartnerOffer, 'id'>) => {
    const now = new Date().toISOString();
    const fallbackId = `offer-${Date.now()}`;
    let createdId = fallbackId;
    try {
      const docRef = await addDoc(collection(db, 'offers'), {
        ...offerData,
        createdAt: now,
        updatedAt: now,
      });
      createdId = docRef.id;
    } catch {
      // Fallback
    }
    const nextList = [...offers, { ...offerData, id: createdId }];
    setOffers(nextList);
    saveCmsSectionToServer('offers', nextList);
    await logAuditAction('create_offer', 'offers', createdId, {
      partnerName: offerData.partnerName,
    });
    return createdId;
  };

  const updateOffer = async (id: string, updates: Partial<PartnerOffer>) => {
    const nextList = offers.map((o) => (o.id === id ? { ...o, ...updates } : o));
    setOffers(nextList);
    saveCmsSectionToServer('offers', nextList);
    setDoc(doc(db, 'offers', id), { ...updates, updatedAt: new Date().toISOString() }, { merge: true }).catch(
      () => {}
    );
    await logAuditAction('update_offer', 'offers', id, updates);
  };

  const deleteOffer = async (id: string) => {
    const nextList = offers.filter((o) => o.id !== id);
    setOffers(nextList);
    saveCmsSectionToServer('offers', nextList);
    deleteDoc(doc(db, 'offers', id)).catch(() => {});
    await logAuditAction('delete_offer', 'offers', id, {});
  };

  const addMerchItem = async (itemData: Omit<MerchItem, 'id'>) => {
    const fallbackId = `merch-${Date.now()}`;
    let createdId = fallbackId;
    try {
      const docRef = await addDoc(collection(db, 'merch_items'), {
        ...itemData,
        updatedAt: new Date().toISOString(),
      });
      createdId = docRef.id;
    } catch {
      // Fallback
    }
    const nextList = [...merchItems, { ...itemData, id: createdId }];
    setMerchItems(nextList);
    saveCmsSectionToServer('merchItems', nextList);
    await logAuditAction('create_merch_item', 'merch_items', createdId, { title: itemData.title });
    return createdId;
  };

  const updateMerchItem = async (id: string, updates: Partial<MerchItem>) => {
    const nextList = merchItems.map((m) => (m.id === id ? { ...m, ...updates } : m));
    setMerchItems(nextList);
    saveCmsSectionToServer('merchItems', nextList);
    setDoc(
      doc(db, 'merch_items', id),
      { ...updates, updatedAt: new Date().toISOString() },
      { merge: true }
    ).catch(() => {});
    await logAuditAction('update_merch_item', 'merch_items', id, updates);
  };

  const deleteMerchItem = async (id: string) => {
    const nextList = merchItems.filter((m) => m.id !== id);
    setMerchItems(nextList);
    saveCmsSectionToServer('merchItems', nextList);
    deleteDoc(doc(db, 'merch_items', id)).catch(() => {});
    await logAuditAction('delete_merch_item', 'merch_items', id, {});
  };

  const addNewsPost = async (postData: Omit<NewsPost, 'id'>) => {
    const fallbackId = `news-${Date.now()}`;
    let createdId = fallbackId;
    try {
      const docRef = await addDoc(collection(db, 'news_posts'), {
        ...postData,
        createdAt: new Date().toISOString(),
      });
      createdId = docRef.id;
    } catch {
      // Fallback
    }
    const nextList = [{ ...postData, id: createdId }, ...newsPosts];
    setNewsPosts(nextList);
    saveCmsSectionToServer('newsPosts', nextList);
    await logAuditAction('create_news_post', 'news_posts', createdId, { title: postData.title });
    return createdId;
  };

  const updateNewsPost = async (id: string, updates: Partial<NewsPost>) => {
    const nextList = newsPosts.map((n) => (n.id === id ? { ...n, ...updates } : n));
    setNewsPosts(nextList);
    saveCmsSectionToServer('newsPosts', nextList);
    setDoc(doc(db, 'news_posts', id), updates, { merge: true }).catch(() => {});
    await logAuditAction('update_news_post', 'news_posts', id, updates);
  };

  const deleteNewsPost = async (id: string) => {
    const nextList = newsPosts.filter((n) => n.id !== id);
    setNewsPosts(nextList);
    saveCmsSectionToServer('newsPosts', nextList);
    deleteDoc(doc(db, 'news_posts', id)).catch(() => {});
    await logAuditAction('delete_news_post', 'news_posts', id, {});
  };

  const addCopyItem = async (itemData: Omit<CopyItem, 'id'>) => {
    const fallbackId = `copy-${Date.now()}`;
    let createdId = fallbackId;
    try {
      const docRef = await addDoc(collection(db, 'copy_items'), itemData);
      createdId = docRef.id;
    } catch {
      // Fallback
    }
    const nextList = [...copyItems, { ...itemData, id: createdId }];
    setCopyItems(nextList);
    saveCmsSectionToServer('copyItems', nextList);
    await logAuditAction('create_copy_item', 'copy_items', createdId, { key: itemData.key });
    return createdId;
  };

  const updateCopyItem = async (id: string, updates: Partial<CopyItem>) => {
    const nextList = copyItems.map((c) => (c.id === id ? { ...c, ...updates } : c));
    setCopyItems(nextList);
    saveCmsSectionToServer('copyItems', nextList);
    setDoc(doc(db, 'copy_items', id), updates, { merge: true }).catch(() => {});
    await logAuditAction('update_copy_item', 'copy_items', id, updates);
  };

  const updateCopyStatus = async (id: string, status: CopyItem['status']) => {
    const approvedAt = status === 'approved' ? new Date().toISOString() : undefined;
    const nextList = copyItems.map((c) =>
      c.id === id ? { ...c, status, ...(approvedAt ? { approvedAt } : {}) } : c
    );
    setCopyItems(nextList);
    saveCmsSectionToServer('copyItems', nextList);
    setDoc(
      doc(db, 'copy_items', id),
      approvedAt ? { status, approvedAt } : { status },
      { merge: true }
    ).catch(() => {});
    await logAuditAction('update_copy_status', 'copy_items', id, { status });
  };

  const submitInquiry = async (inquiryData: Omit<Inquiry, 'id' | 'createdAt' | 'status'>) => {
    let handledByServer = false;
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inquiryData),
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (res.status !== 404 && ct.includes('application/json')) {
        handledByServer = true;
        const data = (await res.json().catch(() => ({}))) as {
          inquiry?: Inquiry;
          error?: string;
        };
        if (!res.ok || !data.inquiry) {
          throw new Error(data.error || 'Could not send inquiry right now. Please try again.');
        }

        setInquiries((prev) => [data.inquiry!, ...prev.filter((i) => i.id !== data.inquiry!.id)]);

        const fbPayload: Record<string, unknown> = {
          category: data.inquiry.category,
          name: data.inquiry.name,
          email: data.inquiry.email.toLowerCase(),
          ...(data.inquiry.city ? { city: data.inquiry.city } : {}),
          message: data.inquiry.message,
          ...(data.inquiry.outlet ? { outlet: data.inquiry.outlet } : {}),
          ...(data.inquiry.venueName ? { venueName: data.inquiry.venueName } : {}),
          ...(data.inquiry.deadline ? { deadline: data.inquiry.deadline } : {}),
          ...(data.inquiry.proposedDate ? { proposedDate: data.inquiry.proposedDate } : {}),
          ...(data.inquiry.capacity ? { capacity: data.inquiry.capacity } : {}),
          status: 'new',
          createdAt: data.inquiry.createdAt,
        };
        setDoc(doc(db, 'inquiries', data.inquiry.id), fbPayload).catch((err) => {
          reportNonFatalFirestoreError(err, OperationType.CREATE, `inquiries/${data.inquiry!.id}`);
        });
        return;
      }
    } catch (err) {
      if (handledByServer) {
        throw err;
      }
    }

    // Direct Firestore fallback (e.g. GitHub -> Vercel static deployment)
    const now = new Date().toISOString();
    const inquiryId = `inq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const fbPayload: Record<string, unknown> = {
      category: inquiryData.category,
      name: inquiryData.name.trim(),
      email: inquiryData.email.trim().toLowerCase(),
      ...(inquiryData.city ? { city: inquiryData.city.trim() } : {}),
      message: inquiryData.message.trim(),
      ...(inquiryData.outlet ? { outlet: inquiryData.outlet.trim() } : {}),
      ...(inquiryData.venueName ? { venueName: inquiryData.venueName.trim() } : {}),
      ...(inquiryData.deadline ? { deadline: inquiryData.deadline.trim() } : {}),
      ...(inquiryData.proposedDate ? { proposedDate: inquiryData.proposedDate.trim() } : {}),
      ...(inquiryData.capacity ? { capacity: inquiryData.capacity.trim() } : {}),
      status: 'new',
      createdAt: now,
    };

    try {
      await setDoc(doc(db, 'inquiries', inquiryId), fbPayload);
    } catch (err) {
      reportNonFatalFirestoreError(err, OperationType.CREATE, `inquiries/${inquiryId}`);
      throw new Error(formatFirebaseErrorMessage(err));
    }

    const newInquiry: Inquiry = {
      id: inquiryId,
      category: inquiryData.category,
      name: inquiryData.name.trim(),
      email: inquiryData.email.trim().toLowerCase(),
      city: inquiryData.city?.trim(),
      message: inquiryData.message.trim(),
      outlet: inquiryData.outlet?.trim(),
      venueName: inquiryData.venueName?.trim(),
      deadline: inquiryData.deadline?.trim(),
      proposedDate: inquiryData.proposedDate?.trim(),
      capacity: inquiryData.capacity?.trim(),
      status: 'new',
      createdAt: now,
    };
    setInquiries((prev) => [newInquiry, ...prev.filter((i) => i.id !== inquiryId)]);
  };

  const updateInquiryStatus = async (
    id: string,
    status: Inquiry['status'],
    internalNotes?: string
  ) => {
    const updates: Partial<Inquiry> = { status };
    if (internalNotes !== undefined) updates.internalNotes = internalNotes;
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, ...updates } : i)));

    if (adminToken) {
      await fetch(`/api/inquiries/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(updates),
      }).catch(() => {});
    }

    setDoc(doc(db, 'inquiries', id), updates, { merge: true }).catch((err) =>
      reportNonFatalFirestoreError(err, OperationType.UPDATE, `inquiries/${id}`)
    );
  };

  const deleteInquiry = async (id: string) => {
    setInquiries((prev) => prev.filter((i) => i.id !== id));
    if (adminToken) {
      await fetch(`/api/inquiries/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    deleteDoc(doc(db, 'inquiries', id)).catch((err) =>
      reportNonFatalFirestoreError(err, OperationType.DELETE, `inquiries/${id}`)
    );
  };

  const sendAdminChatMessage = async (
    convId: string,
    body: string,
    options?: AdminChatSendOptions
  ) => {
    const now = new Date().toISOString();
    const preview = options?.documentAttachment
      ? `[Official ${options.documentAttachment.title}] ${body}`
      : options?.mediaAttachment
      ? `[Media Attachment] ${body}`
      : body;
    const payload: Record<string, unknown> = {
      senderUid: currentUser?.uid || 'admin',
      senderRole: 'team',
      senderName: options?.senderName || 'DANA Official Management',
      body,
      createdAt: now,
    };
    if (options?.documentAttachment) {
      payload.documentAttachment = options.documentAttachment;
    }
    if (options?.mediaAttachment) {
      payload.mediaAttachment = options.mediaAttachment;
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId ? { ...c, lastMessage: preview, lastMessageAt: now, status: 'waiting' } : c
      )
    );

    if (adminToken) {
      await fetch(`/api/chats/${convId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          body,
          senderName: options?.senderName || 'DANA Official Management',
          ...(options?.documentAttachment ? { documentAttachment: options.documentAttachment } : {}),
          ...(options?.mediaAttachment ? { mediaAttachment: options.mediaAttachment } : {}),
        }),
      }).catch(() => {});
    }

    try {
      await addDoc(collection(db, 'conversations', convId, 'messages'), payload);
      await setDoc(
        doc(db, 'conversations', convId),
        {
          lastMessage: preview,
          lastMessageAt: now,
          status: 'waiting',
        },
        { merge: true }
      );
      await logAuditAction('send_admin_chat_reply', 'conversations', convId, {
        preview: body.slice(0, 60),
        hasDocument: Boolean(options?.documentAttachment),
        hasMedia: Boolean(options?.mediaAttachment),
      });
    } catch {
      // Server store handles persistence
    }
  };

  const promptMemberChatFromAdmin = async (
    member: Member,
    initialMessage: string,
    subject = 'DANA Management Desk & Order Verification',
    options?: AdminChatSendOptions
  ): Promise<string> => {
    const existing = conversations.find(
      (c) =>
        c.memberUid === member.uid ||
        (member.email &&
          c.memberEmail &&
          c.memberEmail.toLowerCase() === member.email.toLowerCase())
    );
    let convId = existing?.id;
    const now = new Date().toISOString();

    if (adminToken) {
      if (!convId) {
        try {
          const res = await fetch('/api/chats', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminToken}`,
            },
            body: JSON.stringify({
              memberUid: member.uid,
              memberName: member.displayName,
              memberEmail: member.email || '',
              subject,
              cityId: member.cityId || null,
              segmentSnapshot: member.segments || [],
              message: initialMessage,
              ...(options?.documentAttachment
                ? { documentAttachment: options.documentAttachment }
                : {}),
              ...(options?.mediaAttachment ? { mediaAttachment: options.mediaAttachment } : {}),
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as { conversation?: Conversation };
            if (data.conversation) {
              setConversations((prev) => [
                data.conversation!,
                ...prev.filter((c) => c.id !== data.conversation!.id),
              ]);
              return data.conversation.id;
            }
          }
        } catch {
          // Continue
        }
      } else {
        await sendAdminChatMessage(convId, initialMessage, options);
        return convId;
      }
    }

    try {
      if (!convId) {
        const newConvRef = await addDoc(collection(db, 'conversations'), {
          memberUid: member.uid,
          memberName: member.displayName,
          memberEmail: member.email || '',
          subject,
          status: 'open',
          initiatedByAdmin: true,
          requestedByMember: false,
          cityId: member.cityId || null,
          segmentSnapshot: member.segments || [],
          lastMessage: initialMessage,
          lastMessageAt: now,
          createdAt: now,
        });
        convId = newConvRef.id;
      } else {
        await setDoc(
          doc(db, 'conversations', convId),
          {
            subject,
            status: 'open',
            lastMessage: initialMessage,
            lastMessageAt: now,
          },
          { merge: true }
        );
      }

      await sendAdminChatMessage(convId, initialMessage, options);

      await sendNotificationToMember(
        member.uid,
        options?.documentAttachment
          ? `Official Document Issued: ${options.documentAttachment.title}`
          : 'New Message from DANA Official Management',
        initialMessage.slice(0, 140),
        'message_reply',
        '/account'
      );

      return convId;
    } catch {
      const fallbackConvId = convId || `conv-${Date.now()}`;
      if (!existing) {
        setConversations((prev) => [
          {
            id: fallbackConvId,
            memberUid: member.uid,
            memberName: member.displayName,
            memberEmail: member.email || '',
            subject,
            status: 'open',
            initiatedByAdmin: true,
            requestedByMember: false,
            cityId: member.cityId || undefined,
            segmentSnapshot: member.segments || [],
            lastMessage: initialMessage,
            lastMessageAt: now,
            createdAt: now,
          },
          ...prev,
        ]);
      }
      return fallbackConvId;
    }
  };

  const updateConversationStatus = async (convId: string, status: Conversation['status']) => {
    setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, status } : c)));
    const authToken = adminToken || fanToken;
    if (authToken) {
      fetch(`/api/chats/${convId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      }).catch(() => {});
    }
    setDoc(doc(db, 'conversations', convId), { status }, { merge: true }).catch(() => {});
  };

  const sendNotificationToMember = async (
    uid: string,
    title: string,
    body: string,
    type: NotificationItem['type'] = 'news',
    link?: string
  ) => {
    const now = new Date().toISOString();
    if (adminToken) {
      fetch('/api/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ uid, title, body, type, link: link || '/account' }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { notification?: NotificationItem } | null) => {
          if (d?.notification) {
            setNotifications((prev) => [
              d.notification!,
              ...prev.filter((n) => n.id !== d.notification!.id),
            ]);
          }
        })
        .catch(() => {});
    }

    addDoc(collection(db, 'notifications'), {
      uid,
      type,
      title,
      body,
      link: link || '/account',
      channel: 'in_app',
      createdAt: now,
    }).catch(() => {});
  };

  const broadcastNotification = async (
    title: string,
    body: string,
    targetFilter?: { cityId?: string; segment?: string },
    type: NotificationItem['type'] = 'news'
  ): Promise<number> => {
    const activeTargets = members.filter((m) => {
      if (m.status !== 'active') return false;
      if (targetFilter?.cityId && targetFilter.cityId !== 'all' && m.cityId !== targetFilter.cityId) {
        return false;
      }
      if (
        targetFilter?.segment &&
        targetFilter.segment !== 'all' &&
        !(m.segments || []).includes(targetFilter.segment)
      ) {
        return false;
      }
      return true;
    });

    if (adminToken) {
      try {
        const res = await fetch('/api/notifications/broadcast', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            title,
            body,
            type,
            cityId: targetFilter?.cityId && targetFilter.cityId !== 'all' ? targetFilter.cityId : undefined,
            segment:
              targetFilter?.segment && targetFilter.segment !== 'all'
                ? targetFilter.segment
                : undefined,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { count?: number; notifications?: NotificationItem[] };
          if (Array.isArray(data.notifications)) {
            setNotifications((prev) => [...data.notifications!, ...prev]);
          }
          return data.count ?? activeTargets.length;
        }
      } catch {
        // Fallback
      }
    }

    for (const target of activeTargets) {
      addDoc(collection(db, 'notifications'), {
        uid: target.uid,
        type,
        title,
        body,
        link: '/account',
        channel: 'in_app',
        createdAt: new Date().toISOString(),
      }).catch(() => {});
    }

    return activeTargets.length;
  };

  const markNotificationRead = async (id: string) => {
    const readAt = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, readAt } : n)));
    const authToken = adminToken || fanToken;
    if (authToken) {
      fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    setDoc(doc(db, 'notifications', id), { readAt }, { merge: true }).catch(() => {});
  };

  const recordTicketClick = (showId: string, cityId: string) => {
    addDoc(collection(db, 'ticket_clicks'), {
      showId,
      cityId,
      timestamp: new Date().toISOString(),
    }).catch(() => {});
  };

  const recordOfferClick = (offerId: string) => {
    addDoc(collection(db, 'offer_clicks'), {
      offerId,
      timestamp: new Date().toISOString(),
    }).catch(() => {});
  };

  return (
    <DatabaseContext.Provider
      value={{
        artistProfile,
        releases,
        tracks,
        cities,
        venues,
        shows,
        offers,
        newsPosts,
        copyItems,
        merchItems,
        siteSettings,
        members,
        inquiries,
        orders,
        conversations,
        auditLogs,
        notifications,
        orderModalPayload,
        loading,
        isLiveConnected,
        isSyncingMembers,
        lastMemberSyncAt,
        syncAllRegisteredUsers,
        openOrderRequest,
        closeOrderRequest,
        submitOrderRequest,
        updateOrderStatus,
        deleteOrder,
        syncSeedDataToFirestore,
        updateArtistProfile,
        updateSiteSettings,
        createMemberFromAdmin,
        updateMemberFromAdmin,
        deleteMemberFromAdmin,
        addRelease,
        updateRelease,
        deleteRelease,
        addTrack,
        updateTrack,
        deleteTrack,
        addShow,
        updateShow,
        deleteShow,
        addVenue,
        updateVenue,
        deleteVenue,
        addCity,
        updateCity,
        deleteCity,
        addOffer,
        updateOffer,
        deleteOffer,
        addMerchItem,
        updateMerchItem,
        deleteMerchItem,
        addNewsPost,
        updateNewsPost,
        deleteNewsPost,
        addCopyItem,
        updateCopyItem,
        updateCopyStatus,
        submitInquiry,
        updateInquiryStatus,
        deleteInquiry,
        sendAdminChatMessage,
        promptMemberChatFromAdmin,
        updateConversationStatus,
        sendNotificationToMember,
        broadcastNotification,
        markNotificationRead,
        recordTicketClick,
        recordOfferClick,
        logAuditAction,
      }}
    >
      {children}
    </DatabaseContext.Provider>
  );
};

export const useDatabase = () => {
  const context = useContext(DatabaseContext);
  if (!context) throw new Error('useDatabase must be used within DatabaseProvider');
  return context;
};
