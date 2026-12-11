'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { MessageSquare, Share2 } from 'lucide-react';
import { formatDate } from '@/utils/formatDate';
import { categoryMap } from '@/constants/categoryMap';
import { buildPostUrl } from '@/lib/slug';
import PostLikeButton from '@/components/community/PostLikeButton';
import BookmarkButton from '@/components/community/BookmarkButton';
import LoadingSpinner from '../common/LoadingSpinner';
import { showErrorToast, showSuccessToast } from '@/lib/toast';

interface PostCardProps {
  post: {
    id: string;
    title: string;
    content: string;
    category: string;
    nickname: string;
    avatar_url?: string;
    image_url?: string | null;
    video_url?: string | null;
    created_at: string;
    comment_count: number;
  };
  userId: string;
}

export default function PostCard({ post, userId }: PostCardProps) {
  const categoryInfo = categoryMap[post.category] ?? categoryMap.personal;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isCardFocused, setIsCardFocused] = useState(false);

  const hasMedia = !!post.image_url || !!post.video_url;

  const handleNavigate = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1)
      return;
    e.preventDefault();
    startTransition(() => {
      router.push(buildPostUrl(post.title, post.id));
    });
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = window.location.origin + buildPostUrl(post.title, post.id);

    try {
      await navigator.clipboard?.writeText(url);
      showSuccessToast('링크가 복사되었습니다!', '🔗');
    } catch {
      showErrorToast('복사에 실패했습니다.');
    }
  };

  const handleCommentClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    startTransition(() => {
      router.push(`${buildPostUrl(post.title, post.id)}#comment-input`);
    });
  };

  return (
    <article
      className="relative rounded-xl transition-colors duration-150"
      style={{
        background: 'var(--color-bg-surface-alt)',
        borderWidth: isCardFocused ? '2px' : '1px',
        borderStyle: 'solid',
        borderColor: isCardFocused ? '#2563eb' : 'var(--color-bg-tint)',
      }}
      onMouseEnter={(e) =>
        ((e.currentTarget as HTMLElement).style.background =
          'var(--color-bg-surface)')
      }
      onMouseLeave={(e) =>
        ((e.currentTarget as HTMLElement).style.background =
          'var(--color-bg-surface-alt)')
      }
      aria-busy={isPending}
    >
      {isPending && (
        <div
          className="absolute inset-0 z-10 flex items-center justify-center rounded-xl"
          style={{ background: 'var(--color-overlay)' }}
        >
          <LoadingSpinner label="게시글 불러오는 중" />
        </div>
      )}

      {/* ── Content ── */}
      <Link
        href={buildPostUrl(post.title, post.id)}
        onClick={handleNavigate}
        onFocus={() => setIsCardFocused(true)}
        onBlur={() => setIsCardFocused(false)}
        aria-label={`${post.title} 게시글 상세보기`}
        className="block px-4 pt-[14px] no-underline"
        style={{ outline: 'none' }}
      >
        {/* Author row */}
        <div className="flex items-center flex-wrap gap-2 mb-2.5">
          <div
            className="w-[22px] h-[22px] rounded-full overflow-hidden shrink-0 relative flex items-center justify-center"
            style={{ background: 'var(--color-border-medium)' }}
          >
            {post.avatar_url ? (
              <Image
                src={post.avatar_url}
                alt={post.nickname}
                fill
                className="object-cover"
              />
            ) : (
              <span
                className="text-[10px] font-bold"
                style={{ color: 'var(--color-text-high)' }}
              >
                {post.nickname?.[0]?.toUpperCase() ?? '?'}
              </span>
            )}
          </div>

          <span
            className="text-[12px] font-semibold"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            {post.nickname}
          </span>

          <span
            className="text-[10.5px] font-semibold px-2 py-[1.5px] rounded-full"
            style={{
              color: '#60a5fa',
              background: 'rgba(59,130,246,0.1)',
            }}
          >
            {categoryInfo.label}
          </span>

          <time
            dateTime={post.created_at}
            className="ml-auto text-[11px]"
            style={{ color: 'var(--color-text-tertiary)' }}
          >
            {formatDate(post.created_at)}
          </time>
        </div>

        {/* Title */}
        <h2
          className="line-clamp-2 text-[15px] font-bold leading-[1.4] tracking-[-0.01em] mb-1.5"
          style={{ color: 'var(--color-text-primary)' }}
        >
          {post.title}
        </h2>

        {/* Body */}
        {post.content && (
          <p
            className={`${hasMedia ? 'line-clamp-2 mb-2.5' : 'line-clamp-3 mb-0'} text-[13px] leading-[1.65]`}
            style={{ color: 'var(--color-text-tertiary)' }}
          >
            {post.content}
          </p>
        )}

        {/* Media */}
        {post.video_url && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-lg overflow-hidden mt-0.5 bg-black"
          >
            <video
              src={post.video_url}
              controls
              preload="metadata"
              className="w-full max-h-80 block"
            />
          </div>
        )}

        {!post.video_url && post.image_url && (
          <div className="rounded-lg overflow-hidden max-h-[300px] relative mt-0.5">
            <Image
              src={post.image_url}
              alt={post.title}
              width={800}
              height={300}
              className="w-full max-h-[300px] object-cover block"
            />
          </div>
        )}
      </Link>

      {/* ── Action bar ── */}
      <div className="flex items-center gap-0.5 px-3 pt-1 pb-2">
        <ActionBtn onClick={handleCommentClick}>
          <MessageSquare size={13} strokeWidth={2} />
          <span>{post.comment_count ?? 0} 댓글</span>
        </ActionBtn>

        <ActionBtn onClick={handleShare}>
          <Share2 size={13} strokeWidth={2} />
          <span>공유</span>
        </ActionBtn>

        <div
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className="flex items-center"
        >
          <PostLikeButton
            postId={post.id}
            userId={userId || null}
            variant="card"
          />
        </div>

        <BookmarkButton postId={post.id} userId={userId || null} />
      </div>
    </article>
  );
}

/* ── tiny helper ── */
function ActionBtn({
  children,
  onClick,
  active,
  activeColor,
  style: extraStyle,
  ...rest
}: {
  children: React.ReactNode;
  onClick: (_e: React.MouseEvent<HTMLButtonElement>) => void;
  active?: boolean;
  activeColor?: string;
  style?: React.CSSProperties;
  [key: string]: unknown;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-[5px] px-[9px] py-[5px] bg-transparent border-none rounded-full text-[12px] font-semibold cursor-pointer transition-colors duration-150"
      style={{
        color:
          active && activeColor ? activeColor : 'var(--color-text-tertiary)',
        ...extraStyle,
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.background =
          'var(--color-bg-tint)';
        if (!active)
          (e.currentTarget as HTMLElement).style.color =
            'var(--color-text-secondary)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.background = 'transparent';
        (e.currentTarget as HTMLElement).style.color =
          active && activeColor ? activeColor : 'var(--color-text-tertiary)';
      }}
      {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {children}
    </button>
  );
}
