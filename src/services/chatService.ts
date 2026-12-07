import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  ChatRoom as HookChatRoom,
  ChatMessage as HookChatMessage,
  MypageChatApi,
} from '@/hooks/useMypageChat';
import type { RoomUnreadSummary } from '@/store/chatNotificationStore';
import type {
  ChatMessage,
  ChatPartnerProfile,
  ChatRoom,
  ChatRoomWithPartner,
} from '@/types/chat';

export interface DeleteMessageResult {
  roomId: string;
  messageId: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
}

function sortUserIds(userA: string, userB: string): [string, string] {
  return userA < userB ? [userA, userB] : [userB, userA];
}

function isRoomDeletedForUser(room: ChatRoom, userId: string): boolean {
  if (room.user1_id === userId) return Boolean(room.user1_deleted_at);
  if (room.user2_id === userId) return Boolean(room.user2_deleted_at);
  return true;
}

function getRoomSortTimestamp(room: ChatRoom): number {
  const target = room.last_message_at ?? room.created_at;
  const parsed = Date.parse(target);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function mapToHookMessage(row: ChatMessage): HookChatMessage {
  return {
    id: row.id,
    roomId: row.room_id,
    senderId: row.sender_id,
    content: row.content,
    createdAt: row.created_at,
    isRead: Boolean(row.is_read),
    status: 'sent',
    isDeleted: Boolean(row.deleted_at),
  };
}

export async function getOrCreateChatRoom(
  targetUserId: string,
): Promise<ChatRoom> {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('로그인이 필요합니다.');
  }

  if (user.id === targetUserId) {
    throw new Error('본인과는 1:1 채팅을 시작할 수 없습니다.');
  }

  const [user1Id, user2Id] = sortUserIds(user.id, targetUserId);

  const { data: existingRoom, error: selectError } = await supabase
    .from('chat_rooms')
    .select('*')
    .eq('user1_id', user1Id)
    .eq('user2_id', user2Id)
    .maybeSingle();

  if (selectError) {
    throw new Error(selectError.message);
  }

  if (existingRoom) {
    const room = existingRoom as ChatRoom;
    // 내가 이전에 방을 나갔던 상태라면 다시 채팅방을 열 때 내 나가기 시각만 초기화
    const reopenPayload =
      room.user1_id === user.id && room.user1_deleted_at
        ? { user1_deleted_at: null }
        : room.user2_id === user.id && room.user2_deleted_at
          ? { user2_deleted_at: null }
          : null;

    if (reopenPayload) {
      const { data: reopenedRoom, error: reopenError } = await supabase
        .from('chat_rooms')
        .update(reopenPayload)
        .eq('id', room.id)
        .select('*')
        .single();

      if (reopenError) {
        throw new Error(reopenError.message);
      }

      return reopenedRoom as ChatRoom;
    }

    return room;
  }

  const { data: createdRoom, error: insertError } = await supabase
    .from('chat_rooms')
    .insert({
      user1_id: user1Id,
      user2_id: user2Id,
    })
    .select('*')
    .single();

  if (insertError) {
    throw new Error(insertError.message);
  }

  return createdRoom as ChatRoom;
}

