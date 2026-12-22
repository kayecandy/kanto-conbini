'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, Trash2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { Language, STOREFRONT_COPY } from '@/lib/i18n';
import { FloatingInput } from '@/components/FloatingField';

const CHAT_STORAGE_KEY = 'sinag_s100_live_chat_v1';
const CHAT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

interface ChatMessage {
  id: string;
  sender: 'customer' | 'seller';
  body: string;
  orderCode?: string | null;
  createdAt: string;
}

interface StoredChatSession {
  channelId: string;
  expiresAt: number;
  messages: ChatMessage[];
}

function generateChannelId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function loadValidSession(): StoredChatSession {
  const now = Date.now();
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredChatSession;
      if (
        parsed &&
        typeof parsed.channelId === 'string' &&
        parsed.expiresAt > now
      ) {
        const freshMessages = (parsed.messages || []).filter(
          (m) => now - Date.parse(m.createdAt) < CHAT_TTL_MS
        );
        return {
          channelId: parsed.channelId,
          expiresAt: parsed.expiresAt,
          messages: freshMessages,
        };
      }
      window.localStorage.removeItem(CHAT_STORAGE_KEY);
    }
  } catch {
    // Ignore corrupted storage
  }

  return {
    channelId: generateChannelId(),
    expiresAt: now + CHAT_TTL_MS,
    messages: [],
  };
}

function saveSession(session: StoredChatSession) {
  try {
    window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota/private mode errors
  }
}

export interface LiveChatTrigger {
  orderCode?: string | null;
  nonce: number;
}

