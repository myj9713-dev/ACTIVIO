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

  const [searchInput, setSearchInput] = useState(
    resetSearchOnMount ? '' : appliedSearchQuery,
  );
  const prevPathnameRef = useRef(pathname);
  const didMountResetRef = useRef(false);

  useEffect(() => {
    if (prevPathnameRef.current === pathname) {
      return;
    }
    prevPathnameRef.current = pathname;
    setSearchInput('');
  }, [pathname]);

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

  // 마운트 시 1회만 실행: resetSearchOnMount가 true면 진입 시 잔여 ?search= 쿼리 제거 및 입력창 초기화
  useEffect(() => {
    if (!resetSearchOnMount || didMountResetRef.current) {
      return;
    }

    didMountResetRef.current = true;
    setSearchInput('');

    if (searchParams.get('search')) {
      const nextSearchParams = updateSearchParams(searchParams, {
        search: null,
      });
      const nextQueryString = nextSearchParams.toString();
      const nextUrl = nextQueryString
        ? `${pathname}?${nextQueryString}`
        : pathname;

      if (nextUrl !== currentUrl) {
        startTransition(() => {
          router.replace(nextUrl, { scroll: false });
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSearchOnMount]);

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
