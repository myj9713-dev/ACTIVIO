import Image from 'next/image';
import { Profile } from '@/types/user';
import { SPORTS, getSportBySlug } from '@/constants/sports';

interface ProfileCardProps {
  profile: Profile;
  postCount?: number;
  commentCount?: number;
}

export default function ProfileCard({
  profile,
  postCount = 0,
  commentCount = 0,
}: ProfileCardProps) {
  const rawSport = profile.sports?.trim() ?? '';
  const matchedSport =
    getSportBySlug(rawSport) ??
    (rawSport ? (SPORTS.find((s) => s.name === rawSport) ?? null) : null);

  const sportLabel = matchedSport?.name ?? (rawSport || null);
  const sportIcon = matchedSport?.icon ?? '🏅';

  return (
    <div className="flex flex-col items-center gap-4 p-6 bg-bg-surface rounded-2xl shadow-sm">
      <div className="relative w-36 h-36">
        <Image
          src={profile.avatar_url ?? '/basic.svg'}
          alt={profile.nickname ?? '프로필'}
          fill
          className="rounded-full object-cover"
        />
      </div>

      <div className="text-center">
        <h2 className="text-2xl font-bold text-text-primary">
          {profile.nickname ?? '닉네임 없음'}
        </h2>
        {sportLabel && profile.role !== 'admin' && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-btn-basic rounded-full mt-1">
            <span className="text-sm leading-none shrink-0" aria-hidden="true">
              {sportIcon}
            </span>
            <span className="text-sm text-btn-text">{sportLabel}</span>
          </div>
        )}
      </div>

      {profile.bio && (
        <p className="text-sm text-text-secondary text-center whitespace-pre-wrap">
          {profile.bio}
        </p>
      )}

      <div className="flex gap-12 pt-4 border-t border-white/[0.06] w-full justify-center">
        <div className="flex flex-col items-center gap-1">
          <span className="text-2xl font-bold text-text-primary">
            {postCount}
          </span>
          <span className="text-sm text-text-secondary">게시글</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-2xl font-bold text-text-primary">
            {commentCount}
          </span>
          <span className="text-sm text-text-secondary">댓글</span>
        </div>
      </div>
    </div>
  );
}
