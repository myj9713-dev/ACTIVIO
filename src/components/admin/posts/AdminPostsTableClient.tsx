'use client';

import AdminBadge from '@/components/admin/AdminBadge';
import AdminDataTable, {
  type AdminTableColumn,
} from '@/components/admin/AdminDataTable';
import AdminMobileCard from '@/components/admin/AdminMobileCard';
import AdminPostActions from '@/components/admin/posts/AdminPostsActions';
import AdminTablePagination from '@/components/admin/AdminTablePagination';
import AdminTableToolbar from '@/components/admin/AdminTableToolbar';
import {
  ADMIN_POST_FILTERS,
  CATEGORY_BADGE_VARIANT_MAP,
} from '@/components/admin/posts/constants';
import type {
  AdminPostFilterValue,
  AdminPostRow,
} from '@/components/admin/posts/types';
import { getPostStatusBadge } from '@/components/admin/posts/utils';
import { useAdminTablePagination } from '@/hooks/useAdminTablePagination';
import { useAdminTableQueryState } from '@/hooks/useAdminTableQueryState';
import { ADMIN_TABLE_PAGE_SIZE } from '@/lib/adminTableServerPagination';
import { cn } from '@/lib/utils';

interface AdminPostTableClientProps {
  data: AdminPostRow[];
  totalCount: number;
  pageSize?: number;
}

const POST_COLUMNS: AdminTableColumn<AdminPostRow>[] = [
  { key: 'title', header: '제목', width: '25%', align: 'left' },
  { key: 'author', header: '작성자', width: '13%', align: 'center' },
  {
    key: 'category',
    header: '구분',
    width: '7%',
    align: 'center',
    render: (row) => (
      <AdminBadge
        label={row.category}
        variant={CATEGORY_BADGE_VARIANT_MAP[row.category]}
      />
    ),
  },
  {
    key: 'status',
    header: '상태',
    width: '7%',
    align: 'center',
    render: (row) => {
      const { label, variant } = getPostStatusBadge(row);

      return <AdminBadge label={label} variant={variant} />;
    },
  },
  { key: 'report_count', header: '신고수', width: '8%', align: 'center' },
  { key: 'created_at', header: '작성일', width: '10%', align: 'center' },
  {
    key: 'id',
    header: '관리',
    width: '15%',
    align: 'center',
    render: (row) => (
      <AdminPostActions
        id={row.id}
        title={row.title}
        status={row.status}
        deleted_at={row.deleted_at}
      />
    ),
  },
];

export default function AdminPostTableClient({
  data,
  totalCount,
  pageSize = ADMIN_TABLE_PAGE_SIZE,
}: AdminPostTableClientProps) {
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
  } = useAdminTableQueryState<AdminPostFilterValue>({
    filterParamName: 'category',
    defaultFilter: 'all',
    validFilters: ADMIN_POST_FILTERS.map((filter) => filter.value),
    resetSearchOnMount: true,
  });

  const emptyMessage =
    appliedSearchQuery.trim().length > 0
      ? '조건에 맞는 게시글이 없습니다.'
      : '등록된 게시글이 없습니다.';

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
        filters={ADMIN_POST_FILTERS}
        activeFilter={activeFilter}
        onFilterChange={setFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSearch={commitSearch}
        searchAriaLabel="게시글 제목 검색"
        isPending={isPending}
      />

      {/* 모바일 카드 뷰 (md 미만) */}
      <section
        className="relative w-full mb-8 md:hidden"
        aria-busy={isPending}
        aria-label="관리자 게시글 관리 카드 목록"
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
            paginatedData.map((row) => {
              const statusBadge = getPostStatusBadge(row);

              return (
                <AdminMobileCard
                  key={row.id}
                  headerLeft={
                    <>
                      <AdminBadge
                        label={row.category}
                        variant={CATEGORY_BADGE_VARIANT_MAP[row.category]}
                      />
                      <AdminBadge
                        label={statusBadge.label}
                        variant={statusBadge.variant}
                      />
                    </>
                  }
                  headerRight={
                    <span
                      className="text-xs tabular-nums"
                      style={{ color: 'var(--color-text-tertiary)' }}
                    >
                      신고 {row.report_count}
                    </span>
                  }
                  title={row.title}
                  meta={
                    <>
                      <span className="truncate">{row.author}</span>
                      <span className="shrink-0 tabular-nums">
                        {row.created_at}
                      </span>
                    </>
                  }
                  actions={
                    <AdminPostActions
                      id={row.id}
                      title={row.title}
                      status={row.status}
                      deleted_at={row.deleted_at}
                    />
                  }
                />
              );
            })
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
          caption="관리자 게시글 관리 목록"
          columns={POST_COLUMNS}
          data={data}
          emptyMessage={emptyMessage}
          currentPage={currentPage}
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
