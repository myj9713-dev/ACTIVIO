'use client';

import Image from 'next/image';
import { KeyboardEvent, useRef } from 'react';

import { Input } from '../ui/input';
import { cn } from '@/lib/utils';

interface SearchInputProps {
  searchQuery: string;
  setSearchQuery: (_query: string) => void;
  onSearch?: (_nextQuery?: string) => void;
  placeholder?: string;
  inputAriaLabel?: string;
  isPending?: boolean;
}

export default function SearchInput({
  searchQuery,
  setSearchQuery,
  onSearch,
  placeholder = '게시글 검색...',
  inputAriaLabel = '검색어 입력',
  isPending = false,
}: SearchInputProps) {
  const isComposingRef = useRef(false);
  const hasQuery = searchQuery.length > 0;

  const handleTriggerSearch = (overrideQuery?: string) => {
    if (!onSearch || isPending || isComposingRef.current) {
      return;
    }
    onSearch(overrideQuery);
  };

  const handleClearSearch = () => {
    if (isPending) {
      return;
    }
    isComposingRef.current = false;
    setSearchQuery('');
    onSearch?.('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (
      event.key === 'Enter' &&
      !event.nativeEvent.isComposing &&
      !isComposingRef.current
    ) {
      event.preventDefault();
      handleTriggerSearch();
    }
  };

  const rightPaddingClass = isPending
    ? hasQuery
      ? 'pr-24'
      : 'pr-18'
    : hasQuery
      ? 'pr-18'
      : 'pr-11';

  return (
    <div className="relative flex flex-1 items-center">
      <Input
        type="search"
        autoComplete="off"
        placeholder={placeholder}
        aria-label={inputAriaLabel}
        className={cn(
          'h-12 flex-1 bg-input-bg pl-4 [&::-webkit-search-cancel-button]:hidden',
          rightPaddingClass,
        )}
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        onCompositionStart={() => {
          isComposingRef.current = true;
        }}
        onCompositionEnd={(e) => {
          isComposingRef.current = false;
          setSearchQuery(e.currentTarget.value);
        }}
        onKeyDown={handleKeyDown}
      />

      {isPending ? (
        <span
          className={cn(
            'pointer-events-none absolute inline-flex items-center gap-2 text-xs font-medium text-text-secondary',
            hasQuery ? 'right-17' : 'right-10',
          )}
          role="status"
          aria-live="polite"
        >
          <span
            className={cn(
              'size-4 rounded-full border-2 border-zinc-200 border-t-btn-focus',
              'animate-spin',
            )}
            aria-hidden="true"
          />
          <span className="sr-only">검색 결과를 불러오는 중</span>
        </span>
      ) : null}

      {hasQuery ? (
        <button
          type="button"
          onClick={handleClearSearch}
          disabled={isPending}
          aria-label="검색어 지우기"
          className={cn(
            'absolute right-10 z-10 flex size-6 cursor-pointer items-center justify-center rounded-full text-sm font-medium text-text-tertiary transition-colors duration-150',
            'hover:bg-black/10 hover:text-text-primary',
            'disabled:cursor-wait disabled:opacity-50',
          )}
        >
          ×
        </button>
      ) : null}

      <button
        type="button"
        onClick={() => handleTriggerSearch()}
        disabled={isPending}
        aria-label={`${inputAriaLabel} 실행`}
        className={cn(
          'absolute right-2.5 z-10 flex size-7 cursor-pointer items-center justify-center rounded-sm transition-colors duration-150',
          'hover:bg-black/10',
          'disabled:cursor-wait disabled:opacity-50',
        )}
      >
        <Image src="/glasses.svg" alt="" width={18} height={18} />
      </button>
    </div>
  );
}
