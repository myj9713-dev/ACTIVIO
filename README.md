# Activio (v2)

> 유도, 주짓수, 레슬링, 복싱, 태권도, MMA — 모든 무술 종목 수련자, 도장, 코치를 하나의 공간에서 연결하는 스포츠 커뮤니티 플랫폼

배포 링크: https://activio-v2.vercel.app/  
저장소: https://github.com/myj9713-dev/ACTIVIO.git

---

## 개발 배경

무술을 배우고 싶어도 어디서 시작해야 할지 막막한 경험이 있었습니다.  
도장을 찾으려면 지인에게 묻거나 검색 결과를 일일이 확인해야 했고, 막상 찾아가도 어떤 코치가 어떤 수업을 하는지 사전에 알 방법이 없었습니다.

수련자 입장에서 불편했던 건 두 가지였습니다.  
하나는 정보 분산입니다. 유도, 주짓수, 복싱처럼 종목이 다르면 커뮤니티가 완전히 다른 곳에 흩어져 있어 공통 관심사를 가진 사람끼리 교류하기 어려웠습니다.  
다른 하나는 검증 수단의 부재입니다. 도장의 실력과 분위기는 직접 방문하기 전까지 확인할 방법이 없었고, 초보자일수록 선택 기준이 없어 잘못된 곳에 등록하는 일이 반복됐습니다.

도장 운영자 쪽에서도 고충이 있었습니다. 홍보 채널이 없어 수련생을 모집하기 위해 각종 플랫폼을 개별 관리해야 했고, 대회 정보나 공지를 수련생에게 빠르게 전달하는 공식 수단이 없었습니다.

이 문제들을 시스템으로 풀어보고자 **Black Belt**를 시작했고, 디자인 리팩토링**Activio.v1**을 거친 뒤 **v2에서는 1인 개발로 인프라 독립과 핵심 기능 고도화**를 진행했습니다.  
기존 팀원 계정에 연결된 DB와 스토리지 의존성을 걷어내고 개인 Supabase 환경으로 이관해 독자적인 운영·테스트 환경을 확보했습니다. 또한 이메일 로그인 외에 소셜 로그인을 더해 진입 장벽을 낮추고, 유저 간 즉각적인 소통을 위한 실시간 1:1 채팅과 최신 소식을 모아보는 뉴스 피드를 더해 게시판 중심 구조를 확장했습니다.

---

## 프로젝트 소개

> 부트캠프 팀 프로젝트(`Black Belt`)를 기반으로 **문유정 1인(프론트엔드)**이 개인 인프라 독립 및 신규 기능(소셜 로그인, 실시간 1:1 채팅, 뉴스 피드) 확장을 진행한 **v2 기준** 문서입니다.

| 항목      | 내용                                       |
| :-------- | :----------------------------------------- |
| 배포 URL  | https://activio-v2.vercel.app/             |
| 저장소    | https://github.com/myj9713-dev/ACTIVIO.git |
| 개발 기간 | 2026.11.16 ~ 2026.12.15                    |
| 개발 인원 | 1인 (프론트엔드)                           |

**테스트 계정**

| 역할      | 이메일           | 비밀번호    |
| :-------- | :--------------- | :---------- |
| 일반 유저 | test@naver.com   | test1234!   |
| 도장 계정 | dojang@gmail.com | dojang1234! |
| 관리자    | admin@naver.com  | admin1234!  |

---

## 비즈니스 로직 플로우

### ① 인증 · 소셜 로그인 및 역할 분기

```mermaid
flowchart TD
    A([사용자 접속]) --> B["세션 확인\nsupabase.auth.getUser / getSession"]
    B --> C{로그인 상태?}
    C -- "아니오" --> D["공개 페이지\n커뮤니티 , 대회 , 도장찾기 , 뉴스"]
    D --> E["use cache 조회\n읽기 전용 종료"]
    C -- "예" --> F{인증 방식}
    F -- "이메일 로그인" --> G["loginUser 검증\nuseAuthStore 동기화"]
    F -- "Google OAuth" --> H["/auth/callback\nexchangeCodeForSession"]
    H --> I["safeNext 검증\n오픈 리다이렉트 차단"]
    G --> J{"account_status\n정상 활성 상태?"}
    I --> J
    J -- "아니오" --> K([접근 제한 / 정지 안내])
    J -- "예" --> L{역할: admin?}
    L -- "예" --> M["관리자 대시보드\n→ 차트 ⑤에서 계속"]
    L -- "아니오" --> N{역할: dojang?}
    N -- "예" --> O["도장 계정 진입\n→ 차트 ②⑦에서 계속"]
    N -- "아니오" --> P["일반 유저 진입\n→ 차트 ②③⑥⑦에서 계속"]

    classDef decision fill:#ddd6fe,stroke:#7c3aed,color:#3b0764
    classDef action  fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef side    fill:#f3f4f6,stroke:#9ca3af,color:#374151
    classDef error   fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef done    fill:#d1fae5,stroke:#059669,color:#064e3b

    class C,F,J,L,N decision
    class B,G,H,I action
    class D,E side
    class K error
    class M,O,P done
```

### ② 게시글 CRUD