export default function LiveChatWidget({
  language,
  liftForCartBar = false,
  liftMode,
  inlineToggle = false,
  openTrigger,
}: {
  language: Language;
  liftForCartBar?: boolean;
  liftMode?: 'none' | 'cart' | 'tracker' | 'tracker_minimized' | 'both';
  inlineToggle?: boolean;
  openTrigger?: LiveChatTrigger | null;
}) {
  const t = STOREFRONT_COPY[language];
  const { isConfigured } = getSupabaseEnv();

  const [isOpen, setIsOpen] = useState(false);
  const [channelId, setChannelId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [expiresAt, setExpiresAt] = useState<number>(0);
  const [orderContext, setOrderContext] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Hydrate 24h-expiring localStorage session on mount
  useEffect(() => {
    const session = loadValidSession();
    setChannelId(session.channelId);
    setMessages(session.messages);
    setExpiresAt(session.expiresAt);
    saveSession(session);
  }, []);

  // External open trigger (e.g., clicking "Message the Kitchen" on an order)
  useEffect(() => {
    if (!openTrigger) return;
    if (openTrigger.orderCode) {
      setOrderContext(openTrigger.orderCode);
    }
    setIsOpen(true);
    setUnreadCount(0);
  }, [openTrigger]);

  // Persist messages to localStorage (auto-expire after 24h)
  useEffect(() => {
    if (!channelId || !expiresAt) return;
    if (Date.now() > expiresAt) {
      const fresh: StoredChatSession = {
        channelId: generateChannelId(),
        expiresAt: Date.now() + CHAT_TTL_MS,
        messages: [],
      };
      setChannelId(fresh.channelId);
      setExpiresAt(fresh.expiresAt);
      setMessages([]);
      saveSession(fresh);
      return;
    }
    saveSession({ channelId, expiresAt, messages });
  }, [channelId, expiresAt, messages]);

  // Auto-scroll to bottom when messages arrive or drawer opens
  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Subscribe to Supabase Realtime Broadcast for live Telegram seller replies
  useEffect(() => {
    if (!isConfigured || !channelId) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`chat:${channelId}`)
      .on('broadcast', { event: 'seller_reply' }, ({ payload }) => {
        if (!payload || typeof payload.body !== 'string') return;
        const incoming: ChatMessage = {
          id: String(payload.id || crypto.randomUUID()),
          sender: 'seller',
          body: payload.body,
          createdAt: String(payload.createdAt || new Date().toISOString()),
        };

        setMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) return prev;
          return [...prev, incoming];
        });

        if (!isOpenRef.current) {
          setUnreadCount((c) => c + 1);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isConfigured, channelId]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending || !channelId) return;

    setError(null);
    setSending(true);
    setDraft('');

    const localMsg: ChatMessage = {
      id: crypto.randomUUID(),
      sender: 'customer',
      body: text,
      orderCode: orderContext,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, localMsg]);

    try {
      const supabase = createClient();
      const { data, error: invokeErr } = await supabase.functions.invoke(
        'notify-telegram',
        {
          body: {
            action: 'send_chat',
            channel_id: channelId,
            message: text,
            order_code: orderContext,
          },
        }
      );

      if (invokeErr || data?.error) {
        setError(
          data?.error || invokeErr?.message || 'Could not send message.'
        );
      }
    } catch {
      setError('Connection error — please try again.');
    } finally {
      setSending(false);
    }
  }

  function handleClearChat() {
    const fresh: StoredChatSession = {
      channelId: channelId || generateChannelId(),
      expiresAt: Date.now() + CHAT_TTL_MS,
      messages: [],
    };
    setExpiresAt(fresh.expiresAt);
    setMessages([]);
    setOrderContext(null);
    saveSession(fresh);
  }

  if (!isConfigured) return null;

  return (
    <>
      {/* Floating / Inline Chat Toggle Button */}
      {!isOpen && (() => {
        if (inlineToggle) {
          return (
            <button
              type="button"
              onClick={() => {
                setIsOpen(true);
                setUnreadCount(0);
              }}
              className="pointer-events-auto shrink-0 inline-flex items-center gap-2 bg-[#3B1F0E] hover:bg-[#2D180A] text-[#FFF8EC] font-extrabold text-xs px-4 py-3 rounded-full shadow-lg border border-amber-500/40 transition cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-amber-400" />
              <span>{t.chatButtonLabel}</span>
              {unreadCount > 0 && (
                <span className="bg-[#D85422] text-white text-[10px] font-black min-w-5 h-5 px-1.5 rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          );
        }

        const effectiveLift =
          liftMode ?? (liftForCartBar ? 'cart' : 'none');
        const bottomPositionClass =
          effectiveLift === 'both'
            ? 'bottom-72 sm:bottom-60 lg:bottom-48 xl:bottom-24'
            : effectiveLift === 'tracker'
            ? 'bottom-56 sm:bottom-48 lg:bottom-36 xl:bottom-5'
            : effectiveLift === 'tracker_minimized'
            ? 'bottom-16 sm:bottom-5'
            : effectiveLift === 'cart'
            ? 'bottom-24'
            : 'bottom-5';

        return (
          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
              setUnreadCount(0);
            }}
            className={`pointer-events-auto fixed right-4 z-40 inline-flex items-center gap-2 bg-[#3B1F0E] hover:bg-[#2D180A] text-[#FFF8EC] font-extrabold text-xs px-4 py-3 rounded-full shadow-lg border border-amber-500/40 transition cursor-pointer ${bottomPositionClass}`}
          >
            <MessageCircle className="w-4 h-4 text-amber-400" />
            <span>{t.chatButtonLabel}</span>
            {unreadCount > 0 && (
              <span className="bg-[#D85422] text-white text-[10px] font-black min-w-5 h-5 px-1.5 rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
        );
      })()}

      {/* Live Chat Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-label={t.chatTitle}
          className="pointer-events-auto fixed bottom-3 right-3 left-3 sm:bottom-4 sm:right-4 sm:left-auto sm:w-96 z-50 bg-[#FFFDF9] border border-amber-300 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[75dvh]"
        >
          {/* Header */}
          <div className="bg-[#3B1F0E] text-[#FFF8EC] px-4 py-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <h3 className="font-black text-sm truncate">{t.chatTitle}</h3>
              </div>
              <p className="text-[11px] text-amber-200/85 truncate">
                {t.chatSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  title={t.chatClearBtn}
                  className="p-1.5 rounded-full text-amber-200 hover:bg-white/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full text-amber-100 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Order Context Pill */}
          {orderContext && (
            <div className="bg-amber-100/90 border-b border-amber-200 px-3.5 py-1.5 flex items-center justify-between text-[11px] font-bold text-[#5C3A21]">
              <span>🧾 {t.chatRegarding(orderContext)}</span>
              <button
                type="button"
                onClick={() => setOrderContext(null)}
                className="text-[#9C7254] hover:text-[#2D180A] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-[#FFFAF0]"
          >
            <div className="bg-white border border-amber-200/80 rounded-2xl rounded-tl-sm px-3 py-2 text-xs text-[#4A2B16] max-w-[85%] shadow-2xs">
              {t.chatWelcome}
            </div>

            {messages.map((m) => {
              const isCustomer = m.sender === 'customer';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    isCustomer ? 'items-end' : 'items-start'
                  }`}
                >
                  {m.orderCode && isCustomer && (
                    <span className="text-[10px] font-bold text-[#9C7254] mb-0.5 px-1">
                      #{m.orderCode}
                    </span>
                  )}
                  <div
                    className={`rounded-2xl px-3.5 py-2 text-xs leading-relaxed max-w-[85%] whitespace-pre-wrap ${
                      isCustomer
                        ? 'bg-[#D85422] text-white rounded-br-sm'
                        : 'bg-white border border-amber-200 text-[#2D180A] rounded-bl-sm shadow-2xs'
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              );
            })}
          </div>

          {error && (
            <p className="text-[11px] text-red-700 bg-red-50 border-t border-red-200 px-3.5 py-1.5">
              {error}
            </p>
          )}

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="p-2.5 bg-white border-t border-amber-200 flex items-center gap-2"
          >
            <FloatingInput
              type="text"
              compact
              containerClassName="flex-1"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              label={t.chatPlaceholder}
              maxLength={1000}
              className="bg-amber-50/60"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="bg-[#C84B11] hover:bg-[#A93D0B] disabled:opacity-50 text-white p-2.5 rounded-xl cursor-pointer shrink-0"
              aria-label={t.chatSendBtn}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
