'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  MapPin,
  Trophy,
  FileText,
  Lock,
  Newspaper,
  Heart,
  Bookmark,
} from 'lucide-react';
import { SPORTS, getSportBySlug } from '@/constants/sports';
import { formatDate } from '@/utils/formatDate';
import { buildPostUrl } from '@/lib/slug';
import type { CategorizedNewsItem } from '@/types/news';

interface Props {
  profile: {
    nickname: string;
    avatar_url: string | null;
    role: string;
    sports: string | null;
  } | null;
  stats: {
    postCount: number;
    likeCount: number;
    bookmarkCount: number;
  } | null;
  competitions: {
    id: string;
    name: string;
    location: string | null;
    event_data: string | null;
    apply_deadline: string | null;
  }[];
  notices: {
    id: string;
    title: string;
    content: string;
    image_url: string | null;
    created_at: string;
    nickname: string;
  }[];
  news?: CategorizedNewsItem[];
  newsError?: boolean;
}

const cardClassName = 'rounded-[14px] overflow-hidden min-w-0';
const cardHeaderClassName =
  'px-[18px] py-3.5 flex items-center justify-between';

export default function DashboardClient({
  profile,
  stats,
  competitions,
  notices,
  news = [],
  newsError = false,
}: Props) {
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();
  const isGuest = profile === null;
  const isAdmin = profile?.role === 'admin';
  const featured = notices[0] ?? null;

  const hasNews = !newsError && news.length > 0;
  const featuredNews = hasNews ? news[0] : null;
  const sideNews = hasNews ? news.slice(1, 4) : [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/community?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const cardSurfaceStyle: React.CSSProperties = {
    background: 'var(--color-bg-surface)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'var(--color-border-medium)',
  };

  const cardHeaderBorderStyle: React.CSSProperties = {
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: 'var(--color-border)',
  };

  return (
    <div
      className="w-full min-h-screen"
      style={{ background: 'var(--color-bg-page)' }}
    >
      <div className="max-w-[1200px] mx-auto px-5 py-8">
        {/* ── Top bar ── */}
        <div className="flex items-center justify-between mb-7 gap-4">
          <h1
            className="text-[18px] font-bold whitespace-nowrap"
            style={{ color: 'var(--color-text-primary)' }}
          >
            {isGuest ? (
              '안녕하세요'
            ) : (
              <>
                안녕하세요,{' '}
                <span style={{ color: '#60a5fa' }}>{profile!.nickname}</span>님
                🔥
              </>
            )}
          </h1>

          <form
            onSubmit={handleSearch}
            className="flex items-center max-w-[280px] w-full"
          >
            <div
              className="flex items-center gap-2 w-full h-9 rounded-lg px-3"
              style={{
                background: 'var(--color-bg-tint)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border-medium)',
              }}
            >
              <Search
                size={13}
                className="shrink-0"
                style={{ color: 'var(--color-text-hint)' }}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="검색..."
                className="flex-1 bg-transparent border-none outline-none text-text-primary min-w-0 text-[13px]"
              />
            </div>
          </form>
        </div>

        {/* ── Row 1: Notice + Competitions ── */}
        <div className="grid grid-cols-1 lg:grid-cols-[65%_1fr] gap-5 mb-5">
          {/* Notice card (~65%) */}
          <div className={cardClassName} style={cardSurfaceStyle}>
            <div className={cardHeaderClassName} style={cardHeaderBorderStyle}>
              <div className="flex items-center gap-2">
                <span className="text-[13px]">📢</span>
                <span
                  className="text-[13px] font-bold"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  공지
                </span>
              </div>
              <Link
                href="/community"
                className="text-[11px] no-underline"
                style={{ color: 'var(--color-text-hint)' }}
              >
                전체보기
              </Link>
            </div>

            {featured ? (
              <Link
                href={buildPostUrl(featured.title, featured.id)}
                className="block no-underline transition-opacity duration-150 hover:opacity-90"
              >
                <div
                  className="relative h-[220px] overflow-hidden"
                  style={{ background: 'var(--color-bg-surface-alt)' }}
                >
                  {featured.image_url ? (
                    <Image
                      src={featured.image_url}
                      alt={featured.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover opacity-75"
                    />
                  ) : (
                    <div
                      className="absolute inset-0 flex items-center justify-center"
                      style={{
                        background:
                          'linear-gradient(135deg, rgba(37,99,235,0.2) 0%, rgba(139,92,246,0.15) 100%)',
                      }}
                    >
                      <span className="text-[48px] opacity-40">📢</span>
                    </div>
                  )}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(var(--color-scrim-rgb),0.95) 0%, rgba(var(--color-scrim-rgb),0.3) 50%, transparent 100%)',
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <span
                      className="inline-block text-[10px] font-bold tracking-[0.1em] px-2 py-0.5 rounded-full mb-2"
                      style={{
                        color: '#60a5fa',
                        background: 'rgba(37,99,235,0.2)',
                        borderWidth: '1px',
                        borderStyle: 'solid',
                        borderColor: 'rgba(37,99,235,0.3)',
                      }}
                    >
                      공지
                    </span>
                    <h2
                      className="text-[18px] font-extrabold leading-[1.3] tracking-[-0.02em] line-clamp-2"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      {featured.title}
                    </h2>
                    <p
                      className="text-[12px] mt-1.5"
                      style={{ color: 'var(--color-text-tertiary)' }}
                    >
                      {featured.nickname} · {formatDate(featured.created_at)}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-4">
                  <p
                    className="line-clamp-2 text-[13px] leading-[1.65]"
                    style={{ color: 'var(--color-text-tertiary)' }}
                  >
                    {featured.content}
                  </p>
                </div>
              </Link>
            ) : (
              <div
                className="h-[220px] flex items-center justify-center flex-col gap-2"
                style={{ color: 'var(--color-text-disabled)' }}
              >
                <span className="text-[32px]">📢</span>
                <p className="text-[13px]">등록된 공지가 없습니다</p>
              </div>
            )}
          </div>

          {/* Competitions card (~35%) */}
          <div className={cardClassName} style={cardSurfaceStyle}>
            <div className={cardHeaderClassName} style={cardHeaderBorderStyle}>
              <div className="flex items-center gap-2">
                <Trophy size={14} style={{ color: '#f59e0b' }} />
                <span
                  className="text-[13px] font-bold"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  다가오는 대회
                </span>
              </div>
              <Link
                href="/competitions"
                className="text-[11px] no-underline"
                style={{ color: 'var(--color-text-hint)' }}
              >
                전체보기
              </Link>
            </div>

            {competitions.length > 0 ? (
              <div>
                {competitions.map((comp, i) => (
                  <div
                    key={comp.id}
                    className="px-[18px] py-3 flex items-center gap-3"
                    style={{
                      borderBottomWidth:
                        i < competitions.length - 1 ? '1px' : '0px',
                      borderBottomStyle: 'solid',
                      borderBottomColor: 'var(--color-border)',
                    }}
                  >
                    <div
                      className="w-9 h-9 rounded-lg flex flex-col items-center justify-center shrink-0"
                      style={{
                        background: 'rgba(245,158,11,0.12)',
                        borderWidth: '1px',
                        borderStyle: 'solid',
                        borderColor: 'rgba(245,158,11,0.25)',
                      }}
                    >
                      {comp.event_data ? (
                        <>
                          <span className="text-[10px] font-extrabold leading-none text-[#f59e0b]">
                            {new Date(comp.event_data).getMonth() + 1}월
                          </span>
                          <span className="text-[13px] font-extrabold leading-none text-[#f59e0b]">
                            {new Date(comp.event_data).getDate()}
                          </span>
                        </>
                      ) : (
                        <Trophy size={14} style={{ color: '#f59e0b' }} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className="line-clamp-1 text-[12.5px] font-semibold"
                        style={{ color: 'var(--color-text-high)' }}
                      >
                        {comp.name}
                      </p>
                      {comp.location && (
                        <p
                          className="line-clamp-1 text-[11px] mt-0.5"
                          style={{ color: 'var(--color-text-hint)' }}
                        >
                          📍 {comp.location}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                className="px-6 py-10 text-center text-[13px]"
                style={{ color: 'var(--color-text-disabled)' }}
              >
                예정된 대회가 없습니다
              </div>
            )}
          </div>
        </div>

        {/* ── Row 1.5: 최신 뉴스 ── */}
        <div className={`${cardClassName} mb-5`} style={cardSurfaceStyle}>
          <div className={cardHeaderClassName} style={cardHeaderBorderStyle}>
            <div className="flex items-center gap-2">
              <Newspaper size={14} style={{ color: '#60a5fa' }} />
              <span
                className="text-[13px] font-bold"
                style={{ color: 'var(--color-text-primary)' }}
              >
                최신 뉴스
              </span>
            </div>
            <Link
              href="/news"
              className="text-[11px] no-underline"
              style={{ color: 'var(--color-text-hint)' }}
            >
              전체보기
            </Link>
          </div>

          {!hasNews ? (
            <div
              className="px-5 py-8 text-center text-[13px]"
              style={{ color: 'var(--color-text-disabled)' }}
            >
              {newsError
                ? '최신 뉴스를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'
                : '표시할 최신 뉴스가 없습니다.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {featuredNews && (
                <a
                  href={featuredNews.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lg:col-span-6 flex flex-col justify-between p-5 no-underline transition-colors"
                  style={{
                    borderBottomWidth: '1px',
                    borderBottomStyle: 'solid',
                    borderBottomColor: 'var(--color-border)',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.background =
                      'var(--color-bg-tint)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.background =
                      'transparent';
                  }}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                        style={{
                          color: '#60a5fa',
                          background: 'rgba(37,99,235,0.16)',
                          borderWidth: '1px',
                          borderStyle: 'solid',
                          borderColor: 'rgba(37,99,235,0.3)',
                        }}
                      >
                        {featuredNews.category}
                      </span>
                      <span
                        className="text-[12px]"
                        style={{ color: 'var(--color-text-tertiary)' }}
                      >
                        {featuredNews.source}
                      </span>
                    </div>

                    <h3
                      className="line-clamp-3 text-[17px] font-extrabold leading-[1.4] tracking-[-0.02em]"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      {featuredNews.title}
                    </h3>
                  </div>

                  <div
                    className="flex items-center justify-between mt-5 pt-3 text-[12px]"
                    style={{
                      borderTopWidth: '1px',
                      borderTopStyle: 'solid',
                      borderTopColor: 'var(--color-border)',
                      color: 'var(--color-text-hint)',
                    }}
                  >
                    <time dateTime={featuredNews.publishedAt}>
                      {formatDate(featuredNews.publishedAt)}
                    </time>
                    <span className="font-semibold text-[#60a5fa]">
                      원문 보기 ↗
                    </span>
                  </div>
                </a>
              )}

              <div className="lg:col-span-6 flex flex-col justify-between">
                {sideNews.map((item, idx) => (
                  <a
                    key={item.id}
                    href={item.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 px-4 py-3.5 no-underline transition-colors flex-1"
                    style={{
                      borderBottomWidth:
                        idx < sideNews.length - 1 ? '1px' : '0px',
                      borderBottomStyle: 'solid',
                      borderBottomColor: 'var(--color-border)',
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.background =
                        'var(--color-bg-tint)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.background =
                        'transparent';
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-12 text-center text-[11px] font-bold px-1.5 py-[3px] rounded-[6px] shrink-0"
                        style={{
                          color: 'var(--color-text-high)',
                          background: 'var(--color-bg-tint)',
                          borderWidth: '1px',
                          borderStyle: 'solid',
                          borderColor: 'var(--color-border)',
                        }}
                      >
                        {item.category}
                      </span>
                      <div className="min-w-0">
                        <p
                          className="truncate text-[13px] font-semibold"
                          style={{ color: 'var(--color-text-high)' }}
                        >
                          {item.title}
                        </p>
                        <div
                          className="flex items-center gap-1.5 mt-0.5 text-[11px]"
                          style={{ color: 'var(--color-text-hint)' }}
                        >
                          <span>{item.source}</span>
                          <span>·</span>
                          <time dateTime={item.publishedAt}>
                            {formatDate(item.publishedAt)}
                          </time>
                        </div>
                      </div>
                    </div>
                    <span
                      className="text-[12px] shrink-0"
                      style={{ color: 'var(--color-text-disabled)' }}
                    >
                      ↗
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Row 2: 도장찾기 | 스포츠커뮤니티 | 마이페이지 (equal 1/3 each) ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* 도장찾기 */}
          <div className={cardClassName} style={cardSurfaceStyle}>
            <div className={cardHeaderClassName} style={cardHeaderBorderStyle}>
              <div className="flex items-center gap-2">
                <MapPin size={14} style={{ color: '#10b981' }} />
                <span
                  className="text-[13px] font-bold"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  도장 찾기
                </span>
              </div>
              <Link
                href="/dojangs"
                className="text-[11px] no-underline"
                style={{ color: 'var(--color-text-hint)' }}
              >
                전체보기
              </Link>
            </div>
            <div className="px-5 py-7 flex flex-col items-center gap-4">
              <div
                className="w-[60px] h-[60px] rounded-2xl flex items-center justify-center"
                style={{
                  background: 'rgba(16,185,129,0.12)',
                  borderWidth: '1.5px',
                  borderStyle: 'solid',
                  borderColor: 'rgba(16,185,129,0.25)',
                }}
              >
                <MapPin size={28} style={{ color: '#10b981' }} />
              </div>
              <div className="text-center">
                <p
                  className="text-[14px] font-bold mb-1.5"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  내 근처 도장 찾기
                </p>
                <p
                  className="text-[12px] leading-[1.6]"
                  style={{ color: 'var(--color-text-tertiary)' }}
                >
                  위치 기반으로
                  <br />
                  가까운 도장을 검색해보세요
                </p>
              </div>
              <Link
                href="/dojangs"
                className="px-6 py-[9px] rounded-lg text-[13px] font-semibold no-underline transition-colors duration-150"
                style={{
                  background: 'rgba(16,185,129,0.15)',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'rgba(16,185,129,0.3)',
                  color: '#10b981',
                }}
                onMouseEnter={(e) =>
                  ((e.currentTarget as HTMLElement).style.background =
                    'rgba(16,185,129,0.25)')
                }
                onMouseLeave={(e) =>
                  ((e.currentTarget as HTMLElement).style.background =
                    'rgba(16,185,129,0.15)')
                }
              >
                도장 찾기 →
              </Link>
            </div>
          </div>

          {/* 스포츠 커뮤니티 */}
          <div className={cardClassName} style={cardSurfaceStyle}>
            <div className={cardHeaderClassName} style={cardHeaderBorderStyle}>
              <span
                className="text-[13px] font-bold"
                style={{ color: 'var(--color-text-primary)' }}
              >
                스포츠 커뮤니티
              </span>
              <Link
                href="/community"
                className="text-[11px] no-underline"
                style={{ color: 'var(--color-text-hint)' }}
              >
                전체보기
              </Link>
            </div>
            <div className="py-1.5">
              {SPORTS.map(({ slug, name, icon, iconSize, color }) => (
                <Link
                  key={slug}
                  href={`/community/sport/${slug}`}
                  className="flex items-center gap-2.5 px-[18px] py-[9px] no-underline transition-colors duration-150"
                  style={{
                    borderLeftWidth: '3px',
                    borderLeftStyle: 'solid',
                    borderLeftColor: 'transparent',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.background =
                      'var(--color-bg-tint)';
                    (e.currentTarget as HTMLElement).style.borderLeftColor =
                      color;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.background =
                      'transparent';
                    (e.currentTarget as HTMLElement).style.borderLeftColor =
                      'transparent';
                  }}
                >
                  <div
                    className="w-[26px] h-[26px] rounded-full flex items-center justify-center shrink-0"
                    style={{
                      background: color + '1a',
                      borderWidth: '1.5px',
                      borderStyle: 'solid',
                      borderColor: color + '44',
                    }}
                  >
                    <span
                      className="leading-none"
                      style={{ fontSize: iconSize }}
                    >
                      {icon}
                    </span>
                  </div>
                  <span
                    className="text-[13px] font-semibold"
                    style={{ color: 'var(--color-text-high)' }}
                  >
                    {name}
                  </span>
                  <span
                    className="ml-auto text-[11px]"
                    style={{ color: 'var(--color-text-disabled)' }}
                  >
                    →
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* 마이페이지 */}
          <div className={cardClassName} style={cardSurfaceStyle}>
            <div className={cardHeaderClassName} style={cardHeaderBorderStyle}>
              <span
                className="text-[13px] font-bold"
                style={{ color: 'var(--color-text-primary)' }}
              >
                내 활동
              </span>
            </div>

            {isGuest ? (
              <div className="px-5 py-9 flex flex-col items-center gap-3.5">
                <div
                  className="w-[52px] h-[52px] rounded-full flex items-center justify-center"
                  style={{
                    background: 'var(--color-bg-tint)',
                    borderWidth: '1.5px',
                    borderStyle: 'solid',
                    borderColor: 'var(--color-border-medium)',
                  }}
                >
                  <Lock size={22} style={{ color: 'var(--color-text-hint)' }} />
                </div>
                <p
                  className="text-[13px] text-center leading-[1.6]"
                  style={{ color: 'var(--color-text-tertiary)' }}
                >
                  로그인하면 내 활동을
                  <br />
                  확인할 수 있습니다
                </p>
                <Link
                  href="/login"
                  className="px-6 py-[9px] rounded-lg text-[13px] font-semibold no-underline transition-colors duration-150"
                  style={{
                    background: 'rgba(37,99,235,0.15)',
                    borderWidth: '1px',
                    borderStyle: 'solid',
                    borderColor: 'rgba(37,99,235,0.3)',
                    color: '#60a5fa',
                  }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLElement).style.background =
                      'rgba(37,99,235,0.25)')
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLElement).style.background =
                      'rgba(37,99,235,0.15)')
                  }
                >
                  로그인
                </Link>
              </div>
            ) : (
              <div className="px-[18px] py-5 flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-full overflow-hidden shrink-0 relative flex items-center justify-center"
                    style={{
                      background: 'rgba(37,99,235,0.2)',
                      borderWidth: '2px',
                      borderStyle: 'solid',
                      borderColor: 'rgba(37,99,235,0.35)',
                    }}
                  >
                    {profile!.avatar_url ? (
                      <Image
                        src={profile!.avatar_url}
                        alt={profile!.nickname}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="text-[18px] font-extrabold text-[#60a5fa]">
                        {profile!.nickname[0]?.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className="truncate text-[14px] font-bold"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      {profile!.nickname}
                    </p>
                    {profile!.sports && (
                      <p
                        className="text-[11px] mt-0.5"
                        style={{ color: 'var(--color-text-tertiary)' }}
                      >
                        {getSportBySlug(profile!.sports)?.name ??
                          profile!.sports}
                      </p>
                    )}
                  </div>
                  {isAdmin && (
                    <span
                      className="text-[10px] font-bold px-[7px] py-0.5 rounded-full shrink-0"
                      style={{
                        color: '#f59e0b',
                        background: 'rgba(245,158,11,0.15)',
                        borderWidth: '1px',
                        borderStyle: 'solid',
                        borderColor: 'rgba(245,158,11,0.3)',
                      }}
                    >
                      ADMIN
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div
                    className="min-w-0 rounded-[10px] px-2 py-3 text-center"
                    style={{
                      background: 'var(--color-bg-tint)',
                      borderWidth: '1px',
                      borderStyle: 'solid',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <FileText
                        size={12}
                        className="shrink-0"
                        style={{ color: '#60a5fa' }}
                      />
                      <span
                        className="text-[10px] font-semibold whitespace-nowrap"
                        style={{ color: 'var(--color-text-tertiary)' }}
                      >
                        게시글
                      </span>
                    </div>
                    <p
                      className="text-[20px] font-extrabold leading-tight tabular-nums"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      {stats?.postCount ?? 0}
                    </p>
                  </div>

                  <div
                    className="min-w-0 rounded-[10px] px-2 py-3 text-center"
                    style={{
                      background: 'var(--color-bg-tint)',
                      borderWidth: '1px',
                      borderStyle: 'solid',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <Heart
                        size={12}
                        className="shrink-0"
                        style={{ color: '#f43f5e' }}
                      />
                      <span
                        className="text-[10px] font-semibold whitespace-nowrap"
                        style={{ color: 'var(--color-text-tertiary)' }}
                      >
                        좋아요
                      </span>
                    </div>
                    <p
                      className="text-[20px] font-extrabold leading-tight tabular-nums"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      {stats?.likeCount ?? 0}
                    </p>
                  </div>

                  <div
                    className="min-w-0 rounded-[10px] px-2 py-3 text-center"
                    style={{
                      background: 'var(--color-bg-tint)',
                      borderWidth: '1px',
                      borderStyle: 'solid',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <Bookmark
                        size={12}
                        className="shrink-0"
                        style={{ color: '#10b981' }}
                      />
                      <span
                        className="text-[10px] font-semibold whitespace-nowrap"
                        style={{ color: 'var(--color-text-tertiary)' }}
                      >
                        저장
                      </span>
                    </div>
                    <p
                      className="text-[20px] font-extrabold leading-tight tabular-nums"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      {stats?.bookmarkCount ?? 0}
                    </p>
                  </div>
                </div>

                <Link
                  href="/mypage"
                  className="block w-full py-[9px] rounded-lg text-center text-[12.5px] font-semibold no-underline transition-colors duration-150"
                  style={{
                    background: 'var(--color-bg-tint)',
                    borderWidth: '1px',
                    borderStyle: 'solid',
                    borderColor: 'var(--color-border-medium)',
                    color: 'var(--color-text-secondary)',
                  }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLElement).style.background =
                      'var(--color-border-medium)')
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLElement).style.background =
                      'var(--color-bg-tint)')
                  }
                >
                  마이페이지 →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