```mermaid
flowchart TD
    subgraph WRITE["작성 , 수정"]
        A([작성 요청]) --> B["카테고리 및 종목 선택\npersonal , promo , notice / sport"]
        B --> C{권한 검증?}
        C -- "실패" --> D([403 Forbidden])
        C -- "통과" --> E[POST /api/posts]
        E --> F["Supabase INSERT\nstatus 반영 , deleted_at IS NULL"]
        F --> G([revalidateTag , 완료])
    end

    subgraph DEL["삭제 — Soft Delete"]
        H([삭제 요청]) --> I{"본인 또는 admin?"}
        I -- "아니오" --> J([403 Forbidden])
        I -- "예" --> K["deleted_at = NOW\n및 status/목록 반영"]
        K --> L([revalidateTag , 완료])
    end

    classDef decision fill:#ddd6fe,stroke:#7c3aed,color:#3b0764
    classDef error   fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef success fill:#d1fae5,stroke:#059669,color:#064e3b
    classDef db      fill:#dbeafe,stroke:#2563eb,color:#1e3a8a

    class C,I decision
    class D,J error
    class G,L success
    class E,F,K db
```

### ③ 댓글 · 좋아요 · 저장(북마크)

```mermaid
flowchart TD
    subgraph COMMENT["댓글"]
        A([댓글 작성 요청]) --> B{로그인 상태?}
        B -- "아니오" --> C([401 Unauthorized])
        B -- "예" --> D["Supabase INSERT\ncomments 테이블"]
        D --> E([등록 완료])
    end

    subgraph LIKE["좋아요"]
        F([좋아요 클릭]) --> G{로그인 상태?}
        G -- "아니오" --> H([401 Unauthorized])
        G -- "예" --> I[UI 낙관적 업데이트]
        I --> J[Supabase likes 토글]
        J --> K{서버 응답?}
        K -- "성공" --> L([반영 완료])
        K -- "실패" --> M["UI 롤백\n이전 상태 복원"]
    end

    subgraph BOOKMARK["저장 , 북마크"]
        N([북마크 클릭]) --> O{로그인 상태?}
        O -- "아니오" --> P([401 Unauthorized])
        O -- "예" --> Q[UI 낙관적 업데이트]
        Q --> R[Supabase bookmarks 토글]
        R --> S{서버 응답?}
        S -- "성공" --> T([반영 완료])
        S -- "실패" --> U["UI 롤백\n이전 상태 복원"]
    end

    classDef decision fill:#ddd6fe,stroke:#7c3aed,color:#3b0764
    classDef error   fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef success fill:#d1fae5,stroke:#059669,color:#064e3b
    classDef action  fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef db      fill:#dbeafe,stroke:#2563eb,color:#1e3a8a

    class B,G,K,O,S decision
    class C,H,M,P,U error
    class E,L,T success
    class I,Q action
    class D,J,R db
```

### ④ 도장 찾기

```mermaid
flowchart TD
    A([도장 찾기 진입]) --> B{위치 권한?}
    B -- "허용" --> C["현재 좌표,반경 5km 적용"]
    B -- "거부" --> D["전국 종목 키워드 기본 검색"]
    C --> E["Kakao Local API\nPromise.allSettled ×6 병렬"]
    D --> E
    E --> F[id 기준 중복 제거]
    F --> G{검색어 입력 후 Enter/검색?}
    G -- "없음" --> H["지도 마커,카드 목록 표시"]
    G -- "있음" --> I["지역 + 종목 키워드 조합\nKakao 재검색"]
    I --> H
    H --> J([도장 찾기 완료])

    classDef decision fill:#ddd6fe,stroke:#7c3aed,color:#3b0764
    classDef action  fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef api     fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef success fill:#d1fae5,stroke:#059669,color:#064e3b

    class B,G decision
    class C,D,F action
    class E,I api
    class H,J success
```

### ⑤ 관리자 플로우

```mermaid
flowchart TD
    A([관리자 대시보드 진입]) --> B["createAdminClient\nservice_role , RLS 우회"]
    B --> C{작업: 게시글 관리?}
    C -- "예" --> D["posts status · deleted_at 갱신\n숨김 , 복구 , 삭제 처리"]
    D --> E([게시글 처리 완료])
    C -- "아니오" --> F{작업: 신고 처리?}
    F -- "예" --> G["reports_status · action_type\n및 handled_at 업데이트"]
    G --> H[Resend 알림 이메일 발송]
    H --> I([신고 처리 완료])
    F -- "아니오" --> J{작업: 계정 관리?}
    J -- "예" --> K{"유저 제재 vs\n도장 승인?"}
    K -- "유저 제재" --> L["account_status\n정지 또는 삭제"]
    K -- "도장 승인" --> M["dojang_status\npending → approved"]
    L --> N([처리 완료])
    M --> O([처리 완료])
    J -- "아니오" --> P["대회 CRUD\nadmin 전용 등록,수정,삭제"]
    P --> Q([대회 처리 완료])

    classDef decision fill:#ddd6fe,stroke:#7c3aed,color:#3b0764
    classDef action  fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef db      fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef success fill:#d1fae5,stroke:#059669,color:#064e3b

    class C,F,J,K decision
    class D,G,H,L,M,P action
    class B db
    class E,I,N,O,Q success
```

### ⑥ 프로필 연동 실시간 1:1 채팅 , 알림 배지

