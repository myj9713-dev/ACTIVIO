'use client';

import AdminBadge from '@/components/admin/AdminBadge';
import AdminDataTable, {
  type AdminTableColumn,
} from '@/components/admin/AdminDataTable';
import AdminMobileCard from '@/components/admin/AdminMobileCard';
import AdminTablePagination from '@/components/admin/AdminTablePagination';
import AdminTableToolbar from '@/components/admin/AdminTableToolbar';
import AdminCompetitionPostAction from '@/components/admin/competitions/AdminCompetitionPostAction';
import {
  ADMIN_COMPETITION_FILTERS,
  COMPETITION_PUBLISH_STATUS_BADGE_VARIANT_MAP,
  COMPETITION_STATUS_BADGE_VARIANT_MAP,
} from '@/components/admin/competitions/constants';
import type {
  AdminCompetitionFilterValue,
  AdminCompetitionRow,
} from '@/components/admin/competitions/types';
import { useAdminTablePagination } from '@/hooks/useAdminTablePagination';
import { useAdminTableQueryState } from '@/hooks/useAdminTableQueryState';
import { ADMIN_TABLE_PAGE_SIZE } from '@/lib/adminTableServerPagination';
import { cn } from '@/lib/utils';

interface AdminCompetitionsClientProps {
  data: AdminCompetitionRow[];
  totalCount: number;
  pageSize?: number;
}

const COMPETITION_COLUMNS: AdminTableColumn<AdminCompetitionRow>[] = [
  { key: 'name', header: '대회 제목', width: '28%', align: 'left' },
  { key: 'location', header: '장소', width: '16%', align: 'left' },
  {
    key: 'status',
    header: '상태',
    width: '10%',
    align: 'center',
    render: (row) =>
      row.publish_status === '삭제' ? (
        <span className="text-sm text-zinc-400">-</span>
      ) : (
        <AdminBadge
          label={row.status}
          variant={COMPETITION_STATUS_BADGE_VARIANT_MAP[row.status]}
        />
      ),
  },
  {
    key: 'publish_status',
    header: '게시 상태',
    width: '10%',
    align: 'center',
    render: (row) => (
      <AdminBadge
        label={row.publish_status}
        variant={
          COMPETITION_PUBLISH_STATUS_BADGE_VARIANT_MAP[row.publish_status]
        }
      />
    ),
  },
  { key: 'event_date', header: '이벤트날짜', width: '10%', align: 'center' },
  {
    key: 'apply_deadline',
    header: '마감일',
    width: '10%',
    align: 'center',
  },
  { key: 'created_at', header: '생성일', width: '10%', align: 'center' },
  {
    key: 'id',
    header: '게시글',
    width: '6%',
    align: 'center',
    render: (row) => (
      <AdminCompetitionPostAction
        id={row.id}
        name={row.name}
        publishStatus={row.publish_status}
      />
    ),
  },
];

