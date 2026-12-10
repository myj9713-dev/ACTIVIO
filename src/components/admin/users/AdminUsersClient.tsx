'use client';

import AdminBadge from '@/components/admin/AdminBadge';
import AdminDataTable, {
  type AdminTableColumn,
} from '@/components/admin/AdminDataTable';
import AdminMobileCard from '@/components/admin/AdminMobileCard';
import AdminTablePagination from '@/components/admin/AdminTablePagination';
import AdminTableToolbar from '@/components/admin/AdminTableToolbar';
import AdminUserActions from '@/components/admin/users/AdminUserActions';
import {
  ACCOUNT_STATUS_BADGE_VARIANT_MAP,
  ADMIN_USER_FILTERS,
  DOJANG_APPROVAL_BADGE_VARIANT_MAP,
  USER_TYPE_BADGE_VARIANT_MAP,
} from '@/components/admin/users/constants';
import type {
  AdminUserFilterValue,
  AdminUserRow,
} from '@/components/admin/users/types';
import { useAdminTablePagination } from '@/hooks/useAdminTablePagination';
import { useAdminTableQueryState } from '@/hooks/useAdminTableQueryState';
import { ADMIN_TABLE_PAGE_SIZE } from '@/lib/adminTableServerPagination';
import { cn } from '@/lib/utils';

interface AdminUsersClientProps {
  data: AdminUserRow[];
  totalCount: number;
  pageSize?: number;
}

function UserAvatarCell({
  avatarUrl,
  nickname,
}: {
  avatarUrl: string | null;
  nickname: string;
}) {
  if (avatarUrl) {
    return (
      <div
        role="img"
        aria-label={`${nickname} 프로필 이미지`}
        className="mx-auto aspect-square w-[clamp(2.25rem,3vw,2.75rem)] rounded-full bg-cover bg-center"
        style={{ backgroundImage: `url(${avatarUrl})` }}
      />
    );
  }

  return (
    <div
      className="mx-auto flex aspect-square w-[clamp(2.25rem,3vw,2.75rem)] items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold text-zinc-500"
      aria-hidden="true"
    >
      {nickname.slice(0, 1)}
    </div>
  );
}

const USER_COLUMNS: AdminTableColumn<AdminUserRow>[] = [
  {
    key: 'avatar_url',
    header: '이미지',
    width: '9%',
    align: 'center',
    truncate: false,
    render: (row) => (
      <UserAvatarCell avatarUrl={row.avatar_url} nickname={row.nickname} />
    ),
  },
  {
    key: 'nickname',
    header: '닉네임 / 이름',
    width: '18%',
    align: 'left',
    truncate: false,
    render: (row) => (
      <div className="flex min-w-0 flex-col gap-1">
        <span
          className="block truncate text-[15px] font-semibold text-zinc-950"
          title={row.nickname}
        >
          {row.nickname}
        </span>
        <span className="block truncate text-sm text-zinc-500" title={row.name}>
          {row.name}
        </span>
      </div>
    ),
  },
  {
    key: 'email',
    header: '이메일',
    width: '18%',
    align: 'left',
    render: (row) => (
      <span className="block truncate" title={row.email}>
        {row.email}
      </span>
    ),
  },
  {
    key: 'user_type',
    header: '유형',
    width: '8%',
    align: 'center',
    truncate: false,
    render: (row) => (
      <AdminBadge
        label={row.user_type}
        variant={USER_TYPE_BADGE_VARIANT_MAP[row.user_type]}
      />
    ),
  },
  {
    key: 'account_status',
    header: '계정',
    width: '8%',
    align: 'center',
    truncate: false,
    render: (row) => (
      <AdminBadge
        label={row.account_status}
        variant={ACCOUNT_STATUS_BADGE_VARIANT_MAP[row.account_status]}
      />
    ),
  },
  {
    key: 'dojang_approval_status',
    header: '도장 승인',
    width: '10%',
    align: 'center',
    truncate: false,
    render: (row) =>
      row.dojang_approval_status ? (
        <AdminBadge
          label={row.dojang_approval_status}
          variant={
            DOJANG_APPROVAL_BADGE_VARIANT_MAP[row.dojang_approval_status]
          }
        />
      ) : (
        <span className="text-zinc-400">-</span>
      ),
  },
  { key: 'joined_at', header: '가입일', width: '10%', align: 'center' },
  {
    key: 'id',
    header: '관리',
    width: '17%',
    align: 'center',
    truncate: false,
    render: (row) => <AdminUserActions user={row} />,
  },
];

export default function AdminUsersClient({
  data,
  totalCount,
  pageSize = ADMIN_TABLE_PAGE_SIZE,
}: AdminUsersClientProps) {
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
  } = useAdminTableQueryState<AdminUserFilterValue>({
    filterParamName: 'status',
    defaultFilter: 'all',
    validFilters: ADMIN_USER_FILTERS.map((filter) => filter.value),
    resetSearchOnMount: true,
  });

  const emptyMessage =
    appliedSearchQuery.trim().length > 0
      ? '조건에 맞는 사용자가 없습니다.'
      : '등록된 사용자가 없습니다.';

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
        filters={ADMIN_USER_FILTERS}
        activeFilter={activeFilter}
        onFilterChange={setFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSearch={commitSearch}
        searchPlaceholder="닉네임, 이름, 이메일 검색..."
        searchAriaLabel="닉네임, 이름 또는 이메일 검색"
        isPending={isPending}
      />

      {/* 모바일 카드 뷰 (md 미만) */}
      <section
        className="relative w-full mb-8 md:hidden"
        aria-busy={isPending}
        aria-label="관리자 사용자 관리 카드 목록"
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
                    <AdminBadge
                      label={row.user_type}
                      variant={USER_TYPE_BADGE_VARIANT_MAP[row.user_type]}
                    />
                    <AdminBadge
                      label={row.account_status}
                      variant={
                        ACCOUNT_STATUS_BADGE_VARIANT_MAP[row.account_status]
                      }
                    />
                    {row.dojang_approval_status && (
                      <AdminBadge
                        label={row.dojang_approval_status}
                        variant={
                          DOJANG_APPROVAL_BADGE_VARIANT_MAP[
                            row.dojang_approval_status
                          ]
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
                    가입 {row.joined_at || '-'}
                  </span>
                }
                title={
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="shrink-0">
                      <UserAvatarCell
                        avatarUrl={row.avatar_url}
                        nickname={row.nickname}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-sm font-bold"
                        style={{ color: 'var(--color-text-primary)' }}
                        title={row.nickname}
                      >
                        {row.nickname}
                      </p>
                      <p
                        className="truncate text-xs font-normal"
                        style={{ color: 'var(--color-text-tertiary)' }}
                        title={row.name}
                      >
                        {row.name}
                      </p>
                    </div>
                  </div>
                }
                meta={
                  <span
                    className="w-full truncate text-xs"
                    style={{ color: 'var(--color-text-secondary)' }}
                    title={row.email}
                  >
                    {row.email}
                  </span>
                }
                actions={<AdminUserActions user={row} />}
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
          caption="관리자 사용자 관리 목록"
          columns={USER_COLUMNS}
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
