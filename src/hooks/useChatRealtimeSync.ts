'use client';

import { useEffect } from 'react';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useChatNotificationStore } from '@/store/chatNotificationStore';

export interface ChatMessageInsertPayload {
  id: string;
  room_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  deleted_at: string | null;
}

interface UseChatRealtimeSyncOptions {
  userId?: string | null;
  activeRoomId?: string | null;
  onNewIncomingMessage?: (_msg: ChatMessageInsertPayload) => void;
}

export function useChatRealtimeSync({
  userId,
  activeRoomId,
  onNewIncomingMessage,
}: UseChatRealtimeSyncOptions) {
  const incrementRoomUnread = useChatNotificationStore(
    (s) => s.incrementRoomUnread,
  );

  useEffect(() => {
    if (!userId) return;

    const supabase = getSupabaseBrowserClient();

    const channel = supabase
      .channel(`chat-notifications-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
        },
        (payload: RealtimePostgresChangesPayload<ChatMessageInsertPayload>) => {
          const row = payload.new as Partial<ChatMessageInsertPayload>;
          if (!row?.id || !row?.room_id || !row?.sender_id) return;
          if (row.deleted_at) return;
          // 내가 보낸 메시지는 알림 대상 제외
          if (row.sender_id === userId) return;

          const incoming: ChatMessageInsertPayload = {
            id: row.id,
            room_id: row.room_id,
            sender_id: row.sender_id,
            content: row.content ?? '',
            created_at: row.created_at ?? new Date().toISOString(),
            deleted_at: row.deleted_at ?? null,
          };

          onNewIncomingMessage?.(incoming);

          // 현재 해당 방을 보고 있지 않다면 전역 미읽음 배지 즉시 증가
          if (activeRoomId !== incoming.room_id) {
            incrementRoomUnread(incoming.room_id, 1);
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, activeRoomId, incrementRoomUnread, onNewIncomingMessage]);
}
