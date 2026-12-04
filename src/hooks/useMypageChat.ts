import { useCallback, useEffect, useMemo, useState } from 'react';

export type ChatFilterTab = 'all' | 'unread';

export interface ChatParticipant {
  id: string;
  name: string;
  avatarUrl?: string | null;
  badgeText?: string;
}

export interface ChatRoom {
  id: string;
  peer: ChatParticipant;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface ChatMessage {
  id: string;
  tempId?: string;
  roomId: string;
  senderId: string;
  content: string;
  createdAt: string;
  isRead?: boolean;
  status?: 'sending' | 'sent' | 'failed';
  isDeleted?: boolean;
}

export interface RealtimeChatMessageRow {
  id: string;
  room_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  is_read?: boolean;
  deleted_at?: string | null;
}

export interface MypageChatApi {
  fetchMessages: (_roomId: string) => Promise<ChatMessage[]>;
  sendMessage: (_roomId: string, _content: string) => Promise<ChatMessage>;
  deleteMessage: (_roomId: string, _messageId: string) => Promise<void>;
  markAsRead: (_roomId: string) => Promise<void>;
  leaveRoom: (_roomId: string) => Promise<void>;
}

interface UseMypageChatParams {
  currentUserId: string;
  initialRooms: ChatRoom[];
  onUnreadCountChange?: (_roomId: string, _delta: number) => void;
  api: MypageChatApi;
}

function normalizeIncomingMessage(
  input: ChatMessage | RealtimeChatMessageRow,
): ChatMessage {
  if ('roomId' in input) {
    return input;
  }
  return {
    id: input.id,
    roomId: input.room_id,
    senderId: input.sender_id,
    content: input.content,
    createdAt: input.created_at,
    isRead: input.is_read ?? false,
    isDeleted: Boolean(input.deleted_at),
    status: 'sent',
  };
}

export function useMypageChat({
  currentUserId,
  initialRooms,
  onUnreadCountChange,
  api,
}: UseMypageChatParams) {
  const [rooms, setRooms] = useState<ChatRoom[]>(initialRooms);
  const [filterTab, setFilterTab] = useState<ChatFilterTab>('all');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [focusUnreadOnOpen, setFocusUnreadOnOpen] = useState(false);

  const [messagesByRoom, setMessagesByRoom] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);

  const [isSending, setIsSending] = useState(false);
  const [retryingMessageId, setRetryingMessageId] = useState<string | null>(
    null,
  );
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(
    null,
  );
  const [isLeavingRoom, setIsLeavingRoom] = useState(false);

  useEffect(() => {
    setRooms(initialRooms);
  }, [initialRooms]);

  const selectedRoom = useMemo(
    () => rooms.find((room) => room.id === selectedRoomId) ?? null,
    [rooms, selectedRoomId],
  );

  const filteredRooms = useMemo(() => {
    const sorted = [...rooms].sort(
      (a, b) =>
        new Date(b.lastMessageAt).getTime() -
        new Date(a.lastMessageAt).getTime(),
    );
    if (filterTab === 'unread') {
      return sorted.filter((room) => room.unreadCount > 0);
    }
    return sorted;
  }, [rooms, filterTab]);

  const syncRoomPreviewFromMessages = useCallback(
    (roomId: string, nextMessages: ChatMessage[]) => {
      const visibleMessages = nextMessages.filter((m) => !m.isDeleted);
      const latest = visibleMessages[visibleMessages.length - 1];

      setRooms((prev) =>
        prev.map((room) => {
          if (room.id !== roomId) return room;
          if (!latest) {
            return {
              ...room,
              lastMessage: '메시지가 없습니다.',
            };
          }
          return {
            ...room,
            lastMessage: latest.content,
            lastMessageAt: latest.createdAt,
          };
        }),
      );
    },
    [],
  );

  const markRoomReadInternal = useCallback(
    async (roomId: string) => {
      let reduced = 0;
      setRooms((prev) =>
        prev.map((room) => {
          if (room.id !== roomId || room.unreadCount === 0) return room;
          reduced = room.unreadCount;
          return { ...room, unreadCount: 0 };
        }),
      );

      if (reduced > 0) {
        onUnreadCountChange?.(roomId, -reduced);
      }

      try {
        await api.markAsRead(roomId);
      } catch {
        // 필요 시 서버 상태 재동기화로 복구
      }
    },
    [api, onUnreadCountChange],
  );

