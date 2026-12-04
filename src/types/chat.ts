export interface ChatPartnerProfile {
  id: string;
  nickname: string;
  avatar_url: string | null;
}

export interface ChatRoom {
  id: string;
  user1_id: string;
  user2_id: string;
  last_message: string | null;
  last_message_at: string | null;
  created_at: string;
  user1_deleted_at?: string | null;
  user2_deleted_at?: string | null;
}

export interface ChatRoomWithPartner extends ChatRoom {
  partner: ChatPartnerProfile;
  unread_count?: number;
}

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
  deleted_at?: string | null;
}
