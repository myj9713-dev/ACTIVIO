import Link from 'next/link';

const NAV_LINKS = [
  { label: '대시보드', href: '/dashboard' },
  { label: '뉴스', href: '/news' },
  { label: '커뮤니티', href: '/community' },
  { label: '대회일정', href: '/competitions' },
  { label: '도장찾기', href: '/dojangs' },
  { label: '마이페이지', href: '/mypage' },
];

export default function Footer() {
  return (
    <footer
      className="mt-auto"
      style={{
        background: 'var(--color-bg-footer)',
        borderTopWidth: '1px',
        borderTopStyle: 'solid',
        borderTopColor: 'var(--color-border)',
      }}
    >
      <div className="footer-content max-w-[1280px] mx-auto px-5 pt-10 md:px-12 md:pt-12">
        <div className="footer-columns flex flex-col justify-between gap-8 md:flex-row md:gap-10">
          {/* Brand */}
          <div className="shrink-0">
            <Link
              href="/home"
              className="inline-block mb-3 no-underline font-extrabold text-[16px] tracking-[0.08em]"
              style={{
                color: 'var(--color-text-primary)',
              }}
            >
              ACTIVIO
            </Link>
            <p
              className="text-[12.5px] leading-[1.7] max-w-[220px]"
              style={{
                color: 'var(--color-text-secondary)',
              }}
            >
              스포츠인과 도장을
              <br />
              하나의 공간에서 연결하는
              <br />
              올인원 커뮤니티 플랫폼
            </p>
          </div>

          {/* Nav + Platform — 모바일: 좌우 2열, 데스크탑: 각각 독립 flex 항목 */}
          <div className="footer-bottom-row">
            {/* Nav links */}
            <nav aria-label="푸터 내비게이션">
              <p
                className="text-[10px] font-bold tracking-[0.14em] uppercase mb-3.5"
                style={{
                  color: 'var(--color-text-tertiary)',
                }}
              >
                메뉴
              </p>
              <ul className="list-none p-0 m-0 flex flex-col gap-2.5">
                {NAV_LINKS.map(({ label, href }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="hover:text-[var(--color-text-primary)] transition-colors duration-200 no-underline text-[13.5px] font-medium"
                      style={{
                        color: 'var(--color-text-tertiary)',
                      }}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Platform info */}
            <div className="shrink-0 text-right">
              <p
                className="text-[10px] font-bold tracking-[0.14em] uppercase mb-3.5"
                style={{
                  color: 'var(--color-text-tertiary)',
                }}
              >
                플랫폼
              </p>
              <p
                className="text-[12.5px] leading-[1.9]"
                style={{
                  color: 'var(--color-text-secondary)',
                }}
              >
                Next.js · Supabase
                <br />
                Tailwind CSS · TypeScript
                <br />
                Naver Maps API · Naver News API
              </p>
            </div>
          </div>
        </div>

        {/* Divider + Copyright */}
        <div
          className="mt-9 py-[18px] flex items-center justify-between"
          style={{
            borderTopWidth: '1px',
            borderTopStyle: 'solid',
            borderTopColor: 'var(--color-border)',
          }}
        >
          <p
            className="text-[11.5px]"
            style={{ color: 'var(--color-text-tertiary)' }}
          >
            © 2026 Activio. All rights reserved.
          </p>
          <p
            className="text-[11.5px]"
            style={{ color: 'var(--color-text-hint)' }}
          >
            멋사 30기 로켓단 개인 오너십 프로젝트
          </p>
        </div>
      </div>
    </footer>
  );
}
