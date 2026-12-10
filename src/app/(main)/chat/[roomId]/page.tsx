'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import type {
  REALTIME_SUBSCRIBE_STATES,
  RealtimePostgresChangesPayload,
} from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import * as chatService from '@/services/chatService';
import { useChatNotificationStore } from '@/store/chatNotificationStore';
import type { ChatMessage, ChatPartnerProfile } from '@/types/chat';

type RealtimeConnectionState = 'connecting' | 'connected' | 'error';

export default function ChatRoomPage() {
  const params = useParams<{ roomId: string }>();
  const router = useRouter();
  const roomId = params?.roomId;

  const clearRoomUnread = useChatNotificationStore((s) => s.clearRoomUnread);
  const removeRoomUnread = useChatNotificationStore((s) => s.removeRoomUnread);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [partner, setPartner] = useState<ChatPartnerProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(
    null,
  );
  const [pendingDeleteMessage, setPendingDeleteMessage] =
    useState<ChatMessage | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [unreadIncomingCount, setUnreadIncomingCount] = useState(0);
  const [connectionState, setConnectionState] =
    useState<RealtimeConnectionState>('connecting');

  const listRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const currentUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  const syncCurrentRoomReadState = useCallback(
    async (targetRoomId: string) => {
      clearRoomUnread(targetRoomId);
      removeRoomUnread(targetRoomId);
      try {
        await chatService.markMessagesAsRead(targetRoomId);
      } catch {
        // 다음 진입 또는 재시도 시 동기화
      }
    },
    [clearRoomUnread, removeRoomUnread],
  );

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useEffect(() => {
    resizeTextarea();
  }, [inputValue, resizeTextarea]);

  const isNearBottom = useCallback(() => {
    const el = listRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 100;
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    setUnreadIncomingCount(0);
    const el = listRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollTo({
        top: el.scrollHeight,
        behavior,
      });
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
          chatService.fetchChatRoomPartner(roomId),
          chatService.fetchChatMessages(roomId),
        ]);

      const userId = authData.user?.id ?? null;
      setCurrentUserId(userId);
      currentUserIdRef.current = userId;
      setPartner(loadedPartner);
      setMessages(loadedMessages.filter((msg) => !msg.deleted_at));

      await syncCurrentRoomReadState(roomId);
      requestAnimationFrame(() => scrollToBottom('auto'));
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : '채팅방을 불러오지 못했습니다.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [roomId, scrollToBottom, syncCurrentRoomReadState]);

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
            await syncCurrentRoomReadState(roomId);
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
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload: RealtimePostgresChangesPayload<ChatMessage>) => {
          const deleted = payload.old as { id?: string };
          if (!deleted?.id) return;
          setMessages((prev) => prev.filter((msg) => msg.id !== deleted.id));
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
  }, [
    roomId,
    appendUniqueMessage,
    isNearBottom,
    scrollToBottom,
    syncCurrentRoomReadState,
  ]);

  const handleListScroll = () => {
    if (isNearBottom()) {
      setUnreadIncomingCount(0);
    }
  };

  const submitMessage = async () => {
    if (!roomId || isSending) return;

    const trimmed = inputValue.trim();
    if (!trimmed) return;

    setIsSending(true);
    setSendError(null);
    setInputValue('');

    try {
      const created = await chatService.sendChatMessage(roomId, trimmed);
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

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitMessage();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submitMessage();
    }
  };

  const handleConfirmDeleteMessage = async () => {
    if (!roomId || !pendingDeleteMessage || deletingMessageId) return;
    const target = pendingDeleteMessage;
    setDeletingMessageId(target.id);
    setSendError(null);

    try {
      await chatService.deleteChatMessage(roomId, target.id);
      setMessages((prev) => prev.filter((msg) => msg.id !== target.id));
      setPendingDeleteMessage(null);
    } catch (err: unknown) {
      setSendError(
        err instanceof Error ? err.message : '메시지 삭제에 실패했습니다.',
      );
    } finally {
      setDeletingMessageId(null);
    }
  };

  const partnerName = partner?.nickname ?? '상대방';
  const partnerInitial = partnerName.slice(0, 1).toUpperCase();

  return (
    <main
      className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-6"
      style={{ background: 'var(--color-bg-page)' }}
    >
      <header className="flex shrink-0 items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="뒤로가기"
          className="flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-200"
          style={{
            background: 'var(--color-border-medium)',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: 'var(--color-border-strong)',
            color: 'var(--color-text-high)',
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M10 12L6 8L10 4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          뒤로가기
        </button>

        <div className="flex items-center gap-2">
          <h1
            className="text-base font-semibold"
            style={{ color: 'var(--color-text-primary)' }}
          >
            1:1 채팅
          </h1>
          {partner && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{
                background: 'var(--color-bg-surface)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-primary)',
              }}
            >
              {partner.avatar_url ? (
                <Image
                  src={partner.avatar_url}
                  alt={partnerName}
                  width={16}
                  height={16}
                  className="h-4 w-4 rounded-full object-cover"
                />
              ) : (
                <span
                  className="flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold"
                  style={{
                    background: 'var(--color-bg-tint)',
                    color: 'var(--color-text-secondary)',
                  }}
                >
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
        <p
          className="py-10 text-center text-sm"
          style={{ color: 'var(--color-text-tertiary)' }}
        >
          대화 내역을 불러오는 중...
        </p>
      )}

      {errorMessage && !isLoading && (
        <div
          className="flex flex-col items-start gap-3 rounded-2xl border p-4 text-sm text-red-600 dark:text-red-400"
          style={{
            background: 'var(--color-bg-surface)',
            borderColor: 'var(--color-border)',
          }}
        >
          <p>{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadRoomData()}
            className="cursor-pointer rounded-xl bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
          >
            다시 시도
          </button>
        </div>
      )}

      {!isLoading && !errorMessage && (
        <>
          <section
            aria-label="1:1 채팅 대화창"
            className="relative flex h-[560px] min-h-0 flex-col overflow-hidden rounded-2xl border shadow-xs"
            style={{
              background: 'var(--color-bg-surface)',
              borderColor: 'var(--color-border-strong)',
            }}
          >
            <div
              ref={listRef}
              onScroll={handleListScroll}
              className={`min-h-0 flex-1 px-4 py-4 ${
                messages.length === 0
                  ? 'flex items-center justify-center overflow-hidden'
                  : 'space-y-3 overflow-y-auto'
              }`}
              style={{ background: 'var(--color-bg-surface-alt)' }}
            >
              {messages.length === 0 ? (
                <p
                  className="text-center text-sm"
                  style={{ color: 'var(--color-text-tertiary)' }}
                >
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
                    const isDeletingThis = deletingMessageId === msg.id;
                    return (
                      <div
                        key={msg.id}
                        className="group flex flex-col items-end"
                      >
                        <div className="flex max-w-[75%] items-center gap-1.5">
                          <button
                            type="button"
                            disabled={Boolean(deletingMessageId)}
                            onClick={() => setPendingDeleteMessage(msg)}
                            aria-label="메시지 삭제"
                            className="cursor-pointer rounded-md px-1.5 py-1 text-[11px] font-medium opacity-100 transition hover:bg-red-500/15 hover:text-red-600 focus:opacity-100 disabled:opacity-40 md:opacity-0 md:group-hover:opacity-100 dark:hover:text-red-400"
                            style={{ color: 'var(--color-text-tertiary)' }}
                          >
                            {isDeletingThis ? '삭제 중...' : '삭제'}
                          </button>

                          <div className="rounded-2xl bg-blue-600 px-3.5 py-2 text-sm break-words whitespace-pre-wrap text-white">
                            {msg.content}
                          </div>
                        </div>

                        <span
                          className="mt-0.5 px-1 text-[11px]"
                          style={{ color: 'var(--color-text-tertiary)' }}
                        >
                          {msg.is_read ? '읽음' : '안읽음'}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex items-start gap-2.5">
                      {showPartnerProfile ? (
                        partner?.avatar_url ? (
                          <Image
                            src={partner.avatar_url}
                            alt={partnerName}
                            width={32}
                            height={32}
                            className="mt-0.5 h-8 w-8 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div
                            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                            style={{
                              background: 'var(--color-bg-surface)',
                              borderWidth: '1px',
                              borderStyle: 'solid',
                              borderColor: 'var(--color-border)',
                              color: 'var(--color-text-secondary)',
                            }}
                          >
                            {partnerInitial}
                          </div>
                        )
                      ) : (
                        <div className="w-8 shrink-0" />
                      )}

                      <div className="flex max-w-[75%] flex-col items-start">
                        {showPartnerProfile && (
                          <span
                            className="mb-1 px-0.5 text-xs font-medium"
                            style={{ color: 'var(--color-text-secondary)' }}
                          >
                            {partnerName}
                          </span>
                        )}
                        <div
                          className="rounded-2xl border px-3.5 py-2 text-sm break-words whitespace-pre-wrap"
                          style={{
                            background: 'var(--color-bg-surface)',
                            borderColor: 'var(--color-border)',
                            color: 'var(--color-text-primary)',
                          }}
                        >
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
              <div className="pointer-events-none absolute inset-x-0 bottom-[76px] z-10 flex justify-center px-4">
                <button
                  type="button"
                  onClick={() => scrollToBottom('smooth')}
                  aria-label={`새 메시지 ${unreadIncomingCount}개 보기`}
                  className="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:bg-blue-700"
                >
                  <span>새 메시지 {unreadIncomingCount}</span>
                  <span aria-hidden="true">↓</span>
                </button>
              </div>
            )}

            <form
              onSubmit={handleSend}
              className="flex shrink-0 items-end gap-2 border-t p-3"
              style={{
                background: 'var(--color-bg-surface)',
                borderColor: 'var(--color-border)',
              }}
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="메시지를 입력하세요 (Enter 전송, Shift+Enter 줄바꿈)"
                disabled={isSending}
                className="flex-1 resize-none overflow-hidden rounded-xl border px-3.5 py-2.5 text-sm break-words transition focus:border-blue-500 focus:outline-none disabled:opacity-60"
                style={{
                  background: 'var(--color-bg-page)',
                  borderColor: 'var(--color-border-medium)',
                  color: 'var(--color-text-primary)',
                }}
              />
              <button
                type="submit"
                disabled={isSending || !inputValue.trim()}
                className="cursor-pointer rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isSending ? '전송 중...' : '전송'}
              </button>
            </form>
          </section>

          {sendError && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {sendError}
            </p>
          )}
        </>
      )}

      {pendingDeleteMessage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-1on1-message-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            className="w-full max-w-sm rounded-2xl border p-5 shadow-xl"
            style={{
              background: 'var(--color-bg-surface)',
              borderColor: 'var(--color-border)',
            }}
          >
            <h4
              id="delete-1on1-message-title"
              className="text-base font-bold"
              style={{ color: 'var(--color-text-primary)' }}
            >
              메시지를 삭제하시겠습니까?
            </h4>
            <p
              className="mt-2 line-clamp-2 rounded-xl border p-2.5 text-xs"
              style={{
                background: 'var(--color-bg-surface-alt)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-secondary)',
              }}
            >
              {pendingDeleteMessage.content}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={Boolean(deletingMessageId)}
                onClick={() => setPendingDeleteMessage(null)}
                className="cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-medium transition"
                style={{
                  borderColor: 'var(--color-border-medium)',
                  color: 'var(--color-text-secondary)',
                }}
              >
                취소
              </button>
              <button
                type="button"
                disabled={Boolean(deletingMessageId)}
                onClick={() => void handleConfirmDeleteMessage()}
                className="cursor-pointer rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {deletingMessageId ? '삭제 중...' : '삭제'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
