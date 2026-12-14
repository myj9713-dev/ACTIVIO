import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { Profile } from '@/types/user';
import { ProfileUpdateForm, MyPost } from '@/types/mypage';
import { normalizeSportSlug } from '@/constants/sports';
import {
  MIN_NICKNAME_LENGTH,
  NICKNAME_MIN_LENGTH_MESSAGE,
} from '@/constants/user';
import { uploadAvatarImage, removeAvatarByUrl } from '@/services/avatarService';

async function getAuthUser() {
  const {
    data: { user },
  } = await getSupabaseBrowserClient().auth.getUser();
  if (!user) throw new Error('로그인이 필요합니다.');
  return user;
}

interface PostQueryRow {
  id: string;
  title: string;
  content: string;
  category: string;
  image_url: string;
  view_count: number;
  status: string;
  deleted_at: string | null;
  created_at: string;
  profiles: { nickname: string; avatar_url: string } | null;
  active_comment_counts: { count: number }[];
}

export async function fetchMyProfile(): Promise<Profile> {
  const user = await getAuthUser();

  const { data, error } = await getSupabaseBrowserClient()
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) throw error;
  return {
    ...data,
    sports: normalizeSportSlug(data.sports),
  };
}

export async function updateMyProfile(
  form: ProfileUpdateForm,
): Promise<Profile> {
  const user = await getAuthUser();
  const { avatarFile, removeAvatar, ...profileFields } = form;
  const nickname = profileFields.nickname.trim();

  if (nickname.length < MIN_NICKNAME_LENGTH) {
    throw new Error(NICKNAME_MIN_LENGTH_MESSAGE);
  }

  const nicknameCheckParams = new URLSearchParams({
    nickname,
    excludeUserId: user.id,
  });
  const nicknameCheckResponse = await fetch(
    `/api/check-nickname?${nicknameCheckParams.toString()}`,
  );
  const nicknameCheckData = await nicknameCheckResponse.json();

  if (!nicknameCheckResponse.ok) {
    throw new Error(
      nicknameCheckData.error ?? '닉네임 확인 중 오류가 발생했습니다.',
    );
  }
  if (!nicknameCheckData.available) {
    throw new Error('이미 사용 중인 닉네임입니다.');
  }

  const normalizedSports = normalizeSportSlug(profileFields.sports);
  const previousAvatarUrl = profileFields.avatar_url;
  let nextAvatarUrl: string | null = previousAvatarUrl;
  let newlyUploadedUrl: string | null = null;

  if (avatarFile) {
    newlyUploadedUrl = await uploadAvatarImage(user.id, avatarFile);
    nextAvatarUrl = newlyUploadedUrl;
  } else if (removeAvatar) {
    nextAvatarUrl = null;
  }

  const { data, error } = await getSupabaseBrowserClient()
    .from('profiles')
    .update({
      ...profileFields,
      nickname,
      sports: normalizedSports,
      avatar_url: nextAvatarUrl,
    })
    .eq('id', user.id)
    .select('*')
    .single();

  if (error) {
    if (newlyUploadedUrl) {
      await removeAvatarByUrl(newlyUploadedUrl);
    }
    throw error;
  }

  if (
    previousAvatarUrl &&
    previousAvatarUrl !== nextAvatarUrl &&
    (avatarFile || removeAvatar)
  ) {
    await removeAvatarByUrl(previousAvatarUrl);
  }

  return {
    ...data,
    sports: normalizeSportSlug(data.sports),
  };
}

export async function fetchMyPosts(page: number): Promise<MyPost[]> {
  const user = await getAuthUser();

  const limit = 10;
  const from = page * limit;
  const to = from + limit - 1;

  const { data, error } = await getSupabaseBrowserClient()
    .from('posts')
    .select(
      `
      id,
      title,
      content,
      category,
      image_url,
      status,
      deleted_at,
      created_at,
      profiles (
        nickname,
        avatar_url
      ),
      active_comment_counts (count)
    `,
    )
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw error;

  const rows = (data ?? []) as unknown as PostQueryRow[];

  return rows
    .filter((post) => post.deleted_at === null && post.status === 'published')
    .map((post) => ({
      id: post.id,
      title: post.title,
      content: post.content,
      category: post.category,
      image_url: post.image_url,
      view_count: post.view_count,
      created_at: post.created_at,
      nickname: post.profiles?.nickname ?? '',
      avatar_url: post.profiles?.avatar_url ?? '',
      comment_count: post.active_comment_counts?.[0]?.count ?? 0,
    }));
}

export async function deleteMyAccount(): Promise<void> {
  const user = await getAuthUser();

  const res = await fetch('/api/delete-account', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: user.id }),
  });

  if (!res.ok) throw new Error('회원탈퇴에 실패했습니다.');

  await getSupabaseBrowserClient().auth.signOut();
}

export async function fetchMyPostCount(): Promise<number> {
  const {
    data: { user },
  } = await getSupabaseBrowserClient().auth.getUser();
  if (!user) return 0;

  const { count } = await getSupabaseBrowserClient()
    .from('posts')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .eq('status', 'published');

  return count ?? 0;
}

export async function fetchMyCommentCount(): Promise<number> {
  const {
    data: { user },
  } = await getSupabaseBrowserClient().auth.getUser();
  if (!user) return 0;

  const { data: posts } = await getSupabaseBrowserClient()
    .from('posts')
    .select('id')
    .is('deleted_at', null)
    .eq('status', 'published');

  if (!posts || posts.length === 0) return 0;

  const postIds = (posts as { id: string }[]).map((p) => p.id);

  const { count } = await getSupabaseBrowserClient()
    .from('comments')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .in('post_id', postIds)
    .is('deleted_at', null);

  return count ?? 0;
}
