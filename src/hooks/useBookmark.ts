import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getIsBookmarked, toggleBookmark } from '@/lib/bookmarks';
import { showErrorToast } from '@/lib/toast';

export function useBookmark(postId: string, userId: string) {
  const queryClient = useQueryClient();

  const { data: isBookmarked = false } = useQuery({
    queryKey: ['isBookmarked', postId, userId],
    queryFn: () => getIsBookmarked(postId, userId),
    enabled: !!userId && !!postId,
  });

  const { mutate: toggle } = useMutation({
    mutationFn: () => toggleBookmark(postId, userId, isBookmarked),
    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: ['isBookmarked', postId, userId],
      });
      const previous = queryClient.getQueryData<boolean>([
        'isBookmarked',
        postId,
        userId,
      ]);
      queryClient.setQueryData(['isBookmarked', postId, userId], !isBookmarked);
      return { previous };
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(
        ['isBookmarked', postId, userId],
        context?.previous ?? isBookmarked,
      );
      showErrorToast('저장 처리에 실패했습니다.');
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ['isBookmarked', postId, userId],
      });
      queryClient.invalidateQueries({ queryKey: ['mypage', 'bookmarks'] });
    },
  });

  return { isBookmarked, toggle };
}
