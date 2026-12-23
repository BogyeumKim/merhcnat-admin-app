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

- 금액은 원 단위 정수. `approvalCount`·`cancellationCount`는 오늘 결제·취소 건수(정수, 없으면 0)로 오늘 매출 카드의 "결제 38건 · 취소 2건"에 쓴다(2026-12-22). `nextDepositAmount`가 null이면 "예정 없음", 필드가 없으면(정산 자료 연결 전) "준비 중"(2026-12-23). `latestNotice`·`installmentNotice`는 선택(아래 표).
- 홈에는 선지급 진입점이 없다(2026-12-22 사용자 결정, 바로가기 카드 삭제). 앱은 `prepayAvailable`을 읽지 않는다(보내도 무시).
- 앱 쪽: `features/home/api/home-api.ts`(zod 검증), `queries/use-home-summary-data.ts`. 로딩/실패(재시도)/캐시 유지 상태가 있다.
- 현재 서버 값은 더미(서버 세션이 알려 줌). 확인: 로컬 서버에 `1234` 계정으로 로그인 → 이 엔드포인트가 위 형태로 200을 준다.

## 선택 필드 (앱이 이미 받을 준비가 됨, 2026-11-30 홈 개편)

모두 선택이다. 서버가 보내지 않으면 앱은 해당 문구만 생략하고 화면 틀은 그대로 둔다. 앱 개발 빌드의 홈 더미(`features/home/model/home-dummy.ts`, `HOME_DUMMY = __DEV__`)에는 들어 있다.

| 필드 | 형식 | 앱이 쓰는 곳 | 없을 때 |
|---|---|---|---|
| `merchantId` | string | 단일 가맹점 계정 홈 상단 상호를 누르면 웹 `/menu/merchant-info/:mid`(2026-12-07부터 화면에 글자로 보이지 않음) | `/menu/merchant-info` |
| `latestNotice` | `{id, title, date}`: 보이는 일반 공지 중 가장 최근 글 | 홈 "공지" 카드의 최근 공지 행(누르면 웹 `/menu/notices/:id`) | 필드 생략. 행은 "새 공지가 없어요" |
| `installmentNotice` | `{id, title, date}`: 보이는 카드사 무이자 할부 안내 중 가장 최근 글 | 홈 "공지" 카드의 무이자 행(누르면 웹 `/menu/notices/:id`) | 필드 생략. 행은 "이번 달 무이자 안내가 없어요" |
| `merchantCount` | int | 여러 가맹점 계정 홈 상단 "전체 가맹점" 아래 "가맹점 N곳" | "전체 가맹점"만 |
| `lastMonthSalesToDate` | int(원) | 이번 달 매출 타일의 "지난달 같은 날보다 N% 많아요/적어요" | "M월 1일부터 오늘까지" |
| `yesterdaySalesToNow` | int(원) | 오늘 매출 카드의 "어제 이 시간보다 +N원"(어제 0시부터 지금 시각까지의 매출, 2026-12-06부터 차액) | 문구 생략 |
| `weeklySales` | `[{date, amount}]` 7개, 오래된 순, 마지막이 오늘. `amount`는 순매출이라 음수일 수 있음 | 오늘 매출 카드의 최근 7일 막대(2026-12-23부터 다시 읽음. 위 예시는 한 개로 줄임) | 막대 없이 요일 칸만, 합계 "-". 7개가 아니거나 모양이 틀려도 같다 |
| `failedCount` | int | "확인할 일" 카드의 "오늘 결제 실패 N건"(누르면 웹 `/transactions/failed?period=today`) | 0이면 행 숨김, 없으면 "준비 중" 한 줄 |
| `paymentMix` | `{credit, debit, other}` int | "오늘 결제 수단" 카드(합 = `todaySales`, 취소가 더 많은 묶음은 음수, 카드 구분값으로만 나눠 간편결제도 값이 있으면 신용·체크, 없으면 `other`) | 없으면 "준비 중" |
| `pendingCancelRequestCount` | int | "확인할 일" 카드의 "처리 중인 취소 요청 N건"(누르면 웹 `/transactions/cancel-requests`) | 0이면 행 숨김, 없으면 "준비 중" 한 줄. 두 항목 모두 0이면 카드에 "확인할 일이 없어요" |
| `store` | `{ normal: boolean }` | `normal: false`면 "확인할 일"에 "가맹점 상태 확인 필요" 행(웹 가맹점 정보로 이동) | 행 없음 |

- 2026-12-07 서버 계약 확정: 앱이 임시로 정했던 `notices:[{id,title,category}]`는 쓰지 않고 `latestNotice`·`installmentNotice` 두 필드로 받는다. 앱은 `date`를 쓰지 않는다.
- 2026-12-02부터 앱은 선택 필드가 없어도 카드를 숨기지 않는다(모든 계정 같은 틀).
- **2026-12-06 홈 재구성으로 앱이 더 이상 읽지 않는 필드**: `paymentMethodSales`, `store`의 상태 외 항목(사업자번호·정산 주기·계좌·서비스 등). 보내도 무시한다(`docs/architecture/home-menu.md` "홈 재구성").
- 단일/여러 가맹점 구분은 서버 필드가 아니라 앱의 계정 유형 capability(`storeInfo: 'list'`)로 정한다(`features/home/model/home-scope.ts`). 서버는 계정 유형과 상관없이 같은 형태로 보내면 된다.
- 최근 거래(`recentTransactions`)는 2026-11-30 홈에서 뺐다(웹 거래내역과 중복). 앱은 더 이상 읽지 않는다. `prepayAvailable`도 같다.

## 앱이 더미로만 보이는 값 (서버 계약 필요, 2026-12-23)

개발 빌드만 `home-dummy.ts` 값을 보이고, 출시 빌드는 같은 배치의 빈 상태다. 이름과 형식은 앱의 제안이며 서버와 정한 것이 아니다.

| 제안 필드 | 형식 | 쓰는 곳 |
|---|---|---|
| `deposits` | `[{date, amount}]` 이번 주 월–금(주말에는 다음 주)의 입금일별 금액, 없는 날은 생략 | 정산 카드의 요일 띠. 지금은 `nextDepositAmount` 하루만 실제 값 |
| `payoutHoldCount`, `unreadCount` | int | 확인할 일 "미입금·지급보류", 종의 읽지 않음 점 |
