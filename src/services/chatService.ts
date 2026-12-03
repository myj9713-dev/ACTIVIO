import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  ChatMessage,
  ChatPartnerProfile,
  ChatRoom,
  ChatRoomWithPartner,
} from '@/types/chat';

function sortUserIds(userA: string, userB: string): [string, string] {
  return userA < userB ? [userA, userB] : [userB, userA];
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
    return existingRoom;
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

  return createdRoom;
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
    .order('last_message_at', { ascending: false, nullsFirst: false });

  if (roomsError) {
    throw new Error(roomsError.message);
  }

  if (!rooms || rooms.length === 0) {
    return [];
  }

  const partnerIds = Array.from(
    new Set(
      rooms.map((room) =>
        room.user1_id === user.id ? room.user2_id : room.user1_id,
      ),
    ),
  );

  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, nickname, avatar_url')
    .in('id', partnerIds);

  if (profilesError) {
    throw new Error(profilesError.message);
  }

  const profileMap = new Map<string, ChatPartnerProfile>(
    (profiles ?? []).map((profile) => [profile.id, profile]),
  );

  return rooms.map((room) => {
    const partnerId = room.user1_id === user.id ? room.user2_id : room.user1_id;
    const partner: ChatPartnerProfile = profileMap.get(partnerId) ?? {
      id: partnerId,
      nickname: '알 수 없는 사용자',
      avatar_url: null,
    };

    return {
      ...room,
      partner,
    };
  });
}

export async function fetchChatMessages(
  roomId: string,
): Promise<ChatMessage[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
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

  return data;
}

export async function markMessagesAsRead(roomId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return;
  }

  const { error } = await supabase
    .from('chat_messages')
    .update({ is_read: true })
    .eq('room_id', roomId)
    .eq('is_read', false)
    .neq('sender_id', user.id);

  if (error) {
    throw new Error(error.message);
  }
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
