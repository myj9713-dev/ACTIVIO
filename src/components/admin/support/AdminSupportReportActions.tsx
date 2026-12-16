'use client';

import { useQueryClient } from '@tanstack/react-query';
import { FileText, ShieldAlert } from 'lucide-react';
import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { processAdminReport } from '@/actions/admin/reports';
import AdminBadge from '@/components/admin/AdminBadge';
import ConfirmModal from '@/components/common/ConfirmModal';
import {
  REPORT_ACTION_BADGE_VARIANT_MAP,
  REPORT_STATUS_BADGE_VARIANT_MAP,
} from '@/components/admin/support/constants';
import type { AdminReportRow } from '@/components/admin/support/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ROUTES } from '@/constants/routes';
import { communityKeys } from '@/hooks/useCommunity';
import { showErrorToast, showSuccessToast } from '@/lib/toast';

interface AdminSupportReportActionsProps {
  row: AdminReportRow;
}

interface DetailItemProps {
  label: string;
  value: React.ReactNode;
}

type ConfirmReportAction = {
  actionType: 'hide_post' | 'delete_post' | 'none';
  title: string;
  description: string;
  confirmLabel: string;
  confirmVariant: 'default' | 'danger' | 'success' | 'warning';
} | null;

const actionButtonClass =
  'inline-flex items-center justify-center rounded-md p-2 text-text-secondary transition-colors duration-200 hover:bg-white/[0.08] hover:text-text-primary light:hover:bg-gray-100 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';
const disabledDetailTitle = '삭제/숨김 처리된 게시글은 상세보기할 수 없습니다.';

function DetailItem({ label, value }: DetailItemProps) {
  return (
    <div
      className="grid grid-cols-[104px_minmax(0,1fr)] items-start gap-3 rounded-lg px-4 py-3"
      style={{
        background: 'var(--color-bg-tint)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
      }}
    >
      <dt
        className="text-sm font-medium"
        style={{ color: 'var(--color-text-secondary)' }}
      >
        {label}
      </dt>
      <dd
        className="min-w-0 text-sm break-words"
        style={{ color: 'var(--color-text-primary)' }}
      >
        {value}
      </dd>
    </div>
  );
}

