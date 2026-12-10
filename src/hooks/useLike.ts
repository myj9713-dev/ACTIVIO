import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getLikesCount, getIsLiked, toggleLike } from '../lib/likes';

export function useLike(postId: string, userId: string) {
  const queryClient = useQueryClient();
  const countKey = ['likeCount', postId] as const;
  const likedKey = ['isLiked', postId, userId] as const;

  const { data: likeCount = 0 } = useQuery({
    queryKey: countKey,
    queryFn: () => getLikesCount(postId),
    enabled: !!postId,
  });

  const { data: isLiked = false } = useQuery({
    queryKey: likedKey,
    queryFn: () => getIsLiked(postId, userId),
    enabled: !!postId && !!userId,
    staleTime: 0, // 개인화 데이터
  });

  const { mutate: toggle } = useMutation({
    mutationFn: (currentLiked: boolean) =>
      toggleLike(postId, userId, currentLiked),
    onMutate: async (currentLiked) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: countKey }),
        queryClient.cancelQueries({ queryKey: likedKey }),
      ]);

      const prevCount = queryClient.getQueryData<number>(countKey) ?? likeCount;
      const prevLiked =
        queryClient.getQueryData<boolean>(likedKey) ?? currentLiked;

      queryClient.setQueryData<boolean>(likedKey, !prevLiked);
      queryClient.setQueryData<number>(
        countKey,
        Math.max(0, prevCount + (prevLiked ? -1 : 1)),
      );

      return { prevCount, prevLiked };
    },
    onError: (_err, _vars, context) => {
      if (!context) return;
      queryClient.setQueryData(countKey, context.prevCount);
      queryClient.setQueryData(likedKey, context.prevLiked);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: countKey });
      queryClient.invalidateQueries({ queryKey: likedKey });
    },
  });

  return {
    likeCount,
    isLiked,
    toggle: () => toggle(isLiked),
  };
}
