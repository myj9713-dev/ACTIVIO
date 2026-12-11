import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  getPosts,
  getNoticePosts,
  getSportPosts,
  getPromoPosts,
} from '@/services/communityService';
import type { Post } from '@/types/community';

const PAGE_SIZE = 10;
const PROMO_STALE_TIME_MS = 1000 * 60 * 5;
const FEED_STALE_TIME_MS = 1000 * 30; // 화면 이동 시 과도한 즉시 재요청 완화

export const communityKeys = {
  all: ['posts'] as const,
  list: ['posts', 'list'] as const,
  notice: ['posts', 'notice'] as const,
  promo: ['posts', 'promo'] as const,
  sport: (sport: string) => ['posts', 'sport', sport] as const,
};

function createInfinitePageOptions<T>(pageSize: number) {
  return {
    initialPageParam: 0,
    getNextPageParam: (lastPage: T[], allPages: T[][]) =>
      lastPage.length < pageSize ? undefined : allPages.length,
  };
}

export function usePosts(initialPosts: Post[]) {
  return useInfiniteQuery({
    queryKey: communityKeys.list,
    queryFn: ({ pageParam = 0 }) => getPosts(pageParam, PAGE_SIZE),
    initialData: {
      pages: [initialPosts],
      pageParams: [0],
    },
    staleTime: FEED_STALE_TIME_MS,
    ...createInfinitePageOptions<Post>(PAGE_SIZE),
  });
}

export function useNoticePosts(initialPosts: Post[]) {
  return useInfiniteQuery({
    queryKey: communityKeys.notice,
    queryFn: ({ pageParam = 0 }) => getNoticePosts(pageParam, PAGE_SIZE),
    initialData: {
      pages: [initialPosts],
      pageParams: [0],
    },
    staleTime: FEED_STALE_TIME_MS,
    ...createInfinitePageOptions<Post>(PAGE_SIZE),
  });
}

export function usePromoPosts() {
  return useQuery({
    queryKey: communityKeys.promo,
    queryFn: () => getPromoPosts(20),
    staleTime: PROMO_STALE_TIME_MS,
  });
}

export function useSportPosts(sport: string, initialPosts: Post[]) {
  return useInfiniteQuery({
    queryKey: communityKeys.sport(sport),
    queryFn: ({ pageParam = 0 }) => getSportPosts(sport, pageParam, PAGE_SIZE),
    initialData: {
      pages: [initialPosts],
      pageParams: [0],
    },
    staleTime: FEED_STALE_TIME_MS,
    ...createInfinitePageOptions<Post>(PAGE_SIZE),
  });
}