export async function fetchMyChatRooms(): Promise<ChatRoomWithPartner[]> {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('로그인이 필요합니다.');
  }

  const { data: rooms, error: roomsError } = await supabase
    .from('chat_rooms')
    .select('*')
    .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
    .order('last_message_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (roomsError) {
    throw new Error(roomsError.message);
  }

  const activeRooms = ((rooms ?? []) as ChatRoom[])
    .filter((room) => !isRoomDeletedForUser(room, user.id))
    .sort((a, b) => getRoomSortTimestamp(b) - getRoomSortTimestamp(a));

  if (activeRooms.length === 0) {
    return [];
  }

  const partnerIds = Array.from(
    new Set(
      activeRooms.map((room) =>
        room.user1_id === user.id ? room.user2_id : room.user1_id,
      ),
    ),
  );
  const roomIds = activeRooms.map((room) => room.id);

  const [
    { data: profiles, error: profilesError },
    { data: unreadRows, error: unreadError },
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, nickname, avatar_url')
      .in('id', partnerIds),
    supabase
      .from('chat_messages')
      .select('room_id')
      .in('room_id', roomIds)
      .eq('is_read', false)
      .neq('sender_id', user.id)
      .is('deleted_at', null),
  ]);

  if (profilesError) {
    throw new Error(profilesError.message);
  }
  if (unreadError) {
    throw new Error(unreadError.message);
  }

  const profileMap = new Map<string, ChatPartnerProfile>(
    ((profiles ?? []) as ChatPartnerProfile[]).map((profile) => [
      profile.id,
      profile,
    ]),
  );

  const unreadCountMap = new Map<string, number>();
  for (const row of (unreadRows ?? []) as Array<{ room_id: string }>) {
    unreadCountMap.set(row.room_id, (unreadCountMap.get(row.room_id) ?? 0) + 1);
  }

  return activeRooms.map((room) => {
    const partnerId = room.user1_id === user.id ? room.user2_id : room.user1_id;
    const partner: ChatPartnerProfile = profileMap.get(partnerId) ?? {
      id: partnerId,
      nickname: '알 수 없는 사용자',
      avatar_url: null,
    };

    return {
      ...room,
      partner,
      unread_count: unreadCountMap.get(room.id) ?? 0,
    };
  });
}

export async function fetchMyChatRoomsForMypage(): Promise<{
  initialRooms: HookChatRoom[];
  unreadSummary: RoomUnreadSummary[];
}> {
  const roomsWithPartner = await fetchMyChatRooms();

  const initialRooms: HookChatRoom[] = roomsWithPartner.map((room) => ({
    id: room.id,
    peer: {
      id: room.partner.id,
      name: room.partner.nickname,
      avatarUrl: room.partner.avatar_url,
    },
    lastMessage: room.last_message ?? '',
    lastMessageAt: room.last_message_at ?? room.created_at,
    unreadCount: room.unread_count ?? 0,
  }));

  const unreadSummary: RoomUnreadSummary[] = initialRooms
    .filter((room) => room.unreadCount > 0)
    .map((room) => ({
      roomId: room.id,
      unreadCount: room.unreadCount,
    }));

  return { initialRooms, unreadSummary };
}

export async function fetchChatMessages(
  roomId: string,
): Promise<ChatMessage[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('room_id', roomId)
    .is('deleted_at', null)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as ChatMessage[];
}

