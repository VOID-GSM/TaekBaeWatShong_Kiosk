# 택배왔숑 키오스크

택배 보관 장소에 설치하는 키오스크 웹 화면입니다.
택배 기사님은 QR로 본인을 인증한 뒤 택배를 등록하고, 학생은 QR로 본인을 인증한 뒤 택배를 회수합니다.

- 앱: [TaekBaeWatShong_APP](https://github.com/VOID-GSM/TaekBaeWatShong_APP)
- 서버: [TaekBaeWatShong_SERVER](https://github.com/VOID-GSM/TaekBaeWatShong_SERVER)

## 기술 스택

| 구분          | 기술                                                          |
| ------------- | ------------------------------------------------------------- |
| 프레임워크    | Next.js (App Router)                                          |
| 언어          | TypeScript                                                    |
| 스타일        | Tailwind CSS v4                                               |
| 패키지 매니저 | pnpm                                                          |
| QR 인식       | @zxing/browser (웹캠). USB 스캐너를 쓰면 키보드 입력으로 받음 |
| 서버 통신     | TanStack Query + fetch                                        |
| 상태 관리     | Zustand                                                       |
| 폼 / 검증     | react-hook-form + zod                                         |
| 코드 품질     | ESLint + Prettier (APP 레포 규칙을 따름)                      |
| 실행 환경     | Chrome 키오스크 모드 (`--kiosk`)                              |

## 화면 흐름

```
                 ┌─────────────── 메인 / ───────────────┐
                 │                                      │
            [택배 등록]                             [택배 회수]
                 │                                      │
        기사님 QR 인식 /driver/scan             학생 QR 인식 /student/scan
                 │                                      │
        택배 등록 /driver/register              택배 회수 /student/claim
                 │                                      │
                 └──────────── 완료 후 메인으로 ─────────┘
```

| 경로               | 화면           | 하는 일                                                  |
| ------------------ | -------------- | -------------------------------------------------------- |
| `/`                | 메인           | 등록 / 회수 버튼                                         |
| `/driver/scan`     | 기사님 QR 인식 | 기사 QR 토큰을 서버에서 확인하고 기사 정보 저장          |
| `/driver/register` | 택배 등록      | 운송장 번호 입력(스캔) + 보관 구역(A~F) 선택 → 도착 처리 |
| `/student/scan`    | 학생 QR 인식   | 학생 QR을 서버에서 확인하고 학생 정보 저장               |
| `/student/claim`   | 택배 회수      | 도착한 내 택배 목록 → 선택해서 수령 처리                 |

공통 규칙

- QR 인증을 하지 않으면 등록 / 회수 화면에 들어갈 수 없습니다.
- 작업이 끝나거나 일정 시간(예: 60초) 입력이 없으면 인증 정보를 지우고 메인으로 돌아갑니다.
- 키오스크용 화면이므로 버튼과 글자를 크게 만들고, 터치만으로 조작할 수 있어야 합니다.

## 서버 API 연결

키오스크는 전용 권한(`KIOSK`)과 기기 키로 인증하기로 했습니다. 필요한 API 전체 명세는 [docs/server-api-requests.md](docs/server-api-requests.md)에 있습니다.

| 키오스크 기능         | 서버 API (요청)                                    | 상태                                                      |
| --------------------- | -------------------------------------------------- | --------------------------------------------------------- |
| 키오스크 토큰 발급    | `POST /kiosk/auth/token`                           | ❌ 서버에 추가 필요                                       |
| 기사님 QR 인식        | `POST /kiosk/driver/scan`                          | ❌ 추가 필요 (기존 `POST /qr/scan`은 ADMIN 전용)          |
| 택배 등록 (도착 처리) | `PATCH /kiosk/parcel/arrive`                       | ❌ 추가 필요 (기존 `PATCH /parcel/complete`는 ADMIN 전용) |
| 학생 QR 인식          | `POST /kiosk/student/scan` (+ 앱용 `GET /user/qr`) | ❌ 추가 필요                                              |
| 학생 택배 목록        | `GET /kiosk/parcel`                                | ❌ 추가 필요                                              |
| 택배 회수             | `PATCH /kiosk/parcel/claim`                        | ❌ 추가 필요                                              |
| 세션 종료             | `DELETE /kiosk/session`                            | ❌ 추가 필요                                              |

> 서버에서 말하는 "택배 등록"(`POST /parcel`)은 **학생이 앱에서 운송장 번호를 미리 등록하는 기능**입니다.
> 키오스크에서 기사님이 하는 "택배 등록"은 서버 기준으로 **도착 처리**(`PATCH /parcel/complete`, PENDING → ARRIVED)에 해당합니다.

### 서버 팀과 정해야 할 것

1. ~~키오스크 인증 방식~~ → **결정: 키오스크 전용 권한(`KIOSK`) + 기기 키로 새로 만든다.**
2. **학생이 미리 등록하지 않은 택배 처리**
   지금은 학생이 앱에서 운송장을 먼저 등록해야 도착 처리를 할 수 있습니다. 등록되지 않은 택배가 오면 어떻게 할지 정해야 합니다.
3. **보관 구역 필수 여부, 세션 유효 시간** ([요청서](docs/server-api-requests.md#함께-정해야-할-것) 참고)
4. **QR 인식 장비**
   웹캠으로 읽을지 USB 바코드 스캐너를 쓸지 정해야 합니다. 운송장 바코드도 읽어야 하므로 스캐너 쪽이 더 안정적일 수 있습니다.

## 개발 계획

### 1단계. 프로젝트 세팅

- [x] Next.js + TypeScript + Tailwind CSS 프로젝트 생성 (pnpm)
- [x] ESLint / Prettier / husky + lint-staged 설정 (APP 레포와 동일하게)
- [x] 환경 변수 정리 (`NEXT_PUBLIC_API_URL` 등) 및 `.env.example` 작성
- [x] 폴더 구조와 공통 레이아웃 (키오스크 해상도 기준) 잡기

### 2단계. 공통 기반

- [x] API 클라이언트 (fetch 래퍼, 에러 처리, 토큰 첨부)
- [x] Zustand 세션 스토어 (인증된 기사 / 학생 정보, 초기화)
- [x] 인증하지 않으면 QR 인식 화면으로 보내는 가드
- [x] 입력이 없으면 메인으로 돌아가는 타이머 (10초 전 경고)
- [x] 공통 컴포넌트: 큰 버튼, 헤더(뒤로 / 처음으로), 로딩, 결과 모달

### 3단계. 화면 퍼블리싱 (목업 데이터)

- [x] 메인 페이지
- [x] QR 인식 화면 (기사 / 학생 공통 컴포넌트)
- [x] 택배 등록 화면 (운송장 키패드 입력 + 선반 지도에서 구역 선택)
- [x] 택배 회수 화면 (내 택배 목록 + 선반 지도에 위치 표시)
- [x] 성공 / 실패 결과 모달, 택배 없음 / 불러오기 실패 화면

### 4단계. QR 인식

- [ ] 웹캠 QR 스캔 컴포넌트 (@zxing/browser), 또는 USB 스캐너 입력 처리
- [ ] 같은 QR이 연속으로 읽히지 않게 막기
- [ ] 카메라 권한 거부 / 인식 실패 안내

### 5단계. 서버 연동

- [ ] 키오스크 토큰 발급 / 자동 재발급 `POST /kiosk/auth/token`
- [ ] 기사 QR 확인 `POST /kiosk/driver/scan`
- [ ] 택배 도착 처리 `PATCH /kiosk/parcel/arrive`
- [ ] 학생 QR 확인 `POST /kiosk/student/scan`
- [ ] 학생 택배 조회 / 회수 `GET /kiosk/parcel`, `PATCH /kiosk/parcel/claim`
- [ ] 세션 종료 `DELETE /kiosk/session`
- [ ] 서버 에러 메시지(400 / 403 / 404 / 409)를 화면 안내 문구로 바꾸기

### 6단계. 마무리

- [ ] 실제 키오스크 기기에서 테스트 (해상도, 터치, 카메라 / 스캐너)
- [ ] Chrome 키오스크 모드 실행 방법 정리
- [ ] 배포 (Vercel 또는 학교 서버)

## 폴더 구조 (예정)

```
src/
├── app/
│   ├── page.tsx                 # 메인
│   ├── driver/
│   │   ├── scan/page.tsx        # 기사님 QR 인식
│   │   └── register/page.tsx    # 택배 등록
│   └── student/
│       ├── scan/page.tsx        # 학생 QR 인식
│       └── claim/page.tsx       # 택배 회수
├── components/                  # 공통 UI, QR 스캐너
├── api/                         # 서버 API 호출
├── stores/                      # Zustand 스토어
├── hooks/                       # 입력 없음 타이머, 인증 가드 등
├── types/                       # API 요청 / 응답 타입
└── lib/                         # 환경 변수 등 공통 유틸
```

## 실행 방법

Node.js 22.17 이상과 pnpm이 필요합니다.

```bash
pnpm install
cp .env.example .env.local   # 서버 주소, 키오스크 기기 ID / 키 설정
pnpm dev                     # http://localhost:3000
```

| 명령어                              | 설명                                |
| ----------------------------------- | ----------------------------------- |
| `pnpm dev`                          | 개발 서버 실행                      |
| `pnpm build` / `pnpm start`         | 프로덕션 빌드 / 실행                |
| `pnpm lint` / `pnpm lint:fix`       | ESLint 검사 / 자동 수정             |
| `pnpm format` / `pnpm format:check` | Prettier 정리 / 검사                |
| `pnpm typecheck`                    | 라우트 타입 생성 후 TypeScript 검사 |

### 환경 변수

| 이름                               | 쓰는 곳      | 설명                                                          |
| ---------------------------------- | ------------ | ------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`              | 브라우저     | 택배왔숑 서버 주소                                            |
| `NEXT_PUBLIC_IDLE_TIMEOUT_SECONDS` | 브라우저     | 입력이 없을 때 메인으로 돌아가기까지의 시간 (초)              |
| `API_URL`                          | Next.js 서버 | 서버끼리 통신할 때의 서버 주소 (비우면 `NEXT_PUBLIC_API_URL`) |
| `KIOSK_ID` / `KIOSK_SECRET`        | Next.js 서버 | 관리자 앱에서 키오스크를 등록하고 받은 기기 ID / 키           |

### 목업 모드

`NEXT_PUBLIC_USE_MOCK=true` 면 `src/api/mock.ts` 의 메모리 데이터로 동작하고, QR 인식 화면과 택배 등록 화면에 테스트 버튼이 나타납니다.

| 테스트      | 방법                                                                         |
| ----------- | ---------------------------------------------------------------------------- |
| 기사님 인증 | QR 인식 화면의 "기사님 QR 인식" 버튼                                         |
| 도착 등록   | 목업 운송장 `123456789012`, `234567890123`, `345678901234` 중 하나 + 칸 선택 |
| 학생 회수   | "홍길동 (택배 2개)" 또는 "김하늘 (택배 없음)" 버튼                           |
| 에러 화면   | "잘못된 QR" 버튼, 이미 등록한 운송장 다시 등록                               |

데이터는 새로고침하면 처음 상태로 돌아갑니다.

기기 키는 브라우저에 노출되지 않도록 Next.js 서버(`/api/kiosk-token`)에서만 씁니다.

## 인증 흐름

```
키오스크 토큰  브라우저 → /api/kiosk-token (Next.js 서버, 기기 키 보관) → POST /kiosk/auth/token
              → 모든 요청에 Authorization: Bearer 로 자동 첨부, 만료 1분 전 자동 재발급
사람 세션     QR 확인 응답의 sessionToken 을 Zustand 스토어(메모리)에 저장
              → withSession 요청에 X-Kiosk-Session 으로 첨부
              → 메인으로 돌아오거나 입력이 없으면 세션 종료(DELETE /kiosk/session)
```

| 파일                                     | 역할                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------- |
| `src/api/client.ts`                      | `apiFetch` 서버 호출 공통 함수 (토큰 첨부, `ApiError` 변환, 401 처리) |
| `src/api/kiosk.ts`                       | 키오스크 API 함수 모음                                                |
| `src/stores/session.ts`                  | 현재 세션(기사 / 학생) 스토어                                         |
| `src/components/RequireSession.tsx`      | 세션이 없으면 QR 인식 화면으로 보내는 가드                            |
| `src/components/KioskSessionWatcher.tsx` | 입력 없음 타이머, 경고 모달, 메인 복귀 시 세션 종료                   |

커밋할 때 husky + lint-staged가 바뀐 파일에 ESLint와 Prettier를 자동으로 실행합니다.
