'use client';

import Link from 'next/link';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

interface HomeLoggedInButtonsProps {
  isAdmin?: boolean;
}

export default function HomeLoggedInButtons({
  isAdmin = false,
}: HomeLoggedInButtonsProps) {
  const router = useRouter();
  const startHref = isAdmin ? '/admin' : '/dashboard';

  const handleLogout = async () => {
    await getSupabaseBrowserClient().auth.signOut();
    router.refresh();
  };

  return (
    <div className="land-btns">
      <Link href={startHref} className="land-cta">
        시작하기
        <span className="land-cta-icon">→</span>
      </Link>
      <button type="button" onClick={handleLogout} className="land-login-solo">
        로그아웃
      </button>
    </div>
  );
}
