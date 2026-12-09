---
paths:
  - "src/**/*.ts"
  - "src/**/*.tsx"
---

# zustand 규칙 (클라이언트 UI 상태)

onebite-log의 패턴을 React Native에 맞게 옮긴 것. 설치는 첫 store를 만들 때 `npx expo install zustand`.

- zustand는 **UI 상태**(모달, 알림 다이얼로그, 화면 필터)에 쓴다. 서버 데이터는 TanStack Query. 로그인 토큰은 영속 저장하지 않는다. 메모리 전용 store는 가능하지만 `persist`를 붙이지 않는다 (`auth-jwt.md`).
- 상태는 판별 유니온으로 모델링한다 (`{ isOpen: false } | { isOpen: true; ... }`).
- `combine(initialState, set => ({ actions: { ... } }))` 형태로 `actions` 객체를 둔다.
- store 자체를 export하지 않고 **선택자 훅만** export한다 (`useOpenAlertModal`, `useAlertModal`). 액션 훅은 `actions.x`만 구독해 불필요한 리렌더를 막는다.
- store 파일 위치: feature 전용이면 `features/<f>/model/`, 앱 전역(알림 다이얼로그 등)이면 `shared/model/`.
- 모달 렌더링은 `core/providers`의 호스트 컴포넌트 하나가 store를 구독해 그린다. 화면마다 모달을 직접 렌더하지 않는다.
- `devtools` 미들웨어는 RN에서 브라우저 확장이 없어 쓰지 않는다.
- `persist`는 비민감 값만, `partialize`로 필요한 키만 저장한다. 저장소는 `createJSONStorage`에 `shared/lib/storage`를 연결한다.

## 이 프로젝트의 store (구현됨)

- `features/auth/session/model/session-store.ts`: `userType`과 로그인 아이디 `userId`(비밀번호 규칙 힌트 전용, 로그·화면 출력 금지)만 보관(영속 저장 없음). `useSession()`은 `useShallow`로 `{ userType, isSignedIn }`을 돌려주고, 로그인 여부는 `userType !== null`. 액션은 `completeSignIn`/`signOutLocally` 함수로 노출한다.
- `features/auth/session/model/auth-flow-store.ts`: 진행 중인 추가 인증(챌린지). 메모리 전용.
- `shared/model/alert-modal-store.ts`: 앱 전역 확인 알림. 상태는 `{ isOpen: false } | { isOpen: true; title; description?; confirmLabel; cancelLabel?; destructive?; onConfirm; onCancel? }`(얕은 병합 때문에 `alert` 키 아래 통째로 교체). 훅 `useAlertModal`/`useOpenAlertModal`/`useCloseAlertModal`만 export. 호스트 `core/providers/alert-modal-host`가 루트(`AppProviders`)에서 한 번 그린다: iOS는 RN `Alert.alert`(= `UIAlertController`, SwiftUI `.alert`와 같은 시스템 알림이지만 트리거 뷰·`Host`가 필요 없음), Android는 `@expo/ui/jetpack-compose` M3 `AlertDialog`(RN `Alert`는 M3 테마를 따르지 않음). 버튼은 닫은 뒤 콜백을 부르고, 바깥 탭·뒤로가기는 취소. 이미 열려 있으면 `open`을 무시한다(연타 중복 방지). 전체메뉴 로그아웃 확인에 쓴다.
- 액세스 토큰은 `shared/api/session-token.ts`의 zustand **vanilla** store(`createStore`, `persist` 없음)에 있다. API 클라이언트(shared)가 React 밖에서 읽고 교체해야 하고, shared는 feature를 import할 수 없어서 `session-store`와 분리돼 있다. 외부에서는 `getAccessToken`/`setAccessToken`만 쓴다.
- 차단 화면 표시 값은 `shared/model/blocking-payload.ts`의 일반 모듈 변수다(zustand 아님): 이동 직전 한 번 쓰고 화면이 마운트 때 한 번 읽을 뿐 구독할 일이 없어 `challenge-vault`와 같은 방식으로 둔다. 외부에서는 `holdBlockingPayload`/`useBlockingPayload`/`blockingFallbackHref`만 쓴다.
