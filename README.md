# 택배왔숑 키오스크

택배 보관 장소에 설치하는 키오스크 웹 화면입니다.
학생이 택배왔숑 앱의 수령 QR로 누구인지 확인한 뒤, 선반에서 꺼낸 택배의 운송장 바코드를 찍어 택배를 회수합니다.
수령 QR 은 가져가는 사람을, 운송장 바코드는 가져갈 택배를 알려 줍니다.
(택배 기사님의 택배 등록 기능은 키오스크에서 빠졌습니다.)

- 앱: [TaekBaeWatShong_APP](https://github.com/VOID-GSM/TaekBaeWatShong_APP)
- 서버: [TaekBaeWatShong_SERVER](https://github.com/VOID-GSM/TaekBaeWatShong_SERVER) · [개발 서버 Swagger](https://taekbaewatshong-dev.https.gsmsv.site/swagger-ui/index.html)

## 기술 스택

| 구분          | 기술                                                      |
| ------------- | --------------------------------------------------------- |
| 프레임워크    | Next.js (App Router)                                      |
| 언어          | TypeScript                                                |
| 스타일        | Tailwind CSS v4 (APP 디자인 토큰을 옮김, Pretendard 폰트) |
| 패키지 매니저 | pnpm                                                      |
| QR 인식       | zxing-wasm (웹캠). USB 스캐너를 쓰면 키보드 입력으로 받음 |
| 서버 통신     | TanStack Query + fetch (Next.js Route Handler 프록시)     |
| 상태 관리     | Zustand                                                   |
| 검증          | zod                                                       |
| 코드 품질     | ESLint + Prettier (APP 레포 규칙을 따름)                  |
| 실행 환경     | Chrome 키오스크 모드 (`--kiosk`)                          |

## 화면 흐름

```
   메인 /
     │  [택배 회수]
     ▼
   수령 QR 인식 /student/scan
     │
     ▼
   택배 회수 /student/claim   (QR 1번으로 세션이 이어지는 동안 여러 개)
     │
     ▼
   완료 후 메인으로
```

| 경로             | 화면         | 하는 일                                                                      |
| ---------------- | ------------ | ---------------------------------------------------------------------------- |
| `/`              | 메인         | 회수 버튼                                                                    |
| `/student/scan`  | 수령 QR 인식 | 서버가 QR 을 확인해 사람 세션을 열고 이름을 알려 줌 (QR 은 이때 폐기)        |
| `/student/claim` | 택배 회수    | 이름을 넣어 인사하고, 꺼낸 택배의 바코드 스캔 → 바로 수령 처리. 여러 개 가능 |

공통 규칙

- QR 인식을 하지 않으면 회수 화면에 들어갈 수 없습니다.
- 작업이 끝나거나 일정 시간(기본 60초) 입력이 없으면 인증 정보를 지우고 메인으로 돌아갑니다.
- 키오스크용 화면이므로 버튼과 글자를 크게 만들고, 터치만으로 조작할 수 있어야 합니다.

### QR · 바코드 인식

- **웹캠**: `zxing-wasm` 으로 수령 QR 을 읽습니다. 운송장 바코드는 카메라로 읽지 않습니다.
- **USB 스캐너**: 키보드처럼 빠르게 입력하고 Enter 를 누르는 방식이면 어느 화면에서든 받습니다. 한글 입력 상태여도 영문으로 되돌려 읽습니다.
- 운송장 바코드는 공백·하이픈을 지우고 10~14자리 숫자일 때만 받습니다. 바코드가 안 읽히면 같은 화면의 키패드로 입력합니다.
- 같은 코드가 카메라 앞에 계속 있으면 한 번만 처리하고, 2초 이상 안 보였다가 다시 보여야 다시 처리합니다.
- 카메라 인식도 입력으로 쳐서, 화면을 만지지 않고 연속으로 찍어도 메인으로 돌아가지 않습니다.
- 카메라가 여러 개면 이름이 `QR-Camera` 인 것을 먼저 엽니다. 라즈베리파이에서는 카메라 모듈이 이 이름이고, USB 웹캠은 택배함 감시가 씁니다.
- 카메라는 `localhost` 나 HTTPS 에서만 켜집니다. 키오스크 Chrome 은 권한 창이 뜨지 않게 `--use-fake-ui-for-media-stream` 플래그를 주거나 사이트 설정에서 카메라를 미리 허용해 둡니다.

## 서버 API 연결

| 키오스크 기능      | 서버 API                                                    | 브라우저가 부르는 경로           |
| ------------------ | ----------------------------------------------------------- | -------------------------------- |
| 키오스크 로그인    | `POST /auth/email/admin/login`, `POST /auth/refresh`        | (Next.js 서버에서만)             |
| 수령 QR 확인       | `POST /parcel/kiosk/claimer/scan` `{ qrToken }`             | `POST /api/kiosk/claimer-scan`   |
| 바코드로 택배 회수 | `PATCH /parcel/kiosk/claim/scan` `{ invoiceNumber }` + 세션 | `PATCH /api/kiosk/claim-scan`    |
| 세션 종료          | `DELETE /parcel/kiosk/session` + 세션                       | `DELETE /api/kiosk/session`      |
| 이름 넣은 인사     | (ElevenLabs, Next.js 서버에서만)                            | `POST /api/kiosk/voice/greeting` |

- 수령 QR 확인이 성공하면 서버가 사람 세션 토큰(`sessionToken`)과 이름(`claimer.name`)을 줍니다. QR 은 이때 폐기됩니다.
- 이후 요청은 세션 토큰을 `X-Kiosk-Session` 헤더에 담습니다. 세션은 마지막 요청 뒤 3분 동안 이어지므로, 택배가 여러 개여도 QR 을 다시 보여 주지 않습니다.
- 메인으로 돌아오면 세션을 바로 닫습니다.

| 에러 | 뜻 (서버 설명)                                            | 키오스크 화면                         | 음성                         |
| ---- | --------------------------------------------------------- | ------------------------------------- | ---------------------------- |
| 400  | (QR 확인) 수령 QR 만료 / 이미 사용                        | "QR을 확인하지 못했어요" → 다시 찍기  | `qr_fail`                    |
| 401  | (회수) 세션이 끝남                                        | "확인 시간이 지났어요" → QR 다시 인식 | `qr_fail`                    |
| 403  | 주인이나 대리 수령인이 아님 (남의 택배는 상태와 관계없이) | "가져갈 수 없는 택배예요"             | `not_owner`                  |
| 404  | 등록되지 않은 운송장                                      | 번호 다시 확인 안내                   | `not_found`                  |
| 409  | 이미 수령함 / 도착 처리 전                                | 서버 메시지 그대로 안내               | 이미 수령한 경우만 `already` |

> 학생의 수령 QR 은 5분 동안만 쓸 수 있습니다 (`POST /parcel/claim-qr`, 앱에서 발급).

처음에 제안한 API 는 [docs/server-api-requests.md](docs/server-api-requests.md) 에 기록으로 남겨 두었습니다. 실제 구현은 위 표와 Swagger 를 기준으로 합니다.

### 남은 결정

1. **택배 도착 처리를 어디서 할지**
   키오스크에서 기사님 등록 기능을 뺐으므로, 택배를 보관 중(ARRIVED)으로 바꾸는 일은 키오스크 밖(관리자 등)에서 해야 합니다. 도착 처리 전인 택배는 회수할 수 없습니다 (409).
2. **QR 인식 장비**
   웹캠과 USB 스캐너를 둘 다 받도록 만들었습니다. 실제 기기에서 웹캠으로 운송장 바코드가 잘 읽히는지 확인하고, 잘 안 읽히면 USB 스캐너를 붙입니다.

## 개발 계획

### 1단계. 프로젝트 세팅

- [x] Next.js + TypeScript + Tailwind CSS 프로젝트 생성 (pnpm)
- [x] ESLint / Prettier / husky + lint-staged 설정 (APP 레포와 동일하게)
- [x] 환경 변수 정리 및 `.env.example` 작성
- [x] 폴더 구조와 공통 레이아웃 (키오스크 해상도 기준) 잡기

### 2단계. 공통 기반

- [x] API 클라이언트 (fetch 래퍼, 에러 처리)
- [x] Zustand 세션 스토어 (학생 수령 QR, 초기화)
- [x] 인증하지 않으면 QR 인식 화면으로 보내는 가드
- [x] 입력이 없으면 메인으로 돌아가는 타이머 (10초 전 경고)
- [x] 공통 컴포넌트: 큰 버튼, 헤더(뒤로 / 처음으로), 로딩, 결과 모달

### 3단계. 화면 퍼블리싱

- [x] 메인 페이지
- [x] 수령 QR 인식 화면
- [x] 택배 회수 화면
- [x] 성공 / 실패 결과 모달
- [x] APP 디자인 적용 (색·폰트·버튼·카드·마스코트) + 반응형

### 4단계. QR 인식

- [x] 웹캠 QR 스캔 컴포넌트 (@zxing/browser) + USB 스캐너 입력 처리
- [x] 운송장 바코드 스캔 (USB 스캐너, 안 읽히면 키패드)
- [x] 같은 QR이 연속으로 읽히지 않게 막기
- [x] 카메라 권한 거부 / 인식 실패 안내

### 5단계. 서버 연동

- [x] 키오스크 계정 로그인 / 토큰 자동 재발급 (Next.js 서버에서만)
- [x] 수령 QR 확인 `POST /parcel/kiosk/claimer/scan` → 사람 세션, 바코드 회수 `PATCH /parcel/kiosk/claim/scan`
- [x] 서버 에러(400 / 401 / 403 / 404 / 409)를 화면 안내 문구로 바꾸기
- [x] ElevenLabs 음성 안내 (이름을 넣은 인사는 실시간으로 만듦)
- [ ] 키오스크 계정으로 개발 서버에서 실제 수령 확인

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
│   ├── student/scan, student/claim   # 수령 QR 인식, 택배 회수
│   ├── api/kiosk/                    # 서버 프록시 (claimer-scan, claim-scan, session), 인사 음성
│   ├── fonts/                        # Pretendard (APP과 같은 폰트, SIL OFL)
│   └── globals.css                   # 디자인 토큰 (색, 글자 크기, 둥글기, 그림자)
├── server/                           # Next.js 서버 전용: 키오스크 로그인·토큰, 프록시, ElevenLabs
├── api/                              # 브라우저 쪽 API 호출
├── components/                       # 공통 UI (키패드, QR 화면, 모달 등)
├── stores/                           # Zustand 세션 스토어
├── hooks/                            # 입력 없음 타이머, USB 스캐너 입력
├── types/                            # 서버 API 타입 (Swagger 기준)
└── lib/                              # 환경 변수, 포맷, 에러 문구 등
```

## 디자인

APP(`apps/client/src/shared/ui/theme`)의 디자인을 그대로 가져왔습니다.

- **색**: 흰 배경, 글자 `#18181b`, 브랜드 귤색 `#fbbb7c` / `#f2a35a`. 메인 화면 배경은 APP 로그인 화면의 귤색 글로우
- **폰트**: Pretendard 400 / 600 / 700
- **컴포넌트**: 버튼(dark·brand·neutral·outline·dangerSoft), 카드, 뒤로 가기 + 가운데 제목 헤더, 보관 구역 약도(왼쪽 선반 A·B·C / 오른쪽 선반 D·E·F)
- **이미지**: `public/mascot/`의 마스코트(box·cheer·sit·sleep), `public/logo-mark.svg`(파비콘)는 APP 에셋을 복사한 것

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
cp .env.example .env.local   # 키오스크 계정, ElevenLabs 키 입력
pnpm dev                     # http://localhost:3000
```

| 명령어                              | 설명                                  |
| ----------------------------------- | ------------------------------------- |
| `pnpm dev`                          | 개발 서버 실행                        |
| `pnpm build` / `pnpm start`         | 프로덕션 빌드 / 실행                  |
| `pnpm lint` / `pnpm lint:fix`       | ESLint 검사 / 자동 수정               |
| `pnpm format` / `pnpm format:check` | Prettier 정리 / 검사                  |
| `pnpm typecheck`                    | 라우트 타입 생성 후 TypeScript 검사   |
| `pnpm voices [이름...]`             | 고정 안내 음성을 ElevenLabs 로 만들기 |

### 환경 변수

| 이름                               | 쓰는 곳      | 설명                                                     |
| ---------------------------------- | ------------ | -------------------------------------------------------- |
| `NEXT_PUBLIC_IDLE_TIMEOUT_SECONDS` | 브라우저     | 입력이 없을 때 메인으로 돌아가기까지의 시간 (초)         |
| `NEXT_PUBLIC_VOICE_ENABLED`        | 브라우저     | `false` 면 음성 안내를 끔 (기본 켬)                      |
| `API_URL`                          | Next.js 서버 | 택배왔숑 서버 주소                                       |
| `KIOSK_EMAIL` / `KIOSK_PASSWORD`   | Next.js 서버 | 키오스크 계정 (ADMIN + adminType KIOSK). 관리자에게 받음 |
| `ELEVENLABS_API_KEY`               | Next.js 서버 | ElevenLabs API 키. 비우면 이름 넣은 인사를 만들지 않음   |
| `ELEVENLABS_VOICE_ID`              | Next.js 서버 | 안내 목소리 ID                                           |
| `ELEVENLABS_MODEL_ID`              | Next.js 서버 | 선택. 기본 `eleven_multilingual_v2`                      |

`NEXT_PUBLIC_*` 값은 빌드할 때 코드에 들어가므로, 바꾸면 다시 빌드해야 합니다.

## 음성 안내

화면이 바뀌거나 결과가 나오면 [ElevenLabs](https://elevenlabs.io) 로 만든 음성으로 안내합니다. 대본은 `src/lib/voice-lines.json`, 재생 코드는 `src/lib/voice.ts` 에 있습니다.

| 이름         | 나오는 때                                         | 대본                                                      |
| ------------ | ------------------------------------------------- | --------------------------------------------------------- |
| `welcome`    | 첫 화면                                           | 택배 찾으러 왔숑? 화면의 택배 찾기 버튼을 눌러 주세요.    |
| `qr_guide`   | QR 인식 화면                                      | 앱에서 수령 QR을 띄워서 카메라에 보여 주세요.             |
| (인사)       | QR 인식 성공 (실시간 생성)                        | 어서오세요, 000님. 택배의 바코드를 스캐너에 인식해주세요. |
| `qr_ok`      | QR 인식 성공인데 인사를 못 만듦                   | 어서오세요. 택배의 바코드를 스캐너에 인식해주세요.        |
| `qr_fail`    | 수령 QR 만료·오류 (400), 세션 끝남 (401)          | QR을 확인하지 못했어요. 앱에서 QR을 새로 띄워 주세요.     |
| `claim_done` | 수령 완료                                         | 수령이 완료됐어요. 안녕히 가세요.                         |
| `not_owner`  | 본인 택배 아님 (403)                              | 본인이나 대리 수령인으로 지정된 택배만 찾을 수 있어요.    |
| `not_found`  | 등록 안 된 운송장 (404)                           | 등록되지 않은 택배예요. 학생생활안전부에 문의해 주세요.   |
| `already`    | 이미 수령한 택배 (409, "이미" 포함)               | 이미 수령된 택배예요.                                     |
| `timeout`    | 입력이 없어 "처음 화면으로 돌아가요" 경고 창이 뜸 | 시간이 지나서 처음 화면으로 돌아갈게요.                   |

### 이름을 넣은 인사

- 수령 QR 을 확인하면 Next.js 서버가 서버 응답의 이름으로 바로 ElevenLabs 에 음성을 요청하고(`src/server/greetings.ts`), 브라우저에는 꺼내 갈 id(`greetingId`)만 줍니다. 회수 화면에 들어가면 그 음성을 받아 틉니다.
- 브라우저가 보낸 문장을 읽어 주는 API 는 두지 않습니다. 누구나 ElevenLabs 사용량을 쓸 수 있게 되기 때문입니다.
- 같은 이름은 서버 메모리에 100명까지 기억해 두고 다시 요청하지 않습니다. 서버를 다시 켜면 지워집니다.
- ElevenLabs 키가 없거나, 8초 안에 만들지 못하거나, 실패하면 이름 없는 `qr_ok` 를 틉니다.
- 지금은 무료 요금제라 위 목소리를 API 로 쓸 수 없어서 `ELEVENLABS_API_KEY` 를 비워 두고, 항상 이름 없는 `qr_ok` 를 틉니다. 유료 요금제로 바꾸면 키만 넣으면 이름을 넣은 인사가 켜집니다.
- **학생 이름이 ElevenLabs 로 전송됩니다.** 다른 개인정보(학번, 이메일 등)는 보내지 않습니다.

### 고정 안내 음성 만들기

지금 `public/sounds/kiosk_<이름>.mp3` 는 ElevenLabs 웹의 텍스트 음성 변환 화면에서 **Anna Kim - Tender, Calm and Clear** 목소리(voice ID `uyVNoMrnUku1dZyVEXwD`)로 만들어 내려받은 파일입니다.
이 목소리는 Voice Library 목소리라서 무료 요금제에서는 API 로 쓸 수 없고(402 `paid_plan_required`), 웹 화면에서만 만들 수 있습니다.

- 대본을 고치면 `src/lib/voice-lines.json` 을 고치고, 같은 목소리로 웹에서 다시 만들어 같은 파일 이름으로 바꿔 넣습니다.
- 유료 요금제이거나 API 로 쓸 수 있는 목소리라면 `pnpm voices` 로 한 번에 만들 수 있습니다. `.env.local` 의 `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL_ID` 를 써서, 실시간 인사와 같은 목소리로 만듭니다.

  ```bash
  pnpm voices                 # 전부 다시 만들기
  pnpm voices qr_ok already   # 대본을 고친 것만 다시 만들기
  ```

- 목소리나 모델을 바꾸면 전부 다시 만들어야 실시간 인사와 목소리가 같아집니다.
- mp3 가 없으면 브라우저 음성 합성(한국어 음성)으로 대본을 읽습니다. 한국어 음성이 없는 브라우저에서는 읽지 않습니다.

### 그 밖의 규칙

- 수령을 마치거나 시간이 다 돼서 메인으로 돌아온 경우에는, 떠나는 사람에게 인사하지 않도록 1분 동안 첫 화면 인사를 건너뜁니다.
- Chrome 은 화면을 한 번도 누르지 않은 페이지의 소리를 막습니다. 키오스크 Chrome 은 `--autoplay-policy=no-user-gesture-required` 옵션을 붙여 실행해야 첫 화면 인사가 나옵니다.

## 인증 구조

```
브라우저 ──▶ Next.js 서버 /api/kiosk/* ──▶ 택배왔숑 서버
              │
              ├─ KIOSK_EMAIL / KIOSK_PASSWORD 로 로그인 (POST /auth/email/admin/login)
              ├─ 액세스 토큰(1시간)을 서버 메모리에 두고 요청마다 Authorization 에 붙임
              └─ 302·401 이면 refresh token 으로 재발급 (실패하면 다시 로그인) 후 한 번 재시도
```

- 키오스크 계정 정보와 토큰, ElevenLabs 키는 브라우저에 전달되지 않습니다.
- 브라우저가 부를 수 있는 경로는 위 [서버 API 연결](#서버-api-연결) 표의 `/api/kiosk/*` 뿐입니다. 사람 세션 토큰은 브라우저 메모리에만 두고 `X-Kiosk-Session` 헤더로 보냅니다.
- `/api/kiosk/*` 는 이 사이트에 접속할 수 있는 누구나 부를 수 있으므로, 키오스크 기기에서 로컬로 실행하거나 학교 내부망에서만 접근하게 배포해야 합니다.

| 파일                                     | 역할                                                      |
| ---------------------------------------- | --------------------------------------------------------- |
| `src/server/backend.ts`                  | 키오스크 로그인·토큰 재발급, 서버 호출                    |
| `src/server/proxy.ts`                    | 서버 응답을 그대로 브라우저에 전달, 설정·로그인 오류 처리 |
| `src/api/client.ts`                      | 브라우저 쪽 `apiFetch` (`ApiError` 변환)                  |
| `src/api/kiosk.ts`                       | 키오스크 API 함수                                         |
| `src/stores/session.ts`                  | 현재 세션 (사람 세션 토큰, 이름, 인사 음성 id)            |
| `src/server/elevenlabs.ts`               | ElevenLabs 음성 합성                                      |
| `src/server/greetings.ts`                | 이름을 넣은 인사 음성 만들기·보관                         |
| `src/components/RequireSession.tsx`      | 세션이 없으면 QR 인식 화면으로 보내는 가드                |
| `src/components/KioskSessionWatcher.tsx` | 입력 없음 타이머, 경고 모달, 메인 복귀 시 세션 종료       |

커밋할 때 husky + lint-staged가 바뀐 파일에 ESLint와 Prettier를 자동으로 실행합니다.
