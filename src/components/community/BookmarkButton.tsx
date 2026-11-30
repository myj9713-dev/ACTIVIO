'use client';

import { Bookmark } from 'lucide-react';
import { useBookmark } from '@/hooks/useBookmark';
import { showErrorToast } from '@/lib/toast';

interface BookmarkButtonProps {
  postId: string;
  userId: string | null;
  showLabel?: boolean;
}

export default function BookmarkButton({
  postId,
  userId,
  showLabel = true,
}: BookmarkButtonProps) {
  const { isBookmarked, toggle } = useBookmark(postId, userId ?? '');

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!userId) {
      showErrorToast('로그인이 필요합니다.');
      return;
    }
    toggle();
  };

  const activeColor = '#f59e0b';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isBookmarked}
      aria-label={isBookmarked ? '저장 취소' : '저장'}
      className="inline-flex items-center gap-1.5 text-xs font-medium rounded-lg px-2 py-1 transition-colors cursor-pointer"
      style={{
        color: isBookmarked ? activeColor : 'var(--color-text-secondary)',
        background: 'transparent',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.background =
          'var(--color-bg-tint)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.background = 'transparent';
      }}
    >
      <Bookmark
        size={16}
        strokeWidth={2}
        aria-hidden="true"
        fill={isBookmarked ? activeColor : 'none'}
        color={isBookmarked ? activeColor : 'currentColor'}
      />
      {showLabel && <span>{isBookmarked ? '저장됨' : '저장'}</span>}
    </button>
  );
}
