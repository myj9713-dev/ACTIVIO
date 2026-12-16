'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { showErrorToast } from '@/lib/toast';

interface ImageUploadProps {
  preview: string | null;
  onChange: (_file: File, _previewUrl: string) => void;
  onRemove?: () => void;
  label?: string;
}

export default function ImageUpload({
  preview,
  onChange,
  onRemove,
  label = '이미지 (선택)',
}: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      showErrorToast('파일 용량은 10MB를 초과할 수 없습니다.');
      e.target.value = '';
      return;
    }
    onChange(file, URL.createObjectURL(file));
  };

  const handleRemoveClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onRemove?.();
    window.requestAnimationFrame(() => {
      fileInputRef.current?.focus();
    });
  };

  return (
    <div
      className="rounded-xl p-4 mb-4"
      style={{
        background: 'var(--color-bg-surface)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
      }}
    >
      <p
        className="text-sm mb-2"
        style={{ color: 'var(--color-text-tertiary)' }}
      >
        {label}
      </p>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={label}
        tabIndex={-1}
        onChange={handleChange}
      />

      <div className="relative">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label={preview ? `${label} 변경` : `${label} 업로드`}
          className="block w-full text-left cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        >
          {preview ? (
            <div className="relative w-full h-48 rounded-lg overflow-hidden">
              <Image
                src={preview}
                alt="업로드한 이미지 미리보기"
                fill={true}
                className="object-cover"
              />
            </div>
          ) : (
            <div
              className="flex flex-col items-center justify-center h-32 rounded-lg border-2 border-dashed"
              style={{
                background: 'var(--color-bg-tint)',
                borderColor: 'var(--color-border-medium)',
              }}
            >
              <span
                className="text-2xl mb-1"
                style={{ color: 'var(--color-text-hint)' }}
              >
                ↑
              </span>
              <p
                className="text-sm"
                style={{ color: 'var(--color-text-tertiary)' }}
              >
                클릭하여 이미지 업로드
              </p>
              <p
                className="text-xs"
                style={{ color: 'var(--color-text-hint)' }}
              >
                JPG, PNG, GIF (최대 10MB)
              </p>
            </div>
          )}
        </button>

        {preview && onRemove && (
          <button
            type="button"
            onClick={handleRemoveClick}
            aria-label="이미지 삭제"
            className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer text-sm leading-none bg-black/70 text-white hover:bg-black/85 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'rgba(255, 255, 255, 0.25)',
            }}
          >
            ✕
          </button>
        )}
      </div>

      {!preview && (
        <p className="text-xs mt-2" style={{ color: 'var(--color-text-hint)' }}>
          이미지를 선택하지 않으면 기본 이미지가 표시됩니다.
        </p>
      )}
    </div>
  );
}
