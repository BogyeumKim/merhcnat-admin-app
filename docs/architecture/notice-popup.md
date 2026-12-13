# 로그인 후 공지 팝업

## 요구사항
로그인 후 공지가 있으면 띄운다. 재접속해도 다시 보이고, "닫기"와 "오늘 하루 보지 않기"가 있으며, 후자를 누르면 그날은 재접속해도 안 뜬다. 내용은 서버에서 받고 이미지가 있을 수 있다.

## 모달 vs 바텀시트 (결정: 바텀시트)
조사(요즘IT 사례 정리 등)에서 확인된 것: 앱 팝업은 정중앙 팝업이 아직 더 흔하지만 모바일에서는 바텀시트가 늘고 있고, 정보 전달용 팝업에는 바텀시트가 관행에 가깝다. 이미지 공지에 대한 직접적인 UX 기준은 찾지 못했다. 이 프로젝트에서는 인증 단계가 이미 form sheet 라우트(`verify`)라서 같은 방식(`presentation: 'formSheet'` 라우트 `notice-popup`, `sheetAllowedDetents: 'fitToContents'`: 내용 높이만큼만 올라오는 부분 높이 시트이며 iOS/Android 둘 다 시뮬레이터로 확인했다. 인증 시트에서 Android 부분 detent(0.7)가 하단 버튼을 화면 밖으로 밀던 문제는 높이 고정(내용 높이)으로 피했다)을 쓴다. 이미지 + 본문 + 버튼 두 개를 담기에 높이가 넉넉하고, 아래로 끌어 닫는 제스처와 접근성이 OS 기본이다. store에 모달을 넣는 방식(zustand + 호스트)은 확인창처럼 어디서든 명령형으로 부르는 다이얼로그에 맞고, 화면 전환 성격의 이 팝업은 라우트가 표준이다.

## 구조 (`features/notices`)
- `api/notice-api.ts` 서버 호출 + zod 검증(`model/schemas.ts`). 개발용 fixture는 `EXPO_PUBLIC_NOTICE_MOCK=1`(`__DEV__`에서만, 릴리스 번들에서 제거).
- `queries/use-popup-notices-data.ts` TanStack Query(키는 `queries/query-keys.ts`의 `noticeQueryKeys.popup()`, `staleTime` 5분). 실패해도 오류 화면 없이 팝업만 건너뛴다.
- `hooks/use-notice-popup-launcher.ts` 로그인 영역(`(tabs)/_layout`)에서 한 번 호출. 숨기지 않은 공지가 있으면 `notice-popup` 시트를 **한 번** 연다(직전 시트가 나가는 중이면 push가 무시될 수 있어 시트가 보일 때까지 재시도). "닫기"는 이번 로그인 동안만 건너뛰므로 다음 로그인에 다시 뜬다. 띄운 기록은 컴포넌트 ref가 아니라 메모리 store(`model/shown-store.ts`, 로그아웃 때 비움)에 둔다: Android는 글꼴 크기 변경 등으로 Activity를 다시 만들면 React 트리가 다시 마운트되고(JS 런타임·로그인 세션은 유지) 스택도 처음으로 돌아가, ref였을 때는 공지가 다시 떴다. 시트는 뜨면 본 것, 필수 공지는 [확인]을 눌러야 본 것이다(확인 전에 사라지면 다시 띄운다).
- **필수 공지 확인 기록(앱 저장, 2026-12-13 사용자 결정 "앱단에서 처리"):** 서버 계약에 확인 API가 없어 [확인]한 필수 공지 id를 `model/acknowledged.ts`가 kv-store(`STORAGE_KEYS.noticeAcknowledged`, "오늘 하루 보지 않기"와 같은 저장소)에 계정별로 남긴다(계정당 최근 50개). 이미 확인한 id는 그 계정에 다시 띄우지 않고, 새 id는 띄운다. 같은 휴대폰의 다른 계정은 따로 본다. 로그아웃해도 지우지 않는다(앱 삭제 때 함께 지워짐). 계정 구분값(`features/auth` `getAccountKey()`, 로그인마다 메모리에 정함)은 서버 `analyticsId`(UUID)를 우선 쓰고, 없으면(이전 서버) 아이디 SHA-256 해시(생체 인증 계정 구분과 같은 `accountHashOf`, 아이디 원문은 남기지 않음), 둘 다 없으면 기록하지 않아 매 로그인 다시 보인다(이전 동작). 서버가 확인 API를 만들면 이 저장을 서버 호출로 바꾼다.
- **여러 공지는 캐러셀**: 시트 안에서 좌우 스와이프(네이티브 페이저: Android `HorizontalPager`, iOS 페이지 스타일 `TabView`, `components/notice-pager.*`) + 페이지 점(`page-dots.tsx`, 스크린리더는 "2 / 3" 낭독). 열릴 때 목록을 고정해 "오늘 하루 보지 않기"가 페이지를 흔들지 않는다. "오늘 하루 보지 않기"는 시트 안의 모든 공지를 숨기고 닫는다.
- `model/hidden-today.ts` "오늘 하루 보지 않기": `{ date, ids }`를 `shared/lib/storage`에 저장. 기기의 로컬 날짜가 바뀌면 비워진다. 공지 id만 저장(개인정보 없음).
- `components/notice-image.tsx` `expo-image`: 서버가 준 width/height로 높이를 먼저 잡아 레이아웃이 튀지 않고, 디스크 캐시, 로드 실패하면 이미지를 숨긴다. 원격 이미지는 이 컴포넌트로만 보여준다.
- `screens/notice-popup-screen.tsx` 이미지(RN) + 네이티브 본문/버튼(`@expo/ui`).

