# 키오스크용 서버 API 요청서

> **기록용 문서입니다.** 서버는 이 제안과 다르게 구현되었습니다 (키오스크 계정 로그인, `POST /qr/scan`, `PATCH /parcel/kiosk/scan`, 앱의 수령 QR).
> 실제 연동 방식은 [README 의 서버 API 연결](../README.md#서버-api-연결)과 [개발 서버 Swagger](https://taekbaewatshong-dev.https.gsmsv.site/swagger-ui/index.html)를 봐 주세요.

택배왔숑 키오스크(Next.js 웹)에서 쓸 서버 API 목록입니다.
지금 서버 코드(`Role`, `SecurityConfig`, `DriverController`, `ParcelController`)를 기준으로 작성했습니다. 경로와 이름은 제안이므로 서버 컨벤션에 맞게 바꿔도 됩니다.

## 요약

| #   | API                                            | 호출하는 곳 | 권한                  |
| --- | ---------------------------------------------- | ----------- | --------------------- |
| 1   | `POST /admin/kiosks` 키오스크 기기 등록        | 관리자 앱   | ADMIN                 |
| 2   | `POST /kiosk/auth/token` 키오스크 토큰 발급    | 키오스크    | 없음 (기기 키로 확인) |
| 3   | `POST /kiosk/driver/scan` 기사 QR 확인         | 키오스크    | KIOSK                 |
| 4   | `PATCH /kiosk/parcel/arrive` 택배 도착 처리    | 키오스크    | KIOSK + 기사 세션     |
| 5   | `GET /user/qr` 학생 QR 토큰 발급               | 학생 앱     | STUDENT               |
| 6   | `POST /kiosk/student/scan` 학생 QR 확인        | 키오스크    | KIOSK                 |
| 7   | `GET /kiosk/parcel` 학생의 회수 가능 택배 조회 | 키오스크    | KIOSK + 학생 세션     |
| 8   | `PATCH /kiosk/parcel/claim` 택배 회수          | 키오스크    | KIOSK + 학생 세션     |
| 9   | `DELETE /kiosk/session` 세션 종료              | 키오스크    | KIOSK                 |

## 인증 구조

```
[키오스크 토큰]  Authorization: Bearer {kioskAccessToken}   ← 기기 단위, ROLE_KIOSK
[사람 세션]      X-Kiosk-Session: {sessionToken}            ← QR 확인 후 발급, 기사 또는 학생 1명, 짧게 유효
```

- 키오스크 토큰은 "이 요청이 등록된 키오스크에서 왔다"는 것만 증명합니다.
- 누가 작업하는지는 QR 확인 뒤에 받는 **세션 토큰**으로 구분합니다. 학생 본인의 로그인 토큰을 키오스크에 넘기지 않기 위해서입니다.
- 세션 토큰은 짧게 유효하게(제안: 3분, 요청할 때마다 연장) 하고, 작업이 끝나면 9번으로 바로 끊습니다.

### 서버 변경 사항

- `Role`에 `KIOSK` 추가
- `SecurityConfig`의 `permitAll`에 `/kiosk/auth/token` 추가
- `/kiosk/**`는 `hasRole('KIOSK')`로 제한
- 키오스크 Origin을 CORS에 추가

---

## 1. 키오스크 기기 등록 (관리자)

`POST /admin/kiosks` · ADMIN

키오스크 기기를 등록하고 기기 키를 발급합니다. 기기 키는 응답에서 **한 번만** 보여 주고, 서버에는 해시로 저장합니다.

```json
// Request
{ "name": "기숙사 1층 키오스크" }

// Response 201
{ "kioskId": "kiosk_01", "name": "기숙사 1층 키오스크", "secret": "ks_8f2c...", "createdAt": "2026-12-21T10:00:00" }
```

추가로 있으면 좋은 것: 기기 목록 조회 `GET /admin/kiosks`, 기기 비활성화 `DELETE /admin/kiosks/{kioskId}` (분실·교체 시)

## 2. 키오스크 토큰 발급

`POST /kiosk/auth/token` · 인증 없음

```json
// Request
{ "kioskId": "kiosk_01", "secret": "ks_8f2c..." }

// Response 200
{ "accessToken": "eyJ...", "expiresIn": 3600 }
```

- 토큰의 권한은 `ROLE_KIOSK`입니다.
- 키오스크는 만료 전에 같은 API로 다시 발급받습니다. (별도 refresh 토큰은 두지 않아도 됨)
- 401: kioskId / secret 불일치, 비활성화된 기기

## 3. 기사 QR 확인

`POST /kiosk/driver/scan` · KIOSK

기존 `POST /qr/scan`(ADMIN)과 같은 동작을 키오스크 권한으로 합니다. 스캔 기록(`DriverScanLog`)에는 관리자 대신 키오스크 ID를 남깁니다.

```json
// Request
{ "qrToken": "8d3c2f4e-1b6a-4c7d-9e0f-2a3b4c5d6e7f" }

// Response 200
{
  "sessionToken": "ds_...",
  "expiresAt": "2026-12-21T10:03:00",
  "driver": { "driverId": 1, "driverName": "김택배", "deliveryCompany": "CJ대한통운" },
  "scannedAt": "2026-12-21T10:00:00"
}
```

- 404: 발급된 적 없는 QR 토큰

## 4. 택배 도착 처리

`PATCH /kiosk/parcel/arrive` · KIOSK + 기사 세션(`X-Kiosk-Session`)

기존 `PATCH /parcel/complete`(ADMIN)와 같은 동작(PENDING → ARRIVED)입니다. **어느 기사가 가져왔는지**도 함께 기록해 주세요.

```json
// Request
{ "invoiceNumber": "123456789012", "zone": "A" }

// Response 200
{ "parcelId": 10, "invoiceNumber": "123456789012", "alias": "운동화", "ownerName": "홍길동", "zone": "A", "status": "ARRIVED", "arrivedAt": "2026-12-21T10:01:00" }
```

- 401: 세션 없음 / 만료 / 기사 세션이 아님
- 404: 등록되지 않은 운송장 번호
- 409: PENDING 상태가 아님 (이미 도착 처리됨 등)
- 기사님은 한 번에 여러 개를 가져오므로, 가능하면 배열로 여러 건을 받는 형태(`{ "items": [...] }`, 건별 성공/실패 결과 반환)도 검토해 주세요.

## 5. 학생 QR 토큰 발급 (앱)

`GET /user/qr` · STUDENT

학생 앱에서 키오스크에 보여 줄 QR 값을 발급합니다. 캡처해서 남이 쓰지 못하도록 **짧게 유효하고 한 번만 쓸 수 있는** 토큰을 제안합니다.

```json
// Response 200
{ "qrToken": "uq_...", "expiresAt": "2026-12-21T10:01:00" }
```

- 제안: 유효 시간 60초, 한 번 쓰면 폐기. 앱은 만료 전에 자동으로 다시 발급받아 QR을 바꿉니다.
- APP 레포(학생 앱)에 QR 화면 작업이 필요합니다.

## 6. 학생 QR 확인

`POST /kiosk/student/scan` · KIOSK

```json
// Request
{ "qrToken": "uq_..." }

// Response 200
{
  "sessionToken": "ss_...",
  "expiresAt": "2026-12-21T10:03:00",
  "student": { "userId": 5, "name": "홍길동" },
  "claimableCount": 2
}
```

- 404: 없는 토큰 / 410(또는 401): 만료됐거나 이미 사용한 토큰

## 7. 회수 가능한 택배 조회

`GET /kiosk/parcel` · KIOSK + 학생 세션(`X-Kiosk-Session`)

세션의 학생이 가진 택배 중 **ARRIVED** 상태인 것만 돌려줍니다.

```json
// Response 200
{
  "parcels": [
    {
      "parcelId": 10,
      "invoiceNumber": "123456789012",
      "deliveryCompany": "CJ대한통운",
      "alias": "운동화",
      "zone": "A",
      "arrivedAt": "2026-12-21T10:01:00"
    }
  ]
}
```

- 키오스크 화면은 여러 사람이 볼 수 있으므로 운송장 번호는 뒷자리만 보여 줘도 됩니다. (예: `********9012`)

## 8. 택배 회수

`PATCH /kiosk/parcel/claim` · KIOSK + 학생 세션(`X-Kiosk-Session`)

기존 `PATCH /parcel/claim`과 같은 동작(ARRIVED → CLAIMED, `CLAIMED` 알림 생성)을 세션의 학생 기준으로 합니다. 한 번에 여러 개를 가져갈 수 있게 배열로 받습니다.

```json
// Request
{ "parcelIds": [10, 11] }

// Response 200
{ "results": [ { "parcelId": 10, "status": "CLAIMED", "claimedAt": "2026-12-21T10:02:00" }, { "parcelId": 11, "status": "CLAIMED", "claimedAt": "2026-12-21T10:02:00" } ] }
```

- 403: 세션 학생의 택배가 아님
- 409: ARRIVED 상태가 아님

## 9. 세션 종료

`DELETE /kiosk/session` · KIOSK + 세션(`X-Kiosk-Session`)

작업 완료, "처음으로" 버튼, 입력 없음 타임아웃 때 호출해서 세션 토큰을 바로 폐기합니다.

- Response 204

---

## 함께 정해야 할 것

1. **학생이 미리 등록하지 않은 택배**
   지금은 학생이 앱에서 운송장을 등록해야(PENDING) 도착 처리를 할 수 있습니다. 기사님이 등록되지 않은 택배를 가져오면 어떻게 할지 정해야 합니다. (예: 받는 사람 이름으로 "미등록 택배"를 만들고, 나중에 학생이 연결)
2. **보관 구역(zone) 필수 여부**
   기존 도착 처리 API는 zone이 선택입니다. 키오스크에서는 필수로 할지, 서버가 자동으로 배정할지 정해야 합니다.
3. **세션 유효 시간**
   제안 값은 학생 QR 60초, 키오스크 세션 3분, 키오스크 토큰 1시간입니다.
4. **기존 ADMIN API**
   `POST /qr/scan`, `PATCH /parcel/complete`는 관리자 앱에서 계속 쓰는지, 키오스크 API로 대체하는지 정해야 합니다.
