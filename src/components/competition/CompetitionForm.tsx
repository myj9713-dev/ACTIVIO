'use client';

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

export default function CompetitionForm({
  values,
  onChange,
}: CompetitionFormProps) {
  const today = new Date().toISOString().split('T')[0];

  const update = (
    key: keyof CompetitionFormValues,
    value: string | File | null,
  ) => {
    onChange({ ...values, [key]: value });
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
        <label
          htmlFor="event-date"
          className="block text-[13px] mb-2"
          style={labelStyle}
        >
          대회 날짜{' '}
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
            📅
          </span>
          <input
            id="event-date"
            type="date"
            value={values.eventDate}
            min={today}
            onChange={(e) => update('eventDate', e.target.value)}
            onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
            aria-required="true"
            className="w-full pl-9 pr-3 py-2 rounded-lg text-[13px] outline-none cursor-pointer"
            style={inputStyle}
          />
        </div>
      </div>

      <div className="rounded-xl p-4 mb-4" style={sectionCardStyle}>
        <label
          htmlFor="apply-deadline"
          className="block text-[13px] mb-2"
          style={labelStyle}
        >
          신청 마감 날짜{' '}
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
            📅
          </span>
          <input
            id="apply-deadline"
            type="date"
            value={values.applyDeadline}
            min={today}
            onChange={(e) => update('applyDeadline', e.target.value)}
            onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
            aria-required="true"
            className="w-full pl-9 pr-3 py-2 rounded-lg text-[13px] outline-none cursor-pointer"
            style={inputStyle}
          />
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