## 보안/품질 결정
- 본문은 일반 텍스트만 렌더한다. HTML/마크다운을 렌더하지 않아 공지 내용이 앱에 코드를 주입할 수 없다.
- 이미지 URL은 https만 허용(스키마 검증 실패 시 응답 전체를 거부).
- 이미지는 서버/CDN에 두고 앱은 URL만 받는다(앱 번들 크기와 무관, 앱 재배포 없이 교체).
- 서버 계약 초안: `docs/backend-contract/notice-popup.md`(미합의).
- 확인하지 못한 것: Android 시트 동작, 실제 서버 응답(아직 없음). iOS 시뮬레이터에서 fixture 3개로 시트와 페이지 점 표시, 닫기 → 홈을 확인했다. 스와이프 동작과 숨김 유지는 아직 확인하지 못했다.

## 공지 형태 3가지 (둘 이상은 캐러셀)
- **사진 한 장만**: 글자가 사진 안에 들어 있는 공지. `body`가 비어 있고 `image`가 있으면 사진만 보인다(`title`은 스크린리더용 대체 텍스트).
- **텍스트만**: `image` 없음. 제목 + 본문(길면 시트 안에서 스크롤).
- **사진 + 텍스트**: 사진 아래에 제목과 본문.
시트 높이는 가장 큰 페이지에 맞추고(`model/notice-layout.ts`) 사진은 창 높이의 45%를 넘지 않게 자른다. 하단 [오늘 하루 보지 않기 | 닫기]는 반 폭에 한 줄로 들어가지 않으면(큰 글꼴) `FitRow equalWidths`로 위아래로 쌓고(2026-12-07, 닫기는 아래), 페이지 높이는 시트 최대 높이에서 하단 영역(점·버튼)을 잰 높이를 뺀 만큼까지만이라 버튼이 화면 밖으로 밀리지 않는다(본문은 페이지 안에서 스크롤). 개발 fixture(`EXPO_PUBLIC_NOTICE_MOCK=1`)에 세 형태가 모두 있다(이미지는 외부 placeholder 서비스 사용, 개발 전용).
