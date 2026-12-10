import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getIsBookmarked, toggleBookmark } from '@/lib/bookmarks';
import { showErrorToast } from '@/lib/toast';

export function useBookmark(postId: string, userId: string) {
  const queryClient = useQueryClient();
  const bookmarkKey = ['isBookmarked', postId, userId] as const;

  const { data: isBookmarked = false } = useQuery({
    queryKey: bookmarkKey,
    queryFn: () => getIsBookmarked(postId, userId),
    enabled: !!userId && !!postId,
    staleTime: 0, // 개인화 데이터
  });

  const { mutate: toggle } = useMutation({
    mutationFn: (currentBookmarked: boolean) =>
      toggleBookmark(postId, userId, currentBookmarked),
    onMutate: async (currentBookmarked) => {
      await queryClient.cancelQueries({ queryKey: bookmarkKey });
      const previous =
        queryClient.getQueryData<boolean>(bookmarkKey) ?? currentBookmarked;
      queryClient.setQueryData(bookmarkKey, !previous);
      return { previous };
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(bookmarkKey, context?.previous ?? isBookmarked);
      showErrorToast('저장 처리에 실패했습니다.');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: bookmarkKey });
      queryClient.invalidateQueries({ queryKey: ['mypage', 'bookmarks'] });
    },
  });

  return {
    isBookmarked,
    toggle: () => toggle(isBookmarked),
  };
}
