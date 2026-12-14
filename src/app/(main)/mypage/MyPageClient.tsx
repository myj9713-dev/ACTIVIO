'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import {
  useMyProfile,
  useMyPostCount,
  useMyLikeCount,
  useMyBookmarkCount,
} from '@/hooks/useMyPage';
import PostList from '@/components/mypage/PostList';
import LikeList from '@/components/mypage/LikeList';
import BookmarkList from '@/components/mypage/BookmarkList';
import SettingsTab from '@/components/mypage/SettingsTab';
import { MypageChatSection } from '@/components/mypage/MypageChatSection';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { getSportBySlug } from '@/constants/sports';
import type {
  ChatRoom as HookChatRoom,
  RealtimeChatMessageRow,
} from '@/hooks/useMypageChat';
import {
  useChatRealtimeSync,
  type ChatMessageDeletedPayload,
  type ChatMessageInsertPayload,
  type ChatMessageUpdatePayload,
} from '@/hooks/useChatRealtimeSync';
import {
  createMypageChatApi,
  fetchMyChatRoomsForMypage,
} from '@/services/chatService';
import { useChatNotificationStore } from '@/store/chatNotificationStore';

export type MyPageTab = 'posts' | 'likes' | 'bookmarks' | 'chat' | 'settings';

const VALID_TABS: MyPageTab[] = [
  'posts',
  'likes',
  'bookmarks',
  'chat',
  'settings',
];

