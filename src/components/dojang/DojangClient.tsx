'use client';
import {
  type KeyboardEvent,
  useState,
  useRef,
  useCallback,
  useEffect,
} from 'react';
import { usePathname } from 'next/navigation';
import { Search, MapPin } from 'lucide-react';
import Script from 'next/script';

interface KakaoPlace {
  id: string;
  place_name: string;
  address_name: string;
  phone: string;
  place_url: string;
  category_name: string;
  x: string;
  y: string;
  distance?: string;
}

interface NaverInfoWindowLike {
  close: () => void;
  open: (_map: naver.maps.Map, _anchor: naver.maps.Marker) => void;
}

const SPORT_KEYWORDS = ['유도', '주짓수', '복싱', 'MMA', '레슬링', '태권도'];

function parseTags(categoryName: string, placeName: string): string[] {
  const tags: string[] = [];
  const lower = (categoryName + ' ' + placeName).toLowerCase();
  if (lower.includes('주짓수') || lower.includes('bjj')) tags.push('BJJ');
  if (lower.includes('nogi') || lower.includes('노기')) tags.push('NOGI');
  if (lower.includes('유도')) tags.push('유도');
  if (lower.includes('레슬링')) tags.push('레슬링');
  if (lower.includes('복싱') || lower.includes('boxing')) tags.push('복싱');
  if (lower.includes('태권도')) tags.push('태권도');
  if (lower.includes('mma') || lower.includes('종합격투')) tags.push('MMA');
  if (lower.includes('무에타이') || lower.includes('킥복싱'))
    tags.push('무에타이');
  if (tags.length === 0) tags.push('도장');
  return tags.slice(0, 3);
}

function formatDistance(dist?: string): string {
  if (!dist) return '';
  const m = parseInt(dist, 10);
  if (isNaN(m)) return '';
  if (m < 1000) return `${m}m`;
  return `${(m / 1000).toFixed(1)}km`;
}

