'use client';

import SearchInput from '@/components/common/SearchInput';
import { cn } from '@/lib/utils';

interface AdminTableToolbarProps<TFilter extends string> {
  filters: readonly {
    label: string;
    value: TFilter;
  }[];
  activeFilter: TFilter;
  onFilterChange: (_value: TFilter) => void;
  searchQuery: string;
  onSearchQueryChange: (_value: string) => void;
  onSearch?: (_nextQuery?: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  isPending?: boolean;
}

export default function AdminTableToolbar<TFilter extends string>({
  filters,
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchQueryChange,
  onSearch,
  searchPlaceholder,
  searchAriaLabel = '검색어 입력',
  isPending = false,
}: AdminTableToolbarProps<TFilter>) {
  return (
    <section
      className="sticky top-16 z-20 w-full max-w-7xl px-4 py-3 sm:px-6 md:static md:py-4"
      style={{ background: 'var(--color-bg-page)' }}
      aria-label="데이터 검색 및 필터"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => {
            const isActive = activeFilter === filter.value;

            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => onFilterChange(filter.value)}
                aria-label={`${filter.label} 필터`}
                aria-pressed={isActive}
                disabled={isPending}
                className={cn(
                  'h-10 min-w-[72px] cursor-pointer rounded-md border px-3 py-1.5 text-sm font-medium transition-colors duration-200 sm:h-12 sm:min-w-[84px] sm:px-4 sm:py-2 disabled:cursor-wait disabled:opacity-70',
                  isActive
                    ? 'bg-btn-focus text-btn-focus-text'
                    : 'bg-btn-basic text-btn-text hover:bg-btn-focus hover:text-btn-focus-text',
                )}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        <div className="w-full sm:w-auto">
          <SearchInput
            searchQuery={searchQuery}
            setSearchQuery={onSearchQueryChange}
            onSearch={onSearch}
            placeholder={searchPlaceholder}
            inputAriaLabel={searchAriaLabel}
            isPending={isPending}
          />
        </div>
      </div>
    </section>
  );
}
