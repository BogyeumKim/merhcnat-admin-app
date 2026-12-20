import { unwrapDevLaunchURL } from 'expo-linking';

/**
 * 외부에서 들어오는 링크(`korpaymerchantadmin://…`, 앱 실행 URL 포함)의 허용 목록. 목록에 없으면 열지 않는다(실행 URL이면 `/`).
 * 거부 목록이 아니라 허용 목록인 이유: 라우트가 늘어도 기본값이 "막힘"이라 새 내부 화면이 실수로 열리지 않는다.
 *
 * 운영: 앱이 공식 지원하는 딥링크는 아직 없다(이전 앱도 딥링크 없음). 푸시 탭 이동은 이 필터가 아니라 `data.path`를 웹 경로 검사로
 * 거르는 `features/web-tabs`의 `pushPathOf`·`usePushTapNavigation`이 맡는다(로그인 뒤 연다). 앱 열기(`/`)와 로그인 뒤 탭·설정
 * 첫 화면만 둔다. 모두 `Stack.Protected(isSignedIn)` 안이고 URL 값을 화면에 쓰지 않는다. 로그인 전에는 어떤 링크도 이동하지 않는다
 * (`redirectSystemPath`의 `signedIn`).
 * 절대 열지 않는 것: 차단 화면(점검·업데이트·보안 위험·잠김·정지)과 인증 흐름 내부(`verify`, `temp-password`, `login-help`),
 * 공지(`notice-popup`, `notice-required`). 모두 앱 내부 상태가 있어야 의미가 있다.
 */
const PUBLIC_PATHS: ReadonlySet<string> = new Set(['', 'menu', 'settlement', 'transactions', 'settings']);

/**
 * 개발 빌드(`__DEV__`)에서만: 기기에서 화면을 바로 열어 확인하는 경로. 운영 번들에는 영향이 없다.
 * 시트(`login-help` 등)는 넣지 않는다: 콜드 스타트로 열면 시트가 스택의 첫 화면이 되어 X·스와이프로 닫히지 않았다.
 */
const DEV_PATHS: ReadonlySet<string> = new Set(['settings-password']);
const DEV_PATTERNS: readonly RegExp[] = [/^feature\/[a-z0-9-]+$/i];

/**
 * 링크에서 라우트 경로만 꺼낸다(`account-locked`, `feature/x`). 그룹 세그먼트 `(tabs)`와 빈 세그먼트는 버린다.
 * 커스텀 스킴은 `://` 뒤 전체(host 포함)가 경로, `exp://…/--/x`는 `/--/` 뒤, http(s)는 pathname(expo-router와 같은 해석).
 * 해석할 수 없으면 `null`.
 * 표준 `URL`/`Linking.parse`를 쓰지 않는 이유: 앞 공백·줄바꿈·`\`·사용자 정보(`a@settings`)·`scheme:path`를 고쳐 받아들이고,
 * expo-router가 넘기는 상대 경로(`/settings`, Expo Go·redirect)를 해석하지 못한다(`__tests__/bridge.test.ts` 링크 표).
 */
function routePathOf(link: string): { path: string; query: string } | null {
  const url = unwrapDevLaunchURL(link);
  let rest: string;
  const expoGo = url.indexOf('/--/');
  if (expoGo >= 0) rest = url.slice(expoGo + 4);
  else if (/^https?:\/\//i.test(url)) rest = url.replace(/^https?:\/\/[^/?#]*/i, '');
  else rest = url.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  if (/^[a-z][a-z0-9+.-]*:/i.test(rest)) return null;

  const [pathPart = '', query = ''] = rest.split('#')[0].split(/\?(.*)/s);
  try {
    const segments = pathPart
      .split('/')
      .map((segment) => decodeURIComponent(segment))
      .filter((segment) => segment !== '' && !/^\(.*\)$/.test(segment));
    return { path: segments.join('/'), query };
  } catch {
    return null;
  }
}

/**
 * `+native-intent`의 `redirectSystemPath`: 외부 링크를 허용 목록으로 걸러 다시 만든 경로를 돌려준다(원문을 그대로 넘기지 않아
 * 해석 차이로 다른 화면이 열리지 않는다). 쿼리는 버리고, 개발 경로만 쿼리를 유지한다.
 * 막힌 링크: 앱 실행 URL(`initial`)이면 `/`(평소 실행과 같음), 실행 중이면 `null`(지금 화면 그대로, 이동 없음).
 * 로그인 전(`signedIn: false`)에는 모든 링크가 막힌다: 가드 화면으로 push하면 가드가 로그인 화면으로 대체해, 차단 화면(보안 위험 기기 등)
 * 위에 쓸 수 있는 로그인 화면이 올라왔다(보안 점검 L1). 앱 실행 링크는 로그인 전일 수밖에 없어(토큰은 메모리 전용) 항상 `/`다.
 * 오류를 던지면 앱이 죽을 수 있어 모든 실패는 막힌 링크로 처리한다.
 */
export function redirectSystemPath({ path, initial, signedIn }: { path: string; initial: boolean; signedIn: boolean }): string | null {
  const blocked = initial ? '/' : null;
  if (!signedIn) return blocked;
  try {
    const route = routePathOf(path);
    if (!route) return blocked;
    if (PUBLIC_PATHS.has(route.path)) return `/${route.path}`;
    if (__DEV__ && (DEV_PATHS.has(route.path) || DEV_PATTERNS.some((pattern) => pattern.test(route.path)))) {
      return `/${route.path}${route.query ? `?${route.query}` : ''}`;
    }
    return blocked;
  } catch {
    return blocked;
  }
}
