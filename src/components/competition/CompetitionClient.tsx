'use client';

import Image from 'next/image';
import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import CompetitionCard from '@/components/competition/CompetitionCard';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { useCompetition } from '@/hooks/useCompetition';
import { useAuth } from '@/hooks/useAuth';
import { getStatus } from '@/utils/formatDate';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll';

interface Competition {
  id: string;
  name: string;
  location: string;
  event_data: string;
  apply_deadline: string;
  description: string;
  image_url: string;
  participants: number;
  apply_url: string;
  comment_count?: number;
}

interface CompetitionClientProps {
  initialCompetitions: Competition[];
}

const TABS = ['전체', '모집중', '마감임박', '모집완료'] as const;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const MONTH_KR = [
  '1월',
  '2월',
  '3월',
  '4월',
  '5월',
  '6월',
  '7월',
  '8월',
  '9월',
  '10월',
  '11월',
  '12월',
];

interface MiniCalendarProps {
  eventDates: Set<string>;
  selectedDate: string | null;
  // eslint-disable-next-line no-unused-vars
  onDateSelect: (date: string | null) => void;
}

function MiniCalendar({
  eventDates,
  selectedDate,
  onDateSelect,
}: MiniCalendarProps) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const isToday = (d: number) => {
    const s = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return s === todayStr;
  };
  const hasEvent = (d: number) => {
    const s = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return eventDates.has(s);
  };
  const isSelected = (d: number) => {
    const s = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return s === selectedDate;
  };
  const handleDayClick = (d: number) => {
    const s = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    onDateSelect(s === selectedDate ? null : s);
  };

  return (
    /* outer shell */
    <div
      className="rounded-[20px] p-[18px]"
      style={{
        background: 'var(--color-bg-surface)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
      }}
    >
      {/* inner core */}
      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-3.5">
          <span
            className="text-[13px] font-bold tracking-[-0.01em]"
            style={{
              color: 'var(--color-text-primary)',
            }}
          >
            {viewYear} {MONTH_KR[viewMonth]}
          </span>
          <div className="flex gap-1">
            {[
              {
                icon: ChevronLeft,
                action: () => {
                  if (viewMonth === 0) {
                    setViewMonth(11);
                    setViewYear((y) => y - 1);
                  } else setViewMonth((m) => m - 1);
                },
              },
              {
                icon: ChevronRight,
                action: () => {
                  if (viewMonth === 11) {
                    setViewMonth(0);
                    setViewYear((y) => y + 1);
                  } else setViewMonth((m) => m + 1);
                },
              },
            ].map(({ icon: Icon, action }, i) => (
              <button
                key={i}
                type="button"
                onClick={action}
                className="w-6 h-6 rounded-[7px] flex items-center justify-center cursor-pointer transition-all duration-200"
                style={{
                  background: 'var(--color-bg-tint)',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-hint)',
                }}
              >
                <Icon size={12} />
              </button>
            ))}
          </div>
        </div>

        {/* Weekday labels */}
        <div className="grid grid-cols-7 gap-0.5 mb-1">
          {WEEKDAYS.map((w) => (
            <div
              key={w}
              className="text-[9px] font-semibold text-center py-[3px]"
              style={{
                color: 'var(--color-text-tertiary)',
              }}
            >
              {w}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7 gap-0.5">
          {cells.map((day, i) => {
            if (!day) return <div key={i} />;
            const today_ = isToday(day);
            const event = hasEvent(day);
            const sel = isSelected(day);
            const highlighted = today_ || sel;
            return (
              <button
                key={i}
                type="button"
                onClick={() => handleDayClick(day)}
                className={`text-[10.5px] text-center flex items-center justify-center relative cursor-pointer border-none transition-[background] duration-150 ${
                  highlighted
                    ? 'w-6 h-6 rounded-full mx-auto my-[1px] p-0 font-bold'
                    : 'rounded-[7px] py-[5px] px-0.5'
                }`}
                style={{
                  color: sel
                    ? '#fff'
                    : today_
                      ? 'var(--color-text-primary)'
                      : 'var(--color-text-secondary)',
                  background: sel
                    ? '#2563eb'
                    : today_
                      ? 'var(--color-border-medium)'
                      : 'transparent',
                  boxShadow: sel ? '0 2px 8px rgba(37,99,235,0.35)' : 'none',
                }}
              >
                {day}
                {event && !highlighted && (
                  <span
                    className="absolute bottom-[1px] left-1/2 -translate-x-1/2 w-[3px] h-[3px] rounded-full"
                    style={{
                      background: '#3b82f6',
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function CompetitionClient({
  initialCompetitions,
}: CompetitionClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') ?? '전체';

  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const isComposingRef = useRef(false);

  useEffect(() => {
    setSearchQuery('');
    setSubmittedSearch('');
  }, [pathname]);

  const handleSearchSubmit = useCallback(() => {
    if (isComposingRef.current) {
      return;
    }
    setSubmittedSearch(searchQuery.trim());
  }, [searchQuery]);

  const handleClearSearch = useCallback(() => {
    isComposingRef.current = false;
    setSearchQuery('');
    setSubmittedSearch('');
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

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const trimmedSubmittedSearch = submittedSearch.trim();
  const hasSearchKeyword = trimmedSubmittedSearch.length > 0;

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useCompetition(initialCompetitions);

  const competitions = useMemo(
    () => data?.pages.flatMap((page) => page) ?? initialCompetitions,
    [data, initialCompetitions],
  );

  const handleTabChange = (tab: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', tab);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  const filteredCompetitions = useMemo(() => {
    const normalizedQuery = trimmedSubmittedSearch.toLowerCase();
    return competitions
      .filter((c) => {
        const matchTab =
          activeTab === '전체' || getStatus(c.apply_deadline) === activeTab;
        const matchSearch =
          !normalizedQuery ||
          c.name.toLowerCase().includes(normalizedQuery) ||
          c.location.toLowerCase().includes(normalizedQuery);
        return matchTab && matchSearch;
      })
      .sort((a, b) => {
        const sA = getStatus(a.apply_deadline);
        const sB = getStatus(b.apply_deadline);
        if (sA === '모집완료' && sB !== '모집완료') return 1;
        if (sA !== '모집완료' && sB === '모집완료') return -1;
        return (
          new Date(a.apply_deadline).getTime() -
          new Date(b.apply_deadline).getTime()
        );
      });
  }, [competitions, activeTab, trimmedSubmittedSearch]);

  const eventDates = useMemo(() => {
    const set = new Set<string>();
    competitions.forEach((c) => {
      if (c.apply_deadline) set.add(c.apply_deadline.slice(0, 10));
      if (c.event_data) set.add(c.event_data.slice(0, 10));
    });
    return set;
  }, [competitions]);

  const observerRef = useInfiniteScroll(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  });

  return (
    <div
      className="min-h-screen"
      style={{ background: 'var(--color-bg-page)' }}
    >
      {/* ── Hero ── */}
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
        {/* Watermark */}
        <div
          className="hidden sm:block absolute -bottom-2.5 -right-2 text-[100px] font-extrabold leading-none tracking-[-0.03em] select-none pointer-events-none"
          style={{
            color: 'rgba(255,255,255,0.055)',
          }}
          aria-hidden="true"
        >
          COMPETITION
        </div>

        <div className="relative z-10 px-6 pb-6 md:px-12 md:pb-8">
          <p
            className="text-[10.5px] font-semibold tracking-[0.18em] uppercase mb-2.5"
            style={{
              color: 'var(--color-text-secondary)',
            }}
          >
            COMPETITION
          </p>
          <h1 className="font-extrabold text-text-primary text-[38px] md:text-[52px] leading-none tracking-[-0.04em]">
            대회 일정
          </h1>
          <p
            className="text-[13px] mt-2.5"
            style={{
              color: 'var(--color-text-secondary)',
            }}
          >
            주요 격투 종목 대회 일정과 접수 마감일을 확인하세요.
          </p>
        </div>
      </div>

      {/* ── Sticky tab bar ── */}
      <div
        className="sticky top-16 z-40 shrink-0"
        style={{
          background: 'var(--color-bg-page)',
          borderTopWidth: '1px',
          borderTopStyle: 'solid',
          borderTopColor: 'var(--color-border)',
        }}
      >
        {/* Row 1: 탭 */}
        <div
          role="tablist"
          className="flex items-center overflow-x-auto no-scrollbar px-4 lg:px-12"
          style={{
            borderBottomWidth: '1px',
            borderBottomStyle: 'solid',
            borderBottomColor: 'var(--color-border)',
          }}
        >
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => handleTabChange(tab)}
              className="py-[13px] px-0 mr-7 -mb-px text-[13.5px] bg-transparent cursor-pointer whitespace-nowrap transition-all duration-200"
              style={{
                fontWeight: activeTab === tab ? 600 : 500,
                color:
                  activeTab === tab
                    ? 'var(--color-text-primary)'
                    : 'var(--color-text-secondary)',
                borderTopWidth: '0px',
                borderLeftWidth: '0px',
                borderRightWidth: '0px',
                borderBottomStyle: 'solid',
                borderBottomWidth: '2px',
                borderBottomColor:
                  activeTab === tab ? '#2563eb' : 'transparent',
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Row 2: 검색 + 일정추가 */}
        <div
          className="flex items-center gap-2 px-4 lg:px-12 py-2"
          style={{
            borderBottomWidth: '1px',
            borderBottomStyle: 'solid',
            borderBottomColor: 'var(--color-border)',
          }}
        >
          <div
            className="flex items-center gap-2 flex-1 h-9 rounded-[5px] pl-3 pr-1.5"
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
              placeholder="대회 검색..."
              aria-label="대회 검색"
              className="flex-1 min-w-0 bg-transparent border-none outline-none text-[13px] [&::-webkit-search-cancel-button]:hidden"
              style={{
                color: 'var(--color-text-primary)',
              }}
            />

            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="검색어 지우기"
                className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-xs font-medium transition-colors duration-150 hover:bg-black/10"
                style={{ color: 'var(--color-text-tertiary)' }}
              >
                ×
              </button>
            )}

            <button
              type="button"
              onClick={handleSearchSubmit}
              aria-label="대회 검색 실행"
              className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors duration-150 hover:bg-black/10"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              <Search size={13} className="opacity-70" aria-hidden="true" />
            </button>
          </div>
          {isAdmin && (
            <Link
              href="/competitions/write"
              className="shrink-0 px-[18px] py-2 rounded-[5px] text-[13px] font-semibold cursor-pointer whitespace-nowrap no-underline inline-block"
              style={{
                background: '#2563eb',
                color: '#fff',
              }}
            >
              일정 추가
            </Link>
          )}
        </div>
      </div>

      {/* ── Content: list + calendar ── */}
      <div className="competition-content-grid max-w-[1280px] mx-auto grid grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[1fr_300px] lg:px-12 lg:py-8">
        {/* Competition list */}
        <section aria-label="대회일정 목록">
          {isLoading ? (
            <div className="flex justify-center py-20">
              <LoadingSpinner label="대회 목록 불러오는 중" />
            </div>
          ) : filteredCompetitions.length > 0 ? (
            <ul className="list-none p-0 m-0 flex flex-col gap-2.5">
              {filteredCompetitions.map((competition, index) => (
                <li key={competition.id}>
                  <CompetitionCard competition={competition} index={index} />
                </li>
              ))}
            </ul>
          ) : hasSearchKeyword ? (
            <div
              className="flex flex-col items-center justify-center py-28 rounded-xl text-[15px]"
              style={{
                background: 'var(--color-bg-surface)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border-medium)',
                color: 'var(--color-text-secondary)',
              }}
              aria-live="polite"
              aria-atomic="true"
            >
              조건에 맞는 대회가 없습니다.
            </div>
          ) : (
            <div
              className="flex flex-col items-center justify-center py-20 text-[15px]"
              style={{
                color: 'var(--color-text-secondary)',
              }}
              aria-live="polite"
            >
              대회 일정이 없습니다
            </div>
          )}

          {hasNextPage && (
            <div
              ref={observerRef}
              className="h-20 flex items-center justify-center"
            >
              <div role="status" aria-live="polite">
                {isFetchingNextPage && (
                  <div
                    className="w-6 h-6 rounded-full"
                    style={{
                      borderWidth: '2px',
                      borderStyle: 'solid',
                      borderColor: 'rgba(37,99,235,0.3)',
                      borderTopColor: '#2563eb',
                      animation: 'spin 0.8s linear infinite',
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </section>

        {/* Right: calendar sidebar (lg+에서만 표시) */}
        <aside className="hidden lg:flex flex-col gap-3.5">
          <MiniCalendar
            eventDates={eventDates}
            selectedDate={selectedDate}
            onDateSelect={setSelectedDate}
          />

          {/* Upcoming / date-filtered */}
          {competitions.length > 0 && (
            <div
              className="rounded-2xl p-3.5"
              style={{
                background: 'var(--color-bg-surface)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border)',
              }}
            >
              <div>
                <p
                  className="text-[9px] font-bold tracking-[0.12em] uppercase mb-2.5"
                  style={{
                    color: 'var(--color-text-secondary)',
                  }}
                >
                  {selectedDate
                    ? `${parseInt(selectedDate.slice(5, 7))}월 ${parseInt(selectedDate.slice(8, 10))}일 대회`
                    : '이번 달 대회'}
                </p>
                {(selectedDate
                  ? competitions.filter(
                      (c) =>
                        c.event_data?.slice(0, 10) === selectedDate ||
                        c.apply_deadline?.slice(0, 10) === selectedDate,
                    )
                  : filteredCompetitions
                ).slice(0, 4).length === 0 ? (
                  <p
                    className="text-[11px] text-center py-2"
                    style={{
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    해당 날짜의 대회가 없습니다
                  </p>
                ) : (
                  (selectedDate
                    ? competitions.filter(
                        (c) =>
                          c.event_data?.slice(0, 10) === selectedDate ||
                          c.apply_deadline?.slice(0, 10) === selectedDate,
                      )
                    : filteredCompetitions
                  )
                    .slice(0, 4)
                    .map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center gap-2.5 py-[7px]"
                        style={{
                          borderBottomWidth: '1px',
                          borderBottomStyle: 'solid',
                          borderBottomColor: 'var(--color-bg-tint)',
                        }}
                      >
                        <div
                          className="w-[34px] h-[34px] rounded-lg flex flex-col items-center justify-center shrink-0"
                          style={{
                            background: 'rgba(37,99,235,0.12)',
                            borderWidth: '1px',
                            borderStyle: 'solid',
                            borderColor: 'rgba(37,99,235,0.2)',
                          }}
                        >
                          <span className="text-[8px] font-bold text-[#2563eb] leading-none">
                            {c.event_data?.slice(5, 7) ?? '--'}월
                          </span>
                          <span
                            className="text-[14px] font-extrabold leading-none"
                            style={{
                              color: 'var(--color-text-primary)',
                            }}
                          >
                            {c.event_data?.slice(8, 10) ?? '--'}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p
                            className="text-[11.5px] font-semibold truncate"
                            style={{
                              color: 'var(--color-text-primary)',
                            }}
                          >
                            {c.name}
                          </p>
                          <p
                            className="text-[10px]"
                            style={{
                              color: 'var(--color-text-tertiary)',
                            }}
                          >
                            {c.location}
                          </p>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
