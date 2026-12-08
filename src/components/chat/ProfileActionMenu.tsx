'use client';

import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getOrCreateChatRoom } from '@/services/chatService';

interface ProfileActionMenuProps {
  targetUserId: string;
  nickname: string;
  currentUserId?: string | null;
  profileHref?: string;
  children: React.ReactNode;
}

export function ProfileActionMenu({
  targetUserId,
  nickname,
  currentUserId,
  profileHref,
  children,
}: ProfileActionMenuProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [isStartingChat, setIsStartingChat] = useState(false);

  const isSelf = Boolean(currentUserId && currentUserId === targetUserId);
  const resolvedProfileHref = profileHref ?? `/users/${targetUserId}`;

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleToggleMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 140);
    }
    setIsOpen((prev) => !prev);
  };

  const handleOpenProfile = () => {
    setIsOpen(false);
    router.push(resolvedProfileHref);
  };

  const handleStartChat = async () => {
    if (isStartingChat) return;
    setIsStartingChat(true);
    try {
      const room = await getOrCreateChatRoom(targetUserId);
      setIsOpen(false);
      router.push(`/chat/${room.id}`);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : '채팅방을 여는 중 오류가 발생했습니다.';
      alert(message);
    } finally {
      setIsStartingChat(false);
    }
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={handleToggleMenu}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="inline-flex cursor-pointer items-center gap-1 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        {children}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label={`${nickname} 프로필 메뉴`}
          className={`absolute left-0 z-30 w-40 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900 ${
            openUpward ? 'bottom-full mb-1.5' : 'mt-1.5'
          }`}
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleOpenProfile}
            className="flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            프로필 보기
          </button>

          {!isSelf && (
            <button
              type="button"
              role="menuitem"
              onClick={handleStartChat}
              disabled={isStartingChat}
              className="flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm font-medium text-blue-600 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:text-blue-400 dark:hover:bg-zinc-800"
            >
              {isStartingChat ? '연결 중...' : '1:1 채팅하기'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
