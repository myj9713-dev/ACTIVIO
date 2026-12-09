'use client';

import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';

interface ThemeToggleProps {
  className?: string;
  variant?: 'default' | 'header';
}

export default function ThemeToggle({
  className = '',
  variant = 'default',
}: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const variantClasses =
    variant === 'header'
      ? 'border border-white/10 bg-white/[0.05] text-[#d1d5db] hover:bg-white/[0.09] hover:text-white light:border-black/[0.1] light:bg-black/[0.04] light:text-[#374151] light:hover:bg-black/[0.08] light:hover:text-[#0f1117]'
      : 'border border-white/15 bg-zinc-900/80 text-zinc-100 hover:bg-zinc-900/95 light:border-black/[0.12] light:bg-white/90 light:text-[#0f1117] light:hover:bg-white backdrop-blur-xs shadow-xs';

  if (!mounted) {
    return (
      <div
        className={`h-9 w-9 rounded-lg animate-pulse ${variantClasses} ${className}`}
        aria-hidden="true"
      />
    );
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
      className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition-colors duration-200 ${variantClasses} ${className}`}
    >
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
