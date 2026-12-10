import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/role';
import BfcacheRefresher from '@/components/common/BfcacheRefresher';
import ThemeToggle from '@/components/common/ThemeToggle';
import HomeLoggedInButtons from '@/components/home/HomeLoggedInButtons';
import { BG_IMAGES } from '@/constants/bgImages';

async function AuthButtons() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    return <HomeLoggedInButtons isAdmin={isAdminRole(profile?.role)} />;
  }

  return (
    <div className="land-btns">
      <Link href="/dashboard" className="land-cta">
        시작하기
        <span className="land-cta-icon">→</span>
      </Link>
      <Link href="/login" className="land-login-solo">
        로그인
      </Link>
    </div>
  );
}

export const metadata: Metadata = {
  title: 'Activio | 스포츠인 올인원 네트워크',
  description: '스포츠인과 도장을 하나의 공간에서 연결하는 커뮤니티 플랫폼.',
};

export default function Home() {
  return (
    <main
      aria-label="Activio 홈"
      style={{
        minHeight: '100vh',
        background: 'var(--color-bg-page)',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif",
      }}
    >
      <BfcacheRefresher />

      {/* 우측 상단 테마 전환 버튼 */}
      <div className="fixed top-5 right-5 z-20">
        <ThemeToggle className="bg-black/30 backdrop-blur-md border border-white/10 light:bg-white/80 light:border-black/10" />
      </div>

      {/* Slideshow backgrounds */}
      {BG_IMAGES.map(({ src, cls }, idx) => (
        <Image
          key={src}
          fill
          src={src}
          alt=""
          aria-hidden="true"
          className={cls}
          style={{ objectFit: 'cover', pointerEvents: 'none', zIndex: 0 }}
          priority={idx === 0}
          sizes="100vw"
        />
      ))}

      {/* Scrim overlay — rgba(var(--color-scrim-rgb), opacity) 로 테마 전환 */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(to bottom, rgba(var(--color-scrim-rgb),0.82) 0%, rgba(var(--color-scrim-rgb),0.72) 40%, rgba(var(--color-scrim-rgb),0.92) 100%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Content */}
      <div
        className="landing-inner"
        style={{
          position: 'relative',
          zIndex: 10,
          textAlign: 'center',
          padding: '0 24px',
          maxWidth: '560px',
        }}
      >
        {/* Main heading */}
        <h1
          className="text-[28px] sm:text-[42px]"
          style={{
            fontWeight: 800,
            color: 'var(--color-text-primary)',
            lineHeight: 1.2,
            letterSpacing: '0.04em',
            marginBottom: '16px',
          }}
        >
          모든 스포츠인의
          <br />
          새로운 아지트
          <br />
          <em
            style={{
              fontStyle: 'normal',
              background:
                'linear-gradient(135deg, var(--color-brand-grad-end), var(--color-brand-grad-mid))',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '0.08em',
            }}
          >
            ACTIVIO
          </em>
        </h1>

        {/* Subtitle */}
        <p
          style={{
            fontSize: '15px',
            color: 'var(--color-text-tertiary)',
            lineHeight: 1.7,
            marginBottom: '36px',
            fontWeight: 400,
          }}
        >
          커뮤니티 · 도장 찾기 · 대회 일정까지
          <br />
          대한민국 스포츠인을 위한 통합 플랫폼
        </p>

        {/* CTA buttons */}
        <Suspense fallback={<div style={{ height: '50px' }} />}>
          <AuthButtons />
        </Suspense>
      </div>

      {/* Inline styles for land-* classes */}
      <style>{`
        .land-btns {
          display: flex; gap: 12px; justify-content: center; align-items: center;
        }
        .land-cta {
          display: inline-flex; align-items: center; gap: 10px;
          height: 50px; padding: 0 28px;
          background: #2563eb;
          border-radius: 999px;
          font-size: 15px; font-weight: 700; color: #fff;
          box-shadow: 0 4px 20px rgba(37,99,235,0.5);
          transition: all 0.3s cubic-bezier(0.32,0.72,0,1);
        }
        .land-cta:hover { background: #1d4ed8; transform: translateY(-2px); box-shadow: 0 8px 28px rgba(37,99,235,0.6); }
        .land-cta-icon {
          width: 26px; height: 26px;
          background: rgba(255,255,255,0.22); border-radius: 50%;
          display: inline-flex; align-items: center; justify-content: center;
          font-size: 13px; flex-shrink: 0;
        }
        .land-login-solo {
          display: inline-flex; align-items: center; justify-content: center;
          height: 50px; padding: 0 28px;
          border-radius: 999px;
          border: 1.5px solid var(--color-text-tertiary);
          background: var(--color-border-medium);
          color: var(--color-text-primary); font-size: 15px; font-weight: 700;
          transition: all 0.3s;
        }
        .land-login-solo:hover {
          background: var(--color-border-strong);
          border-color: var(--color-text-secondary);
          transform: translateY(-2px);
        }
      `}</style>
    </main>
  );
}
