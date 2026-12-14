# PROJECT_STATUS.md — Activio v2 프로젝트 현황

> 마지막 업데이트: 2026-12-14
> 현재 브랜치: `8-docs/fix-readme`

---

## 1. 프로젝트 개요

### 목적

유도·주짓수·레슬링·복싱·태권도·MMA 등 모든 운동 종목 수련자·도장·코치를 연결하는 올인원 스포츠 커뮤니티 플랫폼.
사용자는 기술 공유·수련 경험을 기록하고 스포츠 뉴스·대회·도장 정보를 탐색하며, 도장과 코치는 공지·홍보·1:1 채팅으로 소통한다.

### 현재 상태

- **v2 개발 및 문서 정리 진행 중** — App Router 기반 커뮤니티·대회·도장·뉴스·대시보드·마이페이지·1:1 채팅·관리자 기능 구성 및 README/문서 최신화 진행 중

### 기술 스택

| 구분                        | 기술                                                     | 비고                                  |
| --------------------------- | -------------------------------------------------------- | ------------------------------------- |
| Frontend                    | Next.js (App Router), React, TypeScript                  |                                       |
| 상태 관리                   | Zustand, TanStack Query, Zod                             | Zustand = 전역 상태, TQ = 서버 데이터 |
| 스타일링                    | Tailwind CSS v4                                          |                                       |
| 백엔드/인증/스토리지/실시간 | Supabase                                                 | DB + Auth + Storage + Realtime        |
| 외부 API                    | 네이버지도 API, 카카오 로컬 API, 네이버 뉴스 API, Resend | 지도·뉴스·신고 알림 메일 연동         |
| UI / 토스트                 | shadcn/ui, sonner                                        |                                       |
| 배포                        | Vercel                                                   |                                       |

---

## 2. 폴더 구조 및 각 파일의 역할

```text
src/
├── actions/                          # Server Actions
│   ├── admin/                        # 관리자 액션 (_shared, competitions, dojang, posts, reports, users)
│   └── competition/                  # 대회 관련 Server Actions
├── app/                              # Next.js App Router
│   ├── (admin)/
│   │   └── admin/                    # 관리자 전용 페이지
│   ├── (auth)/                       # 인증 페이지 (find-password, login, register)
│   ├── (main)/                       # 메인 서비스 라우트
│   │   ├── chat/                     # 1:1 채팅
│   │   ├── community/                # 커뮤니티 피드·상세·작성·수정
│   │   ├── competitions/             # 대회 일정·상세·작성·수정
│   │   ├── dashboard/                # 대시보드
│   │   ├── dojangs/                  # 도장 찾기
│   │   ├── mypage/                   # 마이페이지 (내 글, 좋아요, 북마크, 채팅, 설정)
│   │   ├── news/                     # 스포츠 뉴스 피드
│   │   └── users/                    # 사용자 프로필/페이지
│   ├── api/                          # Route Handlers (게시글, 댓글, 신고, 회원가입, 도장 등록, 탈퇴 등)
│   ├── auth/
│   │   └── callback/                 # OAuth 콜백 핸들러
│   ├── home/                         # 홈 진입 라우트
│   ├── error.tsx                     # 라우트 에러 바운더리
│   ├── global-error.tsx              # 전역 에러 바운더리
│   ├── globals.css                   # 전역 스타일 및 테마 토큰
│   ├── layout.tsx                    # 루트 레이아웃
│   ├── not-found.tsx                 # 404 페이지
│   ├── page.tsx                      # 루트 진입 페이지
│   └── providers.tsx                 # 전역 Provider (QueryClient, 테마 등)
├── components/                       # UI 컴포넌트
│   ├── admin/                        # 관리자 테이블, 배지, 툴바, 페이지네이션 및 도메인별 뷰
│   ├── auth/                         # GoogleLoginButton 등 인증 컴포넌트
│   ├── chat/                         # 채팅 알림 버튼, 프로필 액션 메뉴
│   ├── common/                       # ConfirmModal, PostListBase, SearchInput, ThemeToggle 등 공용 UI
│   ├── community/                    # PostCard, PostDetailClient, PostFormBase, ReportModal 등
│   ├── competition/                  # CompetitionCard, CompetitionFormBase 등 대회 UI
│   ├── dashboard/                    # DashboardClient
│   ├── dojang/                       # DojangCard, DojangClient
│   ├── error/                        # ErrorScreen, ErrorScreenActions
│   ├── home/                         # HomeLoggedInButtons
│   ├── layout/                       # TopNav, Footer, FooterWrapper
│   ├── mypage/                       # ProfileCard, SettingsTab, MypageChatSection, 목록 탭
│   ├── news/                         # NewsFeedList
│   └── ui/                           # shadcn/ui 기반 기본 UI 컴포넌트
├── constants/                        # 상수 및 매핑 (adminMeta, bgImages, categoryMap, routes, sports, user)
├── hooks/                            # 커스텀 훅 (인증, 채팅 실시간/알림, 커뮤니티, 대회, 마이페이지, 관리자)
├── lib/                              # 유틸리티, 권한 검증, 데이터 조회, 이메일 알림 및 Supabase 클라이언트
│   └── supabase/                     # client.ts, public.ts, server.ts
├── services/                         # API/DB 서비스 레이어 및 뉴스 수집 로직
│   └── news/                         # fetchNaverNews.ts, fetchSportsNews.ts
├── store/                            # 전역 상태 스토어 (authStore, chatNotificationStore)
├── types/                            # 도메인/DB/지도 타입 정의 (Database.types.ts, navermaps, kakao.d.ts 등)
├── utils/                            # 날짜 포맷, 상대 시간, 공유 유틸리티
└── proxy.ts                          # 요청 프록시/미들웨어 엔트리
```