  const selectRoom = useCallback(
    async (roomId: string) => {
      const targetRoom = rooms.find((r) => r.id === roomId);
      const hadUnread = Boolean(targetRoom && targetRoom.unreadCount > 0);

      setSelectedRoomId(roomId);
      setFocusUnreadOnOpen(hadUnread);
      setMessagesError(null);

      if (hadUnread) {
        void markRoomReadInternal(roomId);
      }

      if (messagesByRoom[roomId]) return;

      setIsLoadingMessages(true);
      try {
        const fetched = await api.fetchMessages(roomId);
        setMessagesByRoom((prev) => ({
          ...prev,
          [roomId]: fetched,
        }));
      } catch {
        setMessagesError(
          '대화 내역을 불러오지 못했습니다. 다시 시도해 주세요.',
        );
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [api, markRoomReadInternal, messagesByRoom, rooms],
  );

  const handleIncomingMessage = useCallback(
    (raw: ChatMessage | RealtimeChatMessageRow) => {
      const incoming = normalizeIncomingMessage(raw);
      if (incoming.isDeleted) return;

      const isCurrentRoom = incoming.roomId === selectedRoomId;
      const isFromOther = incoming.senderId !== currentUserId;

      setMessagesByRoom((prev) => {
        const currentList = prev[incoming.roomId] ?? [];
        if (currentList.some((m) => m.id === incoming.id)) return prev;
        return {
          ...prev,
          [incoming.roomId]: [...currentList, incoming],
        };
      });

      setRooms((prev) =>
        prev.map((room) => {
          if (room.id !== incoming.roomId) return room;
          const nextUnread =
            isFromOther && !isCurrentRoom
              ? room.unreadCount + 1
              : room.unreadCount;
          return {
            ...room,
            lastMessage: incoming.content,
            lastMessageAt: incoming.createdAt,
            unreadCount: nextUnread,
          };
        }),
      );

      if (isFromOther && isCurrentRoom) {
        void api.markAsRead(incoming.roomId);
      }
    },
    [api, currentUserId, selectedRoomId],
  );

  const sendChatMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!selectedRoomId || !trimmed || isSending) return;

      const tempId = `temp-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const optimisticMsg: ChatMessage = {
        id: tempId,
        tempId,
        roomId: selectedRoomId,
        senderId: currentUserId,
        content: trimmed,
        createdAt: nowIso,
        status: 'sending',
      };

      setIsSending(true);
      setMessagesByRoom((prev) => ({
        ...prev,
        [selectedRoomId]: [...(prev[selectedRoomId] ?? []), optimisticMsg],
      }));

      try {
        const saved = await api.sendMessage(selectedRoomId, trimmed);
        setMessagesByRoom((prev) => ({
          ...prev,
          [selectedRoomId]: (prev[selectedRoomId] ?? []).map((m) =>
            m.id === tempId ? { ...saved, status: 'sent' } : m,
          ),
        }));
        setRooms((prev) =>
          prev.map((room) =>
            room.id === selectedRoomId
              ? {
                  ...room,
                  lastMessage: saved.content,
                  lastMessageAt: saved.createdAt,
                }
              : room,
          ),
        );
      } catch {
        setMessagesByRoom((prev) => ({
          ...prev,
          [selectedRoomId]: (prev[selectedRoomId] ?? []).map((m) =>
            m.id === tempId ? { ...m, status: 'failed' } : m,
          ),
        }));
      } finally {
        setIsSending(false);
      }
    },
    [api, currentUserId, isSending, selectedRoomId],
  );

  const retryMessage = useCallback(
    async (messageId: string) => {
      if (!selectedRoomId || retryingMessageId) return;
      const currentList = messagesByRoom[selectedRoomId] ?? [];
      const target = currentList.find((m) => m.id === messageId);
      if (!target || target.status !== 'failed') return;

      setRetryingMessageId(messageId);
      setMessagesByRoom((prev) => ({
        ...prev,
        [selectedRoomId]: (prev[selectedRoomId] ?? []).map((m) =>
          m.id === messageId ? { ...m, status: 'sending' } : m,
        ),
      }));

      try {
        const saved = await api.sendMessage(selectedRoomId, target.content);
        setMessagesByRoom((prev) => ({
          ...prev,
          [selectedRoomId]: (prev[selectedRoomId] ?? []).map((m) =>
            m.id === messageId ? { ...saved, status: 'sent' } : m,
          ),
        }));
        setRooms((prev) =>
          prev.map((room) =>
            room.id === selectedRoomId
              ? {
                  ...room,
                  lastMessage: saved.content,
                  lastMessageAt: saved.createdAt,
                }
              : room,
          ),
        );
      } catch {
        setMessagesByRoom((prev) => ({
          ...prev,
          [selectedRoomId]: (prev[selectedRoomId] ?? []).map((m) =>
            m.id === messageId ? { ...m, status: 'failed' } : m,
          ),
        }));
      } finally {
        setRetryingMessageId(null);
      }
    },
    [api, messagesByRoom, retryingMessageId, selectedRoomId],
  );

  const deleteChatMessage = useCallback(
    async (messageId: string) => {
      if (!selectedRoomId || deletingMessageId) return;
      const currentList = messagesByRoom[selectedRoomId] ?? [];
      const target = currentList.find((m) => m.id === messageId);
      if (!target || target.senderId !== currentUserId) return;

      setDeletingMessageId(messageId);
      try {
        if (target.status === 'failed' || messageId.startsWith('temp-')) {
          const nextList = currentList.filter((m) => m.id !== messageId);
          setMessagesByRoom((prev) => ({
            ...prev,
            [selectedRoomId]: nextList,
          }));
          syncRoomPreviewFromMessages(selectedRoomId, nextList);
          return;
        }

        await api.deleteMessage(selectedRoomId, messageId);
        const nextList = currentList.filter((m) => m.id !== messageId);
        setMessagesByRoom((prev) => ({
          ...prev,
          [selectedRoomId]: nextList,
        }));
        syncRoomPreviewFromMessages(selectedRoomId, nextList);
      } finally {
        setDeletingMessageId(null);
      }
    },
    [
      api,
      currentUserId,
      deletingMessageId,
      messagesByRoom,
      selectedRoomId,
      syncRoomPreviewFromMessages,
    ],
  );

  const leaveOrDeleteRoom = useCallback(
    async (roomId: string) => {
      if (isLeavingRoom) return;
      setIsLeavingRoom(true);
      try {
        await api.leaveRoom(roomId);

        const targetRoom = rooms.find((r) => r.id === roomId);
        if (targetRoom && targetRoom.unreadCount > 0) {
          onUnreadCountChange?.(roomId, -targetRoom.unreadCount);
        }

        setRooms((prev) => prev.filter((r) => r.id !== roomId));
        setMessagesByRoom((prev) => {
          const next = { ...prev };
          delete next[roomId];
          return next;
        });

        if (selectedRoomId === roomId) {
          setSelectedRoomId(null);
        }
      } finally {
        setIsLeavingRoom(false);
      }
    },
    [api, isLeavingRoom, onUnreadCountChange, rooms, selectedRoomId],
  );

  return {
    rooms: filteredRooms,
    filterTab,
    setFilterTab,
    selectedRoomId,
    selectedRoom,
    focusUnreadOnOpen,
    consumeFocusUnread: () => setFocusUnreadOnOpen(false),
    messages: selectedRoomId ? (messagesByRoom[selectedRoomId] ?? []) : [],
    isLoadingMessages,
    messagesError,
    isSending,
    retryingMessageId,
    deletingMessageId,
    isLeavingRoom,
    selectRoom,
    clearSelectedRoom: () => setSelectedRoomId(null),
    sendChatMessage,
    retryMessage,
    deleteChatMessage,
    leaveOrDeleteRoom,
    handleIncomingMessage,
  };
}
