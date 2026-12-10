'use client';

import AdminBadge from '@/components/admin/AdminBadge';
import AdminDataTable, {
  type AdminTableColumn,
} from '@/components/admin/AdminDataTable';
import AdminMobileCard from '@/components/admin/AdminMobileCard';
import AdminTablePagination from '@/components/admin/AdminTablePagination';
import AdminTableToolbar from '@/components/admin/AdminTableToolbar';
import AdminSupportDojangActions from '@/components/admin/support/AdminSupportDojangActions';
import AdminSupportReportActions from '@/components/admin/support/AdminSupportReportActions';
import {
  DOJANG_STATUS_BADGE_VARIANT_MAP,
  REPORT_ACTION_BADGE_VARIANT_MAP,
  REPORT_POST_STATUS_BADGE_VARIANT_MAP,
  REPORT_STATUS_BADGE_VARIANT_MAP,
  SUPPORT_SECTION_FILTERS,
} from '@/components/admin/support/constants';
import type {
  AdminDojangVerificationRow,
  AdminReportRow,
  SupportSection,
} from '@/components/admin/support/types';
import { useAdminTablePagination } from '@/hooks/useAdminTablePagination';
import { useAdminTableQueryState } from '@/hooks/useAdminTableQueryState';
import { ADMIN_TABLE_PAGE_SIZE } from '@/lib/adminTableServerPagination';
import { cn } from '@/lib/utils';

interface AdminSupportTableClientProps {
  dojangVerifications: AdminDojangVerificationRow[];
  reports: AdminReportRow[];
  totalCount: number;
  pageSize?: number;
}

const DOJANG_COLUMNS: AdminTableColumn<AdminDojangVerificationRow>[] = [
  { key: 'dojang_name', header: '도장명', width: '12%', align: 'left' },
  { key: 'representative', header: '대표자', width: '10%', align: 'center' },
  { key: 'phone', header: '연락처', width: '13%', align: 'center' },
  { key: 'email', header: '이메일', width: '16%', align: 'left' },
  { key: 'address', header: '주소', width: '18%', align: 'left' },
  { key: 'requested_at', header: '요청 날짜', width: '9%', align: 'center' },
  {
    key: 'status',
    header: '상태',
    width: '8%',
    align: 'center',
    truncate: false,
    render: (row) => (
      <AdminBadge
        label={row.status}
        variant={DOJANG_STATUS_BADGE_VARIANT_MAP[row.status]}
      />
    ),
  },
  {
    key: 'id',
    header: '관리',
    width: '14%',
    align: 'center',
    truncate: false,
    render: (row) => <AdminSupportDojangActions row={row} />,
  },
];

const REPORT_COLUMNS: AdminTableColumn<AdminReportRow>[] = [
  { key: 'post_title', header: '게시글 제목', width: '18%', align: 'left' },
  { key: 'reason', header: '사유', width: '14%', align: 'left' },
  { key: 'reporter', header: '신고자', width: '9%', align: 'center' },
  { key: 'reported_at', header: '신고 날짜', width: '9%', align: 'center' },
  {
    key: 'post_status_label',
    header: '게시글 상태',
    width: '8%',
    align: 'center',
    truncate: false,
    render: (row) => (
      <AdminBadge
        label={row.post_status_label}
        variant={REPORT_POST_STATUS_BADGE_VARIANT_MAP[row.post_status_label]}
      />
    ),
  },
  {
    key: 'process_status',
    header: '처리 상태',
    width: '8%',
    align: 'center',
    truncate: false,
    render: (row) => (
      <AdminBadge
        label={row.process_status}
        variant={REPORT_STATUS_BADGE_VARIANT_MAP[row.process_status]}
      />
    ),
  },
  {
    key: 'action_result',
    header: '처리 결과',
    width: '11%',
    align: 'center',
    truncate: false,
    render: (row) =>
      row.action_result === '-' ? (
        <span className="text-sm text-zinc-400">-</span>
      ) : (
        <AdminBadge
          label={row.action_result}
          variant={REPORT_ACTION_BADGE_VARIANT_MAP[row.action_result]}
        />
      ),
  },
  { key: 'handled_at', header: '처리 날짜', width: '11%', align: 'center' },
  {
    key: 'id',
    header: '관리',
    width: '12%',
    align: 'center',
    truncate: false,
    render: (row) => <AdminSupportReportActions row={row} />,
  },
];

