'use client';

import { useRef } from 'react';
import { showErrorToast } from '@/lib/toast';

interface VideoUploadProps {
  preview: string | null;
  onChange: (_file: File, _previewUrl: string) => void;
  onRemove?: () => void;
}

export default function VideoUpload({
  preview,
  onChange,
  onRemove,
}: VideoUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      showErrorToast('동영상 용량은 50MB를 초과할 수 없습니다.');
      e.target.value = '';
      return;
    }
    onChange(file, URL.createObjectURL(file));
  };

  const handleRemoveClick = () => {
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    onRemove?.();
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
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
        동영상 (선택)
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        className="sr-only"
        aria-label="동영상 업로드"
        tabIndex={-1}
        onChange={handleChange}
      />

      {preview ? (
        <div className="relative rounded-lg overflow-hidden">
          <video
            src={preview}
            controls
            className="w-full max-h-72 rounded-lg bg-black"
          />
          {onRemove && (
            <button
              type="button"
              onClick={handleRemoveClick}
              aria-label="동영상 삭제"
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
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-label="동영상 업로드"
          className="block w-full text-left cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        >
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
              ▶
            </span>
            <p
              className="text-sm"
              style={{ color: 'var(--color-text-tertiary)' }}
            >
              클릭하여 동영상 업로드
            </p>
            <p className="text-xs" style={{ color: 'var(--color-text-hint)' }}>
              MP4, MOV, WEBM (최대 50MB)
            </p>
          </div>
        </button>
      )}
    </div>
  );
}
