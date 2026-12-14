import { getSupabaseBrowserClient } from '@/lib/supabase/client';

const BUCKET_NAME = 'avatars';
const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return 'JPG, PNG, WEBP 형식의 이미지만 업로드할 수 있습니다.';
  }
  if (file.size > MAX_FILE_SIZE) {
    return '프로필 이미지는 3MB 이하만 등록할 수 있습니다.';
  }
  return null;
}

function getExtension(file: File): string {
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return 'jpg';
}

export async function uploadAvatarImage(
  userId: string,
  file: File,
): Promise<string> {
  const validationError = validateAvatarFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const supabase = getSupabaseBrowserClient();
  const ext = getExtension(file);
  const filePath = `${userId}/${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error('프로필 이미지 업로드에 실패했습니다.');
  }

  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function removeAvatarByUrl(
  avatarUrl?: string | null,
): Promise<void> {
  if (!avatarUrl) return;

  try {
    const parsed = new URL(avatarUrl);
    const marker = `/object/public/${BUCKET_NAME}/`;
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return;

    const storagePath = decodeURIComponent(
      parsed.pathname.slice(idx + marker.length),
    );
    if (!storagePath) return;

    const supabase = getSupabaseBrowserClient();
    await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
  } catch {
    // 잘못된 URL 형식이거나 외부 소셜 아바타인 경우 무시
  }
}
