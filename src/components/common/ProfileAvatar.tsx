'use client';

import Image from 'next/image';
import { useState } from 'react';

interface ProfileAvatarProps {
  src?: string | null;
  nickname?: string | null;
  seed?: string;
  size?: number; // px 기준 크기 (next/image 최적화 및 aspect ratio 유지)
  sizeClassName?: string;
  textClassName?: string;
}

const AVATAR_BG_COLORS = [
  'bg-rose-600 text-white',
  'bg-amber-600 text-white',
  'bg-emerald-600 text-white',
  'bg-sky-600 text-white',
  'bg-indigo-600 text-white',
  'bg-violet-600 text-white',
  'bg-teal-600 text-white',
];

function getInitial(nickname?: string | null): string {
  const trimmed = nickname?.trim();
  if (!trimmed) return '?';
  return Array.from(trimmed)[0].toUpperCase();
}

function getColorClass(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }
  const idx = Math.abs(hash) % AVATAR_BG_COLORS.length;
  return AVATAR_BG_COLORS[idx];
}

export function ProfileAvatar({
  src,
  nickname,
  seed,
  size = 64,
  sizeClassName = 'h-16 w-16',
  textClassName = 'text-xl font-semibold',
}: ProfileAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const [prevSrc, setPrevSrc] = useState(src);

  if (prevSrc !== src) {
    setPrevSrc(src);
    setImgError(false);
  }

  const initial = getInitial(nickname);
  const colorKey = (nickname?.trim() || seed || initial).toLowerCase();
  const colorClass = getColorClass(colorKey);
  const showImage = Boolean(src) && !imgError;

  if (showImage && src) {
    const isLocalPreview = src.startsWith('blob:') || src.startsWith('data:');

    return (
      <div
        className={`${sizeClassName} relative shrink-0 overflow-hidden rounded-full border border-white/10`}
      >
        <Image
          src={src}
          alt={nickname ? `${nickname} 프로필 이미지` : '프로필 이미지'}
          width={size}
          height={size}
          unoptimized={isLocalPreview}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={nickname ? `${nickname} 기본 프로필` : '기본 프로필'}
      className={`${sizeClassName} ${colorClass} ${textClassName} inline-flex shrink-0 items-center justify-center rounded-full select-none`}
    >
      {initial}
    </div>
  );
}
