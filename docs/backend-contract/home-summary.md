# 홈 요약 계약 (server 세션이 구현, 앱이 연동함)

`GET /api/home/summary` (Bearer). 성공은 envelope 없이 200 본문이 곧 DTO다(2026-11-23, 실패만 `{code,message,data}`). null 필드는 생략된다. 데이터 범위는 서버가 토큰으로 정한다(앱은 계정 정보를 보내지 않는다).

```json
{
  "storeName": "테스트 가맹점",
  "todaySales": 1250000,
  "approvalCount": 38,
  "cancellationCount": 2,
  "nextDepositAmount": 3480000,
  "nextDepositDate": "2026-11-04",
  "monthSales": 28430000,
  "weeklySales": [{ "date": "2026-10-29", "amount": 920000 }],
  "latestNotice": { "id": "3", "title": "…", "date": "2026-11-03" }
}
```

- 금액은 원 단위 정수. `approvalCount`·`cancellationCount`는 오늘 결제·취소 건수(정수, 없으면 0)로 오늘 매출 카드의 "결제 38건 · 취소 2건"에 쓴다(2026-12-22). `nextDeposit*`과 `deposits`의 뜻은 아래 "입금과 건수"(2026-12-23). `latestNotice`·`interestFreeCount`는 선택(아래 표).
- 홈에는 선지급 진입점이 없다(2026-12-22 사용자 결정, 바로가기 카드 삭제). 앱은 `prepayAvailable`을 읽지 않는다(보내도 무시).
- 앱 쪽: `features/home/api/home-api.ts`(zod 검증), `queries/use-home-summary-data.ts`. 로딩/실패(재시도)/캐시 유지 상태가 있다.

## 선택 필드 (앱이 이미 받을 준비가 됨, 2026-11-30 홈 개편)

모두 선택이다. 서버가 보내지 않으면 앱은 해당 문구만 생략하고 화면 틀은 그대로 둔다. 개발 빌드도 서버 값을 쓴다. 서버 없이 볼 때(`EXPO_PUBLIC_API_MOCK=1`)만 `features/home/api/home-api.mock.ts`.

| 필드 | 형식 | 앱이 쓰는 곳 | 없을 때 |
|---|---|---|---|
| `merchantId` | string | 단일 가맹점 계정 홈 상단 상호를 누르면 웹 `/menu/merchant-info/:mid`(2026-12-07부터 화면에 글자로 보이지 않음) | `/menu/merchant-info` |
| `latestNotice` | `{id, title, date}`: 보이는 일반 공지 중 가장 최근 글 | 홈 "공지" 카드의 최근 공지 행(누르면 웹 `/menu/notices/:id`) | 필드 생략. 행은 "새 공지가 없어요" |
| `interestFreeCount` | int, 오늘(한국 시간) 무이자 할부가 되는 카드사 수. 웹 무이자 할부 화면과 같은 기준 | 홈 "공지" 카드의 무이자 행(누르면 웹 `/menu/interest-free`) | 0이면 "오늘은 무이자 할부 카드사가 없어요", 없으면 "-" |
| `merchantCount` | int | 여러 가맹점 계정 홈 상단 "전체 가맹점" 아래 "가맹점 N곳" | "전체 가맹점"만 |
| `lastMonthSalesToDate` | int(원) | 이번 달 매출 타일의 "지난달 같은 날보다 N% 많아요/적어요" | "M월 1일부터 오늘까지" |
| `yesterdaySalesToNow` | int(원) | 오늘 매출 카드의 "어제 이 시간보다 +N원"(어제 0시부터 지금 시각까지의 매출, 2026-12-06부터 차액) | 문구 생략 |
| `weeklySales` | `[{date, amount}]` 7개, 오래된 순, 마지막이 오늘. `amount`는 순매출이라 음수일 수 있음 | 오늘 매출 카드의 최근 7일 막대(2026-12-23부터 다시 읽음. 위 예시는 한 개로 줄임) | 막대 없이 요일 칸만, 합계 "-". 7개가 아니거나 모양이 틀려도 같다 |
| `failedCount` | int | "확인할 일" 카드의 "오늘 결제 실패 N건"(누르면 웹 `/transactions/failed?period=today`) | 0이면 행 숨김, 없으면 "불러오지 못했어요" 한 줄(다른 할 일이 있으면 그 행만) |
| `salesByHour` | `{today: int[24], yesterday: int[24]}` 0시–23시(한국 시간). 승인에서 취소를 뺀 금액이고 취소는 취소한 시각에 빠져 음수일 수 있음. `today`의 합 = `todaySales`, `yesterday`는 어제 하루 전체 | "오늘 시간대별 매출" 카드의 막대와 한 문장 | "시간대별 매출을 불러오지 못했어요", 막대 없음 |
| `paymentStats` | `{average?, largest?, canceled}` int. 오늘 승인의 평균과 최대(승인 때 금액이라 나중에 취소된 결제도 포함), 오늘 취소한 금액(양수, 어제 이전 결제의 취소와 부분 취소 포함). 승인이 없으면 앞의 둘은 생략, `canceled`는 0도 보냄 | 같은 카드의 숫자 세 줄 | "-" |
| `store` | `{ normal: boolean }` | `normal: false`면 "확인할 일"에 "가맹점 상태 확인 필요" 행(웹 가맹점 정보로 이동) | 행 없음 |

