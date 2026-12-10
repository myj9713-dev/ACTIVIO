'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getOrCreateChatRoom } from '@/services/chatService';
import { getSportBySlug } from '@/constants/sports';

export type UserRole = 'user' | 'manager' | 'admin';

interface UserProfileInfo {
  id: string;
  nickname: string | null;
  avatar_url: string | null;
  bio: string | null;
  sports: string | null;
  role: UserRole | string | null;
  name: string | null;
}

const ROLE_BADGE_MAP: Record<UserRole, { label: string; className: string }> = {
  user: {
    label: '일반회원',
    className:
      'border border-black/15 bg-black/[0.05] text-text-secondary dark:border-white/15 dark:bg-white/[0.08]',
  },
  manager: {
    label: '도장',
    className:
      'border border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  admin: {
    label: '관리자',
    className:
      'border border-blue-500/30 bg-blue-500/15 text-blue-600 dark:text-blue-400',
  },
};

function getRoleBadge(role: string | null) {
  if (role === 'manager' || role === 'admin' || role === 'user') {
    return ROLE_BADGE_MAP[role];
  }
  return ROLE_BADGE_MAP.user;
}

export default function UserProfilePage() {
  const params = useParams<{ userId: string }>();
  const router = useRouter();
  const targetUserId = params?.userId;

  const [profile, setProfile] = useState<UserProfileInfo | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStartingChat, setIsStartingChat] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!targetUserId) return;

    let active = true;
    const supabase = getSupabaseBrowserClient();

    setIsLoading(true);
    setErrorMessage(null);

    Promise.all([
      supabase.auth.getUser(),
      supabase
        .from('profiles')
        .select('id, nickname, avatar_url, bio, sports, role, name')
        .eq('id', targetUserId)
        .maybeSingle(),
    ])
      .then(([{ data: authData }, { data: profileData, error }]) => {
        if (!active) return;

        setCurrentUserId(authData.user?.id ?? null);

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        if (!profileData) {
          setErrorMessage('사용자 프로필을 찾을 수 없습니다.');
          return;
        }

        setProfile(profileData as UserProfileInfo);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : '프로필을 불러오지 못했습니다.',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [targetUserId]);

  const handleStartChat = async () => {
    if (!targetUserId || isStartingChat) return;
    setIsStartingChat(true);
    try {
      const room = await getOrCreateChatRoom(targetUserId);
      router.push(`/chat/${room.id}`);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '채팅방을 여는 중 오류가 발생했습니다.',
      );
    } finally {
      setIsStartingChat(false);
    }
  };

  const isSelf = Boolean(
    currentUserId && targetUserId && currentUserId === targetUserId,
  );
  const displayNickname = profile?.nickname ?? profile?.name ?? '사용자';
  const roleBadge = getRoleBadge(profile?.role ?? null);
  const rawSport = profile?.sports?.trim() || null;
  const sportsLabel = rawSport
    ? (getSportBySlug(rawSport)?.name ?? rawSport)
    : null;
  const hasBio = Boolean(profile?.bio && profile.bio.trim().length > 0);

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="뒤로가기"
          className="flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-200"
          style={{
            background: 'var(--color-border-medium)',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: 'var(--color-border-strong)',
            color: 'var(--color-text-high)',
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M10 12L6 8L10 4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          뒤로가기
        </button>
      </div>

      {isLoading && (
        <div className="rounded-2xl border border-white/[0.06] bg-bg-surface p-6 text-sm text-text-secondary">
          프로필을 불러오는 중...
        </div>
      )}

      {errorMessage && (
        <div className="rounded-2xl border border-red-500/30 bg-red-950/30 p-6 text-sm text-red-300">
          {errorMessage}
        </div>
      )}

      {!isLoading && !errorMessage && profile && (
        <section className="space-y-5 rounded-2xl border border-white/[0.06] bg-bg-surface p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-white/[0.08]">
                <Image
                  src={profile.avatar_url || '/basic.svg'}
                  alt={`${displayNickname} 프로필 이미지`}
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-bold text-text-primary">
                    {displayNickname}
                  </h1>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${roleBadge.className}`}
                  >
                    {roleBadge.label}
                  </span>
                  {sportsLabel && (
                    <span className="rounded-full border border-black/15 bg-black/[0.05] px-2.5 py-0.5 text-xs text-text-secondary dark:border-white/15 dark:bg-white/[0.08]">
                      {sportsLabel}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-text-secondary">회원 프로필</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isSelf ? (
                <button
                  type="button"
                  onClick={() => router.push('/mypage')}
                  className="cursor-pointer rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-text-primary hover:bg-white/[0.06]"
                >
                  내 마이페이지
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartChat}
                  disabled={isStartingChat}
                  className="cursor-pointer rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isStartingChat ? '연결 중...' : '1:1 채팅하기'}
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-white/[0.06] pt-4">
            <h2 className="mb-2 text-xs font-semibold text-text-secondary">
              소개
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-text-primary">
              {hasBio ? profile.bio : '등록된 소개글이 없습니다.'}
            </p>
          </div>
        </section>
      )}
    </main>
  );
}