export default function AdminCompetitionsClient({
  data,
  totalCount,
  pageSize = ADMIN_TABLE_PAGE_SIZE,
}: AdminCompetitionsClientProps) {
  const {
    activeFilter,
    currentPage,
    searchQuery,
    appliedSearchQuery,
    setFilter,
    setPage,
    setSearchQuery,
    commitSearch,
    isPending,
  } = useAdminTableQueryState<AdminCompetitionFilterValue>({
    filterParamName: 'status',
    defaultFilter: 'all',
    validFilters: ADMIN_COMPETITION_FILTERS.map((filter) => filter.value),
    resetSearchOnMount: true,
  });

  const emptyMessage =
    appliedSearchQuery.trim().length > 0
      ? '조건에 맞는 대회가 없습니다.'
      : '등록된 대회가 없습니다.';

  const {
    pageSize: resolvedPageSize,
    currentPage: safeCurrentPage,
    totalItems: resolvedTotalItems,
    totalPages,
    paginatedData,
    pageSizeOptions: normalizedPageSizeOptions,
    handlePageChange,
    handlePageSizeChange,
  } = useAdminTablePagination({
    data,
    initialPageSize: pageSize,
    pageSizeOptions: [pageSize],
    currentPage,
    totalItems: totalCount,
    serverPagination: true,
    onPageChange: setPage,
  });

  return (
    <>
      <AdminTableToolbar
        filters={ADMIN_COMPETITION_FILTERS}
        activeFilter={activeFilter}
        onFilterChange={setFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSearch={commitSearch}
        searchPlaceholder="대회 제목 검색..."
        searchAriaLabel="대회 제목 검색"
        isPending={isPending}
      />

      {/* 모바일 카드 뷰 (md 미만) */}
      <section
        className="relative w-full mb-8 md:hidden"
        aria-busy={isPending}
        aria-label="관리자 대회 일정 관리 카드 목록"
      >
        <div
          className={cn(
            'flex flex-col gap-3 transition-opacity duration-150',
            isPending && 'opacity-45',
          )}
        >
          {data.length === 0 ? (
            <div
              className="rounded-md px-4 py-10 text-center text-sm"
              aria-live="polite"
              style={{
                background: 'var(--color-bg-surface)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-disabled)',
              }}
            >
              {emptyMessage}
            </div>
          ) : (
            paginatedData.map((row) => (
              <AdminMobileCard
                key={row.id}
                headerLeft={
                  <>
                    {row.publish_status !== '삭제' && (
                      <AdminBadge
                        label={row.status}
                        variant={
                          COMPETITION_STATUS_BADGE_VARIANT_MAP[row.status]
                        }
                      />
                    )}
                    <AdminBadge
                      label={row.publish_status}
                      variant={
                        COMPETITION_PUBLISH_STATUS_BADGE_VARIANT_MAP[
                          row.publish_status
                        ]
                      }
                    />
                  </>
                }
                headerRight={
                  <span
                    className="text-xs tabular-nums shrink-0"
                    style={{ color: 'var(--color-text-tertiary)' }}
                  >
                    대회일 {row.event_date || '-'}
                  </span>
                }
                title={row.name}
                subtitle={row.location ? `📍 ${row.location}` : undefined}
                meta={
                  <div className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 tabular-nums">
                    <span>마감 {row.apply_deadline || '-'}</span>
                    <span>생성 {row.created_at || '-'}</span>
                  </div>
                }
                actions={
                  <AdminCompetitionPostAction
                    id={row.id}
                    name={row.name}
                    publishStatus={row.publish_status}
                  />
                }
              />
            ))
          )}
        </div>

        {data.length > 0 && (
          <div
            className="mt-3 rounded-md px-3"
            style={{
              background: 'var(--color-bg-surface)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--color-border)',
            }}
          >
            <AdminTablePagination
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              totalItems={resolvedTotalItems}
              pageSize={resolvedPageSize}
              pageSizeOptions={normalizedPageSizeOptions}
              showPageSizeSelector={false}
              disabled={isPending}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
            />
          </div>
        )}

        {isPending ? (
          <div
            className="absolute inset-0 z-10 flex items-center justify-center rounded-md backdrop-blur-[1px]"
            style={{ background: 'var(--color-overlay)' }}
            role="status"
            aria-live="polite"
          >
            <div
              className="flex items-center gap-3 rounded-md px-4 py-3 text-sm font-medium"
              style={{
                background: 'var(--color-bg-surface-alt)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border-medium)',
                color: 'var(--color-text-high)',
              }}
            >
              <span
                className="size-5 rounded-full border-2 border-zinc-200 border-t-btn-focus animate-spin"
                aria-hidden="true"
              />
              데이터를 불러오는 중입니다
            </div>
          </div>
        ) : null}
      </section>

      {/* 데스크톱 테이블 뷰 (md 이상) */}
      <div className="hidden md:block">
        <AdminDataTable
          caption="관리자 대회 일정 관리 목록"
          columns={COMPETITION_COLUMNS}
          currentPage={currentPage}
          data={data}
          emptyMessage={emptyMessage}
          getRowKey={(row) => row.id}
          initialPageSize={pageSize}
          isLoading={isPending}
          onPageChange={setPage}
          pageSizeOptions={[pageSize]}
          serverPagination
          totalItems={totalCount}
        />
      </div>
    </>
  );
}
