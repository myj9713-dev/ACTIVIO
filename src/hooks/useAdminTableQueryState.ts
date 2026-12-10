'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import {
  parseEnumParam,
  parsePositiveIntParam,
  updateSearchParams,
} from '@/lib/urlSearchParams';

type NavigationMode = 'push' | 'replace';

interface UseAdminTableQueryStateOptions<TFilter extends string> {
  filterParamName: string;
  defaultFilter: TFilter;
  validFilters: readonly TFilter[];
  defaultPage?: number;
  defaultSearch?: string;
  resetSearchOnFilterChange?: boolean;
  resetSearchOnMount?: boolean;
  navigationMode?: {
    page?: NavigationMode;
    filter?: NavigationMode;
    search?: NavigationMode;
  };
}

interface SetFilterOptions {
  resetPage?: boolean;
}

export function useAdminTableQueryState<TFilter extends string>({
  filterParamName,
  defaultFilter,
  validFilters,
  defaultPage = 1,
  defaultSearch = '',
  resetSearchOnFilterChange = false,
  resetSearchOnMount = false,
  navigationMode,
}: UseAdminTableQueryStateOptions<TFilter>) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const pageParamState = useMemo(
    () => parsePositiveIntParam(searchParams.get('page'), defaultPage),
    [defaultPage, searchParams],
  );
  const currentPage = pageParamState.value;

  const appliedFilter = useMemo(
    () =>
      parseEnumParam(
        searchParams.get(filterParamName),
        validFilters,
        defaultFilter,
      ),
    [defaultFilter, filterParamName, searchParams, validFilters],
  );
  const [optimisticFilter, setOptimisticFilter] = useState(appliedFilter);
  const activeFilter = isPending ? optimisticFilter : appliedFilter;

  const appliedSearchQuery = useMemo(
    () => searchParams.get('search') ?? defaultSearch,
    [defaultSearch, searchParams],
  );

  const [searchInput, setSearchInput] = useState('');
  const prevPathnameRef = useRef<string | null>(null);

  useEffect(() => {
    const isPathnameChanged =
      prevPathnameRef.current !== null && prevPathnameRef.current !== pathname;
    prevPathnameRef.current = pathname;

    if (isPathnameChanged || resetSearchOnMount) {
      setSearchInput('');
    }

    if (resetSearchOnMount && searchParams.get('search')) {
      const nextSearchParams = updateSearchParams(searchParams, {
        search: null,
      });
      const nextQueryString = nextSearchParams.toString();
      const nextUrl = nextQueryString
        ? `${pathname}?${nextQueryString}`
        : pathname;

      if (
        nextUrl !==
        `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`
      ) {
        startTransition(() => {
          router.replace(nextUrl, { scroll: false });
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, resetSearchOnMount]);

  useEffect(() => {
    if (!isPending) {
      setOptimisticFilter(appliedFilter);
    }
  }, [appliedFilter, isPending]);

  const currentQueryString = searchParams.toString();
  const currentUrl = currentQueryString
    ? `${pathname}?${currentQueryString}`
    : pathname;

  const navigateWithSearchParams = useCallback(
    (
      updates: Record<string, string | null | undefined>,
      mode: NavigationMode = 'replace',
      useTransitionWrap = true,
    ) => {
      const nextSearchParams = updateSearchParams(searchParams, updates);
      const nextQueryString = nextSearchParams.toString();
      const nextUrl = nextQueryString
        ? `${pathname}?${nextQueryString}`
        : pathname;

      if (nextUrl === currentUrl) {
        return;
      }

      const run = () => {
        if (mode === 'push') {
          router.push(nextUrl, { scroll: false });
        } else {
          router.replace(nextUrl, { scroll: false });
        }
      };

      if (useTransitionWrap) {
        startTransition(run);
      } else {
        run();
      }
    },
    [currentUrl, pathname, router, searchParams],
  );

  // 페이지 파라미터 정규화
  useEffect(() => {
    if (!pageParamState.shouldNormalize) {
      return;
    }

    navigateWithSearchParams(
      {
        page: pageParamState.normalizedValue,
      },
      'replace',
      false,
    );
  }, [navigateWithSearchParams, pageParamState]);

  const setPage = useCallback(
    (page: number) => {
      const nextPage = Math.max(page, 1);

      navigateWithSearchParams(
        {
          page: nextPage <= 1 ? null : String(nextPage),
        },
        navigationMode?.page ?? 'push',
        true,
      );
    },
    [navigateWithSearchParams, navigationMode?.page],
  );

  const setFilter = useCallback(
    (nextFilter: TFilter, options?: SetFilterOptions) => {
      const shouldResetPage = options?.resetPage ?? true;
      const nextSearch =
        resetSearchOnFilterChange && searchInput.trim() !== ''
          ? null
          : undefined;

      setOptimisticFilter(nextFilter);
      navigateWithSearchParams(
        {
          [filterParamName]:
            nextFilter === defaultFilter ? null : String(nextFilter),
          ...(shouldResetPage ? { page: null } : {}),
          ...(resetSearchOnFilterChange ? { search: nextSearch } : {}),
        },
        navigationMode?.filter ?? 'push',
        true,
      );

      if (resetSearchOnFilterChange) {
        setSearchInput('');
      }
    },
    [
      defaultFilter,
      filterParamName,
      navigateWithSearchParams,
      navigationMode?.filter,
      resetSearchOnFilterChange,
      searchInput,
    ],
  );

  const commitSearch = useCallback(
    (overrideQuery?: string) => {
      if (isPending) {
        return;
      }

      const sourceQuery =
        typeof overrideQuery === 'string' ? overrideQuery : searchInput;
      const trimmed = sourceQuery.trim();
      const nextSearch = trimmed === '' ? null : trimmed;

      navigateWithSearchParams(
        {
          search: nextSearch,
          page: null,
        },
        navigationMode?.search ?? 'replace',
        true,
      );
    },
    [isPending, navigateWithSearchParams, navigationMode?.search, searchInput],
  );

  return {
    currentPage,
    activeFilter,
    searchQuery: searchInput,
    appliedSearchQuery,
    isPending,
    setPage,
    setFilter,
    setSearchQuery: setSearchInput,
    commitSearch,
  };
}
