'use client';

import { ExternalLink, FileText } from 'lucide-react';
import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { updateAdminDojangStatus } from '@/actions/admin/dojang';
import AdminBadge from '@/components/admin/AdminBadge';
import ConfirmModal from '@/components/common/ConfirmModal';
import { DOJANG_STATUS_BADGE_VARIANT_MAP } from '@/components/admin/support/constants';
import type { AdminDojangVerificationRow } from '@/components/admin/support/types';
import { formatOptionalText } from '@/components/admin/support/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { showErrorToast, showSuccessToast } from '@/lib/toast';

interface AdminSupportDojangActionsProps {
  row: AdminDojangVerificationRow;
}

interface DetailItemProps {
  label: string;
  value: React.ReactNode;
}

type ConfirmDojangAction = {
  nextStatus: 'pending' | 'approved' | 'rejected';
  title: string;
  description: string;
  confirmLabel: string;
  confirmVariant: 'default' | 'danger' | 'success' | 'warning';
  successIcon: string;
} | null;

const actionButtonClass =
  'inline-flex items-center justify-center rounded-md p-2 text-text-secondary transition-colors duration-200 hover:bg-white/[0.08] hover:text-text-primary light:hover:bg-gray-100 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';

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

export default function AdminSupportDojangActions({
  row,
}: AdminSupportDojangActionsProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [confirmAction, setConfirmAction] = useState<ConfirmDojangAction>(null);

  const detailTriggerRef = useRef<HTMLButtonElement | null>(null);
  const dojangActionTriggerRef = useRef<HTMLButtonElement | null>(null);

  const updateDojangStatus = async (
    nextStatus: 'pending' | 'approved' | 'rejected',
    successIcon: string,
  ) => {
    startTransition(async () => {
      const result = await updateAdminDojangStatus({
        dojangId: row.id,
        nextStatus,
      });

      if (!result.success) {
        showErrorToast(result.message);
        return;
      }

      showSuccessToast(result.message, successIcon);
      setOpen(false);
      setConfirmAction(null);
      router.refresh();
    });
  };

  return (
    <div className="flex items-center justify-center">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            ref={detailTriggerRef}
            type="button"
            onClick={(e) => {
              detailTriggerRef.current = e.currentTarget;
            }}
            aria-label={`${row.dojang_name} 상세보기`}
            title="상세보기"
            className={actionButtonClass}
            disabled={isPending}
          >
            <FileText size={18} />
          </button>
        </DialogTrigger>

        <DialogContent
          restoreFocusRef={detailTriggerRef}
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
              {row.dojang_name}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-2">
              <AdminBadge
                label={row.status}
                variant={DOJANG_STATUS_BADGE_VARIANT_MAP[row.status]}
              />
              <span
                className="text-sm"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                요청일 {row.requested_at}
              </span>
            </DialogDescription>
          </DialogHeader>

          <section className="space-y-3">
            <h3
              className="text-sm font-semibold"
              style={{ color: 'var(--color-text-primary)' }}
            >
              도장 인증 정보
            </h3>

            <dl className="space-y-2">
              <DetailItem label="도장명" value={row.dojang_name} />
              <DetailItem label="대표자" value={row.representative} />
              <DetailItem label="연락처" value={row.phone} />
              <DetailItem label="이메일" value={row.email} />
              <DetailItem label="주소" value={row.address} />
              <DetailItem label="사업자등록번호" value={row.business_number} />
              <DetailItem label="요청 날짜" value={row.requested_at} />
              <DetailItem
                label="첨부 파일"
                value={
                  row.business_file_url ? (
                    <a
                      href={row.business_file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-blue-500 hover:underline light:text-blue-600"
                    >
                      파일 보기
                      <ExternalLink className="size-4" />
                    </a>
                  ) : (
                    formatOptionalText(null)
                  )
                }
              />
            </dl>
          </section>

          {row.raw_status === 'pending' ? (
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
                  dojangActionTriggerRef.current = e.currentTarget;
                  setConfirmAction({
                    nextStatus: 'approved',
                    title: '도장 승인 확인',
                    description: `${row.dojang_name} 인증 요청을 승인하시겠습니까?`,
                    confirmLabel: '승인',
                    confirmVariant: 'success',
                    successIcon: '✅',
                  });
                }}
                disabled={isPending}
                className={`${actionButtonClass} h-9 border border-emerald-500/30 bg-emerald-500/15 px-3 text-emerald-400 hover:bg-emerald-500/25 light:border-green-200 light:bg-green-50 light:text-green-700 light:hover:bg-green-100`}
              >
                승인
              </button>
              <button
                type="button"
                onClick={(e) => {
                  dojangActionTriggerRef.current = e.currentTarget;
                  setConfirmAction({
                    nextStatus: 'rejected',
                    title: '도장 거부 확인',
                    description: `${row.dojang_name} 인증 요청을 거부하시겠습니까?`,
                    confirmLabel: '거부',
                    confirmVariant: 'danger',
                    successIcon: '🚫',
                  });
                }}
                disabled={isPending}
                className={`${actionButtonClass} h-9 border border-red-500/30 bg-red-500/15 px-3 text-red-400 hover:bg-red-500/25 light:border-red-200 light:bg-red-50 light:text-red-600 light:hover:bg-red-100`}
              >
                거부
              </button>
            </div>
          ) : null}

          {row.raw_status === 'approved' ? (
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
                  dojangActionTriggerRef.current = e.currentTarget;
                  setConfirmAction({
                    nextStatus: 'pending',
                    title: '승인 취소 확인',
                    description: `${row.dojang_name} 인증 상태를 검토중으로 변경하시겠습니까?`,
                    confirmLabel: '승인 취소',
                    confirmVariant: 'warning',
                    successIcon: '↩️',
                  });
                }}
                disabled={isPending}
                className={`${actionButtonClass} h-9 border border-amber-500/30 bg-amber-500/15 px-3 text-amber-400 hover:bg-amber-500/25 light:border-amber-200 light:bg-amber-50 light:text-amber-700 light:hover:bg-amber-100`}
              >
                승인 취소
              </button>
              <button
                type="button"
                onClick={(e) => {
                  dojangActionTriggerRef.current = e.currentTarget;
                  setConfirmAction({
                    nextStatus: 'rejected',
                    title: '도장 거부 확인',
                    description: `${row.dojang_name} 인증 상태를 거부로 변경하시겠습니까?`,
                    confirmLabel: '거부',
                    confirmVariant: 'danger',
                    successIcon: '🚫',
                  });
                }}
                disabled={isPending}
                className={`${actionButtonClass} h-9 border border-red-500/30 bg-red-500/15 px-3 text-red-400 hover:bg-red-500/25 light:border-red-200 light:bg-red-50 light:text-red-600 light:hover:bg-red-100`}
              >
                거부
              </button>
            </div>
          ) : null}

          {row.raw_status === 'rejected' ? (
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
                  dojangActionTriggerRef.current = e.currentTarget;
                  setConfirmAction({
                    nextStatus: 'pending',
                    title: '재검토 확인',
                    description: `${row.dojang_name} 인증 상태를 다시 검토중으로 변경하시겠습니까?`,
                    confirmLabel: '재검토',
                    confirmVariant: 'default',
                    successIcon: '🔄',
                  });
                }}
                disabled={isPending}
                className={`${actionButtonClass} h-9 border border-blue-500/30 bg-blue-500/15 px-3 text-blue-400 hover:bg-blue-500/25 light:border-blue-200 light:bg-blue-50 light:text-blue-700 light:hover:bg-blue-100`}
              >
                재검토
              </button>
              <button
                type="button"
                onClick={(e) => {
                  dojangActionTriggerRef.current = e.currentTarget;
                  setConfirmAction({
                    nextStatus: 'approved',
                    title: '도장 승인 확인',
                    description: `${row.dojang_name} 인증 요청을 승인하시겠습니까?`,
                    confirmLabel: '승인',
                    confirmVariant: 'success',
                    successIcon: '✅',
                  });
                }}
                disabled={isPending}
                className={`${actionButtonClass} h-9 border border-emerald-500/30 bg-emerald-500/15 px-3 text-emerald-400 hover:bg-emerald-500/25 light:border-green-200 light:bg-green-50 light:text-green-700 light:hover:bg-green-100`}
              >
                승인
              </button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {confirmAction ? (
        <ConfirmModal
          isOpen={Boolean(confirmAction)}
          onClose={() => setConfirmAction(null)}
          onConfirm={() =>
            updateDojangStatus(
              confirmAction.nextStatus,
              confirmAction.successIcon,
            )
          }
          title={confirmAction.title}
          description={confirmAction.description}
          confirmLabel={confirmAction.confirmLabel}
          confirmVariant={confirmAction.confirmVariant}
          disabled={isPending}
          restoreFocusRef={dojangActionTriggerRef}
        />
      ) : null}
    </div>
  );
}