```mermaid
flowchart TD
    A([작성자 프로필 클릭]) --> B["ProfileActionMenu\n프로필 보기 / 1:1 채팅하기"]
    B --> C{1:1 채팅하기 선택}
    C --> D["getOrCreateChatRoom\n정렬된 user1_id, user2_id 조회"]
    D --> E{기존 방 존재?}
    E -- "예" --> F["이탈 상태면 user1/user2_deleted_at 초기화\n/chat/[roomId] 이동"]
    E -- "아니오" --> G["chat_rooms 생성 후\n/chat/[roomId] 이동"]
    F --> H["Supabase Realtime 구독\nchat_messages INSERT / UPDATE / DELETE"]
    G --> H
    H --> I{현재 보고 있는 방인가?}
    I -- "예" --> J["메시지 즉시 반영 및\nmarkMessagesAsRead 처리"]
    I -- "아니오" --> K["글로벌 미읽음 배지 증가\n마이페이지 채팅 탭 연동"]

    classDef decision fill:#ddd6fe,stroke:#7c3aed,color:#3b0764
    classDef action  fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef db      fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef success fill:#d1fae5,stroke:#059669,color:#064e3b

    class C,E,I decision
    class B,F,J,K action
    class D,G,H db
```

### ⑦ 마이페이지 및 프로필 관리

```mermaid
flowchart TD
    A([마이페이지 진입]) --> B["내 프로필 및 활동 카운트 조회\n게시글 , 좋아요 , 저장"]
    B --> C{선택 탭}
    C -- "내 게시글 / 좋아요 / 저장" --> D["목록 조회 및 이동\nPostList · LikeList · BookmarkList"]
    C -- "채팅" --> E["채팅방 목록 및 미읽음 동기화\n→ 차트 ⑥에서 계속"]
    C -- "설정" --> F["SettingsTab\n닉네임 · 종목 · 소개 · 아바타 편집"]
    F --> G{저장 / 탈퇴 선택}
    G -- "프로필 저장" --> H["닉네임 중복 확인 및\navatars 스토리지 업로드/삭제"]
    H --> I["profiles 갱신 및 기존 파일 정리\n캐시 갱신 + profile-updated 전파"]
    I --> J(["MyPage · TopNav 즉시 반영"])
    G -- "회원 탈퇴" --> K["확인 모달 후 계정 삭제 처리\n세션 정리 및 /login 이동"]
    K --> L([탈퇴 완료])

    classDef decision fill:#ddd6fe,stroke:#7c3aed,color:#3b0764
    classDef action  fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef db      fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef success fill:#d1fae5,stroke:#059669,color:#064e3b

    class C,G decision
    class B,D,F,I,K action
    class E,H db
    class J,L success
```

---

## 주요 기능 시연

### A. 종목별 커뮤니티 — 게시글 CRUD · 미디어 업로드 · 무한 스크롤

![커뮤니티](public/docs/screenshot-community-v2.png)

`/community/sport/[slug]` 경로로 종목별(유도, 주짓수, 레슬링, 복싱, 태권도, MMA) 커뮤니티를 구성했습니다.

로그인한 사용자는 텍스트, 이미지, 동영상 게시글을 작성할 수 있고, 댓글·좋아요·북마크(`bookmarks`)로 반응할 수 있습니다. 목록은 TanStack Query `useInfiniteQuery`로 무한 스크롤하고, 검색창은 한글 조합 상태를 고려해 Enter 키 입력 또는 검색 버튼 클릭 시 키워드 검색과 카테고리 필터를 적용합니다.

도장 계정(`role = 'dojang'`)은 `category = 'promo'` 홍보글을 작성할 수 있으며, 커뮤니티 좌측 `PromoAdSidebar`에 노출됩니다.

### B. 도장 찾기 — 지도 종목별 키워드 병렬 검색

![도장찾기](public/docs/screenshot-dojang-v2.png)

Naver Maps API로 지도를 렌더링하고, 카카오 Local API로 도장을 검색합니다.

진입 시 유도, 주짓수, 복싱, MMA, 레슬링, 태권도 6개 종목 키워드를 병렬로 조회해 `id` 기준으로 중복을 제거한 뒤 기본 결과를 구성하며, 위치 권한이 허용되면 반경 5km 기준으로 전환됩니다. 검색창은 Enter 키 입력 또는 검색 버튼 클릭 시 지역명·종목명 조합 쿼리를 조회합니다.

### C. 대회 일정 — 등록 · 상세 · 신청 링크

![대회일정](public/docs/screenshot-competition-v2.png)

대회는 `admin`만 등록·수정·삭제할 수 있습니다.  
목록은 모집 상태 탭과 무한 스크롤로 제공하며, 탭 상태는 URL 쿼리 파라미터로 유지합니다. 삭제는 Soft Delete(`deleted_at` 업데이트)로 처리하고, 조회 시 `deleted_at IS NULL` 필터를 적용합니다.

### D. 관리자 시스템 — 유저 제재 · 도장 승인 · 신고 처리

![관리자](public/docs/screenshot-admin.v2.png)

`AdminTopNav` 아래 게시글 관리, 유저 관리, 대회 관리, 고객지원, 대시보드 섹션을 제공합니다.

유저 정지·계정 삭제는 `service_role` 기반 관리자 클라이언트로 처리하며, 도장 승인은 `dojang_status`를 `pending → approved`로 변경하고, 신고 처리 시 `reports_status·action_type·handled_at`을 갱신하며 신고 접수 시 Resend로 알림 메일을 발송합니다.

### E. 소셜 로그인(Google OAuth) & 역할 기반 진입

![로그인 및 인증](public/docs/screenshot-auth-v2.png)

이메일/비밀번호 로그인 외에 Google OAuth 소셜 로그인을 연동했습니다.

