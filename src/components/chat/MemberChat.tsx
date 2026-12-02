import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Paperclip,
  Image as ImageIcon,
  MessageSquare,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  doc,
  setDoc,
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useDatabase } from '../../context/DatabaseContext';
import { ChatMediaAttachment, Message } from '../../types/database';
import { ChatDocumentCard } from './ChatDocumentCard';

export const MemberChat: React.FC = () => {
  const { currentUser, memberProfile } = useAuth();
  const { conversations } = useDatabase();

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [subject, setSubject] = useState('');
  const [creatingConv, setCreatingConv] = useState(false);
  const [sending, setSending] = useState(false);
  const [pendingMedia, setPendingMedia] = useState<ChatMediaAttachment | null>(null);
  const [mediaError, setMediaError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const memberConvs = conversations.filter((c) => c.memberUid === currentUser?.uid);
  const activeConv = memberConvs[0] || null;

  useEffect(() => {
    if (!activeConv) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, 'conversations', activeConv.id, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Message));
        setMessages(items);
        setTimeout(() => {
          if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
          }
        }, 60);
      },
      (err) => {
        console.warn('Chat messages listener warning:', err.message);
      }
    );

    return () => unsub();
  }, [activeConv?.id]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMediaError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMediaError('Please select an image file (PNG, JPG, or WEBP).');
      return;
    }
    if (file.size > 650 * 1024) {
      setMediaError('Image must be under 650KB for instant chat delivery.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingMedia({
          url: reader.result,
          name: file.name,
          mimeType: file.type,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleStartConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newMessage.trim()) return;
    setCreatingConv(true);

    try {
      const convData = {
        memberUid: currentUser.uid,
        memberName: memberProfile?.displayName || currentUser.displayName || 'Diary Club Member',
        memberEmail: currentUser.email || '',
        subject: subject.trim() || 'Diary Club Support & Vinyl/Ticket Inquiry',
        status: 'open',
        requestedByMember: true,
        cityId: memberProfile?.cityId || null,
        segmentSnapshot: memberProfile?.segments || ['diary_club'],
        lastMessage: newMessage.trim(),
        lastMessageAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };

      const convRef = await addDoc(collection(db, 'conversations'), convData);

      const firstMsg: Record<string, unknown> = {
        senderUid: currentUser.uid,
        senderRole: 'member',
        senderName: memberProfile?.displayName || currentUser.displayName || 'Diary Club Member',
        body: newMessage.trim(),
        createdAt: new Date().toISOString(),
      };
      if (pendingMedia) {
        firstMsg.mediaAttachment = pendingMedia;
      }

      await addDoc(collection(db, 'conversations', convRef.id, 'messages'), firstMsg);

      setNewMessage('');
      setSubject('');
      setPendingMedia(null);
    } catch (err) {
      console.error('Failed to start conversation:', err);
    } finally {
      setCreatingConv(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !activeConv || (!newMessage.trim() && !pendingMedia)) return;

    setSending(true);
    try {
      const bodyText = newMessage.trim() || (pendingMedia ? `Shared photo: ${pendingMedia.name}` : '');
      const payload: Record<string, unknown> = {
        senderUid: currentUser.uid,
        senderRole: 'member',
        senderName: memberProfile?.displayName || currentUser.displayName || 'Diary Club Member',
        body: bodyText,
        createdAt: new Date().toISOString(),
      };
      if (pendingMedia) {
        payload.mediaAttachment = pendingMedia;
      }

      await addDoc(collection(db, 'conversations', activeConv.id, 'messages'), payload);

      await setDoc(
        doc(db, 'conversations', activeConv.id),
        {
          lastMessage: pendingMedia ? `[Photo Attached] ${bodyText}` : bodyText,
          lastMessageAt: new Date().toISOString(),
          status: 'open',
        },
        { merge: true }
      );

      setNewMessage('');
      setPendingMedia(null);
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] overflow-hidden flex flex-col h-[560px]">
      <div className="p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 flex items-center justify-between gap-2">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-[var(--text-primary)] truncate">
              DANA Official Management Desk
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {activeConv
                ? activeConv.subject
                : 'Direct help for Swiss/DE shows, vinyl orders & Diary Club'}
            </p>
          </div>
        </div>
        {activeConv && (
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 ${
              activeConv.status === 'open'
                ? 'bg-emerald-500/15 text-emerald-400'
                : activeConv.status === 'waiting'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
            }`}
          >
            {activeConv.status === 'waiting' ? 'Team Replied' : activeConv.status}
          </span>
        )}
      </div>

      {!activeConv ? (
        <form
          onSubmit={handleStartConversation}
          className="flex-1 p-6 flex flex-col justify-between space-y-4 overflow-y-auto"
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed space-y-1.5">
              <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)]" />
                <span>Direct Channel to DANA Official Management</span>
              </p>
              <p>
                Ask about Mouthwatering Records vinyl shipping, Adelboden Live or Swiss/DE club
                presales, or request an official verified receipt directly in this thread.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-primary)]">Topic</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Teary-Eyed vinyl shipping or Zurich Exil presale"
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-primary)]">
                Your Message *
              </label>
              <textarea
                rows={4}
                required
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Write to DANA Official Management..."
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creatingConv || !newMessage.trim()}
            className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{creatingConv ? 'Starting Thread...' : 'Send to Management Desk'}</span>
          </button>
        </form>
      ) : (
        <>
          <div ref={scrollRef} className="flex-1 p-4 space-y-4 overflow-y-auto">
            {messages.length === 0 ? (
              <p className="text-xs text-center text-[var(--text-muted)] py-8">
                Conversation started. DANA&rsquo;s management team will reply right here.
              </p>
            ) : (
              messages
                .filter((m) => !m.hidden)
                .map((msg) => {
                  const isTeam = msg.senderRole === 'team';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isTeam ? 'items-start' : 'items-end'}`}
                    >
                      <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)] mb-1 px-1">
                        <span className={isTeam ? 'text-[var(--accent)] font-semibold' : ''}>
                          {msg.senderName}
                        </span>
                        <span>·</span>
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-2.5 ${
                          isTeam
                            ? 'bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                            : 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                        }`}
                      >
                        {msg.body && <p className="whitespace-pre-line">{msg.body}</p>}

                        {msg.mediaAttachment && (
                          <div className="rounded-lg overflow-hidden border border-black/15">
                            <img
                              src={msg.mediaAttachment.url}
                              alt={msg.mediaAttachment.name}
                              className="max-h-56 w-full object-contain bg-black/20"
                            />
                          </div>
                        )}

                        {msg.documentAttachment && (
                          <div className="pt-1">
                            <ChatDocumentCard docData={msg.documentAttachment} compact />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
            )}
          </div>

          <form
            onSubmit={handleSendMessage}
            className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 space-y-2"
          >
            {mediaError && <p className="text-[11px] text-red-400 px-1">{mediaError}</p>}

            {pendingMedia && (
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[11px]">
                <span className="flex items-center gap-1.5 text-[var(--text-primary)] truncate">
                  <ImageIcon className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span className="truncate">{pendingMedia.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setPendingMedia(null)}
                  className="text-[var(--text-muted)] hover:text-red-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach order screenshot or photo"
                className="p-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent)]"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Reply to DANA Official Management..."
                className="flex-1 px-3.5 py-2.5 text-xs rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />

              <button
                type="submit"
                disabled={sending || (!newMessage.trim() && !pendingMedia)}
                className="px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
};
