'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
  initialRooms: ChatRoom[];
  onUnreadCountChange?: (_roomId: string, _delta: number) => void;
  onRoomSelect?: (_roomId: string) => void;
  onSelectedRoomChange?: (_roomId: string | null) => void;
  onRegisterIncomingHandler?: (
    _handler: (_msg: RealtimeChatMessageRow) => void,
  ) => void;
  api: MypageChatApi;
}

export function MypageChatSection({
  currentUserId,
  initialRooms,
  onUnreadCountChange,
  onRoomSelect,
  onSelectedRoomChange,
  onRegisterIncomingHandler,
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
  } = useMypageChat({
    currentUserId,
    initialRooms,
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
  const isNearBottomRef = useRef(true);
  const initializedRoomIdRef = useRef<string | null>(null);
  const prevMessageCountRef = useRef(0);

  useEffect(() => {
    onSelectedRoomChange?.(selectedRoomId);
  }, [selectedRoomId, onSelectedRoomChange]);

  useEffect(() => {
    onRegisterIncomingHandler?.(handleIncomingMessage);
  }, [handleIncomingMessage, onRegisterIncomingHandler]);

  const checkIsNearBottom = useCallback((el: HTMLDivElement) => {
    // 바닥에서 24px 이내일 때만 "바닥 근처"로 판정해 위로 읽는 중 새 메시지 배너가 잘 뜨도록 함
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    return distanceFromBottom <= 24;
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

  // 방이 바뀔 때 초기화
  useEffect(() => {
    initializedRoomIdRef.current = null;
    prevMessageCountRef.current = 0;
    isNearBottomRef.current = true;
    setUnseenWhileReadingCount(0);
  }, [selectedRoomId]);

  // 선택된 방의 메시지 최초 진입 포커스 & 이후 새 메시지 도착 처리
  useEffect(() => {
    if (!selectedRoomId || isLoadingMessages) return;

    const el = messagesContainerRef.current;
    if (!el) return;

    // 1. 해당 방 최초 진입 시 포커스 이동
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

    // 2. 방 내부에 머무는 중 메시지가 추가된 경우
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
    onRoomSelect?.(roomId);
    await selectRoom(roomId);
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
      className="grid h-[560px] grid-cols-1 overflow-hidden rounded-xl border border-neutral-200 bg-white md:grid-cols-[320px_1fr]"
    >
      {/* 좌측: 채팅방 목록 패널 */}
      <aside
        className={`flex h-full min-h-0 flex-col border-b border-neutral-200 md:border-r md:border-b-0 ${
          selectedRoomId ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-100 px-4 py-3">
          <h2 className="text-base font-semibold text-neutral-900">
            대화 목록
          </h2>
          <FilterTabs value={filterTab} onChange={setFilterTab} />
        </div>

        {rooms.length === 0 ? (
          <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-neutral-500">
            {filterTab === 'unread'
              ? '읽지 않은 채팅방이 없습니다.'
              : '진행 중인 채팅방이 없습니다.'}
          </div>
        ) : (
          <ul
            role="listbox"
            aria-label="채팅방 목록"
            className="min-h-0 flex-1 divide-y divide-neutral-100 overflow-y-auto"
          >
            {rooms.map((room) => {
              const isSelected = room.id === selectedRoomId;
              return (
                <li key={room.id} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => void handleSelectRoom(room.id)}
                    className={`flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition ${
                      isSelected ? 'bg-neutral-100' : 'hover:bg-neutral-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-neutral-900">
                          {room.peer.name}
                        </span>
                        {room.peer.badgeText && (
                          <span className="rounded bg-neutral-200 px-1.5 py-0.5 text-[11px] text-neutral-700">
                            {room.peer.badgeText}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs text-neutral-500">
                        {room.lastMessage || '메시지가 없습니다.'}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className="text-[11px] text-neutral-400">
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

      {/* 우측: 대화 내역 관리 패널 */}
      <div
        className={`relative flex h-full min-h-0 flex-col ${
          selectedRoomId ? 'flex' : 'hidden md:flex'
        }`}
      >
        {!selectedRoom ? (
          <div className="flex flex-1 items-center justify-center p-6 text-sm text-neutral-400">
            왼쪽에서 채팅방을 선택해 대화 내역을 확인하세요.
          </div>
        ) : (
          <>
            <header className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 py-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={clearSelectedRoom}
                  className="rounded px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100 md:hidden"
                >
                  목록
                </button>
                <div>
                  <h3 className="text-sm font-semibold text-neutral-900">
                    {selectedRoom.peer.name}
                  </h3>
                  {selectedRoom.peer.badgeText && (
                    <p className="text-xs text-neutral-500">
                      {selectedRoom.peer.badgeText}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={isLeavingRoom}
                onClick={() => setIsConfirmLeaveOpen(true)}
                className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                채팅방 나가기
              </button>
            </header>

            <div
              ref={messagesContainerRef}
              onScroll={handleMessagesScroll}
              className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-4"
            >
              {isLoadingMessages && (
                <p className="text-center text-xs text-neutral-400">
                  대화 내역을 불러오는 중...
                </p>
              )}
              {messagesError && (
                <p className="text-center text-xs text-red-600">
                  {messagesError}
                </p>
              )}
              {!isLoadingMessages &&
                !messagesError &&
                messages.map((msg) => {
                  const isFirstUnread = msg.id === firstUnreadMessageId;
                  return (
                    <div
                      key={msg.id}
                      ref={isFirstUnread ? firstUnreadRef : undefined}
                    >
                      <MessageBubble
                        message={msg}
                        isMine={msg.senderId === currentUserId}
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
              <div className="pointer-events-none absolute inset-x-0 bottom-[74px] z-10 flex justify-center px-4">
                <button
                  type="button"
                  onClick={scrollToBottom}
                  className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:bg-blue-700"
                >
                  <span>새 메시지 {unseenWhileReadingCount}</span>
                  <span aria-hidden="true">↓</span>
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => void handleSend(e)}
              className="flex shrink-0 items-end gap-2 border-t border-neutral-200 p-3"
            >
              <textarea
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="메시지를 입력하세요 (Enter 전송, Shift+Enter 줄바꿈)"
                className="max-h-28 flex-1 resize-none rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim() || isSending}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSending ? '전송 중' : '전송'}
              </button>
            </form>
          </>
        )}
      </div>

      {/* 방 나가기 확인 모달 */}
      {isConfirmLeaveOpen && selectedRoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-room-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-lg">
            <h4
              id="leave-room-title"
              className="text-base font-semibold text-neutral-900"
            >
              채팅방을 나가시겠습니까?
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              <strong>{selectedRoom.peer.name}</strong>님과의 대화 목록에서
              제외되며, 방을 나가면 대화 관리 화면이 초기화됩니다.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={isLeavingRoom}
                onClick={() => setIsConfirmLeaveOpen(false)}
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isLeavingRoom}
                onClick={() => void handleConfirmLeave()}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isLeavingRoom ? '처리 중...' : '나가기'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 본인 메시지 삭제 확인 모달 */}
      {pendingDeleteMessage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-message-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-lg">
            <h4
              id="delete-message-title"
              className="text-base font-semibold text-neutral-900"
            >
              메시지를 삭제하시겠습니까?
            </h4>
            <p className="mt-2 line-clamp-2 rounded-lg bg-neutral-100 p-2.5 text-xs text-neutral-700">
              {pendingDeleteMessage.content}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={Boolean(deletingMessageId)}
                onClick={() => setPendingDeleteMessage(null)}
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              >
                취소
              </button>
              <button
                type="button"
                disabled={Boolean(deletingMessageId)}
                onClick={() => void handleConfirmDeleteMessage()}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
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
      className="flex gap-1 rounded-lg bg-neutral-100 p-0.5"
    >
      <button
        type="button"
        role="tab"
        aria-selected={value === 'all'}
        onClick={() => onChange('all')}
        className={`rounded-md px-2.5 py-1 text-xs font-medium ${
          value === 'all'
            ? 'bg-white text-neutral-900 shadow-xs'
            : 'text-neutral-600'
        }`}
      >
        전체
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={value === 'unread'}
        onClick={() => onChange('unread')}
        className={`rounded-md px-2.5 py-1 text-xs font-medium ${
          value === 'unread'
            ? 'bg-white text-neutral-900 shadow-xs'
            : 'text-neutral-600'
        }`}
      >
        안 읽음
      </button>
    </div>
  );
}

function MessageBubble({
  message,
  isMine,
  isRetrying,
  isDeleting,
  onRetry,
  onRequestDelete,
}: {
  message: ChatMessage;
  isMine: boolean;
  isRetrying: boolean;
  isDeleting: boolean;
  onRetry: (_messageId: string) => void;
  onRequestDelete: (_message: ChatMessage) => void;
}) {
  const isFailed = message.status === 'failed';

  return (
    <div
      className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
    >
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
              : 'bg-neutral-100 text-neutral-900'
          }`}
        >
          {message.content}
        </div>

        {isMine && message.status !== 'sending' && (
          <button
            type="button"
            disabled={isDeleting || isRetrying}
            onClick={() => onRequestDelete(message)}
            aria-label="메시지 삭제"
            className="rounded px-1.5 py-1 text-[11px] text-neutral-400 opacity-100 transition hover:bg-neutral-100 hover:text-red-600 focus:opacity-100 disabled:opacity-40 md:opacity-0 md:group-hover:opacity-100"
          >
            삭제
          </button>
        )}
      </div>

      <div className="mt-1 flex items-center gap-2 text-[11px] text-neutral-400">
        <span>{formatTimeShort(message.createdAt)}</span>
        {isMine && message.status === 'sending' && <span>전송 중</span>}
        {isMine && isRetrying && <span>재전송 중...</span>}
        {isMine && isFailed && !isRetrying && (
          <>
            <span className="text-red-600">전송 실패</span>
            <button
              type="button"
              onClick={() => onRetry(message.id)}
              className="font-medium text-blue-600 underline hover:text-blue-700"
            >
              재전송
            </button>
          </>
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
