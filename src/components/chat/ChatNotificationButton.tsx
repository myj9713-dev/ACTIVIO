import React from 'react';

interface ChatNotificationButtonProps {
  unreadCount: number;
  badgeText: string | null;
  variant?: 'header' | 'mypage';
  label?: string;
  onClick: () => void;
  className?: string;
}

export function ChatNotificationButton({
  unreadCount,
  badgeText,
  variant = 'header',
  label,
  onClick,
  className = '',
}: ChatNotificationButtonProps) {
  const ariaLabel =
    label ??
    (unreadCount > 0
      ? `읽지 않은 채팅 알림 ${unreadCount}건`
      : '채팅 알림 열기');

  const baseStyle =
    variant === 'header'
      ? 'relative inline-flex items-center justify-center rounded-lg border border-neutral-200 bg-white p-2 text-neutral-700 transition hover:bg-neutral-50'
      : 'relative inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-50';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`${baseStyle} ${className}`}
    >
      <ChatBellIcon className="h-4 w-4 shrink-0" />

      {variant === 'mypage' && <span>채팅 알림</span>}

      {badgeText && (
        <span
          aria-hidden="true"
          className={
            variant === 'header'
              ? 'absolute -top-1.5 -right-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white'
              : 'inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white'
          }
        >
          {badgeText}
        </span>
      )}
    </button>
  );
}

function ChatBellIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}
