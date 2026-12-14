'use client';

import { useRef } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { validateAvatarFile } from '@/services/avatarService';
import { showErrorToast } from '@/lib/toast';

interface AvatarPickerFieldProps {
  previewUrl: string | null;
  nickname?: string;
  seed?: string;
  hasImage: boolean;
  onSelectFile: (file: File) => void;
  onRemoveImage: () => void;
  helperText?: string;
}

export function AvatarPickerField({
  previewUrl,
  nickname,
  seed,
  hasImage,
  onSelectFile,
  onRemoveImage,
  helperText = '선택하지 않으면 입력한 닉네임 첫 글자로 기본 프로필이 생성됩니다. (JPG, PNG, WEBP · 최대 3MB)',
}: AvatarPickerFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      showErrorToast(validationError);
      e.target.value = '';
      return;
    }

    onSelectFile(file);
    e.target.value = '';
  };

  const handleRemove = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onRemoveImage();
  };

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border-default bg-bg-secondary/50 p-4">
      <ProfileAvatar
        key={previewUrl ?? nickname ?? seed}
        src={previewUrl}
        nickname={nickname}
        seed={seed}
        size={64}
        sizeClassName="h-16 w-16"
        textClassName="text-xl font-bold"
      />
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border-default bg-bg-primary px-3.5 py-2 text-sm font-medium text-text-primary hover:opacity-90 transition cursor-pointer"
        >
          <Camera className="h-4 w-4" />
          {hasImage ? '이미지 변경' : '이미지 선택'}
        </button>

        {hasImage && (
          <button
            type="button"
            onClick={handleRemove}
            className="inline-flex items-center gap-1.5 rounded-xl border border-danger/40 px-3.5 py-2 text-sm font-medium text-danger hover:bg-danger/10 transition cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            삭제
          </button>
        )}

        <p className="w-full text-xs text-text-secondary mt-1">{helperText}</p>
      </div>
    </div>
  );
}
