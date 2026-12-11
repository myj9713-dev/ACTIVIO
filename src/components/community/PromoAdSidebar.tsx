'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePromoPosts } from '@/hooks/useCommunity';
import { buildPostUrl } from '@/lib/slug';

const PAGE_SIZE = 5;
const ITEM_HEIGHT = 76;
const DOTS_HEIGHT = 38;

export default function PromoAdSidebar() {
  const { data: posts = [] } = usePromoPosts();
  const [page, setPage] = useState(0);

  const totalPages = Math.max(1, Math.ceil(posts.length / PAGE_SIZE));
  const currentPosts = posts.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const hasMultiplePages = posts.length > PAGE_SIZE;

  // 항상 5칸 고정 — 빈 슬롯은 placeholder
  const slots = Array.from(
    { length: PAGE_SIZE },
    (_, i) => currentPosts[i] ?? null,
  );

  useEffect(() => {
    if (!hasMultiplePages) return;
    const timer = setInterval(() => {
      setPage((p) => (p + 1) % totalPages);
    }, 4000);
    return () => clearInterval(timer);
  }, [hasMultiplePages, totalPages]);

  return (
    <>
      {/* 헤더 */}
      <div
        className="px-3.5 py-2.5 text-[10px] font-bold tracking-[0.1em] uppercase"
        style={{
          borderBottomWidth: '1px',
          borderBottomStyle: 'solid',
          borderBottomColor: 'var(--color-border-medium)',
          color: 'var(--color-text-tertiary)',
        }}
      >
        홍보
      </div>

      {/* 카드 영역 — 5칸 고정 높이 */}
      <div
        className="flex flex-col"
        style={{ height: `${ITEM_HEIGHT * PAGE_SIZE}px` }}
      >
        {posts.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-2.5">
            <div className="text-[32px] opacity-20">📢</div>
            <p
              className="text-[11px] text-center px-4 leading-[1.6]"
              style={{ color: 'var(--color-text-disabled)' }}
            >
              이 곳에 광고를
              <br />
              게재해보세요
            </p>
          </div>
        ) : (
          slots.map((post, idx) => (
            <div
              key={idx}
              className="shrink-0 overflow-hidden"
              style={{
                height: `${ITEM_HEIGHT}px`,
                borderBottomWidth: idx < PAGE_SIZE - 1 ? '1px' : '0px',
                borderBottomStyle: 'solid',
                borderBottomColor:
                  idx < PAGE_SIZE - 1 ? 'var(--color-bg-tint)' : 'transparent',
              }}
            >
              {post ? (
                <Link
                  href={buildPostUrl(post.title, post.id)}
                  className="flex flex-col justify-center h-full px-3.5 no-underline transition-colors duration-150"
                  style={{ outline: 'none' }}
                  onFocus={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.boxShadow = 'inset 0 0 0 2px #2563eb';
                    el.style.background = 'var(--color-bg-tint)';
                  }}
                  onBlur={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.boxShadow = 'none';
                    el.style.background = 'transparent';
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.background =
                      'var(--color-bg-tint)';
                  }}
                  onMouseLeave={(e) => {
                    if (document.activeElement !== e.currentTarget) {
                      (e.currentTarget as HTMLElement).style.background =
                        'transparent';
                    }
                  }}
                >
                  {post.nickname && (
                    <p
                      className="text-[10px] mb-0.5 truncate"
                      style={{ color: 'var(--color-text-secondary)' }}
                    >
                      {post.nickname}
                    </p>
                  )}
                  <p
                    className="text-[12.5px] font-semibold leading-[1.35] line-clamp-2 mb-0.5"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    {post.title}
                  </p>
                  <p
                    className="text-[10.5px] truncate"
                    style={{ color: 'var(--color-text-secondary)' }}
                  >
                    {post.content.slice(0, 40)}
                  </p>
                </Link>
              ) : (
                // 빈 슬롯 — 높이만 차지
                <div className="h-full" />
              )}
            </div>
          ))
        )}
      </div>

      {/* 도트 인디케이터 — 항상 고정 높이 유지 */}
      <div
        className="flex items-center justify-center gap-[5px]"
        style={{
          height: `${DOTS_HEIGHT}px`,
          borderTopWidth: '1px',
          borderTopStyle: 'solid',
          borderTopColor: 'var(--color-bg-tint)',
        }}
      >
        {hasMultiplePages &&
          Array.from({ length: totalPages }).map((_, i) => {
            const isActive = i === page;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setPage(i)}
                aria-label={`${i + 1}페이지`}
                className="px-[5px] py-2 bg-transparent border-none cursor-pointer flex items-center justify-center rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
              >
                <span
                  className={`block h-1.5 rounded-[3px] transition-all duration-300 ${
                    isActive ? 'w-4' : 'w-1.5'
                  }`}
                  style={{
                    background: isActive
                      ? '#2563eb'
                      : 'var(--color-text-disabled)',
                  }}
                />
              </button>
            );
          })}
      </div>
    </>
  );
}
