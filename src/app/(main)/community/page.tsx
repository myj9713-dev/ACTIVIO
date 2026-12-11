import CommunityClient from '@/components/community/CommunityClient';
import { getSupabasePublicClient } from '@/lib/supabase/public';
import { cacheTag, cacheLife } from 'next/cache';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import type { Post } from '@/types/community';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: '커뮤니티 | Activio',
  description: '스포츠 수련자들의 이야기, 기술 분석, 도장 정보를 나누는 공간',
  openGraph: {
    title: '커뮤니티 | Activio',
    description: '주짓수 수련자들의 이야기, 기술 분석, 도장 정보를 나누는 공간',
  },
};

async function getNoticePosts(): Promise<Post[]> {
  'use cache';
  cacheTag('posts-list');
  cacheLife('minutes');

  const { data, error } = await getSupabasePublicClient()
    .from('posts')
    .select('*, active_comment_counts(count), profiles(nickname, avatar_url)')
    .is('deleted_at', null)
    .eq('status', 'published')
    .eq('category', 'notice')
    .order('created_at', { ascending: false })
    .range(0, 9);

  if (error) return [];

  return data.map((post) => ({
    ...post,
    comment_count:
      (post.active_comment_counts as { count: number }[])[0]?.count ?? 0,
    nickname: (post.profiles as { nickname: string; avatar_url: string } | null)
      ?.nickname,
    avatar_url: (
      post.profiles as { nickname: string; avatar_url: string } | null
    )?.avatar_url,
    profiles: undefined,
  })) as Post[];
}

async function CommunityContent() {
  const initialPosts = await getNoticePosts();
  return <CommunityClient initialPosts={initialPosts} />;
}

export default function CommunityPage() {
  return (
    <Suspense fallback={<LoadingSpinner label="게시글 불러오는 중" />}>
      <CommunityContent />
    </Suspense>
  );
}
