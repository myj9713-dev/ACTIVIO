'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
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
import { ChatNotificationButton } from '@/components/chat/ChatNotificationButton';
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
import {
  selectTotalUnreadCount,
  selectUnreadBadgeText,
  useChatNotificationStore,
} from '@/store/chatNotificationStore';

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

  const totalUnreadCount = useChatNotificationStore(selectTotalUnreadCount);
  const badgeText = useChatNotificationStore(selectUnreadBadgeText);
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

        if (forceReplaceRooms || !hasLoadedRoomsRef.current) {
          hasLoadedRoomsRef.current = true;
          setChatRooms(initialRooms);
        }
      } catch {
        // 조회 실패 시 기존 상태 유지
      }
    },
    [profile?.id, setUnreadSummary],
  );

  useEffect(() => {
    void refreshRoomsAndUnread(!hasLoadedRoomsRef.current);
  }, [refreshRoomsAndUnread, profile?.id]);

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

  const handleGlobalBadgeClick = () => {
    setTab('chat');
    triggerChatRoomReset();
    void refreshRoomsAndUnread(true);
    router.replace('/mypage?tab=chat');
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
        className="px-4 pt-10 pb-8 md:px-12 md:pt-14 md:pb-12"
        style={{
          background: 'var(--color-bg-surface-alt)',
          borderBottom: '1px solid var(--color-border)',
          flexShrink: 0,
        }}
      >
        <div
          className="flex flex-col md:flex-row items-center md:items-center justify-between gap-6 md:gap-11 mx-auto text-center md:text-left"
          style={{ maxWidth: '980px' }}
        >
          <div className="flex flex-col md:flex-row items-center md:items-center gap-6 md:gap-11">
            <div className="relative shrink-0">
              <div
                className="flex items-center justify-center overflow-hidden"
                style={{
                  width: '108px',
                  height: '108px',
                  borderRadius: '50%',
                  background: 'var(--color-bg-tint)',
                  border: '2px solid var(--color-border-medium)',
                }}
              >
                <Image
                  src={profile.avatar_url ?? '/basic.svg'}
                  alt={`${profile.nickname ?? '프로필'} 아바타`}
                  width={108}
                  height={108}
                  className="rounded-full object-cover w-full h-full"
                />
              </div>
              <div
                className="absolute"
                style={{
                  bottom: '5px',
                  right: '5px',
                  width: '20px',
                  height: '20px',
                  background: '#2563eb',
                  borderRadius: '50%',
                  border: '3px solid var(--color-bg-surface-alt)',
                }}
              />
            </div>

            <div className="flex-1">
              <h1
                className="font-extrabold text-text-primary text-[32px] md:text-[50px]"
                style={{
                  letterSpacing: '-0.03em',
                  lineHeight: 1,
                  marginBottom: '14px',
                }}
              >
                {profile.nickname ?? '닉네임 없음'}
              </h1>
              {sport && (
                <div className="flex items-center justify-center md:justify-start gap-3">
                  <div
                    style={{
                      width: '36px',
                      height: '3px',
                      background: sport.color,
                      borderRadius: '2px',
                      flexShrink: 0,
                    }}
                  />
                  <span
                    className="font-bold"
                    style={{
                      fontSize: '11px',
                      color: 'var(--color-text-secondary)',
                      letterSpacing: '0.14em',
                    }}
                  >
                    {sport.icon} {sport.name}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0">
            <ChatNotificationButton
              variant="mypage"
              unreadCount={totalUnreadCount}
              badgeText={badgeText}
              onClick={handleGlobalBadgeClick}
            />
          </div>
        </div>
      </section>

      <section
        aria-label="활동 통계"
        style={{ background: 'var(--color-bg-page)', flexShrink: 0 }}
      >
        <div
          className="grid grid-cols-3 mx-auto"
          style={{
            maxWidth: '980px',
            gap: '1px',
            background: 'var(--color-border)',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          {STATS.map(({ num, label }) => (
            <div
              key={label}
              className="p-5 md:p-7"
              style={{ background: 'var(--color-bg-page)' }}
            >
              <div
                className="font-extrabold"
                style={{
                  fontSize: '44px',
                  letterSpacing: '-0.04em',
                  lineHeight: 1,
                  marginBottom: '5px',
                  color: 'var(--color-text-primary)',
                }}
              >
                {num}
              </div>
              <div
                style={{
                  fontSize: '12.5px',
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
        className="sticky top-16 z-40 flex-shrink-0"
        style={{
          background: 'var(--color-bg-page)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <div
          role="tablist"
          className="flex overflow-x-auto mx-auto px-4 md:px-12"
          style={{ maxWidth: '980px', gap: '30px' }}
        >
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => handleTabChange(key)}
              className="cursor-pointer bg-transparent border-none font-inherit whitespace-nowrap transition-all duration-200"
              style={{
                padding: '15px 0',
                fontSize: '13.5px',
                fontWeight: tab === key ? 600 : 500,
                color:
                  tab === key
                    ? 'var(--color-text-primary)'
                    : 'var(--color-text-tertiary)',
                borderBottom: `2px solid ${tab === key ? '#2563eb' : 'transparent'}`,
                marginBottom: '-1px',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="mx-auto px-4 md:px-12"
        style={{
          maxWidth: '980px',
        }}
        role="tabpanel"
      >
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
