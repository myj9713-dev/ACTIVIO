import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getSupabasePublicClient } from '@/lib/supabase/public';
import { cacheTag, cacheLife } from 'next/cache';
import type { Metadata } from 'next';
import DashboardClient from '@/components/dashboard/DashboardClient';
import { fetchAllSportsNews } from '@/services/news/fetchSportsNews';

export const metadata: Metadata = {
  title: '대시보드 | Activio',
  robots: { index: false },
};

async function getUpcomingCompetitions() {
  'use cache';
  cacheTag('competitions');
  cacheLife('minutes');

  const { data } = await getSupabasePublicClient()
    .from('competition')
    .select('id, name, location, event_data, apply_deadline')
    .is('deleted_at', null)
    .order('event_data', { ascending: true })
    .limit(4);

  return data ?? [];
}

async function getLatestNotice() {
  'use cache';
  cacheTag('posts-list');
  cacheLife('minutes');

  const { data } = await getSupabasePublicClient()
    .from('posts')
    .select('id, title, content, image_url, created_at, profiles(nickname)')
    .is('deleted_at', null)
    .eq('status', 'published')
    .eq('category', 'notice')
    .order('created_at', { ascending: false })
    .limit(3);

  return (data ?? []).map((p) => ({
    ...p,
    nickname:
      (p.profiles as unknown as { nickname: string } | null)?.nickname ??
      '관리자',
    profiles: undefined,
  }));
}

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [competitions, notices, newsResult] = await Promise.all([
    getUpcomingCompetitions(),
    getLatestNotice(),
    fetchAllSportsNews({ perCategoryDisplay: 2 }),
  ]);

  if (!user) {
    return (
      <DashboardClient
        profile={null}
        stats={null}
        competitions={competitions}
        notices={notices}
        news={newsResult.items}
        newsError={newsResult.isError}
      />
    );
  }

  const [profileRes, postCountRes, likeCountRes, bookmarkCountRes] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('nickname, avatar_url, role, sports')
        .eq('id', user.id)
        .single(),
      supabase
        .from('posts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .eq('status', 'published'),
      supabase
        .from('likes')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id),
      supabase
        .from('bookmarks')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id),
    ]);

  const profile = profileRes.data;

  return (
    <DashboardClient
      profile={{
        nickname: profile?.nickname ?? '사용자',
        avatar_url: profile?.avatar_url ?? null,
        role: profile?.role ?? 'user',
        sports: profile?.sports ?? null,
      }}
      stats={{
        postCount: postCountRes.count ?? 0,
        likeCount: likeCountRes.count ?? 0,
        bookmarkCount: bookmarkCountRes.count ?? 0,
      }}
      competitions={competitions}
      notices={notices}
      news={newsResult.items}
      newsError={newsResult.isError}
    />
  );
}
