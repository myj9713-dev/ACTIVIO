# Activio — AI 참고 문서

모든 운동 종목(유도·주짓수·레슬링·복싱·태권도·MMA 등) 수련자·도장·코치를 연결하는 올인원 스포츠 커뮤니티 플랫폼.

---

## 기술 스택

| 구분      | 기술                                                             |
| --------- | ---------------------------------------------------------------- |
| Frontend  | Next.js (App Router), React, TypeScript                          |
| 상태 관리 | Zustand (전역 UI/알림 상태), TanStack Query (서버), Zod (스키마) |
| 스타일링  | Tailwind CSS v4                                                  |
| 백엔드    | Supabase (DB + Auth + Storage + Realtime)                        |
| 외부 API  | 네이버지도 API, 카카오 로컬 API, 네이버 뉴스 API, Resend         |
| 배포      | Vercel                                                           |

---

## 폴더 구조

```text
src/
├── actions/          # Server Actions (admin, competition)
├── app/              # App Router ((admin), (auth), (main), api, auth/callback, home)
├── components/       # UI 컴포넌트 (admin, auth, chat, common, community, competition, dashboard, dojang, error, home, layout, mypage, news, ui)
├── constants/        # 상수 및 매핑 (adminMeta, bgImages, categoryMap, routes, sports, user)
├── hooks/            # 커스텀 훅 (인증, 채팅 실시간/알림, 커뮤니티, 대회, 마이페이지, 관리자)
├── lib/              # Supabase 클라이언트, 권한 검증, 조회 유틸, 이메일 알림 등
├── services/         # 서비스 레이어 (auth, bookmark, chat, community, competition, like, report, user, news)
├── store/            # 전역 스토어 (authStore, chatNotificationStore)
├── types/            # 타입 정의 (Database.types.ts, navermaps, kakao.d.ts 등)
├── utils/            # 포맷/공유 유틸리티
└── proxy.ts          # 요청 프록시/미들웨어 엔트리
```

---

## 네이밍 규칙

- **컴포넌트·타입·인터페이스** → `PascalCase` (I/T 접두사 사용 지양)
- **함수·변수·훅** → `camelCase`
- **상수** → `UPPER_SNAKE_CASE`
- **Props 타입** → `컴포넌트명 + Props` (예: `ButtonProps`)
- **파일** → 페이지: `app/.../page.tsx` / 공용 컴포넌트: `components/common/Button.tsx`

---

## 상태 관리 패턴

- **Zustand** — 인증·채팅 알림·모달 등 전역 상태 (`src/store/authStore.ts`, `src/store/chatNotificationStore.ts`)
- **TanStack Query** — 서버 데이터 조회 및 뮤테이션은 커스텀 훅(`src/hooks/`)으로 감싸서 사용
- **Zod** — 입력값 검증 및 스키마 동기화

---

## 캐싱 전략

공개 데이터는 `use cache` + `revalidateTag` 기반 무효화를 활용하고, 인증·개인화·실시간 데이터는 매 요청마다 조회합니다.

| 데이터 종류                            | 클라이언트 / 경로         | 캐싱                                                    |
| -------------------------------------- | ------------------------- | ------------------------------------------------------- |
| 커뮤니티 목록·상세·댓글 등 공개 데이터 | 공개 클라이언트           | `use cache` (`cacheTag`, `cacheLife`) + `revalidateTag` |
| 마이페이지·글 작성·채팅·인증           | 서버/클라이언트 요청 기준 | 캐싱 없음                                               |

---

## DB 핵심 규칙

- 게시글·댓글·대회 등 주요 엔티티 삭제는 **Soft Delete** (`deleted_at`) 흐름을 따르며 조회 시 `deleted_at IS NULL` 필터링 유지
- 역할별 접근 제어는 Supabase RLS 및 서버 권한 검증(`canManageContent` 등)과 함께 운영
- 에러 발생 시 명시적 에러 처리 및 호출부 예외 핸들링

---

## 주요 서비스 및 모듈 요약

### `authService.ts` & 인증(`/auth/callback`)