`/auth/callback`에서 인증 코드를 세션으로 교환한 뒤 `profiles.role`과 계정 상태(`account_status`)를 확인해 역할별 홈 경로로 이동하며, 리다이렉트 경로(`next`)는 내부 상대 경로 여부를 검증해 오픈 리다이렉트를 차단합니다.

### F. 대시보드 뉴스 피드 — 종목별 스포츠 뉴스 큐레이션

![뉴스 피드](public/docs/screenshot-news.png)

대시보드 및 `/news` 페이지에서 유도, 주짓수, 레슬링, 복싱, 태권도, MMA 관련 최신 기사를 수집해 보여줍니다.

종목별 검색 쿼리와 제목 키워드 검증·비관련 키워드 필터링 및 URL·제목 기준 중복 제거를 거쳐 `use cache(sports-news)`로 캐싱하며, 기사 제목·출처·게시일·원문 링크를 중심으로 노출합니다.

### G. 프로필 연동 실시간 1:1 채팅 · 알림 배지 · 마이페이지 채팅

![1:1 채팅방](public/docs/screenshot-chat-v2.png)
![마이페이지 채팅](public/docs/screenshot-chat-mypage-v2.png)

게시글·댓글 작성자 이름을 클릭하면 `ProfileActionMenu`가 열리며, 키보드(`Tab` 순환, `Escape` 닫기 및 포커스 복귀) 접근성을 지원합니다.

`1:1 채팅하기` 선택 시 정렬된 참여자 ID 쌍으로 기존 채팅방을 조회하거나 새로 생성해 `/chat/[roomId]`로 이동하며, Supabase Realtime(`postgres_changes`)으로 새 메시지 수신, 읽음 상태(`is_read`) 갱신, 메시지 소프트 삭제(`deleted_at`)를 실시간 동기화합니다. 읽지 않은 메시지는 헤더·마이페이지 알림 배지로 집계되고, 마이페이지 채팅 탭에서는 전체/안 읽음 필터, 읽음 표시, 첫 미읽음 위치 이동, 메시지 삭제 및 채팅방 나가기(`user1_deleted_at` / `user2_deleted_at`)를 지원합니다.

### H. 마이페이지 — 내 활동 조회 · 프로필 이미지 관리 · 계정 설정

![마이페이지 내 게시글](public/docs/screenshotmypage-mypost.v2.png)
![마이페이지 좋아요](public/docs/screenshotmypage-mylike.v2.png)
![마이페이지 저장](public/docs/screenshotmypage-mybookmark.v2.png)
![마이페이지 설정](public/docs/screenshotmypage-setting.v2.png)

마이페이지에서 내가 작성한 게시글·좋아요한 게시글·저장한 게시글 목록과 활동 통계를 확인하고, 설정 탭에서 프로필 정보를 관리할 수 있습니다.

일반·도장 회원가입 및 마이페이지 설정에서 프로필 사진 업로드·실시간 미리보기·변경·삭제를 지원하며, 미등록·삭제·이미지 로드 실패 시 닉네임 첫 글자와 해시 컬러 기반 `ProfileAvatar`로 자동 폴백됩니다. 프로필 저장 시 Supabase Storage `avatars` 버킷에 새 이미지를 반영하고 기존 파일을 정리한 뒤 `activio:profile-updated` 이벤트와 쿼리 캐시 갱신으로 `MyPage`와 `TopNav`에 즉시 반영하며, 확인 모달을 거친 회원탈퇴 기능도 제공합니다.

---

## 기술 스택

**프레임워크 , 언어**