export default function DojangClient() {
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const isComposingRef = useRef(false);

  const [dojangs, setDojangs] = useState<KakaoPlace[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<naver.maps.Map | undefined>(undefined);
  const markersRef = useRef<naver.maps.Marker[]>([]);
  const infoWindowRef = useRef<NaverInfoWindowLike | undefined>(undefined);
  const cardListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchQuery('');
    setHasSearched(false);
  }, [pathname]);

  const buildInfoWindowHTML = useCallback((place: KakaoPlace): string => {
    const esc = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const dist = formatDistance(place.distance);
    const kakaoUrl =
      place.place_url || `https://place.map.kakao.com/${place.id}`;
    return `<div style="background:#1e1e1e;border:1px solid rgba(255,255,255,0.12);border-radius:12px;padding:14px 16px;min-width:180px;max-width:240px;box-shadow:0 8px 24px rgba(0,0,0,0.45);position:relative;font-family:inherit;">
      <button onclick="if(window.__closeIW)window.__closeIW();" style="position:absolute;top:8px;right:8px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.1);border-radius:50%;width:20px;height:20px;color:rgba(255,255,255,0.5);cursor:pointer;font-size:11px;line-height:20px;padding:0;">✕</button>
      <div style="font-size:13px;font-weight:700;color:#f0f0f0;margin-bottom:4px;padding-right:24px;">${esc(place.place_name)}</div>
      ${place.address_name ? `<div style="font-size:11px;color:#9ca3af;margin-bottom:2px;">${esc(place.address_name)}</div>` : ''}
      ${dist ? `<div style="font-size:10px;color:#6b7280;margin-bottom:8px;">${dist}</div>` : '<div style="margin-bottom:8px;"></div>'}
      <a href="${esc(kakaoUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;color:#60a5fa;text-decoration:none;">카카오맵에서 보기 →</a>
    </div>`;
  }, []);

  const clearMarkers = useCallback(() => {
    if (infoWindowRef.current) infoWindowRef.current.close();
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
  }, []);

  const displayMarkers = useCallback(
    (places: KakaoPlace[]) => {
      clearMarkers();
      if (!places.length || !mapInstance.current) return;

      mapInstance.current.setCenter(
        new window.naver.maps.LatLng(Number(places[0].y), Number(places[0].x)),
      );
      mapInstance.current.setZoom(13);

      places.forEach((place) => {
        const marker = new window.naver.maps.Marker({
          position: new window.naver.maps.LatLng(
            Number(place.y),
            Number(place.x),
          ),
          map: mapInstance.current,
          title: place.place_name,
        });

        window.naver.maps.Event.addListener(marker, 'click', () => {
          if (infoWindowRef.current) infoWindowRef.current.close();
          const NaverMaps = window.naver.maps as unknown as {
            InfoWindow: new (
              _opts: Record<string, unknown>,
            ) => NaverInfoWindowLike;
            Point: new (_x: number, _y: number) => unknown;
          };
          const iw = new NaverMaps.InfoWindow({
            content: buildInfoWindowHTML(place),
            borderWidth: 0,
            disableAnchor: false,
            backgroundColor: 'transparent',
            pixelOffset: new NaverMaps.Point(0, -6),
          });
          (window as typeof window & { __closeIW?: () => void }).__closeIW =
            () => iw.close();
          iw.open(mapInstance.current!, marker);
          infoWindowRef.current = iw;
          setSelectedId(place.id);
        });

        markersRef.current.push(marker);
      });
    },
    [clearMarkers, buildInfoWindowHTML],
  );

  const fetchKakaoKeywords = useCallback(
    async (keywords: string[], extraParams = '') => {
      const headers = {
        Authorization: `KakaoAK ${process.env.NEXT_PUBLIC_KAKAO_LOCAL_API_KEY}`,
      };
      const results = await Promise.allSettled(
        keywords.map((kw) =>
          fetch(
            `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(kw)}${extraParams}&size=15`,
            { headers },
          ).then((r) => r.json()),
        ),
      );
      const seen = new Set<string>();
      return results
        .flatMap((r) => {
          if (r.status !== 'fulfilled') return [];
          return (r.value.documents ?? []) as KakaoPlace[];
        })
        .filter((doc) => {
          if (seen.has(doc.id)) return false;
          seen.add(doc.id);
          return true;
        });
    },
    [],
  );

  const fetchByLocation = useCallback(
    async (lat: number, lng: number) => {
      setIsLoading(true);
      try {
        const docs = await fetchKakaoKeywords(
          SPORT_KEYWORDS,
          `&x=${lng}&y=${lat}&radius=5000`,
        );
        setDojangs(docs);
        setSelectedId(null);
        setShowDetail(false);
        displayMarkers(docs);
      } catch {
        // silent
      } finally {
        setIsLoading(false);
        setIsLocating(false);
      }
    },
    [fetchKakaoKeywords, displayMarkers],
  );

  const fetchDefaultDojangs = useCallback(async () => {
    setIsLoading(true);
    try {
      const docs = await fetchKakaoKeywords(SPORT_KEYWORDS);
      setDojangs(docs);
      setSelectedId(null);
      setShowDetail(false);
      displayMarkers(docs);
    } catch {
      // silent
    } finally {
      setIsLoading(false);
    }
  }, [fetchKakaoKeywords, displayMarkers]);

  const initMap = useCallback(() => {
    if (!mapRef.current || !window.naver) return;
    const map = new window.naver.maps.Map(mapRef.current, {
      center: new window.naver.maps.LatLng(37.5665, 126.978),
      zoom: 12,
    });
    mapInstance.current = map;
    const NaverEvent = window.naver.maps.Event as unknown as {
      addListener: (
        _target: naver.maps.Map,
        _eventName: string,
        _handler: () => void,
      ) => void;
    };
    NaverEvent.addListener(map, 'click', () => {
      if (infoWindowRef.current) infoWindowRef.current.close();
      setSelectedId(null);
    });
    setMapLoaded(true);

    if (!navigator.geolocation) {
      fetchDefaultDojangs();
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        mapInstance.current?.setCenter(
          new window.naver.maps.LatLng(latitude, longitude),
        );
        fetchByLocation(latitude, longitude);
      },
      () => {
        setLocationDenied(true);
        setIsLocating(false);
        fetchDefaultDojangs();
      },
      { enableHighAccuracy: false, timeout: 3000, maximumAge: 60000 },
    );
  }, [fetchDefaultDojangs, fetchByLocation]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    setLocationDenied(false);
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        mapInstance.current?.setCenter(
          new window.naver.maps.LatLng(latitude, longitude),
        );
        fetchByLocation(latitude, longitude);
      },
      () => {
        setLocationDenied(true);
        setIsLocating(false);
      },
      { enableHighAccuracy: false, timeout: 5000, maximumAge: 10000 },
    );
  };

  const executeSearch = useCallback(
    async (queryText: string) => {
      const trimmed = queryText.trim();
      if (!trimmed) {
        if (hasSearched && mapLoaded) {
          setHasSearched(false);
          await fetchDefaultDojangs();
        }
        return;
      }

      setHasSearched(true);
      setIsLoading(true);
      try {
        const keywords = SPORT_KEYWORDS.map((kw) => `${trimmed} ${kw}`);
        const docs = await fetchKakaoKeywords(keywords);
        setDojangs(docs);
        setSelectedId(null);
        setShowDetail(false);
        displayMarkers(docs);
      } catch {
        // silent
      } finally {
        setIsLoading(false);
      }
    },
    [
      fetchDefaultDojangs,
      fetchKakaoKeywords,
      displayMarkers,
      hasSearched,
      mapLoaded,
    ],
  );

  const handleSearchSubmit = useCallback(() => {
    if (isComposingRef.current || isLoading) {
      return;
    }
    void executeSearch(searchQuery);
  }, [executeSearch, isLoading, searchQuery]);

  const handleClearSearch = useCallback(() => {
    isComposingRef.current = false;
    setSearchQuery('');
    if (hasSearched && mapLoaded) {
      setHasSearched(false);
      void fetchDefaultDojangs();
    }
  }, [fetchDefaultDojangs, hasSearched, mapLoaded]);

  const handleSearchKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (
        e.key === 'Enter' &&
        !e.nativeEvent.isComposing &&
        !isComposingRef.current
      ) {
        e.preventDefault();
        handleSearchSubmit();
      }
    },
    [handleSearchSubmit],
  );

  const isSelected = (id: string) => selectedId === id;
  const selectedDojang = dojangs.find((d) => d.id === selectedId) ?? null;

  return (
    <>
      <Script
        src={`https://openapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${process.env.NEXT_PUBLIC_NAVER_MAP_CLIENT_ID}`}
        strategy="afterInteractive"
        onLoad={initMap}
      />

      <div
        className="h-[calc(100vh-64px)] flex flex-col"
        style={{ background: 'var(--color-bg-page)' }}
      >
        {/* ── Header bar ── */}
        <div
          className="flex items-center gap-3 shrink-0 px-4 py-3 md:px-8 md:py-4"
          style={{
            background: 'var(--color-bg-page)',
            borderBottomWidth: '1px',
            borderBottomStyle: 'solid',
            borderBottomColor: 'var(--color-border)',
          }}
        >
          <h1
            className="text-[17px] font-bold tracking-[-0.02em] whitespace-nowrap"
            style={{ color: 'var(--color-text-primary)' }}
          >
            도장 찾기
          </h1>

          <div className="flex-1" />

          {/* Search double-bezel */}
          <div
            className="rounded-xl p-[2px]"
            style={{
              background: 'var(--color-bg-tint)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--color-border-medium)',
            }}
          >
            <div
              className="flex items-center gap-1.5 rounded-[10px] pl-3 pr-1.5 py-1.5 w-[clamp(140px,38vw,280px)]"
              style={{
                background: 'var(--color-bg-surface)',
                boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.04)',
              }}
            >
              <input
                type="search"
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onCompositionStart={() => {
                  isComposingRef.current = true;
                }}
                onCompositionEnd={(e) => {
                  isComposingRef.current = false;
                  setSearchQuery(e.currentTarget.value);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={
                  isLocating ? '현재 위치 확인 중...' : '지역 / 도장명 검색...'
                }
                aria-label="도장 검색"
                className="flex-1 min-w-0 bg-transparent border-none outline-none text-[14px] [&::-webkit-search-cancel-button]:hidden"
                style={{ color: 'var(--color-text-primary)' }}
              />

              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="검색어 지우기"
                  className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-xs font-medium transition-colors duration-150 hover:bg-black/10"
                  style={{ color: 'var(--color-text-tertiary)' }}
                >
                  ×
                </button>
              )}

              <button
                type="button"
                onClick={handleSearchSubmit}
                disabled={isLoading}
                aria-label="도장 검색 실행"
                className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors duration-150 hover:bg-black/10 disabled:cursor-wait disabled:opacity-50"
                style={{ color: 'var(--color-text-tertiary)' }}
              >
                <Search size={13} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* My location button */}
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isLocating}
            className="flex items-center gap-1.5 rounded-full px-4 py-[7px] text-[12px] font-medium whitespace-nowrap transition-all duration-200"
            style={{
              background: isLocating
                ? 'rgba(37,99,235,0.1)'
                : 'var(--color-bg-tint)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: isLocating
                ? 'rgba(37,99,235,0.3)'
                : 'var(--color-border-medium)',
              color: isLocating ? '#60a5fa' : 'var(--color-text-secondary)',
              cursor: isLocating ? 'default' : 'pointer',
            }}
          >
            <MapPin size={13} aria-hidden="true" />
            <span className="hidden sm:inline">
              {isLocating ? '위치 확인 중...' : '내 위치 사용'}
            </span>
          </button>
        </div>

        {/* ── Body: left list + right map ── */}
        <div className="dojang-body">
          {/* Left panel */}
          <div ref={cardListRef} className="dojang-panel">
            {/* ── Detail view ── */}
            {showDetail && selectedDojang ? (
              (() => {
                const tags = parseTags(
                  selectedDojang.category_name,
                  selectedDojang.place_name,
                );
                const dist = formatDistance(selectedDojang.distance);
                const kakaoUrl = selectedDojang.place_url;
                return (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDetail(false);
                        setSelectedId(null);
                      }}
                      className="flex items-center gap-[5px] bg-transparent border-none text-[12px] cursor-pointer mb-3.5 py-1 px-0"
                      style={{ color: 'var(--color-text-tertiary)' }}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        fill="none"
                      >
                        <path
                          d="M10 12L6 8L10 4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      목록으로
                    </button>

                    <div
                      className="rounded-2xl p-[2px]"
                      style={{
                        background: 'var(--color-bg-tint)',
                        borderWidth: '1px',
                        borderStyle: 'solid',
                        borderColor: 'var(--color-border-medium)',
                      }}
                    >
                      <div
                        className="rounded-[14px] px-4 py-[18px]"
                        style={{
                          background: 'var(--color-bg-surface)',
                          boxShadow:
                            'inset 0 1px 0 var(--color-highlight-shadow)',
                        }}
                      >
                        <h2
                          className="text-[16px] font-bold mb-2 tracking-[-0.02em]"
                          style={{ color: 'var(--color-text-primary)' }}
                        >
                          {selectedDojang.place_name}
                        </h2>

                        <div className="flex gap-1 flex-wrap mb-4">
                          {tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] font-semibold px-[9px] py-[3px] rounded-[5px]"
                              style={{
                                background: 'rgba(37,99,235,0.12)',
                                borderWidth: '1px',
                                borderStyle: 'solid',
                                borderColor: 'rgba(37,99,235,0.25)',
                                color: '#93c5fd',
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <div
                          className="pt-3.5 flex flex-col gap-2.5"
                          style={{
                            borderTopWidth: '1px',
                            borderTopStyle: 'solid',
                            borderTopColor: 'var(--color-border)',
                          }}
                        >
                          <div className="flex gap-2.5 items-start">
                            <span className="text-[13px] shrink-0">📍</span>
                            <span
                              className="text-[11.5px] leading-[1.5]"
                              style={{ color: 'var(--color-text-secondary)' }}
                            >
                              {selectedDojang.address_name}
                            </span>
                          </div>
                          <div className="flex gap-2.5 items-center">
                            <span className="text-[13px] shrink-0">📞</span>
                            <span
                              className="text-[11.5px]"
                              style={{ color: 'var(--color-text-secondary)' }}
                            >
                              {selectedDojang.phone || '정보 없음'}
                            </span>
                          </div>
                          {dist && (
                            <div className="flex gap-2.5 items-center">
                              <span className="text-[13px] shrink-0">📏</span>
                              <span className="text-[11.5px] text-[#60a5fa] font-bold">
                                {dist}
                              </span>
                            </div>
                          )}
                        </div>

                        <a
                          href={kakaoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1.5 mt-[18px] bg-[#2563eb] text-white rounded-[10px] py-[11px] text-[12.5px] font-semibold no-underline transition-colors duration-200 hover:bg-[#1d4ed8]"
                          style={{
                            boxShadow: '0 4px 12px rgba(37,99,235,0.3)',
                          }}
                        >
                          카카오맵에서 보기
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 12 12"
                            fill="none"
                          >
                            <path
                              d="M2.5 9.5L9.5 2.5M9.5 2.5H4.5M9.5 2.5V7.5"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <>
                {/* Count */}
                {!isLoading && dojangs.length > 0 && (
                  <p
                    className="text-[10.5px] mb-2.5 font-medium"
                    style={{ color: 'var(--color-text-tertiary)' }}
                  >
                    {hasSearched
                      ? `검색 결과 ${dojangs.length}곳`
                      : `내 위치 5km 이내 도장 ${dojangs.length}곳`}
                  </p>
                )}

                {/* States */}
                {isLoading ? (
                  <div className="flex justify-center pt-[60px]">
                    <div
                      className="w-7 h-7 border-[3px] rounded-full animate-spin"
                      style={{
                        borderColor: 'var(--color-border-medium)',
                        borderTopColor: '#2563eb',
                      }}
                      aria-label="검색 중"
                    />
                  </div>
                ) : dojangs.length === 0 && !isLocating ? (
                  hasSearched ? (
                    <div
                      className="px-2 py-6 text-[12px] text-center"
                      style={{ color: 'var(--color-text-tertiary)' }}
                    >
                      <MapPin size={24} className="mx-auto mb-2 opacity-40" />
                      <p>검색 결과가 없습니다</p>
                      <p className="mt-1 text-[11px] opacity-70">
                        다른 지역이나 도장명으로 검색해보세요
                      </p>
                    </div>
                  ) : locationDenied ? (
                    <div
                      className="px-2 py-6 text-[12px] text-center"
                      style={{ color: 'var(--color-text-tertiary)' }}
                    >
                      <MapPin size={24} className="mx-auto mb-2 opacity-40" />
                      <p>위치 접근이 거부되었습니다</p>
                      <p className="mt-1 text-[11px] opacity-70">
                        검색어를 입력해주세요
                      </p>
                    </div>
                  ) : (
                    <div
                      className="px-2 py-6 text-[12px] text-center"
                      style={{ color: 'var(--color-text-tertiary)' }}
                    >
                      <MapPin size={24} className="mx-auto mb-2 opacity-40" />
                      <p>검색 결과가 없습니다</p>
                    </div>
                  )
                ) : (
                  <ul className="list-none p-0 m-0" aria-label="도장 목록">
                    {dojangs.map((dojang) => {
                      const tags = parseTags(
                        dojang.category_name,
                        dojang.place_name,
                      );
                      const dist = formatDistance(dojang.distance);
                      const sel = isSelected(dojang.id);

                      return (
                        <li
                          key={dojang.id}
                          id={`dj-card-${dojang.id}`}
                          className="mb-2"
                        >
                          {/* double-bezel shell */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(dojang.id);
                              setShowDetail(true);
                            }}
                            aria-pressed={sel}
                            className="w-full text-left rounded-[14px] p-[2px] cursor-pointer transition-all duration-300"
                            style={{
                              background: sel
                                ? 'rgba(29,78,216,0.06)'
                                : 'var(--color-bg-tint)',
                              borderWidth: '1px',
                              borderStyle: 'solid',
                              borderColor: sel
                                ? 'rgba(29,78,216,0.35)'
                                : 'var(--color-border)',
                            }}
                            onMouseEnter={(e) => {
                              if (!sel) {
                                (
                                  e.currentTarget as HTMLElement
                                ).style.borderColor = 'rgba(29,78,216,0.2)';
                                (
                                  e.currentTarget as HTMLElement
                                ).style.transform = 'translateX(2px)';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!sel) {
                                (
                                  e.currentTarget as HTMLElement
                                ).style.borderColor = 'var(--color-border)';
                                (
                                  e.currentTarget as HTMLElement
                                ).style.transform = 'translateX(0)';
                              }
                            }}
                          >
                            {/* inner core */}
                            <div
                              className="rounded-[12px] px-[14px] py-3"
                              style={{
                                background: 'var(--color-bg-surface)',
                                boxShadow:
                                  'inset 0 1px 0 var(--color-highlight-shadow)',
                              }}
                            >
                              <div
                                className="text-[13px] font-bold mb-[3px]"
                                style={{ color: 'var(--color-text-primary)' }}
                              >
                                {dojang.place_name}
                              </div>
                              <div
                                className="text-[10.5px] mb-[7px]"
                                style={{ color: 'var(--color-text-tertiary)' }}
                              >
                                {dojang.address_name}
                              </div>
                              <div className="flex items-center justify-between">
                                <div className="flex gap-1 flex-wrap">
                                  {tags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="text-[9.5px] font-medium px-[7px] py-[2px] rounded-[5px]"
                                      style={{
                                        background: 'var(--color-bg-tint)',
                                        borderWidth: '1px',
                                        borderStyle: 'solid',
                                        borderColor:
                                          'var(--color-border-medium)',
                                        color: 'var(--color-text-tertiary)',
                                      }}
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                                {dist && (
                                  <span className="text-[10px] font-bold text-[#3b82f6] shrink-0 ml-2">
                                    {dist}
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            )}
          </div>

          {/* Right: map */}
          <div className="dojang-map">
            {!mapLoaded && (
              <div
                className="absolute inset-0 flex items-center justify-center z-10"
                style={{ background: 'var(--color-bg-surface)' }}
                role="status"
                aria-label="지도 불러오는 중"
              >
                <div
                  className="w-9 h-9 border-[3px] rounded-full animate-spin"
                  style={{
                    borderColor: 'var(--color-border-medium)',
                    borderTopColor: '#2563eb',
                  }}
                />
              </div>
            )}
            <div
              ref={mapRef}
              role="application"
              aria-label="도장 위치 지도"
              className="w-full h-full"
            />
          </div>
        </div>
      </div>
    </>
  );
}
