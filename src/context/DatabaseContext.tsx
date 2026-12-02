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
  getDocFromServer,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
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
  SEED_MEMBERS,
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
  conversations: Conversation[];
  auditLogs: AuditLogEntry[];
  notifications: NotificationItem[];
  loading: boolean;
  isLiveConnected: boolean;
  syncSeedDataToFirestore: () => Promise<void>;
  updateArtistProfile: (updates: Partial<ArtistProfile>) => Promise<void>;
  updateSiteSettings: (updates: Partial<SiteSettings>) => Promise<void>;
  createMemberFromAdmin: (memberData: Omit<Member, 'uid' | 'createdAt'>) => Promise<string>;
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

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, role, isAdmin } = useAuth();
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
  const [members, setMembers] = useState<Member[]>(SEED_MEMBERS);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [isLiveConnected, setIsLiveConnected] = useState(false);

  const hasAutoSyncedRef = useRef(false);

  // Verify Firestore connectivity on mount
  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'artist_profile', 'main'));
        setIsLiveConnected(true);
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error('Firestore appears offline. Please verify Firebase configuration.');
        }
      }
    };
    testConnection();
  }, []);

  const syncSeedDataToFirestore = async () => {
    setLoading(true);
    try {
      // Remove any stale legacy docs from previous platform version
      const cleanupOps = [
        ...LEGACY_DOC_IDS.releases.map((id) => deleteDoc(doc(db, 'releases', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.cities.map((id) => deleteDoc(doc(db, 'cities', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.venues.map((id) => deleteDoc(doc(db, 'venues', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.shows.map((id) => deleteDoc(doc(db, 'shows', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.offers.map((id) => deleteDoc(doc(db, 'offers', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.news.map((id) => deleteDoc(doc(db, 'news_posts', id)).catch(() => {})),
        ...LEGACY_DOC_IDS.merch.map((id) => deleteDoc(doc(db, 'merch_items', id)).catch(() => {})),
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
      for (const member of SEED_MEMBERS) {
        await setDoc(doc(db, 'members', member.uid), member, { merge: true });
      }
    } catch (e) {
      console.warn('Firestore catalog sync skipped (using local state):', e);
    } finally {
      setLoading(false);
    }
  };

  // Public catalog listeners (available to all visitors)
  useEffect(() => {
    const unsubProfile = onSnapshot(
      doc(db, 'artist_profile', 'main'),
      (snap) => {
        setIsLiveConnected(true);
        if (snap.exists()) {
          const data = { id: snap.id, ...snap.data() } as ArtistProfile;
          if (data.displayName === 'DANA') {
            setArtistProfile(data);
          } else if (isAdmin && currentUser && !hasAutoSyncedRef.current) {
            hasAutoSyncedRef.current = true;
            syncSeedDataToFirestore().catch(() => {});
          }
        } else if (isAdmin && currentUser && !hasAutoSyncedRef.current) {
          hasAutoSyncedRef.current = true;
          syncSeedDataToFirestore().catch(() => {});
        }
      },
      (err) => console.warn('ArtistProfile listener:', err.message)
    );

    const unsubSettings = onSnapshot(
      doc(db, 'site_settings', 'global'),
      (snap) => {
        if (snap.exists()) {
          const data = { id: snap.id, ...snap.data() } as SiteSettings;
          if ((data.footerText || '').includes('DANA') || (data.footerText || '').includes('officialdanamusic')) {
            setSiteSettings(data);
          }
        }
      },
      (err) => console.warn('Settings listener:', err.message)
    );

    const unsubReleases = onSnapshot(
      collection(db, 'releases'),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as Release))
          .filter((r) => !LEGACY_RELEASE_SET.has(r.id));
        if (items.length > 0) {
          setReleases(items.sort((a, b) => (a.sortOrder || 99) - (b.sortOrder || 99)));
        }
      },
      (err) => console.warn('Releases listener:', err.message)
    );

    const unsubTracks = onSnapshot(
      collection(db, 'tracks'),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as Track))
          .filter((t) => !LEGACY_RELEASE_SET.has(t.releaseId));
        if (items.length > 0) {
          setTracks(items.sort((a, b) => a.trackNumber - b.trackNumber));
        }
      },
      (err) => console.warn('Tracks listener:', err.message)
    );

    const unsubShows = onSnapshot(
      collection(db, 'shows'),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as Show))
          .filter((s) => !LEGACY_SHOW_SET.has(s.id) && !LEGACY_CITY_SET.has(s.cityId));
        if (items.length > 0) {
          setShows(items.sort((a, b) => a.date.localeCompare(b.date)));
        }
      },
      (err) => console.warn('Shows listener:', err.message)
    );

    const unsubCities = onSnapshot(
      collection(db, 'cities'),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as City))
          .filter((c) => !LEGACY_CITY_SET.has(c.id));
        if (items.length > 0) {
          setCities(items.sort((a, b) => a.priorityTier - b.priorityTier));
        }
      },
      (err) => console.warn('Cities listener:', err.message)
    );

    const unsubVenues = onSnapshot(
      collection(db, 'venues'),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as Venue))
          .filter((v) => !LEGACY_VENUE_SET.has(v.id));
        if (items.length > 0) {
          setVenues(items);
        }
      },
      (err) => console.warn('Venues listener:', err.message)
    );

    const unsubOffers = onSnapshot(
      collection(db, 'offers'),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as PartnerOffer))
          .filter((o) => !LEGACY_OFFER_SET.has(o.id));
        if (items.length > 0) {
          setOffers(items);
        }
      },
      (err) => console.warn('Offers listener:', err.message)
    );

    const unsubNews = onSnapshot(
      collection(db, 'news_posts'),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as NewsPost))
          .filter((p) => !LEGACY_NEWS_SET.has(p.id));
        if (items.length > 0) {
          setNewsPosts(items.sort((a, b) => (b.publishAt || '').localeCompare(a.publishAt || '')));
        }
      },
      (err) => console.warn('News listener:', err.message)
    );

    const unsubCopy = onSnapshot(
      collection(db, 'copy_items'),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as CopyItem))
          .filter((c) => !(c.body || '').toLowerCase().includes('beastmode'));
        if (items.length > 0) {
          setCopyItems(items);
        }
      },
      (err) => console.warn('CopyItems listener:', err.message)
    );

    const unsubMerch = onSnapshot(
      collection(db, 'merch_items'),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as MerchItem))
          .filter((m) => !LEGACY_MERCH_SET.has(m.id));
        if (items.length > 0) {
          setMerchItems(items.sort((a, b) => (a.sortOrder || 99) - (b.sortOrder || 99)));
        }
      },
      (err) => console.warn('MerchItems listener:', err.message)
    );

    return () => {
      unsubProfile();
      unsubSettings();
      unsubReleases();
      unsubTracks();
      unsubShows();
      unsubCities();
      unsubVenues();
      unsubOffers();
      unsubNews();
      unsubCopy();
      unsubMerch();
    };
  }, [isAdmin, currentUser?.uid]);

  // Protected listeners — scoped strictly by auth state & role under Zero-Trust rules
  useEffect(() => {
    if (!currentUser?.uid) {
      setInquiries([]);
      setConversations([]);
      setAuditLogs([]);
      setNotifications([]);
      return;
    }

    const unsubs: Array<() => void> = [];

    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'members'),
          (snapshot) => {
            if (!snapshot.empty) {
              const items = snapshot.docs.map((d) => ({ uid: d.id, ...d.data() } as Member));
              setMembers(
                items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
              );
            }
          },
          (err) => console.warn('Members listener:', err.message)
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'inquiries'),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Inquiry));
            setInquiries(items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')));
          },
          (err) => console.warn('Inquiries listener:', err.message)
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'conversations'),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Conversation));
            setConversations(
              items.sort((a, b) =>
                (b.lastMessageAt || b.createdAt || '').localeCompare(
                  a.lastMessageAt || a.createdAt || ''
                )
              )
            );
          },
          (err) => console.warn('Conversations listener:', err.message)
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'audit_log'),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as AuditLogEntry));
            setAuditLogs(
              items.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
            );
          },
          (err) => console.warn('Audit listener:', err.message)
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'notifications'),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as NotificationItem));
            setNotifications(
              items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
            );
          },
          (err) => console.warn('Notifications listener:', err.message)
        )
      );
    } else {
      // Authenticated Diary Club member: only listen to their own conversations & notifications
      unsubs.push(
        onSnapshot(
          query(collection(db, 'conversations'), where('memberUid', '==', currentUser.uid)),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Conversation));
            setConversations(
              items.sort((a, b) =>
                (b.lastMessageAt || b.createdAt || '').localeCompare(
                  a.lastMessageAt || a.createdAt || ''
                )
              )
            );
          },
          (err) => console.warn('Member conversations listener:', err.message)
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'notifications'), where('uid', '==', currentUser.uid)),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as NotificationItem));
            setNotifications(
              items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
            );
          },
          (err) => console.warn('Member notifications listener:', err.message)
        )
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [currentUser?.uid, isAdmin]);

  const logAuditAction = async (
    action: string,
    targetCollection: string,
    targetId: string,
    details?: Record<string, unknown>
  ) => {
    try {
      await addDoc(collection(db, 'audit_log'), {
        actorUid: currentUser?.uid || 'admin',
        actorEmail: currentUser?.email || 'management@officialdanamusic.online',
        actorRole: role || 'super_admin',
        action,
        targetCollection,
        targetId,
        details: details || {},
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      console.warn('Audit log write skipped:', e);
    }
  };

  const updateArtistProfile = async (updates: Partial<ArtistProfile>) => {
    const nextProfile = { ...artistProfile, ...updates, approvedAt: new Date().toISOString() };
    setArtistProfile(nextProfile);
    try {
      await setDoc(doc(db, 'artist_profile', 'main'), nextProfile, { merge: true });
      await logAuditAction('update_artist_profile', 'artist_profile', 'main', updates);
    } catch (e) {
      console.warn('ArtistProfile Firestore write note:', e);
    }
  };

  const updateSiteSettings = async (updates: Partial<SiteSettings>) => {
    const nextSettings = { ...siteSettings, ...updates, updatedAt: new Date().toISOString() };
    setSiteSettings(nextSettings);
    try {
      await setDoc(doc(db, 'site_settings', 'global'), nextSettings, { merge: true });
      await logAuditAction('update_site_settings', 'site_settings', 'global', updates);
    } catch (e) {
      console.warn('SiteSettings Firestore write note:', e);
    }
  };

  const createMemberFromAdmin = async (memberData: Omit<Member, 'uid' | 'createdAt'>) => {
    const uid = `member-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newMember: Member = {
      ...memberData,
      uid,
      email: (memberData.email || '').trim().toLowerCase(),
      displayName: memberData.displayName.trim(),
      createdByAdmin: true,
      createdAt: new Date().toISOString(),
    };
    setMembers((prev) => [newMember, ...prev.filter((m) => m.uid !== uid)]);
    try {
      await setDoc(doc(db, 'members', uid), newMember);
      await logAuditAction('admin_create_member', 'members', uid, {
        email: newMember.email,
        displayName: newMember.displayName,
        role: newMember.role,
      });
    } catch (e) {
      console.warn('Firestore member create note:', e);
    }
    return uid;
  };

  const updateMemberFromAdmin = async (uid: string, updates: Partial<Member>) => {
    setMembers((prev) => prev.map((m) => (m.uid === uid ? { ...m, ...updates } : m)));
    try {
      await setDoc(doc(db, 'members', uid), updates, { merge: true });
      await logAuditAction('admin_update_member', 'members', uid, updates);
    } catch (e) {
      console.warn('Firestore member update note:', e);
    }
  };

  const deleteMemberFromAdmin = async (uid: string) => {
    setMembers((prev) => prev.filter((m) => m.uid !== uid));
    try {
      await deleteDoc(doc(db, 'members', uid));
      await logAuditAction('admin_delete_member', 'members', uid, {});
    } catch (e) {
      console.warn('Firestore member delete note:', e);
    }
  };

  const addRelease = async (releaseData: Omit<Release, 'id'>) => {
    const now = new Date().toISOString();
    const fallbackId = `rel-${Date.now()}`;
    try {
      const docRef = await addDoc(collection(db, 'releases'), {
        ...releaseData,
        createdAt: now,
        updatedAt: now,
      });
      setReleases((prev) =>
        prev.some((r) => r.id === docRef.id) ? prev : [{ ...releaseData, id: docRef.id }, ...prev]
      );
      await logAuditAction('create_release', 'releases', docRef.id, { title: releaseData.title });
      return docRef.id;
    } catch (e) {
      console.warn('Firestore release create note:', e);
      setReleases((prev) => [{ ...releaseData, id: fallbackId }, ...prev]);
      return fallbackId;
    }
  };

  const updateRelease = async (id: string, updates: Partial<Release>) => {
    setReleases((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)));
    try {
      await setDoc(
        doc(db, 'releases', id),
        { ...updates, updatedAt: new Date().toISOString() },
        { merge: true }
      );
      await logAuditAction('update_release', 'releases', id, updates);
    } catch (e) {
      console.warn('Firestore release update note:', e);
    }
  };

  const deleteRelease = async (id: string) => {
    setReleases((prev) => prev.filter((r) => r.id !== id));
    try {
      await deleteDoc(doc(db, 'releases', id));
      await logAuditAction('delete_release', 'releases', id, {});
    } catch (e) {
      console.warn('Firestore release delete note:', e);
    }
  };

  const addTrack = async (trackData: Omit<Track, 'id'>) => {
    const fallbackId = `trk-${Date.now()}`;
    try {
      const docRef = await addDoc(collection(db, 'tracks'), {
        ...trackData,
        createdAt: new Date().toISOString(),
      });
      setTracks((prev) =>
        prev.some((t) => t.id === docRef.id) ? prev : [...prev, { ...trackData, id: docRef.id }]
      );
      await logAuditAction('create_track', 'tracks', docRef.id, { title: trackData.title });
      return docRef.id;
    } catch (e) {
      console.warn('Firestore track create note:', e);
      setTracks((prev) => [...prev, { ...trackData, id: fallbackId }]);
      return fallbackId;
    }
  };

  const updateTrack = async (id: string, updates: Partial<Track>) => {
    setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    try {
      await setDoc(doc(db, 'tracks', id), updates, { merge: true });
      await logAuditAction('update_track', 'tracks', id, updates);
    } catch (e) {
      console.warn('Firestore track update note:', e);
    }
  };

  const deleteTrack = async (id: string) => {
    setTracks((prev) => prev.filter((t) => t.id !== id));
    try {
      await deleteDoc(doc(db, 'tracks', id));
      await logAuditAction('delete_track', 'tracks', id, {});
    } catch (e) {
      console.warn('Firestore track delete note:', e);
    }
  };

  const addShow = async (showData: Omit<Show, 'id'>) => {
    const now = new Date().toISOString();
    const fallbackId = `show-${Date.now()}`;
    try {
      const docRef = await addDoc(collection(db, 'shows'), {
        ...showData,
        createdAt: now,
        updatedAt: now,
      });
      setShows((prev) =>
        prev.some((s) => s.id === docRef.id) ? prev : [...prev, { ...showData, id: docRef.id }]
      );
      await logAuditAction('create_show', 'shows', docRef.id, {
        date: showData.date,
        cityId: showData.cityId,
      });
      return docRef.id;
    } catch (e) {
      console.warn('Firestore show create note:', e);
      setShows((prev) => [...prev, { ...showData, id: fallbackId }]);
      return fallbackId;
    }
  };

  const updateShow = async (id: string, updates: Partial<Show>) => {
    setShows((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    try {
      await setDoc(
        doc(db, 'shows', id),
        { ...updates, updatedAt: new Date().toISOString() },
        { merge: true }
      );
      await logAuditAction('update_show', 'shows', id, updates);
    } catch (e) {
      console.warn('Firestore show update note:', e);
    }
  };

  const deleteShow = async (id: string) => {
    setShows((prev) => prev.filter((s) => s.id !== id));
    try {
      await deleteDoc(doc(db, 'shows', id));
      await logAuditAction('delete_show', 'shows', id, {});
    } catch (e) {
      console.warn('Firestore show delete note:', e);
    }
  };

  const addVenue = async (venueData: Omit<Venue, 'id'>) => {
    const fallbackId = `venue-${Date.now()}`;
    try {
      const docRef = await addDoc(collection(db, 'venues'), venueData);
      setVenues((prev) =>
        prev.some((v) => v.id === docRef.id) ? prev : [...prev, { ...venueData, id: docRef.id }]
      );
      await logAuditAction('create_venue', 'venues', docRef.id, { name: venueData.name });
      return docRef.id;
    } catch (e) {
      console.warn('Firestore venue create note:', e);
      setVenues((prev) => [...prev, { ...venueData, id: fallbackId }]);
      return fallbackId;
    }
  };

  const updateVenue = async (id: string, updates: Partial<Venue>) => {
    setVenues((prev) => prev.map((v) => (v.id === id ? { ...v, ...updates } : v)));
    try {
      await setDoc(doc(db, 'venues', id), updates, { merge: true });
      await logAuditAction('update_venue', 'venues', id, updates);
    } catch (e) {
      console.warn('Firestore venue update note:', e);
    }
  };

  const deleteVenue = async (id: string) => {
    setVenues((prev) => prev.filter((v) => v.id !== id));
    try {
      await deleteDoc(doc(db, 'venues', id));
      await logAuditAction('delete_venue', 'venues', id, {});
    } catch (e) {
      console.warn('Firestore venue delete note:', e);
    }
  };

  const addCity = async (cityData: Omit<City, 'id'>) => {
    const fallbackId = `city-${Date.now()}`;
    try {
      const docRef = await addDoc(collection(db, 'cities'), cityData);
      setCities((prev) =>
        prev.some((c) => c.id === docRef.id) ? prev : [...prev, { ...cityData, id: docRef.id }]
      );
      await logAuditAction('create_city', 'cities', docRef.id, { name: cityData.name });
      return docRef.id;
    } catch (e) {
      console.warn('Firestore city create note:', e);
      setCities((prev) => [...prev, { ...cityData, id: fallbackId }]);
      return fallbackId;
    }
  };

  const updateCity = async (id: string, updates: Partial<City>) => {
    setCities((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    try {
      await setDoc(doc(db, 'cities', id), updates, { merge: true });
      await logAuditAction('update_city', 'cities', id, updates);
    } catch (e) {
      console.warn('Firestore city update note:', e);
    }
  };

  const deleteCity = async (id: string) => {
    setCities((prev) => prev.filter((c) => c.id !== id));
    try {
      await deleteDoc(doc(db, 'cities', id));
      await logAuditAction('delete_city', 'cities', id, {});
    } catch (e) {
      console.warn('Firestore city delete note:', e);
    }
  };

  const addOffer = async (offerData: Omit<PartnerOffer, 'id'>) => {
    const now = new Date().toISOString();
    const fallbackId = `offer-${Date.now()}`;
    try {
      const docRef = await addDoc(collection(db, 'offers'), {
        ...offerData,
        createdAt: now,
        updatedAt: now,
      });
      setOffers((prev) =>
        prev.some((o) => o.id === docRef.id) ? prev : [...prev, { ...offerData, id: docRef.id }]
      );
      await logAuditAction('create_offer', 'offers', docRef.id, {
        partnerName: offerData.partnerName,
      });
      return docRef.id;
    } catch (e) {
      console.warn('Firestore offer create note:', e);
      setOffers((prev) => [...prev, { ...offerData, id: fallbackId }]);
      return fallbackId;
    }
  };

  const updateOffer = async (id: string, updates: Partial<PartnerOffer>) => {
    setOffers((prev) => prev.map((o) => (o.id === id ? { ...o, ...updates } : o)));
    try {
      await setDoc(
        doc(db, 'offers', id),
        { ...updates, updatedAt: new Date().toISOString() },
        { merge: true }
      );
      await logAuditAction('update_offer', 'offers', id, updates);
    } catch (e) {
      console.warn('Firestore offer update note:', e);
    }
  };

  const deleteOffer = async (id: string) => {
    setOffers((prev) => prev.filter((o) => o.id !== id));
    try {
      await deleteDoc(doc(db, 'offers', id));
      await logAuditAction('delete_offer', 'offers', id, {});
    } catch (e) {
      console.warn('Firestore offer delete note:', e);
    }
  };

  const addMerchItem = async (itemData: Omit<MerchItem, 'id'>) => {
    const fallbackId = `merch-${Date.now()}`;
    try {
      const docRef = await addDoc(collection(db, 'merch_items'), {
        ...itemData,
        updatedAt: new Date().toISOString(),
      });
      setMerchItems((prev) =>
        prev.some((m) => m.id === docRef.id) ? prev : [...prev, { ...itemData, id: docRef.id }]
      );
      await logAuditAction('create_merch_item', 'merch_items', docRef.id, {
        title: itemData.title,
      });
      return docRef.id;
    } catch (e) {
      console.warn('Firestore merch create note:', e);
      setMerchItems((prev) => [...prev, { ...itemData, id: fallbackId }]);
      return fallbackId;
    }
  };

  const updateMerchItem = async (id: string, updates: Partial<MerchItem>) => {
    setMerchItems((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
    try {
      await setDoc(
        doc(db, 'merch_items', id),
        { ...updates, updatedAt: new Date().toISOString() },
        { merge: true }
      );
      await logAuditAction('update_merch_item', 'merch_items', id, updates);
    } catch (e) {
      console.warn('Firestore merch update note:', e);
    }
  };

  const deleteMerchItem = async (id: string) => {
    setMerchItems((prev) => prev.filter((m) => m.id !== id));
    try {
      await deleteDoc(doc(db, 'merch_items', id));
      await logAuditAction('delete_merch_item', 'merch_items', id, {});
    } catch (e) {
      console.warn('Firestore merch delete note:', e);
    }
  };

  const addNewsPost = async (postData: Omit<NewsPost, 'id'>) => {
    const fallbackId = `news-${Date.now()}`;
    try {
      const docRef = await addDoc(collection(db, 'news_posts'), {
        ...postData,
        createdAt: new Date().toISOString(),
      });
      setNewsPosts((prev) =>
        prev.some((n) => n.id === docRef.id) ? prev : [{ ...postData, id: docRef.id }, ...prev]
      );
      await logAuditAction('create_news_post', 'news_posts', docRef.id, { title: postData.title });
      return docRef.id;
    } catch (e) {
      console.warn('Firestore news create note:', e);
      setNewsPosts((prev) => [{ ...postData, id: fallbackId }, ...prev]);
      return fallbackId;
    }
  };

  const updateNewsPost = async (id: string, updates: Partial<NewsPost>) => {
    setNewsPosts((prev) => prev.map((n) => (n.id === id ? { ...n, ...updates } : n)));
    try {
      await setDoc(doc(db, 'news_posts', id), updates, { merge: true });
      await logAuditAction('update_news_post', 'news_posts', id, updates);
    } catch (e) {
      console.warn('Firestore news update note:', e);
    }
  };

  const deleteNewsPost = async (id: string) => {
    setNewsPosts((prev) => prev.filter((n) => n.id !== id));
    try {
      await deleteDoc(doc(db, 'news_posts', id));
      await logAuditAction('delete_news_post', 'news_posts', id, {});
    } catch (e) {
      console.warn('Firestore news delete note:', e);
    }
  };

  const addCopyItem = async (itemData: Omit<CopyItem, 'id'>) => {
    const fallbackId = `copy-${Date.now()}`;
    try {
      const docRef = await addDoc(collection(db, 'copy_items'), itemData);
      setCopyItems((prev) =>
        prev.some((c) => c.id === docRef.id) ? prev : [...prev, { ...itemData, id: docRef.id }]
      );
      await logAuditAction('create_copy_item', 'copy_items', docRef.id, { key: itemData.key });
      return docRef.id;
    } catch (e) {
      console.warn('Firestore copy create note:', e);
      setCopyItems((prev) => [...prev, { ...itemData, id: fallbackId }]);
      return fallbackId;
    }
  };

  const updateCopyItem = async (id: string, updates: Partial<CopyItem>) => {
    setCopyItems((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    try {
      await setDoc(doc(db, 'copy_items', id), updates, { merge: true });
      await logAuditAction('update_copy_item', 'copy_items', id, updates);
    } catch (e) {
      console.warn('Firestore copy update note:', e);
    }
  };

  const updateCopyStatus = async (id: string, status: CopyItem['status']) => {
    const approvedAt = status === 'approved' ? new Date().toISOString() : undefined;
    setCopyItems((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status, ...(approvedAt ? { approvedAt } : {}) } : c))
    );
    try {
      await setDoc(
        doc(db, 'copy_items', id),
        approvedAt ? { status, approvedAt } : { status },
        { merge: true }
      );
      await logAuditAction('update_copy_status', 'copy_items', id, { status });
    } catch (e) {
      console.warn('Firestore copy status note:', e);
    }
  };

  const submitInquiry = async (inquiryData: Omit<Inquiry, 'id' | 'createdAt' | 'status'>) => {
    const fullInquiry: Omit<Inquiry, 'id'> = {
      ...inquiryData,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    try {
      await addDoc(collection(db, 'inquiries'), fullInquiry);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'inquiries');
    }
  };

  const updateInquiryStatus = async (
    id: string,
    status: Inquiry['status'],
    internalNotes?: string
  ) => {
    const updates: Partial<Inquiry> = { status };
    if (internalNotes !== undefined) updates.internalNotes = internalNotes;
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, ...updates } : i)));
    try {
      await setDoc(doc(db, 'inquiries', id), updates, { merge: true });
      await logAuditAction('update_inquiry', 'inquiries', id, updates);
    } catch (e) {
      console.warn('Firestore inquiry update note:', e);
    }
  };

  const deleteInquiry = async (id: string) => {
    setInquiries((prev) => prev.filter((i) => i.id !== id));
    try {
      await deleteDoc(doc(db, 'inquiries', id));
      await logAuditAction('delete_inquiry', 'inquiries', id, {});
    } catch (e) {
      console.warn('Firestore inquiry delete note:', e);
    }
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
    } catch (e) {
      console.warn('Firestore admin chat reply note:', e);
    }
  };

  const promptMemberChatFromAdmin = async (
    member: Member,
    initialMessage: string,
    subject = 'DANA Management Desk & Order Verification',
    options?: AdminChatSendOptions
  ): Promise<string> => {
    const existing = conversations.find((c) => c.memberUid === member.uid);
    let convId = existing?.id;
    const now = new Date().toISOString();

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
    } catch (e) {
      console.warn('Firestore prompt member chat note:', e);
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
    try {
      await setDoc(doc(db, 'conversations', convId), { status }, { merge: true });
      await logAuditAction('update_conversation_status', 'conversations', convId, { status });
    } catch (e) {
      console.warn('Firestore conversation status note:', e);
    }
  };

  const sendNotificationToMember = async (
    uid: string,
    title: string,
    body: string,
    type: NotificationItem['type'] = 'news',
    link?: string
  ) => {
    try {
      await addDoc(collection(db, 'notifications'), {
        uid,
        type,
        title,
        body,
        link: link || '/account',
        channel: 'in_app',
        createdAt: new Date().toISOString(),
      });
      await logAuditAction('send_notification', 'notifications', uid, { title, type });
    } catch (e) {
      console.warn('Firestore notification send note:', e);
    }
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

    try {
      for (const target of activeTargets) {
        await addDoc(collection(db, 'notifications'), {
          uid: target.uid,
          type,
          title,
          body,
          link: '/account',
          channel: 'in_app',
          createdAt: new Date().toISOString(),
        });
      }

      await logAuditAction('broadcast_notification', 'notifications', 'broadcast', {
        title,
        recipientCount: activeTargets.length,
        filter: targetFilter || 'all_active',
      });
    } catch (e) {
      console.warn('Firestore broadcast notification note:', e);
    }

    return activeTargets.length;
  };

  const markNotificationRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
    );
    try {
      await setDoc(
        doc(db, 'notifications', id),
        { readAt: new Date().toISOString() },
        { merge: true }
      );
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `notifications/${id}`);
    }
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
        conversations,
        auditLogs,
        notifications,
        loading,
        isLiveConnected,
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