![Next.js](<https://img.shields.io/badge/Next.js_(App_Router)-000000?style=flat-square&logo=next.js&logoColor=white>)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black)

| 기술                 | 선택 이유                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js (App Router) | `use cache` 디렉티브 + `revalidateTag`로 공개 데이터·뉴스 피드를 캐싱하고, 인증·실시간 데이터와 서버/클라이언트 경계를 분리 처리      |
| TypeScript (strict)  | 역할 타입(`user`\|`dojang`\|`admin`), 계정/신고/도장 상태 타입, 게시글 카테고리, 운동 종목 슬러그 등 도메인 규칙을 타입 레벨에서 강제 |
| React 19             | 서버/클라이언트 컴포넌트 경계를 명확히 하고 훅·접근성·실시간 UI 상태를 구조화해 TTI 최적화                                            |

**스타일**

![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

| 기술            | 선택 이유                                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------------------------- |
| Tailwind CSS v4 | `@custom-variant light`로 라이트/다크 모드 오버라이드 구현, CSS 변수 토큰 기반 테마 시스템으로 일관된 UI 유지보수 |

**백엔드 , 데이터베이스**

![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)

| 기술                  | 선택 이유                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Supabase (PostgreSQL) | RLS 정책과 `service_role` 관리자 클라이언트를 병행해 역할별 데이터 접근 통제, Soft Delete(`deleted_at`) 및 상태 제약 관리 |
| Supabase Auth         | 이메일/비밀번호 인증과 Google OAuth 콜백(`/auth/callback`) 세션 교환, 역할·계정 상태 기반 진입 제어                       |
| Supabase Realtime     | `chat_messages` 변경(`INSERT`/`UPDATE`/`DELETE`) 구독으로 1:1 채팅 실시간 반영, 읽음 처리 및 미읽음 알림 배지 동기화      |
| Supabase Storage      | 게시글 이미지·동영상, 프로필 아바타(`avatars`), 사업자등록증, 대회 이미지 버킷 분리 관리 및 RLS·기존 파일 정리 적용       |

**상태 관리**

![TanStack Query](https://img.shields.io/badge/TanStack_Query_v5-FF4154?style=flat-square&logo=reactquery&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-433E38?style=flat-square&logo=react&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white)

| 기술              | 선택 이유                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| TanStack Query v5 | 무한 스크롤(`useInfiniteQuery`), 낙관적 업데이트(좋아요/북마크), `HydrationBoundary`로 SSR 워터폴 방지                          |
| Zustand           | 인증 상태, 모달, 전역 알림/채팅 상태 관리 및 프로필 갱신 이벤트(`activio:profile-updated`)·선택자 구독으로 불필요한 리렌더 방지 |
| Zod               | 폼 스키마를 `schemas/`에 정의하고 `z.infer<>`로 TypeScript 타입과 동기화                                                        |

**인프라 , 도구**

![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![NaverMap](https://img.shields.io/badge/Naver_Maps_API-03C75A?style=flat-square&logo=naver&logoColor=white)
![KakaoLocal](https://img.shields.io/badge/Kakao_Local_API-FFCD00?style=flat-square&logo=kakao&logoColor=black)
![Resend](https://img.shields.io/badge/Resend-000000?style=flat-square&logo=resend&logoColor=white)

| 기술            | 선택 이유                                                                     |
| --------------- | ----------------------------------------------------------------------------- |
| Vercel          | `main` 브랜치 자동 배포, Edge Network CDN, 환경변수 격리                      |
| Naver Maps API  | 도장 찾기 지도 렌더링 및 마커·정보창 연동                                     |
| Kakao Local API | 6개 격투 종목 키워드 기반 장소 검색 및 위치 반경(5km) / 지역+종목 조합 검색   |
| 네이버 뉴스 API | 종목별 격투 스포츠 뉴스 수집 및 키워드 필터링·중복 제거 후 `use cache`로 제공 |
| Resend          | 신고 접수·처리 알림 이메일 자동 발송                                          |

---

## 데이터베이스 설계 (ERD)

![ERD](public/docs/erd-v2.png)

**설계 의도**

- `posts.sport` 컬럼에 종목 슬러그(NULL 허용)를 두고 종목별 게시글과 공지(`notice`)를 한 테이블로 관리하며, 게시글 조회 시 `deleted_at IS NULL` 조건을 적용합니다.
- `profiles` 테이블에 `role`(`user_role`), `account_status`(`account_status`), `sports` 컬럼을 두어 사용자 역할, 계정 상태, 관심 종목 정보를 관리합니다.
- 게시글(`posts`), 댓글(`comments`), 대회(`competition`), 채팅방(`chat_rooms`), 채팅 메시지(`chat_messages`)는 물리 삭제 대신 `deleted_at` 타임스탬프를 기록하는 Soft Delete 구조를 적용하며, 채팅방 참여자별 이탈 시점(`user1_deleted_at` / `user2_deleted_at`)을 별도로 관리합니다.
- `avatar_url`이 `null`일 경우 클라이언트 `ProfileAvatar`에서 이니셜 기본 아바타로 폴백합니다.

### 주요 테이블 구성

- **`profiles`**: `auth.users.id`와 연결되는 사용자 프로필(`id`, `nickname`, `avatar_url`, `bio`, `created_at`, `role`, `email_value`, `name`, `account_status`, `sports`)
- **`posts`**: 게시글(`id`, `user_id`, `title`, `content`, `category`, `view_count`, `report_count`, `created_at`, `updated_at`, `image_url`, `status`, `deleted_at`, `sport`, `video_url`)
- **`comments`**: 댓글(`id`, `post_id`, `user_id`, `content`, `created_at`, `deleted_at`)
- **`likes` / `bookmarks`**: 게시글 좋아요 및 저장/북마크(`id`, `user_id`, `post_id`, `created_at`)
- **`reports`**: 게시글 신고 및 처리 이력(`id`, `reporter_id`, `post_id`, `reason`, `created_at`, `reports_status`, `handled_at`, `action_type`)
- **`dojang`**: 도장 인증 정보(`id`, `profile_id`, `business_number`, `representative`, `phone_value`, `address`, `business_file_url`, `dojang_status`, `created_at`, `updated_at`)
- **`competition`**: 대회 일정(`id`, `name`, `location`, `event_data`, `created_at`, `description`, `image_url`, `participants`, `apply_url`, `apply_deadline`, `user_id`, `view_count`, `deleted_at`)
- **`chat_rooms` / `chat_messages`**: 1:1 채팅방(`id`, `user1_id`, `user2_id`, `last_message`, `last_message_at`, `created_at`, `user1_deleted_at`, `user2_deleted_at`, `deleted_at`) 및 메시지(`id`, `room_id`, `sender_id`, `content`, `is_read`, `created_at`, `deleted_at`)

---

## 핵심 비즈니스 로직

### 1. Supabase 클라이언트 분리

`use cache` 스코프 안에서는 `cookies()`를 호출할 수 없으므로 캐시 가능한 공개 조회용 클라이언트, 쿠키 기반 서버 클라이언트, 브라우저 클라이언트, `service_role` 관리자 클라이언트를 용도별로 분리했습니다.

```typescript
// lib/supabase/public.ts  — getSupabasePublicClient() (cookies() 없음, use cache 스코프용)
// lib/supabase/client.ts  — getSupabaseBrowserClient() (브라우저 싱글턴)
// lib/supabase/server.ts  — createSupabaseServerClient() (cookies() 기반 서버용)
// lib/supabase/admin.ts   — createSupabaseServiceRoleClient() (service_role key, RLS 우회)

export function createSupabaseServiceRoleClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Supabase service role environment variables are missing.');
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
```

| 클라이언트                          | cookies | use cache | 용도                                              |
| ----------------------------------- | :-----: | :-------: | ------------------------------------------------- |
| `getSupabasePublicClient()`         |  없음   |   가능    | 게시글·댓글 등 공개 데이터 조회                   |
| `getSupabaseBrowserClient()`        |    —    |   불가    | 클라이언트 1:1 채팅·실시간 구독 등 브라우저 작업  |
| `createSupabaseServerClient()`      |  있음   |   불가    | 인증 확인, 게시글/댓글 작성·수정·삭제, OAuth 콜백 |
| `createSupabaseServiceRoleClient()` |  없음   |     —     | 관리자(`service_role`) 권한 작업                  |

### 2. `use cache` + `revalidateTag` 캐싱 전략

공개 조회 함수에 `'use cache'`, `cacheTag(...)`, `cacheLife('minutes')`를 적용하고, 데이터 생성·수정·삭제 시 `revalidateTag(..., 'max')`로 관련 태그를 무효화합니다.

```typescript
export async function getPost(id: string): Promise<Post | null> {
  'use cache';
  cacheTag(`post-${id}`);
  cacheLife('minutes');

  const { data, error } = await getSupabasePublicClient()
    .from('posts')
    .select('*, profiles(nickname, avatar_url, sports, role)')
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  ...
}

// 데이터 변경 후 태그 무효화
revalidateTag('posts-list', 'max');
revalidateTag(`post-${id}`, 'max'); revalidateTag(`comments-${postId}`, 'max');
```

### 3. Soft Delete 패턴

게시글, 댓글, 채팅 메시지 삭제는 row를 물리 삭제하지 않고 `deleted_at`에 ISO 타임스탬프를 기록하며, 조회 시 `.is('deleted_at', null)` 조건을 적용합니다. 채팅 메시지가 삭제되면 남아 있는 최신 메시지를 기준으로 `chat_rooms`의 `last_message`와 `last_message_at`도 함께 동기화합니다.

### 4. 인증 · OAuth 콜백 및 역할 기반 접근 제어 (RBAC)

- `/auth/callback`에서 `exchangeCodeForSession(code)`으로 세션을 교환한 뒤 `profiles.role`을 조회해 `getHomePathByRole(role)` 기반 경로로 이동하며, `next` 파라미터는 `'/'`로 시작하고 `'//'`가 아닌 내부 상대 경로만 허용합니다.
- 게시글 작성(`POST /api/posts`)에서는 `profiles.role`에 따라 허용 카테고리(`admin: ['notice']`, `manager: ['personal', 'promo']`, `user: ['personal']`)를 제한하고, 수정·삭제(`PUT`/`DELETE /api/posts/[id]`)는 `canManageContent`로, 댓글 수정·삭제(`PUT`/`DELETE /api/comments/[id]`)는 작성자 본인(`user_id`) 일치 여부로 검증합니다.

| 기능                         |        user        |  manager / dojang  |    admin    |
| ---------------------------- | :----------------: | :----------------: | :---------: |
| 일반 게시글 작성(`personal`) |         ✅         |         ✅         |     ✅      |
| 홍보 게시글 작성(`promo`)    |         ❌         |         ✅         |     ✅      |
| 공지 작성(`notice`)          |         ❌         |         ❌         |     ✅      |
| 게시글 수정·삭제             | 작성자 / 권한 정책 | 작성자 / 권한 정책 |     ✅      |
| 댓글 수정·삭제               |    작성자 본인     |    작성자 본인     | 작성자 본인 |
| 관리자·운영 기능             |         ❌         |         ❌         |     ✅      |

### 5. 댓글 남용·중복·동시성 제어

`POST /api/comments`에서 인증 확인 후 `checkCommentAbuse`를 실행해 기준 위반 시 `429`를 반환하며, DB 측에서도 `get_last_comment_time`, `get_recent_comments_content`, `get_recent_commenters` RPC 및 트리거(`check_comment_cooltime`)를 통해 쿨타임·중복·동시 요청 레이스 컨디션을 방어합니다.

### 6. 실시간 1:1 채팅 · 재입장 복구 · 낙관적 업데이트

- `getOrCreateChatRoom`에서 두 사용자 ID를 오름차순 정렬(`sortUserIds`)해 `user1_id`, `user2_id`로 기존 방을 찾거나 생성하며, 이전에 방을 나갔던 경우(`user1_deleted_at` / `user2_deleted_at`) 재진입 시 해당 컬럼을 `null`로 초기화합니다. 메시지 전송 시에도 상대방의 나가기 시각(`user1_deleted_at` / `user2_deleted_at`)을 초기화해 새 메시지 수신 시 목록에 다시 노출되도록 처리합니다.
- `useMypageChat` 훅은 메시지 전송 시 낙관적 메시지(`temp-...`)를 먼저 반영하고, 전송 실패 시 `failed` 상태로 표시해 `retryMessage`로 재전송할 수 있게 구성했으며, 외부 메시지의 생성·수정·삭제 이벤트(`handleIncomingMessage`, `handleExternalMessageUpdated`, `handleExternalMessageDeleted`)와 미읽음 카운트(`markMessagesAsRead`)를 동기화합니다.

### 7. 프로필 이미지 관리 · 스토리지 정리 · 전역 상태 동기화

- 일반·도장 회원가입 및 마이페이지 설정(`SettingsTab`)에서 선택한 프로필 이미지를 `avatars` 스토리지 버킷에 업로드하고 `profiles.avatar_url`을 갱신하며, 이미지 미등록·삭제·로드 실패 시 `ProfileAvatar`가 닉네임 첫 글자와 해시 컬러 기반 기본 아바타로 폴백 처리합니다.
- 프로필 저장 시 새 이미지 업로드 후 DB 업데이트에 실패하면 업로드한 파일을 롤백하고, 기존 이미지가 교체되거나 삭제된 경우에는 기존 스토리지 파일을 정리합니다. 저장 완료 시 `myPageKeys.profile` 캐시 갱신과 `activio:profile-updated` 이벤트 전파로 `MyPage`와 `TopNav`의 프로필 상태를 즉시 동기화합니다.

---

## 성능 최적화 , 코드 품질

### 주요 경로 데스크톱 성능 측정 (PageSpeed Insights, 2026-12-14)

| 경로                | 성능 | 접근성 | 권장사항 | 검색엔진 최적화 | 비고                |
| ------------------- | :--: | :----: | :------: | :-------------: | ------------------- |
| `/dashboard`        |  98  |   96   |    96    |       63        | 색인 차단 경고 확인 |
| `/news`             | 100  |   93   |    96    |       100       | —                   |
| `/community`        | 100  |   93   |    96    |       100       | —                   |
| `/competitions`     | 100  |   91   |    96    |       100       | —                   |
| `/dojangs`          |  96  |   97   |    92    |       100       | 지도 연동 경로      |
| `/mypage?tab=posts` |  95  |   96   |   100    |       60        | 인증/개인화 경로    |

### 서버 컴포넌트 캐싱

커뮤니티 목록, 상세, 댓글 등 공개 데이터는 `getSupabasePublicClient()` + `use cache` (`cacheTag`, `cacheLife`)로 캐싱하고, 데이터가 변경될 때 `revalidateTag(..., 'max')`로 관련 태그를 무효화합니다.  
마이페이지, 글 작성, 채팅처럼 인증이나 실시간성이 필요한 데이터는 캐시 없이 매 요청마다 새로 가져옵니다.

### `<img>` → `next/image` 교체

`<img>`를 직접 쓰던 영역을 `next/image`로 전환하고 `fill`, `priority`, `sizes`를 각 위치에 맞게 지정해 주요 경로 데스크톱 성능 점수를 95~100점대로 확보했습니다.

### 낙관적 업데이트 및 실시간 동기화

좋아요/북마크와 채팅 전송 등 인터랙션에는 낙관적 업데이트와 실패 시 롤백·재시도 흐름을 적용해 체감 응답성을 높였습니다.

```typescript
useMutation({
  mutationFn: toggleLike,
  onMutate: async ({ postId, liked }) => {
    await queryClient.cancelQueries({ queryKey: ['posts'] });
    const previous = queryClient.getQueryData(['posts']);
    queryClient.setQueryData(['posts'], (old) => /* optimistic update */);
    return { previous };
  },
  onError: (_err, _vars, context) => {
    queryClient.setQueryData(['posts'], context?.previous);
  },
});
```

### 접근성 점검 및 개선 현황 (Playwright + axe-core, 로그인 세션 기준)

주요 6개 경로에 대해 로그인 세션을 유지한 상태로 `@axe-core/playwright` 점검을 수행했습니다.

- 주요 라우트별 위반 규칙: `aria-allowed-role`, `color-contrast`, `label-content-name-mismatch` 및 `/competitions`의 `button-name`
- Lighthouse 데스크톱 접근성 점수는 91~97점대를 유지하고 있으며, 남은 대비(`color-contrast`), 레이블 매칭(`label-content-name-mismatch`), 역할/버튼 이름(`aria-allowed-role`, `button-name`) 항목을 순차적으로 개선해 나갈 예정입니다.

---

## 보안 설계

### Supabase RLS 및 서버 전용 관리자 클라이언트

역할별 데이터 접근 제어를 DB 레벨 RLS 정책으로 통제하며, RLS 우회나 관리자 권한 작업에는 `SUPABASE_SERVICE_ROLE_KEY` 기반 관리자 클라이언트를 사용합니다.

- `posts` / `comments`: 공개 조회 및 인증 사용자 작성·수정·삭제(`deleted_at` Soft Delete) 및 권한 검증(`canManageContent` 등) 병행
- `profiles` / `dojang`: 역할(`role`, `manager`), 관심 종목(`sports`), 도장 등록 정보 관리 및 회원가입 실패 시 생성된 프로필·Auth 계정 롤백 처리
- 서버 전용 `service_role` 키는 `NEXT_PUBLIC_` 접두사를 붙이지 않아 클라이언트 번들 노출을 차단

### API Route 세션 검증 · 입력값 검증 · 필드 주입 차단

데이터 변경 API Route는 요청 바디에서 허용된 필드만 명시적으로 추출하고 입력값을 검증합니다.

- `POST /api/posts`, `PUT`/`DELETE /api/posts/[id]`, `POST`/`PUT`/`DELETE /api/comments/[id]`, `POST /api/reports` 등은 `supabase.auth.getUser()`로 세션을 검증해 미인증 시 `401`을 반환합니다.
- `POST /api/reports`는 허용된 신고 사유(`isReportReason`) 검증과 동일 신고자·대상에 대한 중복 신고 차단(`409` `ALREADY_REPORTED`)을 수행하며, 신고 카운트 증가(`increment_report_count`)와 Resend 알림 메일 발송을 연결합니다(메일 발송 실패가 신고 접수 성공을 방해하지 않도록 분리 처리).

```typescript
// 변경 전: body 전체 spread → 임의 필드 주입 가능
const body = await request.json();
supabase.from('posts').insert({ ...body, user_id: user.id });

// 변경 후: 허용된 필드만 명시적으로 추출
const { category, title, content, image_url, video_url, sport } =
  await request.json();
supabase.from('posts').insert({
  title,
  content,
  image_url,
  video_url,
  sport: sport ?? null,
  category: finalCategory,
  user_id: user.id,
});
```

### 환경변수 분리 및 외부 연동 관리

클라이언트 노출이 필요한 값(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_NAVER_MAP_CLIENT_ID`, `NEXT_PUBLIC_KAKAO_LOCAL_API_KEY`)과 서버 전용 시크릿(`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `ADMIN_REPORT_EMAIL`, `REPORT_EMAIL_FROM`, `NAVER_NEWS_CLIENT_ID`, `NAVER_NEWS_CLIENT_SECRET`)을 분리해 관리합니다.  
Resend 알림 메일은 커스텀 도메인 미등록 상태에서 `@resend.dev` 발신 주소로 발송되며, 발신자 표기(`REPORT_EMAIL_FROM`)를 프로젝트 환경에 맞게 설정해 사용합니다.

---

## 기술적 도전 및 트러블슈팅

### 1. 뉴스 검색 시 비스포츠 기사 유입 및 동일 제목 중복 노출

**문제**: 스포츠 뉴스 피드에서 `유도` 탭 선택 시 주식·코인·부동산·행정 등 비스포츠 기사가 섞이고, `MMA` 탭에서는 동일 언론사(`mk.co.kr`)의 재송고 기사가 중복 노출되거나 `OR` 쿼리 조합 시 오래된 기사가 나타났습니다.

**해결**: 네이버 뉴스 검색의 본문 매칭 특성과 재송고 URL 변경 가능성을 고려해 `CATEGORY_QUERY_MAP`을 스포츠 맥락으로 보강하고 `MMA` 쿼리는 `sort: 'date'`와 호환되도록 `'종합격투기'`로 단순화했습니다. 또한 `display` 조회량을 넉넉히 확보한 뒤 제목 화이트리스트/블랙리스트 필터링과 공백·특수문자 제거·소문자 정규화 제목 키(`seenTitles` `Set`) 기반 중복 제거를 함께 적용했습니다.

### 2. 1:1 채팅 삭제·실시간 반영 및 전역 알림 배지 불일치

**문제**: 1:1 채팅방(`ChatRoomPage`)에서 메시지를 삭제해도 상대방 화면에 즉시 반영되지 않거나, 채팅방 진입 및 실시간 메시지 수신 시 전역 알림 스토어(`useChatNotificationStore`)의 방별 안 읽음 카운트와 DB 읽음 상태가 어긋났습니다.

**해결**: `ChatRoomPage`에 내 메시지 삭제 확인 모달과 `chatService.deleteChatMessage` 연동을 추가하고, Supabase Realtime 구독에서 `UPDATE`(`deleted_at` 기준 필터링 제거)와 `DELETE`(`old.id` 기준 제거) 이벤트를 함께 처리했습니다. 또한 방 진입 및 메시지 수신 시 `clearRoomUnread` / `removeRoomUnread`와 `markMessagesAsRead`를 함께 실행해 전역 알림 상태와 서버 읽음 상태를 동기화했습니다.

### 3. 실시간 새 메시지 수신 시 대화 목록 배지 및 미리보기 미갱신

**문제**: 실시간 새 메시지가 들어올 때 마이페이지 대화 목록에서 방별 `unreadCount` 배지와 `lastMessage` 미리보기가 즉시 갱신되지 않는 현상이 있었습니다.

**해결**: 상위(`MyPageClient`)의 `chatRooms` 갱신 경로와 하위(`MypageChatSection` / `useMypageChat`)의 `onRoomsChange`, `onRegisterIncomingHandler` 콜백 흐름을 분리해 상태 덮어쓰기 및 누락 지점을 정리했고, 현재 열린 방과 비활성 방의 실시간 수신 처리를 구분해 읽지 않은 방의 `unreadCount` 증가와 `lastMessage` 갱신이 함께 반영되도록 개선했습니다.

---

## 폴더 구조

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

## 실행 방법

**필수 환경변수 (`.env.local`)**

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

**개발 서버 실행**

```bash
npm install
npm run dev
```

**타입 체크**

```bash
npm run type-check
```

**프로덕션 빌드**

```bash
npm run build
```

---

### v3 업데이트 예정

| 기능                            | 설명                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 인기글 정렬                     | 좋아요, 조회수 기반 정렬/탭 추가                                                                                                           |
| Kakao 소셜 로그인 추가          | 기존 Google OAuth에 이어 Kakao OAuth 연동 추가                                                                                             |
| 도장 리뷰 시스템                | 수련생이 도장에 평점과 후기를 남기는 기능                                                                                                  |
| 대회 목록 조회·캐시 경로 일원화 | 페이지 내 캐시 조회(page.tsx)와 클라이언트 조회(lib/getCompetitions.ts), 서비스(competitionService.ts)로 나뉜 대회 조회·무효화 경로를 정리 |
