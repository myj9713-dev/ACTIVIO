'use client';

import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Image from 'next/image';
import { Menu, Search, X } from 'lucide-react';
import PromoAdSidebar from '@/components/community/PromoAdSidebar';
import PromoAdBannerMobile from '@/components/community/PromoAdBannerMobile';
import { SPORTS } from '@/constants/sports';
import {
  SPORTS_NEWS_CATEGORIES,
  type CategorizedNewsItem,
  type SportNewsCategory,
} from '@/types/news';
import { formatDate } from '@/utils/formatDate';
import { usePathname } from 'next/navigation';

type FilterCategory = '전체' | SportNewsCategory;

const CATEGORY_TO_SPORT_SLUG: Record<SportNewsCategory, string> = {
  유도: 'judo',
  주짓수: 'bjj',
  레슬링: 'wrestling',
  복싱: 'boxing',
  태권도: 'taekwondo',
  MMA: 'mma',
};

interface NewsFeedListProps {
  items: CategorizedNewsItem[];
  isError?: boolean;
}

export function NewsFeedList({ items, isError = false }: NewsFeedListProps) {
  const pathname = usePathname();
  const [selectedCategory, setSelectedCategory] =
    useState<FilterCategory>('전체');
  const [searchInput, setSearchInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const isComposingRef = useRef(false);
  const [hoveredCategory, setHoveredCategory] =
    useState<SportNewsCategory | null>(null);

  useEffect(() => {
    setSearchInput('');
    setSubmittedQuery('');
  }, [pathname]);

  const handleSearchSubmit = useCallback(() => {
    if (isComposingRef.current) {
      return;
    }
    setSubmittedQuery(searchInput.trim());
  }, [searchInput]);

  const handleClearSearch = useCallback(() => {
    isComposingRef.current = false;
    setSearchInput('');
    setSubmittedQuery('');
  }, []);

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

  const [drawerOpen, setDrawerOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    triggerRef.current?.focus();
  }, []);

  const handleSelectCategory = useCallback((category: FilterCategory) => {
    setSelectedCategory(category);
    setDrawerOpen(false);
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

  const sportsWithCategory = useMemo(() => {
    return SPORTS_NEWS_CATEGORIES.map((category) => {
      const slug = CATEGORY_TO_SPORT_SLUG[category];
      const sportMeta = SPORTS.find((s) => s.slug === slug);
      return {
        category,
        icon: sportMeta?.icon ?? '🥋',
        iconSize: sportMeta?.iconSize ?? '16px',
        color: sportMeta?.color ?? '#2563eb',
      };
    });
  }, []);

  const filteredItems = useMemo(() => {
    const normalizedQuery = submittedQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchCategory =
        selectedCategory === '전체' || item.category === selectedCategory;
      const matchSearch =
        !normalizedQuery ||
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.source.toLowerCase().includes(normalizedQuery);
      return matchCategory && matchSearch;
    });
  }, [items, selectedCategory, submittedQuery]);

  return (
    <section
      className="w-full min-h-screen"
      style={{ background: 'var(--color-bg-page)' }}
      aria-label="격투 종목 뉴스 목록"
    >
      {/* ── Hero (커뮤니티·대회일정과 동일한 풀 블리드 높이/배경) ── */}
      <div className="relative h-[320px] overflow-hidden flex items-end">
        <Image
          fill
          src="/images/bjj-2.webp"
          alt=""
          aria-hidden="true"
          className="object-cover opacity-[0.38] [filter:grayscale(10%)]"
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
        <div
          className="hidden sm:block absolute -bottom-2.5 -right-2 text-[100px] font-extrabold leading-none tracking-[-0.03em] select-none pointer-events-none"
          style={{ color: 'rgba(255,255,255,0.055)' }}
          aria-hidden="true"
        >
          NEWS
        </div>

        <div className="relative z-10 px-6 pb-6 md:px-12 md:pb-8">
          <p
            className="text-[10.5px] font-semibold tracking-[0.18em] uppercase mb-2.5"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            NEWS FEED
          </p>
          <h1 className="font-extrabold text-text-primary text-[38px] md:text-[52px] leading-none tracking-[-0.04em]">
            뉴스
          </h1>
          <p
            className="text-[13px] mt-2.5"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            유도, 주짓수, 레슬링, 복싱, 태권도, MMA 소식을 원문 링크로
            확인하세요.
          </p>
        </div>
      </div>

      {/* ── 3-column layout (좌측 홍보 · 중앙 검색+피드 · 우측 종목 필터) ── */}
      <div className="max-w-[1200px] mx-auto px-4 py-6 flex gap-5 items-start">
        {/* Left sidebar: Promo Ad */}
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

        {/* Center: Search + News list */}
        <section className="flex-1 min-w-0">
          <div
            className="flex items-center gap-3 mb-4 sticky top-16 z-10 py-2.5 -mt-2.5"
            style={{ background: 'var(--color-bg-page)' }}
          >
            {/* Mobile sidebar trigger */}
            <button
              ref={triggerRef}
              type="button"
              className="lg:hidden shrink-0 w-10 h-10 flex items-center justify-center rounded-full cursor-pointer"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              aria-label="종목 필터 메뉴 열기"
              style={{
                background: 'var(--color-bg-tint)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border-medium)',
                color: 'var(--color-text-primary)',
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
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onCompositionStart={() => {
                  isComposingRef.current = true;
                }}
                onCompositionEnd={(e) => {
                  isComposingRef.current = false;
                  setSearchInput(e.currentTarget.value);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="뉴스 제목 또는 언론사 검색..."
                aria-label="뉴스 제목 또는 언론사 검색"
                className="flex-1 bg-transparent border-none outline-none text-text-primary min-w-0 text-[13.5px] [&::-webkit-search-cancel-button]:hidden"
              />

              {searchInput.length > 0 && (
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
                aria-label="뉴스 검색 실행"
                className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:bg-black/10"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                <Search size={14} className="opacity-70" aria-hidden="true" />
              </button>
            </div>
          </div>

          <PromoAdBannerMobile />

          {isError ? (
            <div
              className="flex flex-col items-center justify-center py-24 px-4 text-center rounded-xl text-[14px]"
              aria-live="polite"
              style={{
                background: 'var(--color-bg-surface)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border-medium)',
                color: 'var(--color-text-secondary)',
              }}
            >
              뉴스 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
            </div>
          ) : filteredItems.length > 0 ? (
            <ul className="list-none p-0 m-0 flex flex-col gap-2.5">
              {filteredItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-xl px-5 py-4 no-underline transition-colors duration-150"
                    style={{
                      background: 'var(--color-bg-surface)',
                      borderWidth: '1px',
                      borderStyle: 'solid',
                      borderColor: 'var(--color-border-medium)',
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.background =
                        'var(--color-bg-tint)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.background =
                        'var(--color-bg-surface)';
                    }}
                  >
                    <div
                      className="flex items-center justify-between gap-2 mb-2 text-[11.5px]"
                      style={{ color: 'var(--color-text-hint)' }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0"
                          style={{
                            color: '#60a5fa',
                            background: 'rgba(37,99,235,0.16)',
                            borderWidth: '1px',
                            borderStyle: 'solid',
                            borderColor: 'rgba(37,99,235,0.3)',
                          }}
                        >
                          {item.category}
                        </span>
                        <span
                          className="truncate font-medium"
                          style={{ color: 'var(--color-text-tertiary)' }}
                        >
                          {item.source}
                        </span>
                      </div>
                      <time dateTime={item.publishedAt} className="shrink-0">
                        {formatDate(item.publishedAt)}
                      </time>
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <h2
                        className="text-[15px] font-bold leading-[1.45]"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        {item.title}
                      </h2>
                      <span
                        aria-hidden="true"
                        className="text-[13px] shrink-0 mt-0.5"
                        style={{ color: 'var(--color-text-disabled)' }}
                      >
                        ↗
                      </span>
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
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
              조건에 맞는 뉴스가 없습니다.
            </div>
          )}
        </section>

        {/* Right sidebar: 커뮤니티 우측 필터 스타일 ('공지' -> '전체') */}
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
              color: 'var(--color-text-secondary)',
            }}
          >
            종목 필터
          </div>

          <div className="py-1.5">
            <button
              type="button"
              onClick={() => handleSelectCategory('전체')}
              className="w-full flex items-center gap-3 px-4 py-2.5 cursor-pointer text-left border-none transition-colors duration-150"
              style={{
                background:
                  selectedCategory === '전체'
                    ? 'var(--color-btn-basic)'
                    : 'transparent',
                borderLeftWidth: '3px',
                borderLeftStyle: 'solid',
                borderLeftColor:
                  selectedCategory === '전체' ? '#2563eb' : 'transparent',
              }}
            >
              <div
                className="w-[34px] h-[34px] rounded-full flex items-center justify-center text-[16px] shrink-0"
                style={{
                  background: 'rgba(37,99,235,0.15)',
                  borderWidth: '1.5px',
                  borderStyle: 'solid',
                  borderColor: 'rgba(37,99,235,0.4)',
                }}
              >
                📰
              </div>
              <span
                className="text-[13px] font-bold"
                style={{ color: 'var(--color-text-primary)' }}
              >
                전체
              </span>
              {selectedCategory === '전체' && (
                <div
                  className="w-[7px] h-[7px] rounded-full ml-auto shrink-0"
                  style={{ background: '#2563eb' }}
                />
              )}
            </button>

            {sportsWithCategory.map(({ category, icon, iconSize, color }) => {
              const isSelected = selectedCategory === category;
              const isHovered = hoveredCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() =>
                    handleSelectCategory(isSelected ? '전체' : category)
                  }
                  onMouseEnter={() => setHoveredCategory(category)}
                  onMouseLeave={() => setHoveredCategory(null)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 cursor-pointer text-left border-none transition-colors duration-150"
                  style={{
                    background: isSelected
                      ? 'var(--color-btn-basic)'
                      : isHovered
                        ? 'var(--color-bg-tint)'
                        : 'transparent',
                    borderLeftWidth: '3px',
                    borderLeftStyle: 'solid',
                    borderLeftColor: isSelected
                      ? '#2563eb'
                      : isHovered
                        ? color
                        : 'transparent',
                  }}
                >
                  <div
                    className="w-[34px] h-[34px] rounded-full flex items-center justify-center shrink-0"
                    style={{
                      background: color + '33',
                      borderWidth: '1.5px',
                      borderStyle: 'solid',
                      borderColor: `${color}66`,
                      fontSize: iconSize,
                    }}
                  >
                    {icon}
                  </div>
                  <span
                    className="text-[13px]"
                    style={{
                      fontWeight: isSelected ? 700 : 600,
                      color: 'var(--color-text-high)',
                    }}
                  >
                    {category}
                  </span>
                  {isSelected && (
                    <div
                      className="w-[7px] h-[7px] rounded-full ml-auto shrink-0"
                      style={{ background: '#2563eb' }}
                    />
                  )}
                </button>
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
          aria-label="종목 필터 메뉴"
          className="lg:hidden fixed inset-0 z-50 flex"
        >
          <div
            className="w-[300px] h-full overflow-y-auto flex flex-col shrink-0"
            style={{
              background: 'var(--color-bg-surface)',
              borderRightWidth: '1px',
              borderRightStyle: 'solid',
              borderRightColor: 'var(--color-border-medium)',
            }}
          >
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
                뉴스 메뉴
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
                종목 필터
              </div>

              <div className="py-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectCategory('전체')}
                  className="w-full flex items-center gap-3 px-4 py-2.5 cursor-pointer text-left border-none"
                  style={{
                    background:
                      selectedCategory === '전체'
                        ? 'var(--color-btn-basic)'
                        : 'transparent',
                    borderLeftWidth: '3px',
                    borderLeftStyle: 'solid',
                    borderLeftColor:
                      selectedCategory === '전체' ? '#2563eb' : 'transparent',
                  }}
                >
                  <div
                    className="w-[34px] h-[34px] rounded-full flex items-center justify-center text-[16px] shrink-0"
                    style={{
                      background: 'rgba(37,99,235,0.15)',
                      borderWidth: '1.5px',
                      borderStyle: 'solid',
                      borderColor: 'rgba(37,99,235,0.4)',
                    }}
                  >
                    📰
                  </div>
                  <span
                    className="text-[13px] font-bold"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    전체
                  </span>
                  {selectedCategory === '전체' && (
                    <div
                      className="w-[7px] h-[7px] rounded-full ml-auto shrink-0"
                      style={{ background: '#2563eb' }}
                    />
                  )}
                </button>

                {sportsWithCategory.map(
                  ({ category, icon, iconSize, color }) => {
                    const isSelected = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() =>
                          handleSelectCategory(isSelected ? '전체' : category)
                        }
                        className="w-full flex items-center gap-3 px-4 py-2.5 cursor-pointer text-left border-none transition-colors duration-150"
                        style={{
                          background: isSelected
                            ? 'var(--color-btn-basic)'
                            : 'transparent',
                          borderLeftWidth: '3px',
                          borderLeftStyle: 'solid',
                          borderLeftColor: isSelected
                            ? '#2563eb'
                            : 'transparent',
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) {
                            const el = e.currentTarget as HTMLElement;
                            el.style.background = 'var(--color-bg-tint)';
                            el.style.borderLeftColor = color;
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) {
                            const el = e.currentTarget as HTMLElement;
                            el.style.background = 'transparent';
                            el.style.borderLeftColor = 'transparent';
                          }
                        }}
                      >
                        <div
                          className="w-[34px] h-[34px] rounded-full flex items-center justify-center shrink-0"
                          style={{
                            background: color + '33',
                            borderWidth: '1.5px',
                            borderStyle: 'solid',
                            borderColor: `${color}66`,
                            fontSize: iconSize,
                          }}
                        >
                          {icon}
                        </div>
                        <span
                          className="text-[13px]"
                          style={{
                            fontWeight: isSelected ? 700 : 600,
                            color: 'var(--color-text-high)',
                          }}
                        >
                          {category}
                        </span>
                        {isSelected && (
                          <div
                            className="w-[7px] h-[7px] rounded-full ml-auto shrink-0"
                            style={{ background: '#2563eb' }}
                          />
                        )}
                      </button>
                    );
                  },
                )}
              </div>
            </div>
          </div>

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