export default function AdminSupportReportActions({
  row,
}: AdminSupportReportActionsProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [isSubmitting, startTransition] = useTransition();
  const [confirmAction, setConfirmAction] = useState<ConfirmReportAction>(null);

  const reportDialogTriggerRef = useRef<HTMLButtonElement | null>(null);
  const reportActionTriggerRef = useRef<HTMLButtonElement | null>(null);

  const isProcessPending =
    row.raw_status === 'pending' || row.raw_status === null;
  const canViewDetail =
    Boolean(row.post_id) && row.post_status_label === '게시중';

  const handleViewDetail = () => {
    if (!canViewDetail || !row.post_id) {
      showErrorToast('연결된 게시글 정보를 찾을 수 없습니다.');
      return;
    }

    window.open(
      ROUTES.COMMUNITY_DETAIL(row.post_id),
      '_blank',
      'noopener,noreferrer',
    );
  };

  const handleProcessReport = async (
    actionType: 'hide_post' | 'delete_post' | 'none',
  ) => {
    if (
      (actionType === 'hide_post' || actionType === 'delete_post') &&
      !row.post_id
    ) {
      showErrorToast('연결된 게시글 정보를 찾을 수 없습니다.');
      return;
    }

    startTransition(async () => {
      const result = await processAdminReport({
        reportId: row.id,
        postId: row.post_id,
        actionType,
      });

      if (!result.success) {
        showErrorToast(result.message);
        return;
      }

      const successIcon =
        actionType === 'hide_post'
          ? '🙈'
          : actionType === 'delete_post'
            ? '🗑️'
            : '✅';

      showSuccessToast(result.message, successIcon);
      setOpen(false);
      setConfirmAction(null);

      if (actionType !== 'none') {
        queryClient.removeQueries({ queryKey: communityKeys.all });
      }

      router.refresh();
    });
  };

  return (
    <div className="flex items-center justify-center gap-2">
      {canViewDetail ? (
        <button
          type="button"
          onClick={handleViewDetail}
          aria-label={`${row.post_title} 상세보기`}
          title="상세보기"
          className={actionButtonClass}
          disabled={isSubmitting}
        >
          <FileText size={18} />
        </button>
      ) : (
        <span
          title={disabledDetailTitle}
          className="inline-flex cursor-not-allowed"
        >
          <button
            type="button"
            aria-label={`${row.post_title} 상세보기 불가`}
            className={`${actionButtonClass} cursor-not-allowed opacity-35 hover:bg-transparent`}
            disabled
          >
            <FileText size={18} />
          </button>
        </span>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            ref={reportDialogTriggerRef}
            type="button"
            onClick={(e) => {
              reportDialogTriggerRef.current = e.currentTarget;
            }}
            aria-label={`${row.post_title} ${isProcessPending ? '처리하기' : '처리내역'}`}
            title={isProcessPending ? '처리하기' : '처리내역'}
            className={actionButtonClass}
            disabled={isSubmitting}
          >
            <ShieldAlert
              size={18}
              className={isProcessPending ? 'text-red-500' : 'text-blue-500'}
            />
          </button>
        </DialogTrigger>

        <DialogContent
          restoreFocusRef={reportDialogTriggerRef}
          className="sm:max-w-2xl"
          style={{
            background: 'var(--color-bg-surface)',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: 'var(--color-border-medium)',
            color: 'var(--color-text-primary)',
          }}
        >
          <DialogHeader className="gap-3">
            <DialogTitle
              className="text-xl font-semibold"
              style={{ color: 'var(--color-text-primary)' }}
            >
              신고 상세
            </DialogTitle>
            <DialogDescription
              className="text-sm"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              신고 상태와 처리 결과를 확인하세요.
            </DialogDescription>
          </DialogHeader>

          <section className="space-y-3">
            <dl className="space-y-2">
              <DetailItem label="게시글 제목" value={row.post_title} />
              <DetailItem label="사유" value={row.reason} />
              <DetailItem label="신고자" value={row.reporter} />
              <DetailItem label="신고 날짜" value={row.reported_at} />
              <DetailItem
                label="처리 상태"
                value={
                  <AdminBadge
                    label={row.process_status}
                    variant={
                      REPORT_STATUS_BADGE_VARIANT_MAP[row.process_status]
                    }
                  />
                }
              />
              <DetailItem
                label="처리 결과"
                value={
                  row.action_result === '-' ? (
                    <span
                      className="text-sm"
                      style={{ color: 'var(--color-text-disabled)' }}
                    >
                      -
                    </span>
                  ) : (
                    <AdminBadge
                      label={row.action_result}
                      variant={
                        REPORT_ACTION_BADGE_VARIANT_MAP[row.action_result]
                      }
                    />
                  )
                }
              />
              <DetailItem label="처리 날짜" value={row.handled_at} />
            </dl>
          </section>

          {isProcessPending ? (
            <div
              className="flex flex-wrap justify-end gap-2 pt-4"
              style={{
                borderTopWidth: '1px',
                borderTopStyle: 'solid',
                borderTopColor: 'var(--color-border)',
              }}
            >
              <button
                type="button"
                onClick={(e) => {
                  reportActionTriggerRef.current = e.currentTarget;
                  setConfirmAction({
                    actionType: 'none',
                    title: '문제없음 처리 확인',
                    description: `${row.post_title} 신고를 문제없음으로 처리하시겠습니까?`,
                    confirmLabel: '문제 없음 처리',
                    confirmVariant: 'default',
                  });
                }}
                disabled={isSubmitting}
                className={`${actionButtonClass} h-9 border border-[var(--color-border-medium)] bg-[var(--color-bg-tint)] px-3 text-[color:var(--color-text-primary)] hover:bg-[var(--color-btn-basic)]`}
              >
                문제 없음 처리
              </button>
              <button
                type="button"
                onClick={(e) => {
                  reportActionTriggerRef.current = e.currentTarget;
                  setConfirmAction({
                    actionType: 'hide_post',
                    title: '게시글 숨김 처리 확인',
                    description: `${row.post_title} 게시글을 숨김 처리하시겠습니까?`,
                    confirmLabel: '게시글 숨김',
                    confirmVariant: 'warning',
                  });
                }}
                disabled={isSubmitting}
                className={`${actionButtonClass} h-9 border border-blue-500/30 bg-blue-500/15 px-3 text-blue-400 hover:bg-blue-500/25 light:border-blue-200 light:bg-blue-50 light:text-blue-700 light:hover:bg-blue-100`}
              >
                게시글 숨김 처리
              </button>
              <button
                type="button"
                onClick={(e) => {
                  reportActionTriggerRef.current = e.currentTarget;
                  setConfirmAction({
                    actionType: 'delete_post',
                    title: '게시글 삭제 처리 확인',
                    description: `${row.post_title} 게시글을 삭제 처리하시겠습니까?`,
                    confirmLabel: '게시글 삭제',
                    confirmVariant: 'danger',
                  });
                }}
                disabled={isSubmitting}
                className={`${actionButtonClass} h-9 border border-red-500/30 bg-red-500/15 px-3 text-red-400 hover:bg-red-500/25 light:border-red-200 light:bg-red-50 light:text-red-600 light:hover:bg-red-100`}
              >
                게시글 삭제 처리
              </button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {confirmAction ? (
        <ConfirmModal
          isOpen={Boolean(confirmAction)}
          onClose={() => setConfirmAction(null)}
          onConfirm={() => handleProcessReport(confirmAction.actionType)}
          title={confirmAction.title}
          description={confirmAction.description}
          confirmLabel={confirmAction.confirmLabel}
          confirmVariant={confirmAction.confirmVariant}
          disabled={isSubmitting}
          restoreFocusRef={reportActionTriggerRef}
        />
      ) : null}
    </div>
  );
}
