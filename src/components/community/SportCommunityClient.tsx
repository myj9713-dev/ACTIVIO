'use client';

import Image from 'next/image';
import {
  type KeyboardEvent,
  useEffect,
  useMemo,
  useState,
  useRef,
  useCallback,
} from 'react';
import Link from 'next/link';
import { Search, Menu, X } from 'lucide-react';
import Postcard from '@/components/community/Postcard';
import PromoAdSidebar from '@/components/community/PromoAdSidebar';
import PromoAdBannerMobile from '@/components/community/PromoAdBannerMobile';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll';
import { useSportPosts } from '@/hooks/useCommunity';
import { useAuth } from '@/hooks/useAuth';
import { SPORTS } from '@/constants/sports';
import type { Post } from '@/types/community';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { useCommunityListState } from '@/hooks/useCommunityListState';

interface SportCommunityClientProps {
  initialPosts: Post[];
  sport: {
    slug: string;
    name: string;
    icon: string;
    iconSize?: string | number;
    hero: string;
    heroPos: string;
    color: string;
  };
}

export default function SportCommunityClient({
  initialPosts,
  sport,
}: SportCommunityClientProps) {
  const {
    searchQuery,
    setSearchQuery,
    submittedSearch,
    commitSearch,
    resetSearch,
    hoveredSlug,
    setHoveredSlug,
    isScrollRestoredRef,
  } = useCommunityListState();
  const isComposingRef = useRef(false);
  const { user, loading } = useAuth();

  const trimmedSubmittedSearch = submittedSearch.trim();
  const hasSearchKeyword = trimmedSubmittedSearch.length > 0;

  const handleSearchSubmit = useCallback(() => {
    if (isComposingRef.current) {
      return;
    }
    commitSearch();
  }, [commitSearch]);

  const handleClearSearch = useCallback(() => {
    isComposingRef.current = false;
    resetSearch();
  }, [resetSearch]);

  const handleSearchKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (
        e.key === 'Enter' &&
        !e.nativeEvent.isComposing &&
        !isComposingRef.current
      ) {
        e.preventDefault();
        handleSearchSubmit();
      }
    },
    [handleSearchSubmit],
  );

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useSportPosts(sport.slug, initialPosts);

  const posts = useMemo(() => {
    const flatPosts = data.pages.flatMap((page) => page);
    const seenIds = new Set<string>();
    return flatPosts.filter((post) => {
      if (seenIds.has(post.id)) return false;
      seenIds.add(post.id);
      return true;
    });
  }, [data]);

  const filteredPosts = useMemo(() => {
    const normalizedQuery = trimmedSubmittedSearch.toLowerCase();
    return posts.filter(
      (post) =>
        !normalizedQuery || post.title.toLowerCase().includes(normalizedQuery),
    );
  }, [posts, trimmedSubmittedSearch]);

  useEffect(() => {
    const lastPostId = sessionStorage.getItem('lastPostId');
    if (isScrollRestoredRef.current || !lastPostId) return;
    if (filteredPosts.length > 0) {
      const timer = setTimeout(() => {
        const el = document.getElementById(lastPostId);
        if (el) {
          el.scrollIntoView({ block: 'center', behavior: 'instant' });
          sessionStorage.removeItem('lastPostId');
          isScrollRestoredRef.current = true;
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [filteredPosts, isScrollRestoredRef]);

  const observerRef = useInfiniteScroll(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  });

  const [drawerOpen, setDrawerOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (drawerOpen && drawerRef.current) {
      const first = drawerRef.current.querySelector<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      first?.focus();
    }
  }, [drawerOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!drawerOpen) return;
      if (e.key === 'Escape') {
        closeDrawer();
        return;
      }
      if (e.key !== 'Tab' || !drawerRef.current) return;
      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener(
      'keydown',
      handleKeyDown as unknown as EventListener,
    );
    return () =>
      document.removeEventListener(
        'keydown',
        handleKeyDown as unknown as EventListener,
      );
  }, [drawerOpen, closeDrawer]);

  return (
    <section
      className="w-full min-h-screen"
      style={{ background: 'var(--color-bg-page)' }}
      aria-label={`${sport.name} 커뮤니티`}
    >
      {/* ── Hero ── */}
      <div className="relative h-[320px] overflow-hidden flex items-end">
        <Image
          fill
          src={sport.hero}
          alt=""
          aria-hidden="true"
          className="object-cover opacity-[0.38] [filter:grayscale(10%)]"
          style={{ objectPosition: sport.heroPos }}
          priority
          sizes="100vw"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, rgba(var(--color-scrim-rgb),0.96) 0%, rgba(var(--color-scrim-rgb),0.45) 60%, rgba(var(--color-scrim-rgb),0.2) 100%)',
          }}
        />
        <div className="relative z-10 px-6 pb-6 md:px-12 md:pb-8">
          <p
            className="text-[10.5px] font-semibold tracking-[0.18em] uppercase mb-2.5"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            {`COMMUNITY · ${sport.slug.toUpperCase()}`}
          </p>

          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center shrink-0"
              style={{
                background: `${sport.color}33`,
                borderWidth: '1.5px',
                borderStyle: 'solid',
                borderColor: `${sport.color}66`,
                fontSize: sport.iconSize ?? '20px',
              }}
            >
              {sport.icon}
            </span>
            <h1 className="font-extrabold text-text-primary text-[38px] md:text-[52px] leading-none tracking-[-0.04em]">
              {sport.name}
            </h1>
          </div>

          <p
            className="text-[13px] mt-2.5"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            {`${sport.name} 수련생들과 훈련, 기술, 대회 소식을 함께 나눠보세요.`}
          </p>
        </div>
      </div>

      {/* ── 3-column layout ── */}
      <div className="max-w-[1200px] mx-auto px-4 py-6 flex gap-5 items-start">
        {/* ── Left sidebar: Promo Ad ── */}
        <aside
          className="hidden lg:flex flex-col shrink-0 w-[220px] sticky top-20 rounded-xl overflow-hidden"
          style={{
            background: 'var(--color-bg-surface)',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: 'var(--color-border-medium)',
          }}
        >
          <PromoAdSidebar />
        </aside>

        {/* ── Center: search/write + posts ── */}
        <section className="flex-1 min-w-0">
          {/* Search + write */}
          <div
            className="flex items-center gap-3 mb-4 sticky top-16 z-10 py-2.5 -mt-2.5"
            style={{ background: 'var(--color-bg-page)' }}
          >
            {/* Mobile sidebar trigger */}
            <button
              ref={triggerRef}
              type="button"
              className="lg:hidden shrink-0 w-10 h-10 flex items-center justify-center rounded-full"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              aria-label="사이드바 열기"
              style={{
                background: 'var(--color-bg-tint)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border-medium)',
              }}
            >
              <Menu size={16} aria-hidden="true" />
            </button>

            <div
              className="flex items-center gap-2 flex-1 h-10 rounded-full pl-4 pr-2"
              style={{
                background: 'var(--color-bg-tint)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border-medium)',
              }}
            >
              <input
                type="search"
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onCompositionStart={() => {
                  isComposingRef.current = true;
                }}
                onCompositionEnd={(e) => {
                  isComposingRef.current = false;
                  setSearchQuery(e.currentTarget.value);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={`${sport.name} 게시글 검색...`}
                aria-label="게시글 검색"
                className="flex-1 bg-transparent border-none outline-none text-text-primary min-w-0 text-[13.5px] [&::-webkit-search-cancel-button]:hidden"
              />

              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="검색어 지우기"
                  className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-sm font-medium transition-colors duration-150 hover:bg-black/10"
                  style={{ color: 'var(--color-text-tertiary)' }}
                >
                  ×
                </button>
              )}

              <button
                type="button"
                onClick={handleSearchSubmit}
                aria-label="게시글 검색 실행"
                className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:bg-black/10"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                <Search size={14} className="opacity-70" aria-hidden="true" />
              </button>
            </div>

            {!loading && user && (
              <Link
                href={`/community/sport/${sport.slug}/write`}
                className="shrink-0 h-10 flex items-center rounded-full text-white text-[13px] font-semibold whitespace-nowrap px-5 transition-opacity duration-150"
                style={{ background: sport.color }}
                onMouseEnter={(e) =>
                  ((e.currentTarget as HTMLElement).style.opacity = '0.85')
                }
                onMouseLeave={(e) =>
                  ((e.currentTarget as HTMLElement).style.opacity = '1')
                }
              >
                글쓰기
              </Link>
            )}
          </div>

          {/* Mobile promo banner (lg 이상에서는 좌측 사이드바에만 있으므로 숨김) */}
          <PromoAdBannerMobile />

          {/* Posts */}
          {isLoading ? (
            <div className="flex justify-center py-20">
              <LoadingSpinner />
            </div>
          ) : filteredPosts.length > 0 ? (
            <div
              role="list"
              aria-label={`${sport.name} 게시글 목록`}
              className="flex flex-col gap-[1px] rounded-xl overflow-hidden"
              style={{ background: 'var(--color-bg-tint)' }}
            >
              {filteredPosts.map((post) => (
                <div
                  key={post.id}
                  id={post.id}
                  role="listitem"
                  onClick={() => sessionStorage.setItem('lastPostId', post.id)}
                >
                  <Postcard
                    post={{
                      ...post,
                      nickname: post.nickname ?? '알 수 없음',
                      avatar_url: post.avatar_url ?? '',
                      image_url: post.image_url ?? null,
                      video_url: post.video_url ?? null,
                    }}
                    userId={user?.id ?? ''}
                  />
                </div>
              ))}
            </div>
          ) : hasSearchKeyword ? (
            <div
              className="flex flex-col items-center justify-center py-28 rounded-xl text-[15px]"
              aria-live="polite"
              aria-atomic="true"
              style={{
                background: 'var(--color-bg-surface)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border-medium)',
                color: 'var(--color-text-secondary)',
              }}
            >
              조건에 맞는 게시글이 없습니다.
            </div>
          ) : (
            <div
              className="flex flex-col items-center justify-center py-32"
              aria-live="polite"
              style={{ color: 'var(--color-text-disabled)' }}
            >
              <p className="text-[32px] mb-3">{sport.icon}</p>
              <p className="text-[15px]">
                {sport.name} 커뮤니티의 첫 글을 작성해보세요
              </p>
            </div>
          )}

          {hasNextPage && (
            <div
              ref={observerRef}
              className="h-16 flex items-center justify-center"
            >
              <div
                role="status"
                aria-live="polite"
                aria-label={isFetchingNextPage ? '더 불러오는 중' : ''}
              >
                {isFetchingNextPage && (
                  <div
                    className="w-6 h-6 border-2 rounded-full animate-spin"
                    style={{
                      borderColor: sport.color,
                      borderTopColor: 'transparent',
                    }}
                    aria-hidden="true"
                  />
                )}
              </div>
            </div>
          )}
        </section>

        {/* ── Right sidebar: other sports ── */}
        <aside
          className="hidden lg:flex flex-col shrink-0 w-[260px] sticky top-20 rounded-xl overflow-hidden"
          style={{
            background: 'var(--color-bg-surface)',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: 'var(--color-border-medium)',
          }}
        >
          <div
            className="px-4 py-3 text-[11px] font-bold tracking-[0.08em] uppercase"
            style={{
              borderBottomWidth: '1px',
              borderBottomStyle: 'solid',
              borderBottomColor: 'var(--color-border)',
              color: 'var(--color-text-tertiary)',
            }}
          >
            스포츠 커뮤니티
          </div>

          <div className="py-1.5">
            {/* 공지 링크 */}
            <Link
              href="/community"
              className="flex items-center gap-3 px-4 py-2.5 no-underline transition-colors duration-150"
              style={{
                background:
                  hoveredSlug === '__community'
                    ? 'var(--color-bg-tint)'
                    : 'transparent',
                borderLeftWidth: '3px',
                borderLeftStyle: 'solid',
                borderLeftColor:
                  hoveredSlug === '__community' ? '#2563eb' : 'transparent',
              }}
              onMouseEnter={() => setHoveredSlug('__community')}
              onMouseLeave={() => setHoveredSlug(null)}
            >
              <div
                className="w-[34px] h-[34px] rounded-full flex items-center justify-center text-[17px] shrink-0"
                style={{
                  background: 'rgba(37,99,235,0.15)',
                  borderWidth: '1.5px',
                  borderStyle: 'solid',
                  borderColor: 'rgba(37,99,235,0.3)',
                }}
              >
                📢
              </div>
              <span
                className="text-[13px] font-semibold"
                style={{ color: 'var(--color-text-high)' }}
              >
                공지
              </span>
            </Link>

            {SPORTS.map(({ slug, name, icon, iconSize, color }) => {
              const isActive = slug === sport.slug;
              if (isActive) {
                return (
                  <div
                    key={slug}
                    className="flex items-center gap-3 px-4 py-2.5"
                    style={{
                      background: 'var(--color-btn-basic)',
                      borderLeftWidth: '3px',
                      borderLeftStyle: 'solid',
                      borderLeftColor: color,
                    }}
                  >
                    <div
                      className="w-[34px] h-[34px] rounded-full flex items-center justify-center shrink-0"
                      style={{
                        background: color + '33',
                        borderWidth: '1.5px',
                        borderStyle: 'solid',
                        borderColor: `${color}88`,
                        fontSize: iconSize,
                      }}
                    >
                      {icon}
                    </div>
                    <span
                      className="text-[13px] font-bold"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      {name}
                    </span>
                    <div
                      className="w-[7px] h-[7px] rounded-full ml-auto shrink-0"
                      style={{ background: color }}
                    />
                  </div>
                );
              }
              return (
                <Link
                  key={slug}
                  href={`/community/sport/${slug}`}
                  className="flex items-center gap-3 px-4 py-2.5 no-underline transition-colors duration-150"
                  style={{
                    background:
                      hoveredSlug === slug
                        ? 'var(--color-bg-tint)'
                        : 'transparent',
                    borderLeftWidth: '3px',
                    borderLeftStyle: 'solid',
                    borderLeftColor:
                      hoveredSlug === slug ? color : 'transparent',
                  }}
                  onMouseEnter={() => setHoveredSlug(slug)}
                  onMouseLeave={() => setHoveredSlug(null)}
                >
                  <div
                    className="w-[34px] h-[34px] rounded-full flex items-center justify-center text-[17px] shrink-0"
                    style={{
                      background: color + '33',
                      borderWidth: '1.5px',
                      borderStyle: 'solid',
                      borderColor: `${color}66`,
                    }}
                  >
                    {icon}
                  </div>
                  <span
                    className="text-[13px] font-semibold"
                    style={{ color: 'var(--color-text-high)' }}
                  >
                    {name}
                  </span>
                </Link>
              );
            })}
          </div>
        </aside>
      </div>

      <div className="pb-16" />

      {/* ── Mobile drawer (lg 미만에서만 렌더) ── */}
      {drawerOpen && (
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="커뮤니티 메뉴"
          className="lg:hidden fixed inset-0 z-50 flex"
        >
          {/* Panel */}
          <div
            className="w-[300px] h-full overflow-y-auto flex flex-col shrink-0"
            style={{
              background: 'var(--color-bg-surface)',
              borderRightWidth: '1px',
              borderRightStyle: 'solid',
              borderRightColor: 'var(--color-border-medium)',
            }}
          >
            {/* Header */}
            <div
              className="px-4 py-3.5 flex items-center justify-between sticky top-0 z-[1]"
              style={{
                borderBottomWidth: '1px',
                borderBottomStyle: 'solid',
                borderBottomColor: 'var(--color-border-medium)',
                background: 'var(--color-bg-surface)',
              }}
            >
              <span
                className="text-[13.5px] font-bold"
                style={{ color: 'var(--color-text-primary)' }}
              >
                커뮤니티 메뉴
              </span>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="메뉴 닫기"
                className="p-1.5 bg-transparent border-none cursor-pointer flex items-center"
                style={{ color: 'var(--color-text-tertiary)' }}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {/* Sports nav */}
            <div>
              <div
                className="px-4 py-3 text-[11px] font-bold tracking-[0.08em] uppercase"
                style={{
                  borderBottomWidth: '1px',
                  borderBottomStyle: 'solid',
                  borderBottomColor: 'var(--color-border)',
                  color: 'var(--color-text-secondary)',
                }}
              >
                스포츠 커뮤니티
              </div>
              <div className="py-1.5">
                {/* 공지 링크 */}
                <Link
                  href="/community"
                  onClick={closeDrawer}
                  className="flex items-center gap-3 px-4 py-2.5 no-underline transition-colors duration-150"
                  style={{
                    borderLeftWidth: '3px',
                    borderLeftStyle: 'solid',
                    borderLeftColor: 'transparent',
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.background = 'var(--color-bg-tint)';
                    el.style.borderLeftColor = '#2563eb';
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.background = 'transparent';
                    el.style.borderLeftColor = 'transparent';
                  }}
                >
                  <div
                    className="w-[34px] h-[34px] rounded-full flex items-center justify-center text-[17px] shrink-0"
                    style={{
                      background: 'rgba(37,99,235,0.15)',
                      borderWidth: '1.5px',
                      borderStyle: 'solid',
                      borderColor: 'rgba(37,99,235,0.3)',
                    }}
                  >
                    📢
                  </div>
                  <span
                    className="text-[13px] font-semibold"
                    style={{ color: 'var(--color-text-high)' }}
                  >
                    공지
                  </span>
                </Link>
                {SPORTS.map(({ slug, name, icon, iconSize, color }) => {
                  const isActive = slug === sport.slug;
                  if (isActive) {
                    return (
                      <div
                        key={slug}
                        className="flex items-center gap-3 px-4 py-2.5"
                        style={{
                          background: 'var(--color-btn-basic)',
                          borderLeftWidth: '3px',
                          borderLeftStyle: 'solid',
                          borderLeftColor: color,
                        }}
                      >
                        <div
                          className="w-[34px] h-[34px] rounded-full flex items-center justify-center shrink-0"
                          style={{
                            background: color + '33',
                            borderWidth: '1.5px',
                            borderStyle: 'solid',
                            borderColor: `${color}88`,
                            fontSize: iconSize,
                          }}
                        >
                          {icon}
                        </div>
                        <span
                          className="text-[13px] font-bold"
                          style={{ color: 'var(--color-text-primary)' }}
                        >
                          {name}
                        </span>
                        <div
                          className="w-[7px] h-[7px] rounded-full ml-auto shrink-0"
                          style={{ background: color }}
                        />
                      </div>
                    );
                  }
                  return (
                    <Link
                      key={slug}
                      href={`/community/sport/${slug}`}
                      onClick={closeDrawer}
                      className="flex items-center gap-3 px-4 py-2.5 no-underline transition-colors duration-150"
                      style={{
                        borderLeftWidth: '3px',
                        borderLeftStyle: 'solid',
                        borderLeftColor: 'transparent',
                      }}
                      onMouseEnter={(e) => {
                        const el = e.currentTarget as HTMLElement;
                        el.style.background = 'var(--color-bg-tint)';
                        el.style.borderLeftColor = color;
                      }}
                      onMouseLeave={(e) => {
                        const el = e.currentTarget as HTMLElement;
                        el.style.background = 'transparent';
                        el.style.borderLeftColor = 'transparent';
                      }}
                    >
                      <div
                        className="w-[34px] h-[34px] rounded-full flex items-center justify-center text-[17px] shrink-0"
                        style={{
                          background: color + '33',
                          borderWidth: '1.5px',
                          borderStyle: 'solid',
                          borderColor: `${color}66`,
                        }}
                      >
                        {icon}
                      </div>
                      <span
                        className="text-[13px] font-semibold"
                        style={{ color: 'var(--color-text-high)' }}
                      >
                        {name}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Backdrop */}
          <div
            className="flex-1"
            style={{ background: 'rgba(0,0,0,0.5)' }}
            onClick={closeDrawer}
            aria-hidden="true"
          />
        </div>
      )}
    </section>
  );
}
