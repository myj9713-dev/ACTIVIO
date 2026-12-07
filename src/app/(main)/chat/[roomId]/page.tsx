'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import type {
  REALTIME_SUBSCRIBE_STATES,
  RealtimePostgresChangesPayload,
} from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  fetchChatMessages,
  fetchChatRoomPartner,
  markMessagesAsRead,
  sendChatMessage,
} from '@/services/chatService';
import type { ChatMessage, ChatPartnerProfile } from '@/types/chat';

type RealtimeConnectionState = 'connecting' | 'connected' | 'error';

export default function ChatRoomPage() {
  const params = useParams<{ roomId: string }>();
  const router = useRouter();
  const roomId = params?.roomId;

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [partner, setPartner] = useState<ChatPartnerProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [unreadIncomingCount, setUnreadIncomingCount] = useState(0);
  const [connectionState, setConnectionState] =
    useState<RealtimeConnectionState>('connecting');

  const listRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const currentUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  const isNearBottom = useCallback(() => {
    const el = listRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    setUnreadIncomingCount(0);
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior,
    });
  }, []);

  const appendUniqueMessage = useCallback((incoming: ChatMessage) => {
    if (incoming.deleted_at) return;
    setMessages((prev) => {
      if (prev.some((msg) => msg.id === incoming.id)) {
        return prev;
      }
      return [...prev, incoming];
    });
  }, []);

  const loadRoomData = useCallback(async () => {
    if (!roomId) return;

    const supabase = getSupabaseBrowserClient();
    setIsLoading(true);
    setErrorMessage(null);
    setUnreadIncomingCount(0);

    try {
      const [{ data: authData }, loadedPartner, loadedMessages] =
        await Promise.all([
          supabase.auth.getUser(),
          fetchChatRoomPartner(roomId),
          fetchChatMessages(roomId),
        ]);

      const userId = authData.user?.id ?? null;
      setCurrentUserId(userId);
      currentUserIdRef.current = userId;
      setPartner(loadedPartner);
      setMessages(loadedMessages.filter((msg) => !msg.deleted_at));

      await markMessagesAsRead(roomId).catch(() => undefined);
      requestAnimationFrame(() => scrollToBottom('auto'));
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : '채팅방을 불러오지 못했습니다.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [roomId, scrollToBottom]);

  useEffect(() => {
    void loadRoomData();
  }, [loadRoomData]);

  // Supabase Realtime 구독 (roomId 변경 시에만 재구독)
  useEffect(() => {
    if (!roomId) return;

    const supabase = getSupabaseBrowserClient();
    const uniqueRoomChannel = `chat-room:${roomId}:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setConnectionState('connecting');

    const channel = supabase
      .channel(uniqueRoomChannel)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        async (payload: RealtimePostgresChangesPayload<ChatMessage>) => {
          const incoming = payload.new as ChatMessage;
          if (!incoming?.id || incoming.deleted_at) return;

          const activeUserId = currentUserIdRef.current;
          const isFromMe =
            activeUserId !== null && incoming.sender_id === activeUserId;
          const shouldAutoScroll = isFromMe || isNearBottom();

          appendUniqueMessage(incoming);

          if (shouldAutoScroll) {
            requestAnimationFrame(() => scrollToBottom('smooth'));
          } else if (!isFromMe) {
            setUnreadIncomingCount((prev) => prev + 1);
          }

          if (!isFromMe) {
            try {
              await markMessagesAsRead(roomId);
            } catch {
              // 다음 진입 또는 재시도 시 동기화
            }
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload: RealtimePostgresChangesPayload<ChatMessage>) => {
          const updated = payload.new as ChatMessage;
          if (!updated?.id) return;
          if (updated.deleted_at) {
            setMessages((prev) => prev.filter((msg) => msg.id !== updated.id));
            return;
          }
          setMessages((prev) =>
            prev.map((msg) => (msg.id === updated.id ? updated : msg)),
          );
        },
      )
      .subscribe((status: `${REALTIME_SUBSCRIBE_STATES}`) => {
        if (status === 'SUBSCRIBED') {
          setConnectionState('connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setConnectionState('error');
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [roomId, appendUniqueMessage, isNearBottom, scrollToBottom]);

  const handleListScroll = () => {
    if (isNearBottom()) {
      setUnreadIncomingCount(0);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomId || isSending) return;

    const trimmed = inputValue.trim();
    if (!trimmed) return;

    setIsSending(true);
    setSendError(null);
    setInputValue('');

    try {
      const created = await sendChatMessage(roomId, trimmed);
      appendUniqueMessage(created);
      requestAnimationFrame(() => scrollToBottom('smooth'));
    } catch (err: unknown) {
      setInputValue(trimmed);
      setSendError(
        err instanceof Error ? err.message : '메시지 전송에 실패했습니다.',
      );
    } finally {
      setIsSending(false);
    }
  };

  const partnerName = partner?.nickname ?? '상대방';
  const partnerInitial = partnerName.slice(0, 1).toUpperCase();

  return (
    <main className="mx-auto flex h-[78vh] max-w-2xl flex-col px-4 py-6">
      <header className="mb-3 flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          ← 뒤로가기
        </button>

        <div className="flex items-center gap-2">
          <h1 className="text-base font-semibold">1:1 채팅</h1>
          {partner && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              {partner.avatar_url ? (
                <img
                  src={partner.avatar_url}
                  alt={partnerName}
                  className="h-4 w-4 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-zinc-300 text-[10px] font-bold text-zinc-800 dark:bg-zinc-700 dark:text-zinc-100">
                  {partnerInitial}
                </span>
              )}
              <span>{partnerName}</span>
            </span>
          )}
          {connectionState === 'error' && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              실시간 연결 불안정
            </span>
          )}
        </div>

        <span className="w-12" />
      </header>

      {isLoading && (
        <p className="py-10 text-center text-sm text-zinc-500">
          대화 내역을 불러오는 중...
        </p>
      )}

      {errorMessage && !isLoading && (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          <p>{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadRoomData()}
            className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-400"
          >
            다시 시도
          </button>
        </div>
      )}

      {!isLoading && !errorMessage && (
        <>
          <div className="relative flex-1 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
            <div
              ref={listRef}
              onScroll={handleListScroll}
              className="h-full space-y-2.5 overflow-y-auto p-4"
            >
              {messages.length === 0 ? (
                <p className="py-12 text-center text-sm text-zinc-400">
                  아직 나눈 메시지가 없어요. 첫 메시지를 보내보세요!
                </p>
              ) : (
                messages.map((msg, idx) => {
                  const isMine =
                    currentUserId !== null && msg.sender_id === currentUserId;
                  const prevMsg = idx > 0 ? messages[idx - 1] : null;
                  const showPartnerProfile =
                    !isMine &&
                    (!prevMsg || prevMsg.sender_id !== msg.sender_id);

                  if (isMine) {
                    return (
                      <div key={msg.id} className="flex flex-col items-end">
                        <div className="max-w-[75%] rounded-2xl bg-zinc-900 px-3.5 py-2 text-sm break-words text-white dark:bg-zinc-100 dark:text-zinc-900">
                          {msg.content}
                        </div>
                        <span className="mt-0.5 px-1 text-[11px] text-zinc-400">
                          {msg.is_read ? '읽음' : '안읽음'}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex items-start gap-2.5">
                      {showPartnerProfile ? (
                        partner?.avatar_url ? (
                          <img
                            src={partner.avatar_url}
                            alt={partnerName}
                            className="mt-0.5 h-8 w-8 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xs font-semibold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                            {partnerInitial}
                          </div>
                        )
                      ) : (
                        <div className="w-8 shrink-0" />
                      )}

                      <div className="flex max-w-[75%] flex-col items-start">
                        {showPartnerProfile && (
                          <span className="mb-1 px-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                            {partnerName}
                          </span>
                        )}
                        <div className="rounded-2xl bg-zinc-100 px-3.5 py-2 text-sm break-words text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
                          {msg.content}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {unreadIncomingCount > 0 && (
              <button
                type="button"
                onClick={() => scrollToBottom('smooth')}
                aria-label={`새 메시지 ${unreadIncomingCount}개 보기`}
                className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white shadow-md hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                새 메시지 {unreadIncomingCount}개 보기 ↓
              </button>
            )}
          </div>

          {sendError && (
            <p className="mt-2 text-xs text-red-600 dark:text-red-400">
              {sendError}
            </p>
          )}

          <form onSubmit={handleSend} className="mt-3 flex gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="메시지를 입력하세요..."
              disabled={isSending}
              className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              type="submit"
              disabled={isSending || !inputValue.trim()}
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
            >
              {isSending ? '전송 중...' : '전송'}
            </button>
          </form>
        </>
      )}
    </main>
  );
}
