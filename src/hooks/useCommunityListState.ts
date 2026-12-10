import { useState, useRef, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { useDebounce } from '@/hooks/useDebounce';

export function useCommunityListState() {
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const isScrollRestoredRef = useRef(false);
  const debouncedSearch = useDebounce(searchQuery, 300);

  const commitSearch = useCallback(
    (overrideQuery?: string) => {
      const target =
        typeof overrideQuery === 'string' ? overrideQuery : searchQuery;
      setSubmittedSearch(target.trim());
    },
    [searchQuery],
  );

  const resetSearch = useCallback(() => {
    setSearchQuery('');
    setSubmittedSearch('');
  }, []);

  useEffect(() => {
    setSearchQuery('');
    setSubmittedSearch('');
  }, [pathname]);

  return {
    searchQuery,
    setSearchQuery,
    submittedSearch,
    setSubmittedSearch,
    commitSearch,
    resetSearch,
    debouncedSearch,
    hoveredSlug,
    setHoveredSlug,
    isScrollRestoredRef,
  };
}
