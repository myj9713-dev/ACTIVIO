'use client';

import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getOrCreateChatRoom } from '@/services/chatService';

interface ProfileActionMenuProps {
  targetUserId: string;
  nickname: string;
  currentUserId?: string | null;
  profileHref?: string;
  children: React.ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

const menuItemFocusHandlers = {
  onFocus: (e: React.FocusEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    el.style.outline = 'none';
    el.style.boxShadow = 'inset 0 0 0 2px #2563eb';
  },
  onBlur: (e: React.FocusEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    el.style.boxShadow = 'none';
  },
};

export function ProfileActionMenu({
  targetUserId,
  nickname,
  currentUserId,
  profileHref,
  children,
}: ProfileActionMenuProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [isStartingChat, setIsStartingChat] = useState(false);

  const isSelf = Boolean(currentUserId && currentUserId === targetUserId);
  const resolvedProfileHref = profileHref ?? `/users/${targetUserId}`;

  const closeMenu = useCallback((restoreFocus = false) => {
    setIsOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }
  }, []);

  // 메뉴 열릴 때 첫 번째 항목으로 포커스 이동
  useEffect(() => {
    if (!isOpen) return;
    const first =
      menuRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    first?.focus();
  }, [isOpen]);

  // 바깥 클릭, Escape, Tab 순환 트랩, 포커스 이탈 시 자동 닫기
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

    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
        return;
      }

      if (event.key === 'Tab' && menuRef.current) {
        const items = Array.from(
          menuRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (items.length === 0) return;

        const first = items[0];
        const last = items[items.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === first) {
            event.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeMenu]);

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
    closeMenu(false);
    router.push(resolvedProfileHref);
  };

  const handleStartChat = async () => {
    if (isStartingChat) return;
    setIsStartingChat(true);
    try {
      const room = await getOrCreateChatRoom(targetUserId);
      closeMenu(false);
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
        ref={triggerRef}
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
          ref={menuRef}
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
            {...menuItemFocusHandlers}
            className="flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-100 focus:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:focus:bg-zinc-800"
          >
            프로필 보기
          </button>

          {!isSelf && (
            <button
              type="button"
              role="menuitem"
              onClick={handleStartChat}
              disabled={isStartingChat}
              {...menuItemFocusHandlers}
              className="flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm font-medium text-blue-600 hover:bg-zinc-100 focus:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:text-blue-400 dark:hover:bg-zinc-800 dark:focus:bg-zinc-800"
            >
              {isStartingChat ? '연결 중...' : '1:1 채팅하기'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
