import { useState, useRef, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { useDebounce } from '@/hooks/useDebounce';

export function useCommunityListState() {
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const isScrollRestoredRef = useRef(false);
  const debouncedSearch = useDebounce(searchQuery, 300);

  const resetSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  useEffect(() => {
    setSearchQuery('');
  }, [pathname]);

  return {
    searchQuery,
    setSearchQuery,
    resetSearch,
    debouncedSearch,
    hoveredSlug,
    setHoveredSlug,
    isScrollRestoredRef,
  };
}
