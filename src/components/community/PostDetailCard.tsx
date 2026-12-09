import { timeAgo } from '@/utils/timeAgo';
import Image from 'next/image';
import { categoryMap } from '@/constants/categoryMap';
import { ProfileActionMenu } from '@/components/chat/ProfileActionMenu';

export interface PostDetailCardData {
  user_id?: string | null;
  nickname: string;
  avatar_url?: string | null;
  category?: string | null;
  created_at: string;
  title: string;
  image_url?: string | null;
  video_url?: string | null;
  content: string;
  commentCount: number;
}

interface PostDetailCardProps {
  post: PostDetailCardData;
  currentUserId?: string | null;
  headerActions?: React.ReactNode;
  likeAction?: React.ReactNode;
  bookmarkAction?: React.ReactNode;
}

export default function PostDetailCard({
  post,
  currentUserId,
  headerActions,
  likeAction,
  bookmarkAction,
}: PostDetailCardProps) {
  const badge = categoryMap[post.category ?? ''] ?? categoryMap.personal;

  const authorContent = (
    <div className="flex cursor-pointer items-center gap-3 text-left">
      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white/[0.08]">
        <Image
          src={post.avatar_url || '/basic.svg'}
          alt={`${post.nickname} 프로필 이미지`}
          width={40}
          height={40}
          className="h-full w-full cursor-pointer object-cover"
        />
      </div>
      <span className="cursor-pointer text-sm font-semibold text-text-primary hover:underline">
        {post.nickname}
      </span>
    </div>
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-bg-surface">
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <div className="flex items-center gap-3">
          {post.user_id ? (
            <ProfileActionMenu
              targetUserId={post.user_id}
              nickname={post.nickname}
              currentUserId={currentUserId}
            >
              {authorContent}
            </ProfileActionMenu>
          ) : (
            authorContent
          )}

          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge.badgeClass}`}
              >
                {badge.label}
              </span>
            </div>
            <p
              className="mt-0.5 flex items-center gap-1 text-xs text-text-secondary"
              suppressHydrationWarning
            >
              <Image
                src="/postTime.svg"
                alt=""
                aria-hidden="true"
                width={11}
                height={11}
                className="opacity-50"
              />
              {timeAgo(post.created_at)}
            </p>
          </div>
        </div>
        {headerActions && (
          <div className="flex items-center gap-1 [&_button]:cursor-pointer">
            {headerActions}
          </div>
        )}
      </div>

      <div className="px-5 pb-3">
        <h1 className="text-lg font-bold text-text-primary">{post.title}</h1>
      </div>

      {post.image_url && (
        <div className="px-5 pb-4">
          <div className="overflow-hidden rounded-xl">
            <Image
              src={post.image_url}
              alt={`${post.title} 게시글 이미지`}
              width={800}
              height={400}
              className="max-h-72 w-full object-cover"
            />
          </div>
        </div>
      )}

      {post.video_url && (
        <div className="px-5 pb-4">
          <div className="overflow-hidden rounded-xl bg-black">
            <video src={post.video_url} controls className="max-h-96 w-full" />
          </div>
        </div>
      )}

      <div className="px-5 pb-5">
        <p className="whitespace-pre-line text-sm leading-relaxed text-text-primary">
          {post.content}
        </p>
      </div>

      <div className="flex items-center gap-4 border-t border-white/[0.06] px-5 py-3">
        {likeAction}

        <div className="flex items-center gap-1.5 text-xs text-text-secondary">
          <Image
            src="/postComment.svg"
            alt=""
            aria-hidden="true"
            width={16}
            height={16}
          />
          <span>댓글 {post.commentCount}</span>
        </div>

        {bookmarkAction && (
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            {bookmarkAction}
          </div>
        )}
      </div>
    </div>
  );
}
