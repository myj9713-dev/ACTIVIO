import { useEffect, useRef } from 'react';

interface UseModalFocusTrapOptions {
  /** 모달 열림 상태 */
  isOpen: boolean;
  /** ESC 키 또는 외부 요청으로 모달을 닫을 때 호출되는 콜백 */
  onClose: () => void;
  /** 모달 컨테이너 ref */
  containerRef: React.RefObject<HTMLElement | null>;
  /** 모달이 열릴 때 우선 포커스를 줄 요소 ref (생략 시 첫 번째 포커스 가능 요소) */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  /** 닫힌 뒤 포커스를 되돌릴 요소 ref (생략 시 모달 열기 직전의 document.activeElement) */
  restoreFocusRef?: React.RefObject<HTMLElement | null>;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function isVisibleFocusable(el: HTMLElement): boolean {
  if (
    el.hasAttribute('disabled') ||
    el.getAttribute('aria-hidden') === 'true'
  ) {
    return false;
  }
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') {
    return false;
  }
  return el.getClientRects().length > 0;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  );
  return candidates.filter(isVisibleFocusable);
}

export function useModalFocusTrap({
  isOpen,
  onClose,
  containerRef,
  initialFocusRef,
  restoreFocusRef,
}: UseModalFocusTrapOptions): void {
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    // 1. 모달이 열리기 직전 포커스 대상 저장
    const activeEl = document.activeElement;
    previousActiveElementRef.current =
      restoreFocusRef?.current ??
      (activeEl instanceof HTMLElement ? activeEl : null);

    // 2. 초기 포커스 이동
    const rafId = window.requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container) return;

      if (
        initialFocusRef?.current &&
        isVisibleFocusable(initialFocusRef.current)
      ) {
        initialFocusRef.current.focus();
        return;
      }

      const focusables = getFocusableElements(container);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        // 포커스 가능한 자식 요소가 없을 경우 컨테이너 자체에 포커스
        if (!container.hasAttribute('tabindex')) {
          container.setAttribute('tabindex', '-1');
        }
        container.focus();
      }
    });

    // 3. Tab 순환 및 Escape 처리
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab') return;

      const container = containerRef.current;
      if (!container) return;

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      if (event.shiftKey) {
        if (!current || !container.contains(current) || current === first) {
          event.preventDefault();
          last.focus();
        }
      } else {
        if (!current || !container.contains(current) || current === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown, true);

      // 4. 모달 닫힌 뒤 원래 요소로 포커스 복원
      const targetToRestore =
        restoreFocusRef?.current ?? previousActiveElementRef.current;
      if (targetToRestore && targetToRestore.isConnected) {
        window.requestAnimationFrame(() => {
          targetToRestore.focus();
        });
      }
    };
  }, [isOpen, containerRef, initialFocusRef, restoreFocusRef]);
}
