'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Image from 'next/image';
import {
  ChatFilterTab,
  ChatMessage,
  ChatRoom,
  MypageChatApi,
  RealtimeChatMessageRow,
  useMypageChat,
} from '@/hooks/useMypageChat';

interface MypageChatSectionProps {
  currentUserId: string;
  rooms: ChatRoom[];
  onRoomsChange?: (_updater: (_prev: ChatRoom[]) => ChatRoom[]) => void;
  onUnreadCountChange?: (_roomId: string, _delta: number) => void;
  onRoomSelect?: (_roomId: string) => void;
  onSelectedRoomChange?: (_roomId: string | null) => void;
  onRegisterIncomingHandler?: (
    _handler: (_msg: RealtimeChatMessageRow) => void,
  ) => void;
  onRegisterExternalDeleteHandler?: (
    _handler: (_roomId: string, _messageId: string) => void | Promise<void>,
  ) => void;
  onRegisterExternalUpdateHandler?: (
    _handler: (_updatedRow: RealtimeChatMessageRow) => void,
  ) => void;
  api: MypageChatApi;
}

export function MypageChatSection({
  currentUserId,
  rooms: externalRooms,
  onRoomsChange,
  onUnreadCountChange,
  onRoomSelect,
  onSelectedRoomChange,
  onRegisterIncomingHandler,
  onRegisterExternalDeleteHandler,
  onRegisterExternalUpdateHandler,
  api,
}: MypageChatSectionProps) {
  const {
    rooms,
    filterTab,
    setFilterTab,
    selectedRoomId,
    selectedRoom,
    focusUnreadOnOpen,
    consumeFocusUnread,
    messages,
    isLoadingMessages,
    messagesError,
    isSending,
    retryingMessageId,
    deletingMessageId,
    isLeavingRoom,
    selectRoom,
    clearSelectedRoom,
    sendChatMessage,
    retryMessage,
    deleteChatMessage,
    leaveOrDeleteRoom,
    handleIncomingMessage,
    handleExternalMessageDeleted,
    handleExternalMessageUpdated,
  } = useMypageChat({
    currentUserId,
    rooms: externalRooms,
    onRoomsChange,
    onUnreadCountChange,
    api,
  });

  const [draft, setDraft] = useState('');
  const [isConfirmLeaveOpen, setIsConfirmLeaveOpen] = useState(false);
  const [pendingDeleteMessage, setPendingDeleteMessage] =
    useState<ChatMessage | null>(null);
  const [unseenWhileReadingCount, setUnseenWhileReadingCount] = useState(0);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const firstUnreadRef = useRef<HTMLDivElement | null>(null);
  const draftTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const isNearBottomRef = useRef(true);
  const initializedRoomIdRef = useRef<string | null>(null);
  const prevMessageCountRef = useRef(0);

  useEffect(() => {
    const el = draftTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft, selectedRoom]);

  useEffect(() => {
    onSelectedRoomChange?.(selectedRoomId);
  }, [selectedRoomId, onSelectedRoomChange]);

  useEffect(() => {
    onRegisterIncomingHandler?.(handleIncomingMessage);
  }, [handleIncomingMessage, onRegisterIncomingHandler]);

  useEffect(() => {
    onRegisterExternalDeleteHandler?.(handleExternalMessageDeleted);
  }, [handleExternalMessageDeleted, onRegisterExternalDeleteHandler]);

  useEffect(() => {
    onRegisterExternalUpdateHandler?.(handleExternalMessageUpdated);
  }, [handleExternalMessageUpdated, onRegisterExternalUpdateHandler]);

  useEffect(() => {
    const handleResetRoom = () => {
      clearSelectedRoom();
    };
    window.addEventListener('activio:reset-chat-room', handleResetRoom);
    return () => {
      window.removeEventListener('activio:reset-chat-room', handleResetRoom);
    };
  }, [clearSelectedRoom]);

  const checkIsNearBottom = useCallback((el: HTMLDivElement) => {
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    return distanceFromBottom <= 80;
  }, []);

  const scrollToBottom = useCallback(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
      isNearBottomRef.current = true;
      setUnseenWhileReadingCount(0);
    });
  }, []);

  const handleMessagesScroll = () => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const nearBottom = checkIsNearBottom(el);
    isNearBottomRef.current = nearBottom;
    if (nearBottom) {
      setUnseenWhileReadingCount(0);
    }
  };

  useEffect(() => {
    initializedRoomIdRef.current = null;
    prevMessageCountRef.current = 0;
    isNearBottomRef.current = true;
    setUnseenWhileReadingCount(0);
  }, [selectedRoomId]);

  useEffect(() => {
    if (!selectedRoomId || isLoadingMessages) return;

    const el = messagesContainerRef.current;
    if (!el) return;

    if (initializedRoomIdRef.current !== selectedRoomId) {
      initializedRoomIdRef.current = selectedRoomId;
      prevMessageCountRef.current = messages.length;

      requestAnimationFrame(() => {
        if (focusUnreadOnOpen && firstUnreadRef.current) {
          const target = firstUnreadRef.current;
          el.scrollTop = Math.max(0, target.offsetTop - 16);
          isNearBottomRef.current = checkIsNearBottom(el);
        } else {
          el.scrollTop = el.scrollHeight;
          isNearBottomRef.current = true;
        }
        consumeFocusUnread();
      });
      return;
    }

    const prevCount = prevMessageCountRef.current;
    prevMessageCountRef.current = messages.length;

    if (messages.length <= prevCount) return;

    const addedMessages = messages.slice(prevCount);
    const hasMyNewMessage = addedMessages.some(
      (m) => m.senderId === currentUserId,
    );

    if (hasMyNewMessage || isNearBottomRef.current) {
      scrollToBottom();
    } else {
      const incomingCount = addedMessages.filter(
        (m) => m.senderId !== currentUserId,
      ).length;
      if (incomingCount > 0) {
        setUnseenWhileReadingCount((prev) => prev + incomingCount);
      }
    }
  }, [
    selectedRoomId,
    isLoadingMessages,
    messages,
    focusUnreadOnOpen,
    consumeFocusUnread,
    checkIsNearBottom,
    currentUserId,
    scrollToBottom,
  ]);

  const firstUnreadMessageId = useMemo(() => {
    const found = messages.find(
      (m) => m.senderId !== currentUserId && m.isRead === false,
    );
    return found?.id ?? null;
  }, [messages, currentUserId]);

  const handleSelectRoom = async (roomId: string) => {
    await selectRoom(roomId);
    onRoomSelect?.(roomId);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!draft.trim() || isSending) return;
    const text = draft;
    setDraft('');
    isNearBottomRef.current = true;
    setUnseenWhileReadingCount(0);
    await sendChatMessage(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleConfirmLeave = async () => {
    if (!selectedRoomId) return;
    await leaveOrDeleteRoom(selectedRoomId);
    setIsConfirmLeaveOpen(false);
  };

  const handleConfirmDeleteMessage = async () => {
    if (!pendingDeleteMessage) return;
    await deleteChatMessage(pendingDeleteMessage.id);
    setPendingDeleteMessage(null);
  };

  return (
    <section
      aria-label="마이페이지 채팅"
      className="grid h-[560px] grid-cols-1 overflow-hidden rounded-2xl border shadow-xs md:grid-cols-[320px_1fr]"
      style={{
        background: 'var(--color-bg-surface)',
        borderColor: 'var(--color-border-strong)',
      }}
    >
      <aside
        className={`flex h-full min-h-0 flex-col border-b md:border-r md:border-b-0 ${
          selectedRoomId ? 'hidden md:flex' : 'flex'
        }`}
        style={{ borderColor: 'var(--color-border-medium)' }}
      >
        <div
          className="flex shrink-0 items-center justify-between border-b px-4 py-3.5"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <h2
            className="text-base font-bold"
            style={{ color: 'var(--color-text-primary)' }}
          >
            대화 목록
          </h2>
          <FilterTabs value={filterTab} onChange={setFilterTab} />
        </div>

        {rooms.length === 0 ? (
          <div
            className="flex flex-1 items-center justify-center p-6 text-center text-sm"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            {filterTab === 'unread'
              ? '읽지 않은 채팅방이 없습니다.'
              : '진행 중인 채팅방이 없습니다.'}
          </div>
        ) : (
          <ul
            role="listbox"
            aria-label="채팅방 목록"
            className="min-h-0 flex-1 divide-y overflow-y-auto"
            style={{ borderColor: 'var(--color-border)' }}
          >
            {rooms.map((room) => {
              const isSelected = room.id === selectedRoomId;
              return (
                <li key={room.id} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => void handleSelectRoom(room.id)}
                    className="flex w-full cursor-pointer items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors"
                    style={{
                      background: isSelected
                        ? 'var(--color-bg-tint)'
                        : 'transparent',
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="truncate text-sm font-semibold"
                          style={{ color: 'var(--color-text-primary)' }}
                        >
                          {room.peer.name}
                        </span>
                        {room.peer.badgeText && (
                          <span
                            className="rounded-md px-1.5 py-0.5 text-[11px] font-medium"
                            style={{
                              background: 'var(--color-bg-surface-alt)',
                              color: 'var(--color-text-secondary)',
                              borderWidth: '1px',
                              borderStyle: 'solid',
                              borderColor: 'var(--color-border)',
                            }}
                          >
                            {room.peer.badgeText}
                          </span>
                        )}
                      </div>
                      <p
                        className="mt-1 truncate text-xs"
                        style={{ color: 'var(--color-text-secondary)' }}
                      >
                        {room.lastMessage || '메시지가 없습니다.'}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span
                        className="text-[11px]"
                        style={{ color: 'var(--color-text-tertiary)' }}
                      >
                        {formatTimeShort(room.lastMessageAt)}
                      </span>
                      {room.unreadCount > 0 && (
                        <span
                          aria-label={`읽지 않은 메시지 ${room.unreadCount}개`}
                          className="inline-flex min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 py-0.5 text-[11px] font-semibold text-white"
                        >
                          {room.unreadCount > 99 ? '99+' : room.unreadCount}
                        </span>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>

      <div
        className={`relative flex h-full min-h-0 flex-col ${
          selectedRoomId ? 'flex' : 'hidden md:flex'
        }`}
        style={{ background: 'var(--color-bg-surface)' }}
      >
        {!selectedRoom ? (
          <div
            className="flex flex-1 items-center justify-center p-6 text-sm"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            왼쪽에서 채팅방을 선택해 대화 내역을 확인하세요.
          </div>
        ) : (
          <>
            <header
              className="flex shrink-0 items-center justify-between border-b px-4 py-3"
              style={{
                background: 'var(--color-bg-surface)',
                borderColor: 'var(--color-border)',
              }}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={clearSelectedRoom}
                  className="cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors md:hidden"
                  style={{
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-secondary)',
                    background: 'var(--color-bg-surface-alt)',
                  }}
                >
                  목록
                </button>
                <div>
                  <h3
                    className="text-sm font-bold"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    {selectedRoom.peer.name}
                  </h3>
                  {selectedRoom.peer.badgeText && (
                    <p
                      className="text-xs"
                      style={{ color: 'var(--color-text-secondary)' }}
                    >
                      {selectedRoom.peer.badgeText}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={isLeavingRoom}
                onClick={() => setIsConfirmLeaveOpen(true)}
                className="cursor-pointer rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/50"
              >
                채팅방 나가기
              </button>
            </header>

            <div
              ref={messagesContainerRef}
              onScroll={handleMessagesScroll}
              className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
              style={{ background: 'var(--color-bg-surface-alt)' }}
            >
              {isLoadingMessages && (
                <p
                  className="text-center text-xs"
                  style={{ color: 'var(--color-text-tertiary)' }}
                >
                  대화 내역을 불러오는 중...
                </p>
              )}
              {messagesError && (
                <p className="text-center text-xs text-red-600 dark:text-red-400">
                  {messagesError}
                </p>
              )}
              {!isLoadingMessages &&
                !messagesError &&
                messages.length === 0 && (
                  <div
                    className="flex h-full min-h-[240px] items-center justify-center text-center text-sm"
                    style={{ color: 'var(--color-text-tertiary)' }}
                  >
                    아직 나눈 메시지가 없어요. 첫 메시지를 보내보세요!
                  </div>
                )}
              {!isLoadingMessages &&
                !messagesError &&
                messages.map((msg, idx) => {
                  const isFirstUnread = msg.id === firstUnreadMessageId;
                  const isMine = msg.senderId === currentUserId;
                  const showPeerHeader =
                    !isMine &&
                    (idx === 0 || messages[idx - 1]?.senderId !== msg.senderId);

                  return (
                    <div
                      key={msg.id}
                      ref={isFirstUnread ? firstUnreadRef : undefined}
                    >
                      <MessageBubble
                        message={msg}
                        isMine={isMine}
                        showPeerHeader={showPeerHeader}
                        peerName={selectedRoom.peer.name}
                        peerAvatarUrl={selectedRoom.peer.avatarUrl}
                        isRetrying={retryingMessageId === msg.id}
                        isDeleting={deletingMessageId === msg.id}
                        onRetry={(id) => void retryMessage(id)}
                        onRequestDelete={(target) => {
                          if (
                            target.status === 'failed' ||
                            target.id.startsWith('temp-')
                          ) {
                            void deleteChatMessage(target.id);
                          } else {
                            setPendingDeleteMessage(target);
                          }
                        }}
                      />
                    </div>
                  );
                })}
            </div>

            {unseenWhileReadingCount > 0 && (
              <div className="pointer-events-none absolute inset-x-0 bottom-[76px] z-10 flex justify-center px-4">
                <button
                  type="button"
                  onClick={scrollToBottom}
                  className="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:bg-blue-700"
                >
                  <span>새 메시지 {unseenWhileReadingCount}</span>
                  <span aria-hidden="true">↓</span>
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => void handleSend(e)}
              className="flex shrink-0 items-end gap-2 border-t p-3"
              style={{
                background: 'var(--color-bg-surface)',
                borderColor: 'var(--color-border)',
              }}
            >
              <textarea
                ref={draftTextareaRef}
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="메시지를 입력하세요 (Enter 전송, Shift+Enter 줄바꿈)"
                className="flex-1 resize-none overflow-hidden rounded-xl border px-3.5 py-2.5 text-sm break-words transition focus:border-blue-500 focus:outline-none"
                style={{
                  background: 'var(--color-bg-page)',
                  borderColor: 'var(--color-border-medium)',
                  color: 'var(--color-text-primary)',
                }}
              />
              <button
                type="submit"
                disabled={!draft.trim() || isSending}
                className="cursor-pointer rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSending ? '전송 중' : '전송'}
              </button>
            </form>
          </>
        )}
      </div>

      {isConfirmLeaveOpen && selectedRoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-room-title"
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
              id="leave-room-title"
              className="text-base font-bold"
              style={{ color: 'var(--color-text-primary)' }}
            >
              채팅방을 나가시겠습니까?
            </h4>
            <p
              className="mt-2 text-xs leading-relaxed"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              <strong>{selectedRoom.peer.name}</strong>님과의 대화 목록에서
              제외되며, 방을 나가면 대화 관리 화면이 초기화됩니다.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={isLeavingRoom}
                onClick={() => setIsConfirmLeaveOpen(false)}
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
                disabled={isLeavingRoom}
                onClick={() => void handleConfirmLeave()}
                className="cursor-pointer rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {isLeavingRoom ? '처리 중...' : '나가기'}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingDeleteMessage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-message-title"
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
              id="delete-message-title"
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
    </section>
  );
}

function FilterTabs({
  value,
  onChange,
}: {
  value: ChatFilterTab;
  onChange: (_tab: ChatFilterTab) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="채팅방 필터"
      className="flex gap-1 rounded-xl border p-0.5"
      style={{
        background: 'var(--color-bg-surface-alt)',
        borderColor: 'var(--color-border)',
      }}
    >
      <button
        type="button"
        role="tab"
        aria-selected={value === 'all'}
        onClick={() => onChange('all')}
        className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition"
        style={{
          background:
            value === 'all' ? 'var(--color-bg-surface)' : 'transparent',
          color:
            value === 'all'
              ? 'var(--color-text-primary)'
              : 'var(--color-text-secondary)',
        }}
      >
        전체
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={value === 'unread'}
        onClick={() => onChange('unread')}
        className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition"
        style={{
          background:
            value === 'unread' ? 'var(--color-bg-surface)' : 'transparent',
          color:
            value === 'unread'
              ? 'var(--color-text-primary)'
              : 'var(--color-text-secondary)',
        }}
      >
        안 읽음
      </button>
    </div>
  );
}

function MessageBubble({
  message,
  isMine,
  showPeerHeader = false,
  peerName = '상대방',
  peerAvatarUrl,
  isRetrying,
  isDeleting,
  onRetry,
  onRequestDelete,
}: {
  message: ChatMessage;
  isMine: boolean;
  showPeerHeader?: boolean;
  peerName?: string;
  peerAvatarUrl?: string | null;
  isRetrying: boolean;
  isDeleting: boolean;
  onRetry: (_messageId: string) => void;
  onRequestDelete: (_message: ChatMessage) => void;
}) {
  const isFailed = message.status === 'failed';
  const initial = (peerName || '?').slice(0, 1).toUpperCase();

  return (
    <div
      className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
    >
      {!isMine && showPeerHeader && (
        <div className="mb-1 flex items-center gap-1.5 px-0.5">
          {peerAvatarUrl ? (
            <Image
              src={peerAvatarUrl}
              alt={peerName}
              width={20}
              height={20}
              className="h-5 w-5 rounded-full object-cover"
            />
          ) : (
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold"
              style={{
                background: 'var(--color-bg-surface-alt)',
                color: 'var(--color-text-secondary)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border)',
              }}
            >
              {initial}
            </span>
          )}
          <span
            className="text-xs font-medium"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            {peerName}
          </span>
        </div>
      )}

      <div
        className={`flex max-w-[80%] items-center gap-1.5 ${
          isMine ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <div
          className={`rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap ${
            isMine
              ? isFailed
                ? 'bg-red-50 text-red-900 ring-1 ring-red-300'
                : 'bg-blue-600 text-white'
              : 'border'
          }`}
          style={
            !isMine
              ? {
                  background: 'var(--color-bg-surface)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-primary)',
                }
              : undefined
          }
        >
          {message.content}
        </div>

        {isMine && message.status !== 'sending' && (
          <button
            type="button"
            disabled={isDeleting || isRetrying}
            onClick={() => onRequestDelete(message)}
            aria-label="메시지 삭제"
            className="cursor-pointer rounded-md px-1.5 py-1 text-[11px] font-medium opacity-100 transition hover:bg-red-500/15 hover:text-red-600 focus:opacity-100 disabled:opacity-40 md:opacity-0 md:group-hover:opacity-100 dark:hover:bg-red-500/20 dark:hover:text-red-400"
            style={{ color: 'var(--color-text-tertiary)' }}
          >
            삭제
          </button>
        )}
      </div>

      <div
        className="mt-1 flex items-center gap-2 text-[11px]"
        style={{ color: 'var(--color-text-tertiary)' }}
      >
        <span>{formatTimeShort(message.createdAt)}</span>
        {isMine && message.status === 'sending' && <span>전송 중</span>}
        {isMine && isRetrying && <span>재전송 중...</span>}
        {isMine && isFailed && !isRetrying && (
          <>
            <span className="text-red-600 dark:text-red-400">전송 실패</span>
            <button
              type="button"
              onClick={() => onRetry(message.id)}
              className="cursor-pointer font-medium text-blue-600 underline hover:text-blue-700 dark:text-blue-400"
            >
              재전송
            </button>
          </>
        )}
        {isMine && !isFailed && message.status !== 'sending' && !isRetrying && (
          <span>{message.isRead ? '읽음' : '안읽음'}</span>
        )}
      </div>
    </div>
  );
}

function formatTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