- 이메일/비밀번호 회원가입·로그인 및 Google OAuth 로그인·콜백 처리
- 도장 회원 가입 시 사업자 증빙 파일 업로드 및 프로필·계정 롤백 처리

### `userService.ts`

- `fetchMyProfile()` / `updateMyProfile()` — `profiles` 테이블 조회 및 수정
- `fetchMyPosts(page)` — 내 작성 글 목록 조회
- `deleteMyAccount()` — 회원 탈퇴 처리 (`/api/delete-account`) 및 로그아웃

### `communityService.ts` & `communityService.server.ts`

- 공지(`notice`), 도장 홍보(`promo`), 종목별 커뮤니티(`sport` slug 필터) 조회 및 CRUD
- 게시글 이미지·동영상 업로드 및 조회수/북마크/좋아요/신고 기능 연동

### `bookmarkService.ts`

- `fetchMyBookmarks(page)` — 내가 저장한 게시글 목록 조회
- `fetchMyBookmarkCount()` — 저장한 게시글 수 조회

### `competitionService.ts` & `competitionService.server.ts`

- 테이블명: `competition`
- 대회 생성·조회·수정·삭제 및 이미지 업로드
- `competition` 날짜 컬럼은 `event_date`가 아니라 **`event_data`** 사용 주의

### `chatService.ts` & 실시간 동기화 (`useChatRealtimeSync`, `chatNotificationStore`)

- 1:1 채팅 메시지 송수신, 삭제(`deleteChatMessage`), Supabase Realtime `INSERT` / `UPDATE` / `DELETE` 구독
- 방별 `unreadCount`, `lastMessage` 및 읽음 상태(`markMessagesAsRead`) 동기화

### `services/news/` (`fetchNaverNews.ts`, `fetchSportsNews.ts`)

- 종목별 검색 쿼리(`CATEGORY_QUERY_MAP`), 화이트리스트/블랙리스트 필터링, 정규화 제목(`seenTitles`) 기반 중복 제거

---

## 주요 테이블 및 컬럼 주의사항

### `profiles`

- `id`, `nickname`, `avatar_url`, `bio`, `belt_level`, `role` (`user` | `dojang` | `admin`), `email_value`, `phone_value`, `name`, 도장 전용 필드 등
- ⚠️ `belt_level` 컬럼은 DB 마이그레이션 없이 **운동 종목 slug** (`judo` | `bjj` | `wrestling` | `boxing` | `taekwondo` | `mma`) 저장에 재활용 중인 곳이 있으므로 임의 삭제·변경 시 영향 범위를 먼저 확인해야 합니다.

### `posts`

- `id`, `user_id`, `title`, `content`, `category` (`notice` | `promo` | `personal` 등), `sport` (`judo` | `bjj` | `wrestling` | `boxing` | `taekwondo` | `mma` | `NULL`), `image_url`, `video_url`, `view_count`, `report_count`, `status`, `deleted_at`, `created_at`

### `bookmarks`

- `id`, `user_id`, `post_id`, `created_at` (복합 유니크 제약 `(user_id, post_id)`)

### `competition`

- `id`, `name`, `location`, `event_data`, `apply_deadline`, `apply_url`, `description`, `image_url`, `user_id`, `participants`, `deleted_at`, `created_at`

---

## 커밋·브랜치 규칙

- 브랜치 예시: `8-docs/fix-readme`, `feat/...`, `fix/...`
- 커밋은 변경 의도와 대상이 드러나도록 작성 (`docs(readme): ...`, `feat: ...`, `fix: ...` 등)

---

## 현재 구현 범위 및 주의사항

- Google OAuth 로그인, 1:1 채팅 및 실시간 동기화, 스포츠 뉴스 피드, 관리자 기능 등이 반영되어 있으므로 과거 "미구현/제외" 메모에 의존하지 말고 실제 코드를 먼저 확인할 것.
- `competition` 테이블의 날짜 컬럼은 `event_date`가 아니라 **`event_data`**이므로 오타로 간주해 임의로 고치지 말 것.
- 파일 경로·타입·환경변수·DB 스키마를 수정하기 전에는 반드시 `src/` 및 Supabase 스키마/타입 정의를 먼저 확인할 것.
