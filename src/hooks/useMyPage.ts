import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from '@tanstack/react-query';
import {
  fetchMyProfile,
  updateMyProfile,
  deleteMyAccount,
  fetchMyPosts,
  fetchMyPostCount,
  fetchMyCommentCount,
} from '@/services/userService';
import { fetchMyLikes, fetchMyLikeCount } from '@/services/likeService';
import {
  fetchMyBookmarks,
  fetchMyBookmarkCount,
} from '@/services/bookmarkService';
import { ProfileUpdateForm } from '@/types/mypage';
import { PROFILE_UPDATED_EVENT } from '@/hooks/useAuth';

const MY_PAGE_SIZE = 10;

export const myPageKeys = {
  all: ['mypage'] as const,
  profile: ['mypage', 'profile'] as const,
  posts: ['mypage', 'posts'] as const,
  postCount: ['mypage', 'postCount'] as const,
  commentCount: ['mypage', 'commentCount'] as const,
  likeCount: ['mypage', 'likeCount'] as const,
  likes: ['mypage', 'likes'] as const,
  bookmarks: ['mypage', 'bookmarks'] as const,
  bookmarkCount: ['mypage', 'bookmarkCount'] as const,
};

function createMyPageInfiniteOptions<T>() {
  return {
    staleTime: 0, // 사용자 개인 데이터 — 항상 최신값 조회 (전역 5분 캐시 재정의)
    initialPageParam: 0,
    getNextPageParam: (lastPage: T[], allPages: T[][]) =>
      lastPage.length === MY_PAGE_SIZE ? allPages.length : undefined,
  };
}

export const useMyProfile = () => {
  return useQuery({
    queryKey: myPageKeys.profile,
    queryFn: fetchMyProfile,
  });
};

export const useUpdateMyProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ProfileUpdateForm) => updateMyProfile(data),
    onSuccess: (profile) => {
      queryClient.setQueryData(myPageKeys.profile, profile);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
      }
    },
  });
};

export const useDeleteMyAccount = () => {
  return useMutation({
    mutationFn: deleteMyAccount,
  });
};

export const useMyPostCount = () => {
  return useQuery({
    queryKey: myPageKeys.postCount,
    queryFn: fetchMyPostCount,
    staleTime: 0,
  });
};

export const useMyCommentCount = () => {
  return useQuery({
    queryKey: myPageKeys.commentCount,
    queryFn: fetchMyCommentCount,
    staleTime: 0,
  });
};

export const useMyLikeCount = () => {
  return useQuery({
    queryKey: myPageKeys.likeCount,
    queryFn: fetchMyLikeCount,
    staleTime: 0,
  });
};

export const useMyPosts = () => {
  return useInfiniteQuery({
    queryKey: myPageKeys.posts,
    queryFn: ({ pageParam = 0 }) => fetchMyPosts(pageParam),
    ...createMyPageInfiniteOptions<
      Awaited<ReturnType<typeof fetchMyPosts>>[number]
    >(),
  });
};

export const useMyLikes = () => {
  return useInfiniteQuery({
    queryKey: myPageKeys.likes,
    queryFn: ({ pageParam = 0 }) => fetchMyLikes(pageParam),
    ...createMyPageInfiniteOptions<
      Awaited<ReturnType<typeof fetchMyLikes>>[number]
    >(),
  });
};

export const useMyBookmarks = () => {
  return useInfiniteQuery({
    queryKey: myPageKeys.bookmarks,
    queryFn: ({ pageParam = 0 }) => fetchMyBookmarks(pageParam),
    ...createMyPageInfiniteOptions<
      Awaited<ReturnType<typeof fetchMyBookmarks>>[number]
    >(),
  });
};

export const useMyBookmarkCount = () => {
  return useQuery({
    queryKey: myPageKeys.bookmarkCount,
    queryFn: fetchMyBookmarkCount,
    staleTime: 0,
  });
};
