import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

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
  rooms: ChatRoom[];
  onRoomsChange?: (_updater: (_prev: ChatRoom[]) => ChatRoom[]) => void;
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

function getTimestamp(isoString?: string | null): number {
  if (!isoString) return 0;
  const parsed = Date.parse(isoString);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function useMypageChat({
  currentUserId,
  rooms,
  onRoomsChange,
  onUnreadCountChange,
  api,
}: UseMypageChatParams) {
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

  const roomsRef = useRef<ChatRoom[]>(rooms);
  const messagesByRoomRef = useRef<Record<string, ChatMessage[]>>({});
  const selectedRoomIdRef = useRef<string | null>(null);
  const onRoomsChangeRef = useRef(onRoomsChange);
  const onUnreadCountChangeRef = useRef(onUnreadCountChange);

  useEffect(() => {
    roomsRef.current = rooms;
  }, [rooms]);

  useEffect(() => {
    messagesByRoomRef.current = messagesByRoom;
  }, [messagesByRoom]);

  useEffect(() => {
    selectedRoomIdRef.current = selectedRoomId;
  }, [selectedRoomId]);

  useEffect(() => {
    onRoomsChangeRef.current = onRoomsChange;
  }, [onRoomsChange]);

  useEffect(() => {
    onUnreadCountChangeRef.current = onUnreadCountChange;
  }, [onUnreadCountChange]);

  const updateRooms = useCallback(
    (updater: (_prev: ChatRoom[]) => ChatRoom[]) => {
      onRoomsChangeRef.current?.(updater);
    },
    [],
  );

  const selectedRoom = useMemo(
    () => rooms.find((room) => room.id === selectedRoomId) ?? null,
    [rooms, selectedRoomId],
  );

  const filteredRooms = useMemo(() => {
    const sorted = [...rooms].sort(
      (a, b) => getTimestamp(b.lastMessageAt) - getTimestamp(a.lastMessageAt),
    );
    if (filterTab === 'unread') {
      return sorted.filter((room) => room.unreadCount > 0);
    }
    return sorted;
  }, [rooms, filterTab]);

  const syncRoomPreviewFromMessages = useCallback(
    (
      roomId: string,
      nextMessages: ChatMessage[],
      fallbackRoomCreatedAt?: string,
    ) => {
      const visibleMessages = nextMessages.filter(
        (m) =>
          !m.isDeleted && m.status !== 'failed' && !m.id.startsWith('temp-'),
      );
      const latest = visibleMessages[visibleMessages.length - 1];

      updateRooms((prev) =>
        prev.map((room) => {
          if (room.id !== roomId) return room;
          if (!latest) {
            return {
              ...room,
              lastMessage: '',
              lastMessageAt: fallbackRoomCreatedAt ?? room.lastMessageAt,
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
    [updateRooms],
  );

  const markRoomReadInternal = useCallback(
    async (roomId: string) => {
      const target = roomsRef.current.find((r) => r.id === roomId);
      const previousUnread = target?.unreadCount ?? 0;

      if (previousUnread > 0) {
        updateRooms((prev) =>
          prev.map((room) =>
            room.id === roomId ? { ...room, unreadCount: 0 } : room,
          ),
        );
        onUnreadCountChangeRef.current?.(roomId, -previousUnread);
      }

      try {
        await api.markAsRead(roomId);
      } catch {
        if (previousUnread > 0) {
          updateRooms((prev) =>
            prev.map((room) =>
              room.id === roomId
                ? { ...room, unreadCount: previousUnread }
                : room,
            ),
          );
          onUnreadCountChangeRef.current?.(roomId, previousUnread);
        }
      }
    },
    [api, updateRooms],
  );

  const selectRoom = useCallback(
    async (roomId: string) => {
      const targetRoom = roomsRef.current.find((r) => r.id === roomId);
      const hadUnread = Boolean(targetRoom && targetRoom.unreadCount > 0);

      setSelectedRoomId(roomId);
      selectedRoomIdRef.current = roomId;
      setFocusUnreadOnOpen(hadUnread);
      setMessagesError(null);

      if (hadUnread) {
        await markRoomReadInternal(roomId);
      }

      const cachedMessages = messagesByRoomRef.current[roomId];
      if (cachedMessages) {
        syncRoomPreviewFromMessages(roomId, cachedMessages);
        return;
      }

      setIsLoadingMessages(true);
      try {
        const fetched = await api.fetchMessages(roomId);
        setMessagesByRoom((prev) => ({
          ...prev,
          [roomId]: fetched,
        }));
        syncRoomPreviewFromMessages(roomId, fetched);
      } catch {
        setMessagesError(
          '대화 내역을 불러오지 못했습니다. 다시 시도해 주세요.',
        );
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [api, markRoomReadInternal, syncRoomPreviewFromMessages],
  );

  const clearSelectedRoom = useCallback(() => {
    setSelectedRoomId(null);
    selectedRoomIdRef.current = null;
  }, []);

  const handleIncomingMessage = useCallback(
    (raw: ChatMessage | RealtimeChatMessageRow) => {
      const incoming = normalizeIncomingMessage(raw);
      if (incoming.isDeleted) return;

      const currentSelectedId = selectedRoomIdRef.current;
      const isCurrentRoom = incoming.roomId === currentSelectedId;
      const isFromOther = incoming.senderId !== currentUserId;

      setMessagesByRoom((prev) => {
        const currentList = prev[incoming.roomId] ?? [];
        if (currentList.some((m) => m.id === incoming.id)) return prev;
        return {
          ...prev,
          [incoming.roomId]: [...currentList, incoming],
        };
      });

      if (isFromOther && isCurrentRoom) {
        void api.markAsRead(incoming.roomId);
      }
    },
    [api, currentUserId],
  );

  const handleExternalMessageDeleted = useCallback(
    async (roomId: string, messageId: string) => {
      const currentList = messagesByRoomRef.current[roomId];

      if (currentList) {
        const nextList = currentList.filter((m) => m.id !== messageId);
        setMessagesByRoom((prev) => ({
          ...prev,
          [roomId]: nextList,
        }));
        syncRoomPreviewFromMessages(roomId, nextList);
        return;
      }

      try {
        const latestMessages = await api.fetchMessages(roomId);
        const latest = latestMessages[latestMessages.length - 1];
        updateRooms((prev) =>
          prev.map((room) =>
            room.id === roomId
              ? {
                  ...room,
                  lastMessage: latest ? latest.content : '',
                  lastMessageAt: latest ? latest.createdAt : room.lastMessageAt,
                }
              : room,
          ),
        );
      } catch {
        // 무시
      }
    },
    [api, syncRoomPreviewFromMessages, updateRooms],
  );

  const handleExternalMessageUpdated = useCallback(
    (updatedRow: RealtimeChatMessageRow) => {
      if (updatedRow.deleted_at || typeof updatedRow.is_read !== 'boolean') {
        return;
      }

      setMessagesByRoom((prev) => {
        const currentList = prev[updatedRow.room_id];
        if (!currentList) return prev;

        const hasTarget = currentList.some((m) => m.id === updatedRow.id);
        if (!hasTarget) return prev;

        return {
          ...prev,
          [updatedRow.room_id]: currentList.map((m) =>
            m.id === updatedRow.id
              ? {
                  ...m,
                  isRead: updatedRow.is_read,
                }
              : m,
          ),
        };
      });
    },
    [],
  );

  const sendChatMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      const targetRoomId = selectedRoomIdRef.current;
      if (!targetRoomId || !trimmed || isSending) return;

      const tempId = `temp-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const optimisticMsg: ChatMessage = {
        id: tempId,
        tempId,
        roomId: targetRoomId,
        senderId: currentUserId,
        content: trimmed,
        createdAt: nowIso,
        isRead: false,
        status: 'sending',
      };

      setIsSending(true);
      setMessagesByRoom((prev) => ({
        ...prev,
        [targetRoomId]: [...(prev[targetRoomId] ?? []), optimisticMsg],
      }));

      try {
        const saved = await api.sendMessage(targetRoomId, trimmed);
        setMessagesByRoom((prev) => ({
          ...prev,
          [targetRoomId]: (prev[targetRoomId] ?? []).map((m) =>
            m.id === tempId
              ? { ...saved, isRead: Boolean(saved.isRead), status: 'sent' }
              : m,
          ),
        }));
        updateRooms((prev) =>
          prev.map((room) =>
            room.id === targetRoomId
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
          [targetRoomId]: (prev[targetRoomId] ?? []).map((m) =>
            m.id === tempId ? { ...m, status: 'failed' } : m,
          ),
        }));
      } finally {
        setIsSending(false);
      }
    },
    [api, currentUserId, isSending, updateRooms],
  );

  const retryMessage = useCallback(
    async (messageId: string) => {
      const targetRoomId = selectedRoomIdRef.current;
      if (!targetRoomId || retryingMessageId) return;
      const currentList = messagesByRoomRef.current[targetRoomId] ?? [];
      const target = currentList.find((m) => m.id === messageId);
      if (!target || target.status !== 'failed') return;

      setRetryingMessageId(messageId);
      setMessagesByRoom((prev) => ({
        ...prev,
        [targetRoomId]: (prev[targetRoomId] ?? []).map((m) =>
          m.id === messageId ? { ...m, status: 'sending' } : m,
        ),
      }));

      try {
        const saved = await api.sendMessage(targetRoomId, target.content);
        setMessagesByRoom((prev) => ({
          ...prev,
          [targetRoomId]: (prev[targetRoomId] ?? []).map((m) =>
            m.id === messageId
              ? { ...saved, isRead: Boolean(saved.isRead), status: 'sent' }
              : m,
          ),
        }));
        updateRooms((prev) =>
          prev.map((room) =>
            room.id === targetRoomId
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
          [targetRoomId]: (prev[targetRoomId] ?? []).map((m) =>
            m.id === messageId ? { ...m, status: 'failed' } : m,
          ),
        }));
      } finally {
        setRetryingMessageId(null);
      }
    },
    [api, retryingMessageId, updateRooms],
  );

  const deleteChatMessage = useCallback(
    async (messageId: string) => {
      const targetRoomId = selectedRoomIdRef.current;
      if (!targetRoomId || deletingMessageId) return;
      const currentList = messagesByRoomRef.current[targetRoomId] ?? [];
      const target = currentList.find((m) => m.id === messageId);
      if (!target || target.senderId !== currentUserId) return;

      setDeletingMessageId(messageId);
      try {
        if (target.status === 'failed' || messageId.startsWith('temp-')) {
          const nextList = currentList.filter((m) => m.id !== messageId);
          setMessagesByRoom((prev) => ({
            ...prev,
            [targetRoomId]: nextList,
          }));
          syncRoomPreviewFromMessages(targetRoomId, nextList);
          return;
        }

        await api.deleteMessage(targetRoomId, messageId);
        const nextList = currentList.filter((m) => m.id !== messageId);
        setMessagesByRoom((prev) => ({
          ...prev,
          [targetRoomId]: nextList,
        }));
        syncRoomPreviewFromMessages(targetRoomId, nextList);
      } finally {
        setDeletingMessageId(null);
      }
    },
    [api, currentUserId, deletingMessageId, syncRoomPreviewFromMessages],
  );

  const leaveOrDeleteRoom = useCallback(
    async (roomId: string) => {
      if (isLeavingRoom) return;
      setIsLeavingRoom(true);
      try {
        await api.leaveRoom(roomId);

        const targetRoom = roomsRef.current.find((r) => r.id === roomId);
        if (targetRoom && targetRoom.unreadCount > 0) {
          onUnreadCountChangeRef.current?.(roomId, -targetRoom.unreadCount);
        }

        updateRooms((prev) => prev.filter((r) => r.id !== roomId));
        setMessagesByRoom((prev) => {
          const next = { ...prev };
          delete next[roomId];
          return next;
        });

        if (selectedRoomIdRef.current === roomId) {
          clearSelectedRoom();
        }
      } finally {
        setIsLeavingRoom(false);
      }
    },
    [api, clearSelectedRoom, isLeavingRoom, updateRooms],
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
    clearSelectedRoom,
    sendChatMessage,
    retryMessage,
    deleteChatMessage,
    leaveOrDeleteRoom,
    handleIncomingMessage,
    handleExternalMessageDeleted,
    handleExternalMessageUpdated,
  };
}
