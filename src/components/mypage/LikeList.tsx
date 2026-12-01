'use client';

import { useMyLikes } from '@/hooks/useMyPage';
import PostListBase from '@/components/common/PostListBase';

export default function LikeList() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useMyLikes();

  return (
    <PostListBase
      data={data}
      fetchNextPage={fetchNextPage}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      isLoading={isLoading}
      emptyMessage="아직 좋아요한 게시글이 없어요"
    />
  );
}