---

## 3. 주요 기능 현황

### 인증 및 계정

- [x] 이메일 회원가입 (일반 / 도장 분기) 및 로그인 / 로그아웃
- [x] Google OAuth 로그인 및 `/auth/callback` 콜백 처리
- [x] 비밀번호 찾기 / 재설정 및 닉네임 중복 확인 (`/api/check-nickname`, `/api/reset-password`)
- [x] 도장 가입 시 사업자 증빙 파일 업로드 및 가입 실패 시 롤백 처리
- [x] 회원 탈퇴 (`/api/delete-account`)

### 커뮤니티

- [x] 공지(`notice`), 도장 홍보(`promo`), 종목별 커뮤니티(`sport` slug 필터) 조회 및 CRUD
- [x] 게시글 작성 / 수정 / 삭제 (Soft Delete) 및 댓글 CRUD (Soft Delete)
- [x] 이미지 / 동영상 업로드
- [x] 좋아요 / 북마크 저장 및 게시글 신고 + Resend 알림 메일 발송
- [x] 키워드 검색 및 URL 공유

### 스포츠 뉴스 / 대회 / 도장 / 대시보드

- [x] 종목별 스포츠 뉴스 조회(`fetchNaverNews.ts`, `fetchSportsNews.ts`), 필터링 및 정규화 제목 기반 중복 제거
- [x] 대회 일정 목록 / 상세 / 등록 / 수정 / 삭제 (Soft Delete) 및 이미지 업로드
- [x] 도장 탐색 및 지도/로컬 검색 연동 (`/dojangs`)
- [x] 대시보드(`/dashboard`) 및 사용자 프로필(`/users`) 라우트 구성

### 마이페이지 및 1:1 채팅

- [x] 프로필 조회 / 수정 (닉네임, 아바타, 소개글, 종목 정보) 및 내 게시글 / 좋아요 / 북마크 / 설정 탭
- [x] 1:1 채팅 송수신, 메시지 삭제(`deleteChatMessage`), Supabase Realtime `INSERT` / `UPDATE` / `DELETE` 구독
- [x] 방별 `unreadCount`, `lastMessage`, 전역 알림 스토어(`chatNotificationStore`) 및 읽음 상태 동기화

