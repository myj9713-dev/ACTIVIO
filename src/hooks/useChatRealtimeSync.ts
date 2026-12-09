'use client';

import { useEffect, useRef } from 'react';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useChatNotificationStore } from '@/store/chatNotificationStore';

export interface ChatMessagePayload {
  id: string;
  room_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  deleted_at: string | null;
  is_read?: boolean;
}

export type ChatMessageInsertPayload = ChatMessagePayload;
export type ChatMessageUpdatePayload = ChatMessagePayload;

export interface ChatMessageDeletedPayload {
  messageId: string;
  roomId: string;
  senderId: string;
  deletedAt: string;
}

interface UseChatRealtimeSyncOptions {
  userId?: string | null;
  activeRoomId?: string | null;
  onNewIncomingMessage?: (_msg: ChatMessageInsertPayload) => void;
  onActiveRoomIncomingMessage?: (_msg: ChatMessageInsertPayload) => void;
  onMessageDeleted?: (_deleted: ChatMessageDeletedPayload) => void;
  onMessageUpdated?: (_updated: ChatMessageUpdatePayload) => void;
}

export function useChatRealtimeSync({
  userId,
  activeRoomId,
  onNewIncomingMessage,
  onActiveRoomIncomingMessage,
  onMessageDeleted,
  onMessageUpdated,
}: UseChatRealtimeSyncOptions) {
  const incrementRoomUnread = useChatNotificationStore(
    (s) => s.incrementRoomUnread,
  );

  const activeRoomIdRef = useRef<string | null | undefined>(activeRoomId);
  const onNewIncomingMessageRef = useRef(onNewIncomingMessage);
  const onActiveRoomIncomingMessageRef = useRef(onActiveRoomIncomingMessage);
  const onMessageDeletedRef = useRef(onMessageDeleted);
  const onMessageUpdatedRef = useRef(onMessageUpdated);

  useEffect(() => {
    activeRoomIdRef.current = activeRoomId;
  }, [activeRoomId]);

  useEffect(() => {
    onNewIncomingMessageRef.current = onNewIncomingMessage;
  }, [onNewIncomingMessage]);

  useEffect(() => {
    onActiveRoomIncomingMessageRef.current = onActiveRoomIncomingMessage;
  }, [onActiveRoomIncomingMessage]);

  useEffect(() => {
    onMessageDeletedRef.current = onMessageDeleted;
  }, [onMessageDeleted]);

  useEffect(() => {
    onMessageUpdatedRef.current = onMessageUpdated;
  }, [onMessageUpdated]);

  useEffect(() => {
    if (!userId) return;

    const supabase = getSupabaseBrowserClient();
    const uniqueChannelName = `chat-notifications-${userId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const channel = supabase
      .channel(uniqueChannelName)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
        },
        (payload: RealtimePostgresChangesPayload<ChatMessagePayload>) => {
          const row = payload.new as Partial<ChatMessagePayload>;

          if (!row?.id || !row?.room_id || !row?.sender_id) return;
          if (row.deleted_at) return;
          if (row.sender_id === userId) return;

          const incoming: ChatMessageInsertPayload = {
            id: row.id,
            room_id: row.room_id,
            sender_id: row.sender_id,
            content: row.content ?? '',
            created_at: row.created_at ?? new Date().toISOString(),
            deleted_at: row.deleted_at ?? null,
            is_read: row.is_read ?? false,
          };

          onNewIncomingMessageRef.current?.(incoming);

          if (activeRoomIdRef.current === incoming.room_id) {
            onActiveRoomIncomingMessageRef.current?.(incoming);
          } else {
            incrementRoomUnread(incoming.room_id, 1);
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'chat_messages',
        },
        (payload: RealtimePostgresChangesPayload<ChatMessagePayload>) => {
          const nextRow = payload.new as Partial<ChatMessagePayload>;
          const prevRow = payload.old as Partial<ChatMessagePayload>;
          if (!nextRow?.id || !nextRow?.room_id) return;

          if (nextRow.deleted_at && !prevRow?.deleted_at) {
            onMessageDeletedRef.current?.({
              messageId: nextRow.id,
              roomId: nextRow.room_id,
              senderId: nextRow.sender_id ?? '',
              deletedAt: nextRow.deleted_at,
            });
            return;
          }

          if (!nextRow.deleted_at && typeof nextRow.is_read === 'boolean') {
            onMessageUpdatedRef.current?.({
              id: nextRow.id,
              room_id: nextRow.room_id,
              sender_id: nextRow.sender_id ?? '',
              content: nextRow.content ?? '',
              created_at: nextRow.created_at ?? '',
              deleted_at: null,
              is_read: nextRow.is_read,
            });
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, incrementRoomUnread]);
}
