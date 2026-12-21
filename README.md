# 택배왔숑 키오스크

택배 보관 장소에 설치하는 키오스크 웹 화면입니다.
택배 기사님은 QR 카드로 본인을 확인한 뒤 택배를 도착 등록하고, 학생은 앱의 수령 QR을 보여 준 뒤 택배를 회수합니다.

- 앱: [TaekBaeWatShong_APP](https://github.com/VOID-GSM/TaekBaeWatShong_APP)
- 서버: [TaekBaeWatShong_SERVER](https://github.com/VOID-GSM/TaekBaeWatShong_SERVER) · [개발 서버 Swagger](https://taekbaewatshong-dev.https.gsmsv.site/swagger-ui/index.html)

## 기술 스택

| 구분          | 기술                                                          |
| ------------- | ------------------------------------------------------------- |
| 프레임워크    | Next.js (App Router)                                          |
| 언어          | TypeScript                                                    |
| 스타일        | Tailwind CSS v4 (APP 디자인 토큰을 옮김, Pretendard 폰트)     |
| 패키지 매니저 | pnpm                                                          |
| QR 인식       | @zxing/browser (웹캠). USB 스캐너를 쓰면 키보드 입력으로 받음 |
| 서버 통신     | TanStack Query + fetch (Next.js Route Handler 프록시)         |
| 상태 관리     | Zustand                                                       |
| 검증          | zod                                                           |
| 코드 품질     | ESLint + Prettier (APP 레포 규칙을 따름)                      |
| 실행 환경     | Chrome 키오스크 모드 (`--kiosk`)                              |

## 화면 흐름

```
                 ┌─────────────── 메인 / ───────────────┐
                 │                                      │
            [택배 등록]                             [택배 회수]
                 │                                      │
        기사님 QR 인식 /driver/scan             수령 QR 인식 /student/scan
                 │                                      │
        택배 등록 /driver/register              택배 회수 /student/claim
          (여러 개 연속 등록)                     (QR 1번에 택배 1개)
                 │                                      │
                 └──────────── 완료 후 메인으로 ─────────┘
```

| 경로               | 화면           | 하는 일                                                                  |
| ------------------ | -------------- | ------------------------------------------------------------------------ |
| `/`                | 메인           | 등록 / 회수 버튼                                                         |
| `/driver/scan`     | 기사님 QR 인식 | 기사 QR 을 서버에서 확인(`POST /qr/scan`)하고 기사 정보 저장             |
| `/driver/register` | 택배 등록      | 운송장 번호 + 놓을 칸(A~F) → 도착 처리. 여러 개를 연속으로 등록          |
| `/student/scan`    | 수령 QR 인식   | 앱의 수령 QR 값을 기억 (서버 확인은 다음 화면에서)                       |
| `/student/claim`   | 택배 회수      | 꺼낸 택배의 운송장 번호 + 수령 QR → 수령 처리. 다른 택배는 새 QR 로 다시 |

공통 규칙

- QR 인식을 하지 않으면 등록 / 회수 화면에 들어갈 수 없습니다.
- 작업이 끝나거나 일정 시간(기본 60초) 입력이 없으면 인증 정보를 지우고 메인으로 돌아갑니다.
- 키오스크용 화면이므로 버튼과 글자를 크게 만들고, 터치만으로 조작할 수 있어야 합니다.

## 서버 API 연결

| 키오스크 기능         | 서버 API                                                       | 브라우저가 부르는 경로         |
| --------------------- | -------------------------------------------------------------- | ------------------------------ |
| 키오스크 로그인       | `POST /auth/email/admin/login`, `POST /auth/refresh`           | (Next.js 서버에서만)           |
| 기사님 QR 인식        | `POST /qr/scan` `{ qrToken }`                                  | `POST /api/kiosk/driver-scan`  |
| 택배 등록 (도착 처리) | `PATCH /parcel/kiosk/scan` `{ invoiceNumber, zone }`           | `PATCH /api/kiosk/parcel-scan` |
| 택배 회수 (수령 처리) | `PATCH /parcel/kiosk/scan` `{ invoiceNumber, claimerQrToken }` | `PATCH /api/kiosk/parcel-scan` |

`PATCH /parcel/kiosk/scan` 은 서버가 택배 상태를 보고 결과를 `action` 으로 알려 줍니다.

| 상황                   | `action`           | 키오스크 화면                      |
| ---------------------- | ------------------ | ---------------------------------- |
| PENDING + 구역         | `ARRIVED`          | 등록 완료, "○○ 님 택배를 B칸에"    |
| 이미 보관 중 + QR 없음 | `CLAIMER_REQUIRED` | "이미 보관 중인 택배예요"          |
| 보관 중 + 수령 QR      | `CLAIMED`          | 수령 완료, 새 QR 로 다른 택배 안내 |

| 에러 | 뜻 (서버 설명)                                  | 키오스크 화면                       |
| ---- | ----------------------------------------------- | ----------------------------------- |
| 400  | 수령 QR 만료 / 이미 사용                        | "QR 시간이 지났어요" → QR 다시 인식 |
| 403  | 주인이나 대리 수령인이 아님                     | "가져갈 수 없는 택배예요"           |
| 404  | 등록되지 않은 운송장 / 발급된 적 없는 기사 QR   | 번호·QR 다시 확인 안내              |
| 409  | 이미 수령함 / 도착 처리 전인 택배를 수령하려 함 | 서버 메시지 그대로 안내             |

> 학생의 수령 QR 은 5분 동안만 쓸 수 있고, 택배 1개를 수령하면 바로 폐기됩니다 (`POST /parcel/claim-qr`, 앱에서 발급).
> 키오스크가 QR 로 학생을 조회하는 API 는 없어서, QR 은 수령 처리할 때 서버가 확인합니다.

처음에 제안한 API 는 [docs/server-api-requests.md](docs/server-api-requests.md) 에 기록으로 남겨 두었습니다. 실제 구현은 위 표와 Swagger 를 기준으로 합니다.

### 남은 결정

1. **학생이 미리 등록하지 않은 택배 처리**
   지금은 학생이 앱에서 운송장을 먼저 등록해야 도착 처리를 할 수 있습니다 (없으면 404). 등록되지 않은 택배가 오면 어떻게 할지 정해야 합니다.
2. **QR 인식 장비**
   웹캠으로 읽을지 USB 바코드 스캐너를 쓸지 정해야 합니다. 운송장 바코드도 읽어야 하므로 스캐너 쪽이 더 안정적일 수 있습니다.

## 개발 계획

### 1단계. 프로젝트 세팅

- [x] Next.js + TypeScript + Tailwind CSS 프로젝트 생성 (pnpm)
- [x] ESLint / Prettier / husky + lint-staged 설정 (APP 레포와 동일하게)
- [x] 환경 변수 정리 및 `.env.example` 작성
- [x] 폴더 구조와 공통 레이아웃 (키오스크 해상도 기준) 잡기

### 2단계. 공통 기반

- [x] API 클라이언트 (fetch 래퍼, 에러 처리)
- [x] Zustand 세션 스토어 (인증된 기사 / 학생 정보, 초기화)
- [x] 인증하지 않으면 QR 인식 화면으로 보내는 가드
- [x] 입력이 없으면 메인으로 돌아가는 타이머 (10초 전 경고)
- [x] 공통 컴포넌트: 큰 버튼, 헤더(뒤로 / 처음으로), 로딩, 결과 모달

### 3단계. 화면 퍼블리싱 (목업 데이터)

- [x] 메인 페이지
- [x] QR 인식 화면 (기사 / 학생 공통 컴포넌트)
- [x] 택배 등록 화면 (운송장 키패드 입력 + 선반 지도에서 구역 선택)
- [x] 택배 회수 화면
- [x] 성공 / 실패 결과 모달
- [x] APP 디자인 적용 (색·폰트·버튼·카드·마스코트·보관 구역 약도) + 반응형

### 4단계. QR 인식

- [ ] 웹캠 QR 스캔 컴포넌트 (@zxing/browser), 또는 USB 스캐너 입력 처리
- [ ] 운송장 바코드 스캔 (지금은 키패드 입력)
- [ ] 같은 QR이 연속으로 읽히지 않게 막기
- [ ] 카메라 권한 거부 / 인식 실패 안내

### 5단계. 서버 연동

- [x] 키오스크 계정 로그인 / 토큰 자동 재발급 (Next.js 서버에서만)
- [x] 기사 QR 확인 `POST /qr/scan`
- [x] 택배 도착 처리 `PATCH /parcel/kiosk/scan` (zone)
- [x] 택배 수령 처리 `PATCH /parcel/kiosk/scan` (claimerQrToken)
- [x] 서버 에러(400 / 403 / 404 / 409)를 화면 안내 문구로 바꾸기
- [ ] 키오스크 계정으로 개발 서버에서 실제 등록·수령 확인

### 6단계. 마무리

- [ ] 실제 키오스크 기기에서 테스트 (해상도, 터치, 카메라 / 스캐너)
- [ ] 미스캔 의심 사진 업로드 `POST /parcel/kiosk/alerts` (필요하면)
- [ ] Chrome 키오스크 모드 실행 방법 정리
- [ ] 배포 (키오스크 기기 로컬 실행 또는 학교 내부망)

## 폴더 구조

```
src/
├── app/
│   ├── page.tsx                      # 메인
│   ├── driver/scan, driver/register  # 기사님 QR 인식, 택배 등록
│   ├── student/scan, student/claim   # 수령 QR 인식, 택배 회수
│   ├── api/kiosk/                    # 서버 프록시 (driver-scan, parcel-scan)
│   ├── fonts/                        # Pretendard (APP과 같은 폰트, SIL OFL)
│   └── globals.css                   # 디자인 토큰 (색, 글자 크기, 둥글기, 그림자)
├── server/                           # Next.js 서버 전용: 키오스크 로그인·토큰, 프록시
├── api/                              # 브라우저 쪽 API 호출, 목업
├── components/                       # 공통 UI (선반 지도, 키패드, QR 화면, 모달 등)
├── stores/                           # Zustand 세션 스토어
├── hooks/                            # 입력 없음 타이머
├── types/                            # 서버 API 타입 (Swagger 기준)
└── lib/                              # 환경 변수, 포맷, 에러 문구 등
```

## 디자인

APP(`apps/client/src/shared/ui/theme`)의 디자인을 그대로 가져왔습니다.

- **색**: 흰 배경, 글자 `#18181b`, 브랜드 귤색 `#fbbb7c` / `#f2a35a`. 메인 화면 배경은 APP 로그인 화면의 귤색 글로우
- **폰트**: Pretendard 400 / 600 / 700
- **컴포넌트**: 버튼(dark·brand·neutral·outline·dangerSoft), 카드, 뒤로 가기 + 가운데 제목 헤더, 보관 구역 약도(왼쪽 선반 A·B·C / 오른쪽 선반 D·E·F)
- **이미지**: `public/mascot/`의 마스코트(box·cheer·sit·sleep), `public/logo-mark.svg` 로고는 APP 에셋을 복사한 것

### 반응형

| 화면                                       | 배치                                                  |
| ------------------------------------------ | ----------------------------------------------------- |
| 가로 (너비 900px 이상, 가로:세로 5:4 이상) | 두 칸 배치, 스크롤 없이 한 화면에 모두 보임 (`wide:`) |
| 가로인데 세로가 낮음 (860px 이하, 노트북)  | 위와 같고 버튼·구역 글자를 조금 줄임 (`short:`)       |
| 세로 키오스크·태블릿·휴대폰                | 한 줄로 쌓고 세로로 스크롤                            |

간격과 글자 크기는 `clamp()`로 화면 크기에 따라 부드럽게 바뀝니다 (`globals.css`).

## 실행 방법

Node.js 22.17 이상과 pnpm이 필요합니다.

```bash
pnpm install
cp .env.example .env.local   # 키오스크 계정 입력 (서버 없이 보려면 NEXT_PUBLIC_USE_MOCK=true)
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

| 이름                               | 쓰는 곳      | 설명                                                     |
| ---------------------------------- | ------------ | -------------------------------------------------------- |
| `NEXT_PUBLIC_IDLE_TIMEOUT_SECONDS` | 브라우저     | 입력이 없을 때 메인으로 돌아가기까지의 시간 (초)         |
| `NEXT_PUBLIC_USE_MOCK`             | 브라우저     | `true` 면 서버 대신 목업 데이터를 씀                     |
| `API_URL`                          | Next.js 서버 | 택배왔숑 서버 주소                                       |
| `KIOSK_EMAIL` / `KIOSK_PASSWORD`   | Next.js 서버 | 키오스크 계정 (ADMIN + adminType KIOSK). 관리자에게 받음 |

`NEXT_PUBLIC_*` 값은 빌드할 때 코드에 들어가므로, 바꾸면 다시 빌드해야 합니다.

## 인증 구조

```
브라우저 ──▶ Next.js 서버 /api/kiosk/* ──▶ 택배왔숑 서버
              │
              ├─ KIOSK_EMAIL / KIOSK_PASSWORD 로 로그인 (POST /auth/email/admin/login)
              ├─ 액세스 토큰(1시간)을 서버 메모리에 두고 요청마다 Authorization 에 붙임
              └─ 302·401 이면 refresh token 으로 재발급 (실패하면 다시 로그인) 후 한 번 재시도
```

- 키오스크 계정 정보와 토큰은 브라우저에 전달되지 않습니다.
- 브라우저가 부를 수 있는 서버 API 는 `/api/kiosk/driver-scan`, `/api/kiosk/parcel-scan` 두 개뿐입니다.
- `/api/kiosk/*` 는 이 사이트에 접속할 수 있는 누구나 부를 수 있으므로, 키오스크 기기에서 로컬로 실행하거나 학교 내부망에서만 접근하게 배포해야 합니다.

| 파일                                     | 역할                                                      |
| ---------------------------------------- | --------------------------------------------------------- |
| `src/server/backend.ts`                  | 키오스크 로그인·토큰 재발급, 서버 호출                    |
| `src/server/proxy.ts`                    | 서버 응답을 그대로 브라우저에 전달, 설정·로그인 오류 처리 |
| `src/api/client.ts`                      | 브라우저 쪽 `apiFetch` (`ApiError` 변환)                  |
| `src/api/kiosk.ts`                       | 키오스크 API 함수 (`NEXT_PUBLIC_USE_MOCK` 로 목업 전환)   |
| `src/stores/session.ts`                  | 현재 세션 (기사 정보 / 학생 수령 QR)                      |
| `src/components/RequireSession.tsx`      | 세션이 없으면 QR 인식 화면으로 보내는 가드                |
| `src/components/KioskSessionWatcher.tsx` | 입력 없음 타이머, 경고 모달, 메인 복귀 시 세션 종료       |

### 목업 모드

`NEXT_PUBLIC_USE_MOCK=true` 면 `src/api/mock.ts` 가 서버 규칙을 흉내 내고, 화면에 테스트 버튼이 나타납니다.

| 테스트      | 방법                                                                     |
| ----------- | ------------------------------------------------------------------------ |
| 기사님 인증 | "기사님 QR 인식" 버튼 ("잘못된 QR" 은 404)                               |
| 도착 등록   | 목업 운송장 `123456789012` 등 + 칸 선택 (`567890123456` 은 이미 보관 중) |
| 학생 회수   | "홍길동 수령 QR" → 운송장 `567890123456` (김하늘 택배를 고르면 403)      |
| QR 만료     | "만료된 QR" 버튼으로 들어가 수령 처리 (400)                              |

데이터는 새로고침하면 처음 상태로 돌아갑니다.

커밋할 때 husky + lint-staged가 바뀐 파일에 ESLint와 Prettier를 자동으로 실행합니다.