### 관리자 대시보드

- [x] 유저·게시글·대회·신고·도장 승인 관리 및 테이블 페이지네이션/툴바/액션 구성

### 공통 인프라 및 품질/보안

- [x] Supabase 클라이언트 3종 분리 (`client` / `server` / `public`) 및 `use cache` + `revalidateTag` 캐싱 적용
- [x] API Route 세션 검증(`supabase.auth.getUser()`), 허용 필드 명시 추출, 중복 신고 차단 및 `SUPABASE_SERVICE_ROLE_KEY` 서버 전용 분리
- [x] PageSpeed Insights 주요 경로 점검, `next/image` 전환, Playwright + `@axe-core/playwright` 접근성 점검 스크립트 구성

---

## 4. 남은 작업 및 향후 계획

### 우선 정비 / 보완 대상

- [ ] 마이페이지 대화 목록(`MypageChatSection` / `useMypageChat`) 실시간 수신 시 비활성 방 `unreadCount` 및 `lastMessage` 반영 흐름 추가 점검
- [ ] Playwright + axe-core 점검에서 확인된 `color-contrast`, `label-content-name-mismatch`, `aria-allowed-role`, `button-name` 항목 순차 개선

### v3 업데이트 예정

| 기능                                    | 설명                                                                                                                 |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `profiles.belt_level` 컬럼 마이그레이션 | 운동 종목 저장에 `belt_level`을 활용 중인 영역을 명시적 컬럼으로 분리/정리                                           |
| 프로필 이미지 업로드 및 수정            | 회원가입 및 마이페이지에서 프로필 이미지를 직접 업로드·변경할 수 있도록 기능 추가                                    |
| 인기글 정렬                             | 좋아요, 조회수 기반 정렬/탭 추가                                                                                     |
| Kakao 소셜 로그인 추가                  | 기존 Google OAuth에 이어 Kakao OAuth 연동 추가                                                                       |
| 도장 리뷰 시스템                        | 수련생이 도장에 평점과 후기를 남기는 기능                                                                            |
| 대회 목록 조회 클라이언트 서비스 일원화 | 서버 전용(`lib/getCompetitions.ts`) 조회와 클라이언트 서비스(`competitionService.ts`) 간 역할 및 캐시/조회 경로 통일 |

---

## 5. 중요 결정사항 및 주의사항

- **서비스 2종 분리**: `use cache` 적용 서버 조회(`*.server.ts`, 공개 클라이언트)와 인증/실시간/클라이언트 요청을 분리 운영합니다.
- **`competition` 날짜 컬럼명**: `event_date`가 아니라 **`event_data`**이므로 오타로 간주해 임의로 수정하지 않습니다.
- **`profiles.belt_level` 재활용 주의**: DB 마이그레이션 없이 운동 종목 slug 저장에 재활용 중인 곳이 있으므로 관련 타입·쿼리 수정 시 영향 범위를 먼저 확인합니다.
- **Soft Delete 및 권한 검증**: 주요 삭제는 `deleted_at` 기반 Soft Delete 및 `deleted_at IS NULL` 필터링을 따르며, RLS 및 서버 권한 검증(`canManageContent` 등)을 병행합니다.
- **브랜치·커밋**: 현재 `8-docs/fix-readme` 브랜치에서 문서 업데이트를 진행하고 있습니다.

---

## 6. 환경 변수 (`.env.local`)

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_NAVER_MAP_CLIENT_ID=
NEXT_PUBLIC_KAKAO_LOCAL_API_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
ADMIN_REPORT_EMAIL=
REPORT_EMAIL_FROM=
NAVER_NEWS_CLIENT_ID=
NAVER_NEWS_CLIENT_SECRET=
```