export async function sendChatMessage(
  roomId: string,
  content: string,
): Promise<ChatMessage> {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error('메시지 내용을 입력해 주세요.');
  }

  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('로그인이 필요합니다.');
  }

  const { data, error } = await supabase
    .from('chat_messages')
    .insert({
      room_id: roomId,
      sender_id: user.id,
      content: trimmed,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const createdMessage = data as ChatMessage;

  // 방 미리보기 갱신 + 상대방이 나갔던 방이라면 상대방 쪽 나가기 시각 초기화(새 메시지 수신 시 재노출)
  const { data: room } = await supabase
    .from('chat_rooms')
    .select('id, user1_id, user2_id')
    .eq('id', roomId)
    .maybeSingle();

  const roomUpdatePayload: {
    last_message: string;
    last_message_at: string;
    user1_deleted_at?: null;
    user2_deleted_at?: null;
  } = {
    last_message: createdMessage.content,
    last_message_at: createdMessage.created_at,
  };

  if (room?.user1_id === user.id) {
    roomUpdatePayload.user2_deleted_at = null;
  } else if (room?.user2_id === user.id) {
    roomUpdatePayload.user1_deleted_at = null;
  }

  const { error: roomUpdateError } = await supabase
    .from('chat_rooms')
    .update(roomUpdatePayload)
    .eq('id', roomId);

  if (roomUpdateError) {
    throw new Error(roomUpdateError.message);
  }

  return createdMessage;
}

export async function deleteChatMessage(
  roomId: string,
  messageId: string,
): Promise<DeleteMessageResult> {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('로그인이 필요합니다.');
  }

  const deletedAt = new Date().toISOString();

  const { error } = await supabase
    .from('chat_messages')
    .update({ deleted_at: deletedAt })
    .eq('id', messageId)
    .eq('room_id', roomId)
    .eq('sender_id', user.id);

  if (error) {
    throw new Error(error.message);
  }

  // 삭제된 메시지가 마지막 메시지였을 수 있으므로 남은 최신 메시지로 방 미리보기 동기화
  const { data: latestRows, error: latestError } = await supabase
    .from('chat_messages')
    .select('content, created_at')
    .eq('room_id', roomId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(1);

  if (latestError) {
    throw new Error(latestError.message);
  }

  const latest = latestRows?.[0] as
    | { content: string; created_at: string }
    | undefined;

  const nextLastMessage = latest ? latest.content : null;
  const nextLastMessageAt = latest ? latest.created_at : null;

  const { error: roomUpdateError } = await supabase
    .from('chat_rooms')
    .update({
      last_message: nextLastMessage,
      last_message_at: nextLastMessageAt,
    })
    .eq('id', roomId);

  if (roomUpdateError) {
    throw new Error(roomUpdateError.message);
  }

  return {
    roomId,
    messageId,
    lastMessage: nextLastMessage,
    lastMessageAt: nextLastMessageAt,
  };
}

export async function leaveChatRoom(roomId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('로그인이 필요합니다.');
  }

  const { data: room, error: roomError } = await supabase
    .from('chat_rooms')
    .select('id, user1_id, user2_id')
    .eq('id', roomId)
    .maybeSingle();

  if (roomError) {
    throw new Error(roomError.message);
  }

  if (!room) {
    throw new Error('존재하지 않거나 접근 권한이 없는 채팅방입니다.');
  }

  const updatePayload =
    room.user1_id === user.id
      ? { user1_deleted_at: new Date().toISOString() }
      : room.user2_id === user.id
        ? { user2_deleted_at: new Date().toISOString() }
        : null;

  if (!updatePayload) {
    throw new Error('채팅방 참여자가 아닙니다.');
  }

  const { error: updateError } = await supabase
    .from('chat_rooms')
    .update(updatePayload)
    .eq('id', roomId);

  if (updateError) {
    throw new Error(updateError.message);
  }
}

export async function markMessagesAsRead(roomId: string): Promise<number> {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return 0;
  }

  const { data, error } = await supabase
    .from('chat_messages')
    .update({ is_read: true })
    .eq('room_id', roomId)
    .eq('is_read', false)
    .neq('sender_id', user.id)
    .is('deleted_at', null)
    .select('id');

  if (error) {
    throw new Error(error.message);
  }

  return data?.length ?? 0;
}

export async function fetchChatRoomPartner(
  roomId: string,
): Promise<ChatPartnerProfile | null> {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('로그인이 필요합니다.');
  }

  const { data: room, error: roomError } = await supabase
    .from('chat_rooms')
    .select('id, user1_id, user2_id')
    .eq('id', roomId)
    .maybeSingle();

  if (roomError) {
    throw new Error(roomError.message);
  }

  if (!room) {
    throw new Error('존재하지 않거나 접근 권한이 없는 채팅방입니다.');
  }

  const partnerId = room.user1_id === user.id ? room.user2_id : room.user1_id;

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, nickname, avatar_url')
    .eq('id', partnerId)
    .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message);
  }

  return (
    profile ?? {
      id: partnerId,
      nickname: '알 수 없는 사용자',
      avatar_url: null,
    }
  );
}

export function createMypageChatApi(): MypageChatApi {
  return {
    fetchMessages: async (roomId) => {
      const rows = await fetchChatMessages(roomId);
      return rows.map(mapToHookMessage);
    },
    sendMessage: async (roomId, content) => {
      const created = await sendChatMessage(roomId, content);
      return mapToHookMessage(created);
    },
    deleteMessage: async (roomId, messageId) => {
      await deleteChatMessage(roomId, messageId);
    },
    markAsRead: async (roomId) => {
      await markMessagesAsRead(roomId);
    },
    leaveRoom: async (roomId) => {
      await leaveChatRoom(roomId);
    },
  };
}
