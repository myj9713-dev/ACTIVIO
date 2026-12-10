'use client';

import Link from 'next/link';
import { useState, useRef, useCallback, useEffect } from 'react';
import { usePromoPosts } from '@/hooks/useCommunity';
import { buildPostUrl } from '@/lib/slug';

interface PromoPostItem {
  id: string;
  title: string;
  content: string;
  nickname?: string;
}

export default function PromoAdBannerMobile() {
  const { data: rawPosts = [] } = usePromoPosts();
  const posts = rawPosts as PromoPostItem[];

  const [activeGroup, setActiveGroup] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  const totalGroups = Math.ceil(posts.length / 2);
  const groups: PromoPostItem[][] = Array.from(
    { length: totalGroups },
    (_, i) => posts.slice(i * 2, (i + 1) * 2),
  );

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleScroll = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (!scrollRef.current) return;
      const { scrollLeft, clientWidth } = scrollRef.current;
      if (clientWidth === 0) return;
      setActiveGroup(Math.round(scrollLeft / clientWidth));
    });
  }, []);

  const scrollToGroup = useCallback((i: number) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({
      left: i * scrollRef.current.clientWidth,
      behavior: 'smooth',
    });
  }, []);

  if (posts.length === 0) return null;

  return (
    <div className="lg:hidden mb-4">
      {/* 스크롤 컨테이너: 각 그룹이 뷰포트 전체 너비를 차지해 2개씩 페이지 전환 */}
      <div
        ref={scrollRef}
        role="region"
        aria-label="홍보 게시글 슬라이더"
        className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] pb-1"
        onScroll={handleScroll}
      >
        {groups.map((group: PromoPostItem[], groupIdx: number) => (
          <div key={groupIdx} className="flex-[0_0_100%] snap-start flex gap-3">
            {group.map((post: PromoPostItem) => (
              <Link
                key={post.id}
                href={buildPostUrl(post.title, post.id)}
                className="flex-1 min-w-0 flex flex-col gap-[3px] rounded-[10px] px-3.5 py-3 no-underline transition-opacity duration-150 hover:opacity-85"
                style={{
                  background: 'var(--color-bg-surface)',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'var(--color-border-medium)',
                }}
              >
                <p
                  className="text-[9px] font-bold tracking-[0.1em] uppercase mb-0.5"
                  style={{ color: 'var(--color-text-disabled)' }}
                >
                  홍보
                </p>
                {post.nickname && (
                  <p
                    className="text-[10px] truncate"
                    style={{ color: 'var(--color-text-hint)' }}
                  >
                    {post.nickname}
                  </p>
                )}
                <p
                  className="text-[12.5px] font-semibold leading-[1.35] line-clamp-2"
                  style={{ color: 'var(--color-text-high)' }}
                >
                  {post.title}
                </p>
                <p
                  className="text-[10.5px] mt-0.5 truncate"
                  style={{ color: 'var(--color-text-disabled)' }}
                >
                  {post.content.slice(0, 35)}
                </p>
              </Link>
            ))}
            {/* 마지막 그룹 홀수인 경우 빈 슬롯으로 레이아웃 유지 */}
            {group.length < 2 && <div className="flex-1 min-w-0" />}
          </div>
        ))}
      </div>

      {/* 점 인디케이터 */}
      {totalGroups > 1 && (
        <div className="flex items-center justify-center gap-[5px] mt-2">
          {groups.map((_, i) => {
            const isCurrent = i === activeGroup;
            return (
              <button
                key={i}
                type="button"
                onClick={() => scrollToGroup(i)}
                aria-label={`${i + 1}번째 그룹으로 이동`}
                aria-current={isCurrent ? 'true' : undefined}
                className="px-1 py-1.5 bg-transparent border-none cursor-pointer flex items-center justify-center"
              >
                <span
                  className={`block h-1.5 rounded-[3px] transition-all duration-300 ${
                    isCurrent ? 'w-4' : 'w-1.5'
                  }`}
                  style={{
                    background: isCurrent
                      ? '#2563eb'
                      : 'var(--color-text-disabled)',
                  }}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