- 2026-12-07 서버 계약 확정: 앱이 임시로 정했던 `notices:[{id,title,category}]`는 쓰지 않고 `latestNotice`로 받는다(무이자는 2026-12-23부터 공지가 아니라 `interestFreeCount`). 앱은 `date`를 쓰지 않는다.
- 2026-12-02부터 앱은 선택 필드가 없어도 카드를 숨기지 않는다(모든 계정 같은 틀).
- **2026-12-06 홈 재구성으로 앱이 더 이상 읽지 않는 필드**: `paymentMethodSales`, `paymentMix`(2026-12-23, 카드 구분값이 비어 있을 수 있어 시간대별 매출로 바꿈), `store`의 상태 외 항목(사업자번호·정산 주기·계좌·서비스 등). 보내도 무시한다(`docs/architecture/home-menu.md` "홈 재구성").
- 단일/여러 가맹점 구분은 서버 필드가 아니라 앱의 계정 유형 capability(`storeInfo: 'list'`)로 정한다(`features/home/model/home-scope.ts`). 서버는 계정 유형과 상관없이 같은 형태로 보내면 된다.
- 최근 거래(`recentTransactions`)는 2026-11-30 홈에서 뺐다(웹 거래내역과 중복). 앱은 더 이상 읽지 않는다. `prepayAvailable`도 같다.

## 입금과 건수 (2026-12-23 서버와 합의)

| 필드 | 형식 | 쓰는 곳 |
|---|---|---|
| `deposits` | `[{date, amount}]` 이번 주 월요일부터 다음 주 금요일까지, 입금이 있는 날만 | 입금 띠(평일은 이번 주, 주말은 다음 주) |
| `salesThrough` | 정산에 반영된 마지막 거래일(선택). 정산 배치는 자정 이후에 매일 돈다 | 서버의 어제(`weeklySales` 마지막 날의 전날)보다 이전이면 입금 금액 대신 "정산 준비 중이에요", 띠는 오늘부터 "-" |
| `nextDepositDate`, `nextDepositAmount` | 오늘 포함 가장 가까운 입금. `deposits`와 같은 조회 결과 | 다음 입금 금액 |
| `payoutHoldCount` | int, 지급보류 목록의 보류 중 건수 | 확인할 일 "지급보류", 다음 입금 아래 안내 |

- 서버는 null 필드를 뺀다. `deposits`가 있고 `nextDepositDate`가 없으면 "예정 없음", `deposits`가 없으면 조회 실패("-"). 건수도 필드가 없으면 조회 실패다. 0으로 채우지 않는다.
- 금액은 취소·수수료·부가세·선지급을 뺀 정산 금액이고 음수일 수 있다. 지급보류는 빠지지 않으므로 보류가 있으면 "실제 입금액과 다를 수 있어요"를 보인다.
- 이체가 끝났는지는 서버도 모른다. "입금 완료"라고 쓰지 않는다.
- 처리 중인 취소 요청 건수는 근거 데이터가 없어 홈에서 뺐다.
- 출시 스위치: `GET /api/launch-features`(Bearer) → `{ notifications, … }`. 앱은 `notifications`만 본다: true일 때만 종 버튼, 로그인 뒤 알림 권한 요청, 설정의 알림 줄. 받기 전이거나 실패하면 숨긴다(`shared/api/launch-features.ts`). 나머지 값은 웹이 읽는다.
- 읽지 않은 알림: `GET /api/notifications/unread-count` → `{ unreadCount }`. 홈이 보일 때마다 다시 받는다.