export default function AdminSupportTableClient({
  dojangVerifications,
  pageSize = ADMIN_TABLE_PAGE_SIZE,
  reports,
  totalCount,
}: AdminSupportTableClientProps) {
  const {
    activeFilter: activeSection,
    currentPage,
    searchQuery,
    appliedSearchQuery,
    setFilter,
    setPage,
    setSearchQuery,
    commitSearch,
    isPending,
  } = useAdminTableQueryState<SupportSection>({
    filterParamName: 'section',
    defaultFilter: 'dojang',
    validFilters: SUPPORT_SECTION_FILTERS.map((filter) => filter.value),
    resetSearchOnFilterChange: true,
    resetSearchOnMount: true,
  });

  const isDojangSection = activeSection === 'dojang';
  const hasSearchQuery = appliedSearchQuery.trim().length > 0;

  const dojangEmptyMessage = hasSearchQuery
    ? '조건에 맞는 도장 인증 요청이 없습니다.'
    : '도장 인증 요청이 없습니다.';
  const reportEmptyMessage = hasSearchQuery
    ? '조건에 맞는 신고 내역이 없습니다.'
    : '신고 내역이 없습니다.';
  const activeEmptyMessage = isDojangSection
    ? dojangEmptyMessage
    : reportEmptyMessage;

  const activeMobileRows: Array<AdminDojangVerificationRow | AdminReportRow> =
    isDojangSection ? dojangVerifications : reports;

  const {
    pageSize: resolvedPageSize,
    currentPage: safeCurrentPage,
    totalItems: resolvedTotalItems,
    totalPages,
    paginatedData: paginatedMobileRows,
    pageSizeOptions: normalizedPageSizeOptions,
    handlePageChange,
    handlePageSizeChange,
  } = useAdminTablePagination<AdminDojangVerificationRow | AdminReportRow>({
    data: activeMobileRows,
    initialPageSize: pageSize,
    pageSizeOptions: [pageSize],
    currentPage,
    totalItems: totalCount,
    serverPagination: true,
    onPageChange: setPage,
  });

  const searchPlaceholder = isDojangSection
    ? '도장명, 주소 검색...'
    : '신고 게시글 제목 검색...';
  const searchAriaLabel = isDojangSection
    ? '도장명 또는 주소 검색'
    : '신고 게시글 제목 검색';

  return (
    <>
      <AdminTableToolbar
        filters={SUPPORT_SECTION_FILTERS}
        activeFilter={activeSection}
        onFilterChange={setFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSearch={commitSearch}
        searchPlaceholder={searchPlaceholder}
        searchAriaLabel={searchAriaLabel}
        isPending={isPending}
      />

      {/* 모바일 카드 뷰 (md 미만) */}
      <section
        className="relative w-full mb-8 md:hidden"
        aria-busy={isPending}
        aria-label={
          isDojangSection
            ? '관리자 도장 인증 요청 카드 목록'
            : '관리자 신고 내역 카드 목록'
        }
      >
        <div
          className={cn(
            'flex flex-col gap-3 transition-opacity duration-150',
            isPending && 'opacity-45',
          )}
        >
          {activeMobileRows.length === 0 ? (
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
              {activeEmptyMessage}
            </div>
          ) : isDojangSection ? (
            (paginatedMobileRows as AdminDojangVerificationRow[]).map((row) => (
              <AdminMobileCard
                key={row.id}
                headerLeft={
                  <AdminBadge
                    label={row.status}
                    variant={DOJANG_STATUS_BADGE_VARIANT_MAP[row.status]}
                  />
                }
                headerRight={
                  <span
                    className="text-xs tabular-nums shrink-0"
                    style={{ color: 'var(--color-text-tertiary)' }}
                  >
                    요청 {row.requested_at || '-'}
                  </span>
                }
                title={row.dojang_name}
                subtitle={row.address ? `📍 ${row.address}` : undefined}
                meta={
                  <div className="flex w-full flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        대표 {row.representative}
                      </span>
                      <span className="shrink-0 tabular-nums">{row.phone}</span>
                    </div>
                    <span
                      className="truncate text-xs"
                      style={{ color: 'var(--color-text-tertiary)' }}
                      title={row.email}
                    >
                      {row.email}
                    </span>
                  </div>
                }
                actions={<AdminSupportDojangActions row={row} />}
              />
            ))
          ) : (
            (paginatedMobileRows as AdminReportRow[]).map((row) => (
              <AdminMobileCard
                key={row.id}
                headerLeft={
                  <>
                    <AdminBadge
                      label={row.post_status_label}
                      variant={
                        REPORT_POST_STATUS_BADGE_VARIANT_MAP[
                          row.post_status_label
                        ]
                      }
                    />
                    <AdminBadge
                      label={row.process_status}
                      variant={
                        REPORT_STATUS_BADGE_VARIANT_MAP[row.process_status]
                      }
                    />
                    {row.action_result !== '-' && (
                      <AdminBadge
                        label={row.action_result}
                        variant={
                          REPORT_ACTION_BADGE_VARIANT_MAP[row.action_result]
                        }
                      />
                    )}
                  </>
                }
                headerRight={
                  <span
                    className="text-xs tabular-nums shrink-0"
                    style={{ color: 'var(--color-text-tertiary)' }}
                  >
                    신고 {row.reported_at || '-'}
                  </span>
                }
                title={row.post_title}
                subtitle={row.reason ? `사유: ${row.reason}` : undefined}
                meta={
                  <div className="flex w-full items-center justify-between gap-2 tabular-nums">
                    <span className="truncate">신고자 {row.reporter}</span>
                    <span className="shrink-0">
                      처리 {row.handled_at || '-'}
                    </span>
                  </div>
                }
                actions={<AdminSupportReportActions row={row} />}
              />
            ))
          )}
        </div>

        {activeMobileRows.length > 0 && (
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
        {isDojangSection ? (
          <AdminDataTable
            caption="관리자 도장 인증 요청 목록"
            columns={DOJANG_COLUMNS}
            currentPage={currentPage}
            data={dojangVerifications}
            emptyMessage={dojangEmptyMessage}
            getRowKey={(row) => row.id}
            initialPageSize={pageSize}
            isLoading={isPending}
            onPageChange={setPage}
            pageSizeOptions={[pageSize]}
            serverPagination
            totalItems={totalCount}
          />
        ) : (
          <AdminDataTable
            caption="관리자 신고 내역 목록"
            columns={REPORT_COLUMNS}
            currentPage={currentPage}
            data={reports}
            emptyMessage={reportEmptyMessage}
            getRowKey={(row) => row.id}
            initialPageSize={pageSize}
            isLoading={isPending}
            onPageChange={setPage}
            pageSizeOptions={[pageSize]}
            serverPagination
            totalItems={totalCount}
          />
        )}
      </div>
    </>
  );
}
