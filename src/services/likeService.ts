import { getSupabaseBrowserClient } from '@/lib/supabase/client';

export interface LikedPost {
  id: string;
  title: string;
  content: string;
  category: string;
  created_at: string;
  comment_count: number;
  liked_at: string;
}

interface LikedPostRow {
  id: string;
  title: string;
  content: string;
  category: string;
  created_at: string;
  active_comment_counts: { count: number }[];
}

interface LikeRow {
  created_at: string;
  posts: LikedPostRow | null;
}

export async function fetchMyLikes(page = 0): Promise<LikedPost[]> {
  const PAGE_SIZE = 10;
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('likes')
    .select(
      'created_at, posts(id, title, content, category, created_at, active_comment_counts(count))',
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

  if (error || !data) return [];

  const rows = data as unknown as LikeRow[];

  return rows
    .filter(
      (item): item is LikeRow & { posts: LikedPostRow } => item.posts !== null,
    )
    .map((item) => ({
      id: item.posts.id,
      title: item.posts.title,
      content: item.posts.content,
      category: item.posts.category,
      created_at: item.posts.created_at,
      comment_count: item.posts.active_comment_counts?.[0]?.count ?? 0,
      liked_at: item.created_at,
    }));
}

export async function fetchMyLikeCount(): Promise<number> {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return 0;

  const { count } = await supabase
    .from('likes')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id);

  return count ?? 0;
}