export default function MyPageClient() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const paramTab = searchParams.get('tab') as MyPageTab | null;
  const resetRoomParam = searchParams.get('resetRoom');
  const initialTab: MyPageTab =
    paramTab && VALID_TABS.includes(paramTab) ? paramTab : 'posts';

  const [tab, setTab] = useState<MyPageTab>(initialTab);
  const [chatRooms, setChatRooms] = useState<HookChatRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [chatRoomResetKey, setChatRoomResetKey] = useState(0);

  const setUnreadSummary = useChatNotificationStore((s) => s.setUnreadSummary);
  const clearRoomUnread = useChatNotificationStore((s) => s.clearRoomUnread);
  const removeRoomUnread = useChatNotificationStore((s) => s.removeRoomUnread);

  const incomingHandlerRef = useRef<
    ((_msg: RealtimeChatMessageRow) => void) | null
  >(null);
  const externalDeleteHandlerRef = useRef<
    ((_roomId: string, _messageId: string) => void | Promise<void>) | null
  >(null);
  const externalUpdateHandlerRef = useRef<
    ((_updatedRow: RealtimeChatMessageRow) => void) | null
  >(null);
  const hasLoadedRoomsRef = useRef(false);

  const triggerChatRoomReset = useCallback(() => {
    setActiveRoomId(null);
    setChatRoomResetKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (paramTab && VALID_TABS.includes(paramTab) && paramTab !== tab) {
      setTab(paramTab);
    }
  }, [paramTab, tab]);

  useEffect(() => {
    if (!resetRoomParam) return;
    triggerChatRoomReset();
    router.replace('/mypage?tab=chat');
  }, [resetRoomParam, router, triggerChatRoomReset]);

  const { data: profile, isLoading } = useMyProfile();
  const { data: postCount = 0 } = useMyPostCount();
  const { data: likeCount = 0 } = useMyLikeCount();
  const { data: bookmarkCount = 0 } = useMyBookmarkCount();

  const chatApi = useMemo(() => createMypageChatApi(), []);

  const handleRoomRead = useCallback(
    async (roomId: string) => {
      clearRoomUnread(roomId);
      removeRoomUnread(roomId);

      setChatRooms((prev) =>
        prev.map((room) =>
          room.id === roomId ? { ...room, unreadCount: 0 } : room,
        ),
      );

      try {
        await chatApi.markAsRead(roomId);
      } catch {
        // 읽음 처리 실패 시 다음 동기화에서 복구
      }
    },
    [chatApi, clearRoomUnread, removeRoomUnread],
  );

  const refreshRoomsAndUnread = useCallback(
    async (forceReplaceRooms = false) => {
      if (!profile?.id) return;
      try {
        const { initialRooms, unreadSummary } =
          await fetchMyChatRoomsForMypage();
        setUnreadSummary(unreadSummary);

        const unreadMap = new Map(
          unreadSummary.map((item) => [item.roomId, item.unreadCount]),
        );
        const syncedRooms = initialRooms.map((room) => ({
          ...room,
          unreadCount: unreadMap.has(room.id)
            ? (unreadMap.get(room.id) ?? 0)
            : room.unreadCount,
        }));

        if (forceReplaceRooms || !hasLoadedRoomsRef.current) {
          hasLoadedRoomsRef.current = true;
          setChatRooms(syncedRooms);
        }
      } catch {
        // 조회 실패 시 기존 상태 유지
      }
    },
    [profile?.id, setUnreadSummary],
  );

  useEffect(() => {
    if (!profile?.id || tab !== 'chat') return;
    void refreshRoomsAndUnread(true);
  }, [profile?.id, tab, refreshRoomsAndUnread]);

  const handleNewIncomingMessage = useCallback(
    (msg: ChatMessageInsertPayload) => {
      incomingHandlerRef.current?.(msg);

      const isViewingThisRoom = tab === 'chat' && activeRoomId === msg.room_id;

      setChatRooms((prev) => {
        const exists = prev.some((r) => r.id === msg.room_id);
        if (!exists) {
          void refreshRoomsAndUnread(true);
          return prev;
        }
        return prev.map((room) =>
          room.id === msg.room_id
            ? {
                ...room,
                lastMessage: msg.content,
                lastMessageAt: msg.created_at,
                unreadCount: isViewingThisRoom ? 0 : room.unreadCount + 1,
              }
            : room,
        );
      });

      if (isViewingThisRoom) {
        void handleRoomRead(msg.room_id);
      }
    },
    [activeRoomId, handleRoomRead, refreshRoomsAndUnread, tab],
  );

  const handleMessageDeleted = useCallback(
    async ({ roomId, messageId }: ChatMessageDeletedPayload) => {
      if (externalDeleteHandlerRef.current) {
        await externalDeleteHandlerRef.current(roomId, messageId);
      }
      await refreshRoomsAndUnread(true);
    },
    [refreshRoomsAndUnread],
  );

  const handleMessageUpdated = useCallback(
    (updated: ChatMessageUpdatePayload) => {
      externalUpdateHandlerRef.current?.(updated);
    },
    [],
  );

  useChatRealtimeSync({
    userId: profile?.id,
    activeRoomId: tab === 'chat' ? activeRoomId : null,
    onNewIncomingMessage: handleNewIncomingMessage,
    onMessageDeleted: handleMessageDeleted,
    onMessageUpdated: handleMessageUpdated,
  });

  useEffect(() => {
    if (!isLoading && !profile) {
      router.push('/login');
    }
  }, [isLoading, profile, router]);

  const handleTabChange = (newTab: MyPageTab) => {
    setTab(newTab);
    if (newTab !== 'chat') {
      setActiveRoomId(null);
    } else {
      void refreshRoomsAndUnread(true);
    }
    router.replace(`/mypage?tab=${newTab}`);
  };

  if (isLoading) return <LoadingSpinner className="min-h-screen" />;
  if (!profile) return null;

  const sport = getSportBySlug(profile.sports ?? '');

  const STATS = [
    { num: postCount, label: '게시글' },
    { num: likeCount, label: '좋아요' },
    { num: bookmarkCount, label: '저장' },
  ];

  const TABS: { key: MyPageTab; label: string }[] = [
    { key: 'posts', label: '내 게시글' },
    { key: 'likes', label: '좋아요한 게시글' },
    { key: 'bookmarks', label: '저장한 게시글' },
    { key: 'chat', label: '채팅' },
    { key: 'settings', label: '설정' },
  ];

  return (
    <div
      className="w-full min-h-screen"
      style={{ background: 'var(--color-bg-page)' }}
    >
      <section
        aria-label="프로필"
        className="px-4 pt-10 pb-8 md:px-12 md:pt-14 md:pb-12 shrink-0"
        style={{
          background: 'var(--color-bg-surface-alt)',
          borderBottomWidth: '1px',
          borderBottomStyle: 'solid',
          borderBottomColor: 'var(--color-border)',
        }}
      >
        <div className="max-w-[980px] flex flex-col md:flex-row items-center justify-between gap-6 md:gap-11 mx-auto text-center md:text-left">
          <div className="flex flex-col md:flex-row items-center gap-6 md:gap-11">
            <div className="relative shrink-0">
              <div
                className="w-[108px] h-[108px] rounded-full flex items-center justify-center overflow-hidden"
                style={{
                  background: 'var(--color-bg-tint)',
                  borderWidth: '2px',
                  borderStyle: 'solid',
                  borderColor: 'var(--color-border-medium)',
                }}
              >
                <ProfileAvatar
                  src={profile.avatar_url}
                  nickname={profile.nickname}
                  seed={profile.id}
                  size={108}
                  sizeClassName="w-full h-full"
                  textClassName="text-4xl font-extrabold"
                />
              </div>
              <div
                className="absolute bottom-[5px] right-[5px] w-5 h-5 rounded-full"
                style={{
                  background: '#2563eb',
                  borderWidth: '3px',
                  borderStyle: 'solid',
                  borderColor: 'var(--color-bg-surface-alt)',
                }}
              />
            </div>

            <div className="flex-1">
              <h1 className="font-extrabold text-text-primary text-[32px] md:text-[50px] leading-none tracking-[-0.03em] mb-3.5">
                {profile.nickname ?? '닉네임 없음'}
              </h1>
              {sport && (
                <div className="flex items-center justify-center md:justify-start gap-3">
                  <div
                    className="w-9 h-[3px] rounded-[2px] shrink-0"
                    style={{
                      background: sport.color,
                    }}
                  />
                  <span
                    className="font-bold text-[11px] tracking-[0.14em]"
                    style={{
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    {sport.icon} {sport.name}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section
        aria-label="활동 통계"
        className="shrink-0"
        style={{ background: 'var(--color-bg-page)' }}
      >
        <div
          className="max-w-[980px] grid grid-cols-3 mx-auto gap-[1px]"
          style={{
            background: 'var(--color-border)',
            borderBottomWidth: '1px',
            borderBottomStyle: 'solid',
            borderBottomColor: 'var(--color-border)',
          }}
        >
          {STATS.map(({ num, label }) => (
            <div
              key={label}
              className="p-5 md:p-7"
              style={{ background: 'var(--color-bg-page)' }}
            >
              <div
                className="font-extrabold text-[44px] tracking-[-0.04em] leading-none mb-[5px]"
                style={{
                  color: 'var(--color-text-primary)',
                }}
              >
                {num}
              </div>
              <div
                className="text-[12.5px]"
                style={{
                  color: 'var(--color-text-secondary)',
                }}
              >
                {label}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div
        className="sticky top-16 z-40 shrink-0"
        style={{
          background: 'var(--color-bg-page)',
          borderBottomWidth: '1px',
          borderBottomStyle: 'solid',
          borderBottomColor: 'var(--color-border)',
        }}
      >
        <div
          role="tablist"
          className="max-w-[980px] mx-auto flex flex-wrap items-center gap-4 px-4 sm:gap-7 md:px-12"
        >
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => handleTabChange(key)}
              className="cursor-pointer border-0 bg-transparent font-inherit whitespace-nowrap transition-all duration-200 py-[15px] px-0 -mb-px text-[13.5px]"
              style={{
                fontWeight: tab === key ? 600 : 500,
                color:
                  tab === key
                    ? 'var(--color-text-primary)'
                    : 'var(--color-text-tertiary)',
                borderBottomWidth: '2px',
                borderBottomStyle: 'solid',
                borderBottomColor: tab === key ? '#2563eb' : 'transparent',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-[980px] mx-auto px-4 md:px-12" role="tabpanel">
        {tab === 'posts' && <PostList />}
        {tab === 'likes' && <LikeList />}
        {tab === 'bookmarks' && <BookmarkList />}
        {tab === 'chat' && (
          <div className="py-8">
            <MypageChatSection
              key={chatRoomResetKey}
              currentUserId={profile.id}
              rooms={chatRooms}
              onRoomsChange={setChatRooms}
              api={chatApi}
              onSelectedRoomChange={setActiveRoomId}
              onRegisterIncomingHandler={(handler) => {
                incomingHandlerRef.current = handler;
              }}
              onRegisterExternalDeleteHandler={(handler) => {
                externalDeleteHandlerRef.current = handler;
              }}
              onRegisterExternalUpdateHandler={(handler) => {
                externalUpdateHandlerRef.current = handler;
              }}
              onRoomSelect={(roomId) => {
                void handleRoomRead(roomId);
              }}
              onUnreadCountChange={(roomId, delta) => {
                if (delta < 0) {
                  void handleRoomRead(roomId);
                }
              }}
            />
          </div>
        )}
        {tab === 'settings' && (
          <div className="py-8">
            <SettingsTab profile={profile} />
          </div>
        )}
      </div>
    </div>
  );
}
