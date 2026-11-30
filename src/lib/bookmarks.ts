import { getSupabaseBrowserClient } from './supabase/client';

export async function getIsBookmarked(
  postId: string,
  userId: string,
): Promise<boolean> {
  if (!postId || !userId) return false;

  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('bookmarks')
    .select('id')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return !!data;
}

export async function toggleBookmark(
  postId: string,
  userId: string,
  isBookmarked: boolean,
): Promise<void> {
  if (!postId || !userId) {
    throw new Error('INVALID_BOOKMARK_PARAMS');
  }

  const supabase = getSupabaseBrowserClient();

  if (isBookmarked) {
    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);

    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('bookmarks')
      .insert({ post_id: postId, user_id: userId });

    if (error) throw error;
  }
}
