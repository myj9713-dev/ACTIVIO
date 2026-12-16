'use client';

import { useRef, type RefObject } from 'react';
import { Calendar } from 'lucide-react';
import ImageUpload from '@/components/community/ImageUpload';
import { LimitedInput } from '../common/LimitedInput';
import { LimitedTextarea } from '../common/LimitedTextarea';

export interface CompetitionFormValues {
  name: string;
  location: string;
  eventDate: string;
  applyDeadline: string;
  applyUrl: string;
  description: string;
  participants: string;
  preview: string | null;
  imageFile: File | null;
}

interface CompetitionFormProps {
  values: CompetitionFormValues;
  // eslint-disable-next-line no-unused-vars
  onChange: (values: CompetitionFormValues) => void;
}

const sectionCardStyle = {
  background: 'var(--color-bg-surface)',
  borderWidth: '1px',
  borderStyle: 'solid',
  borderColor: 'var(--color-border)',
} as const;

const labelStyle = {
  color: 'var(--color-text-tertiary)',
} as const;

const inputStyle = {
  background: 'var(--color-bg-tint)',
  borderWidth: '1px',
  borderStyle: 'solid',
  borderColor: 'var(--color-border-medium)',
  color: 'var(--color-text-high)',
} as const;

function getLocalTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function CompetitionForm({
  values,
  onChange,
}: CompetitionFormProps) {
  const today = getLocalTodayDateString();
  const eventDateInputRef = useRef<HTMLInputElement | null>(null);
  const applyDeadlineInputRef = useRef<HTMLInputElement | null>(null);

  const update = (
    key: keyof CompetitionFormValues,
    value: string | File | null,
  ) => {
    onChange({ ...values, [key]: value });
  };

  const openDatePicker = (ref: RefObject<HTMLInputElement | null>) => {
    const input = ref.current;
    if (!input) return;
    if (typeof input.showPicker === 'function') {
      input.showPicker();
    } else {
      input.focus();
      input.click();
    }
  };

  return (
    <div role="form" aria-label="대회 정보 입력 폼">
      <div className="rounded-xl p-4 mb-4" style={sectionCardStyle}>
        <label
          htmlFor="competition-name"
          className="block text-[13px] mb-2"
          style={labelStyle}
        >
          대회 제목{' '}
          <span aria-hidden="true" className="text-red-400">
            *
          </span>
          <span className="sr-only">(필수)</span>
        </label>
        <LimitedInput
          id="competition-name"
          value={values.name}
          onChange={(v) => update('name', v)}
          maxLength={35}
          placeholder="예: 2026 서울 주짓수 챔피언십"
          aria-required="true"
        />
      </div>

      <ImageUpload
        preview={values.preview}
        label="대회 이미지 (선택)"
        onChange={(file, previewUrl) => {
          onChange({ ...values, imageFile: file, preview: previewUrl });
        }}
        onRemove={() => {
          onChange({ ...values, imageFile: null, preview: null });
        }}
      />

      <div className="rounded-xl p-4 mb-4" style={sectionCardStyle}>
        <span className="block text-[13px] mb-2" style={labelStyle}>
          대회 날짜{' '}
          <span aria-hidden="true" className="text-red-400">
            *
          </span>
          <span className="sr-only">(필수)</span>
        </span>
        <div className="relative flex items-center">
          <span
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 z-10"
            aria-hidden="true"
          >
            📅
          </span>
          <input
            ref={eventDateInputRef}
            id="event-date"
            type="date"
            tabIndex={-1}
            value={values.eventDate}
            min={today}
            onChange={(e) => update('eventDate', e.target.value)}
            onClick={() => openDatePicker(eventDateInputRef)}
            aria-label="대회 날짜"
            aria-required="true"
            className="w-full pl-9 pr-10 py-2 rounded-lg text-[13px] outline-none cursor-pointer [&::-webkit-calendar-picker-indicator]:hidden"
            style={inputStyle}
          />
          <button
            type="button"
            onClick={() => openDatePicker(eventDateInputRef)}
            aria-label="대회 날짜 달력 선택"
            className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-md cursor-pointer transition-colors hover:bg-white/[0.08] light:hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            <Calendar className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="rounded-xl p-4 mb-4" style={sectionCardStyle}>
        <span className="block text-[13px] mb-2" style={labelStyle}>
          신청 마감 날짜{' '}
          <span aria-hidden="true" className="text-red-400">
            *
          </span>
          <span className="sr-only">(필수)</span>
        </span>
        <div className="relative flex items-center">
          <span
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 z-10"
            aria-hidden="true"
          >
            📅
          </span>
          <input
            ref={applyDeadlineInputRef}
            id="apply-deadline"
            type="date"
            tabIndex={-1}
            value={values.applyDeadline}
            min={today}
            onChange={(e) => update('applyDeadline', e.target.value)}
            onClick={() => openDatePicker(applyDeadlineInputRef)}
            aria-label="신청 마감 날짜"
            aria-required="true"
            className="w-full pl-9 pr-10 py-2 rounded-lg text-[13px] outline-none cursor-pointer [&::-webkit-calendar-picker-indicator]:hidden"
            style={inputStyle}
          />
          <button
            type="button"
            onClick={() => openDatePicker(applyDeadlineInputRef)}
            aria-label="신청 마감 날짜 달력 선택"
            className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-md cursor-pointer transition-colors hover:bg-white/[0.08] light:hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            <Calendar className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="rounded-xl p-4 mb-4" style={sectionCardStyle}>
        <label
          htmlFor="competition-location"
          className="block text-[13px] mb-2"
          style={labelStyle}
        >
          대회 장소{' '}
          <span aria-hidden="true" className="text-red-400">
            *
          </span>
          <span className="sr-only">(필수)</span>
        </label>
        <div className="relative">
          <span
            className="absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          >
            📍
          </span>
          <input
            id="competition-location"
            type="text"
            placeholder="예: 잠실 체육관"
            value={values.location}
            onChange={(e) => update('location', e.target.value)}
            aria-required="true"
            className="w-full pl-9 pr-3 py-2 rounded-lg text-[13px] outline-none"
            style={inputStyle}
          />
        </div>
      </div>

      <div className="rounded-xl p-4 mb-4" style={sectionCardStyle}>
        <label
          htmlFor="competition-participants"
          className="block text-[13px] mb-2"
          style={labelStyle}
        >
          모집 인원
        </label>
        <div className="relative">
          <span
            className="absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          >
            👥
          </span>
          <input
            id="competition-participants"
            type="number"
            placeholder="예: 100"
            value={values.participants}
            onChange={(e) => update('participants', e.target.value)}
            min={1}
            className="w-full pl-9 pr-3 py-2 rounded-lg text-[13px] outline-none"
            style={inputStyle}
          />
        </div>
      </div>

      <div className="rounded-xl p-4 mb-4" style={sectionCardStyle}>
        <label
          htmlFor="apply-url"
          className="block text-[13px] mb-2"
          style={labelStyle}
        >
          참가 신청 링크
        </label>
        <div className="relative">
          <span
            className="absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          >
            🔗
          </span>
          <input
            id="apply-url"
            type="url"
            placeholder="https://example.com/register"
            value={values.applyUrl}
            onChange={(e) => update('applyUrl', e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg text-[13px] outline-none"
            style={inputStyle}
          />
        </div>
      </div>

      <div className="rounded-xl p-4 mb-6" style={sectionCardStyle}>
        <label
          htmlFor="competition-description"
          className="block text-[13px] mb-2"
          style={labelStyle}
        >
          대회 설명
        </label>
        <LimitedTextarea
          id="competition-description"
          value={values.description}
          onChange={(v) => update('description', v)}
          maxLength={5000}
          rows={6}
          placeholder="대회에 대한 상세 설명을 입력하세요"
        />
      </div>
    </div>
  );
}
