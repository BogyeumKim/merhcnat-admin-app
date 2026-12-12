import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Linking, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';

import { useKeyboardInset } from '@/shared/lib/use-keyboard-inset';
import { useScreenTopInset } from '@/shared/lib/use-screen-top-inset';
import { useTabBarInset } from '@/shared/lib/use-tab-bar-inset';
import { useNativeColors, useSidePadding, useWindowLayout } from '@/shared/theme';

import { parseWebMessage, serializeAppMessage, type AppMessage, type WebMessage } from './bridge-messages';
import { isWebDocument, isWebOrigin, originOf, WEB_ORIGIN, webUrl } from './web-origin';
import { WebScreenStatus, type WebFailure } from './web-screen-status';

/** 문서는 받았는데 웹이 첫 화면(`nav.state`)을 알리지 않으면 실패로 본다. 토큰 왕복과 lazy chunk를 받기에 충분한 시간. */
const READY_TIMEOUT_MS = 15_000;

/**
 * WebView 내장 허용 목록(밖의 주소는 WebView가 외부 앱·브라우저로 넘긴다). 기본값 `http://*`/`https://*`를 쓰지 않는다.
 * `tel:`은 문서로 열지 않고 아래 `shouldStartLoad`가 전화 앱으로 넘기도록 목록에 둔다(목록 밖이면 라이브러리가 `canOpenURL` 뒤 주소를 경고 로그에 남긴다).
 */
const WHITELIST = [WEB_ORIGIN, 'tel:*'];
const TEL = /^tel:/i;
/** 웹 화면 틀의 가장 좁은 최대 폭(rem, korpay-merchant-web `shared/ui/page.tsx` `max-w-2xl`)과 rem 기준 px(브라우저 기본 16). 웹이 바꾸면 같이 바꾼다. */
const WEB_PAGE_MAX_WIDTH_REM = 42;
const WEB_REM_PX = 16;

export type WebScreenController = {
  /** 앱 → 웹 메시지. 문서가 웹 문서(웹 출처 + `/web` 아래)일 때만 보낸다(다른 문서가 열려 있으면 토큰이 새지 않게). 보냈으면 `true`. */
  post: (message: AppMessage) => boolean;
};

type WebScreenProps = {
  /** 웹 출처 기준 경로(탭 루트 `/transactions`). 다시 시도·프로세스 종료 후에는 이 경로를 연다. */
  path: `/${string}`;
  /** 처음 만들 때만 열 경로(`path` 아래, 홈 카드가 연 `/transactions/history?period=today`). 없으면 `path`. */
  initialPath?: `/${string}`;
  /**
   * 첫 화면 전에 웹이 읽을 표시 값(`theme`, `lang`). 마운트와 재시도 때만 주소에 붙인다: 값이 바뀌어도 문서를 다시 불러오지 않고
   * 변경은 브리지 `prefs`로 보낸다. 토큰·개인정보는 절대 넣지 않는다(주소는 기록·로그에 남는다).
   */
  initialQuery?: Readonly<Record<string, string>>;
  /** 웹 출처에서 온, 계약 스키마를 통과한 메시지만 넘어온다. */
  onMessage: (message: WebMessage) => void;
  /** 문서를 처음부터 다시 불러오기 시작했다(재시도, 프로세스 종료 후 복구). 웹 상태(경로·뒤로가기)를 잊어야 한다. */
  onReload?: () => void;
  ref?: Ref<WebScreenController>;
  /** 실패 화면 제목: 어느 화면을 못 불러왔는지("거래내역을 불러오지 못했어요"). */
  failureTitle: string;
};

type Phase = 'loading' | 'ready' | WebFailure;

/**
 * 모든 웹 화면이 거치는 단 하나의 `react-native-webview` 호스트(`.claude/rules/webview.md`).
 * - 허용 문서는 `EXPO_PUBLIC_WEB_BASE_URL`의 출처 하나 + 기준 경로 `/web` 아래(`isWebDocument`): `originWhitelist`(밖이면 WebView가 외부 앱·브라우저로 연다)
 *   + `onShouldStartLoadWithRequest`(같은 출처의 `/api` 등 웹 밖 경로도 막는다). 메시지 수신·`post`도 같은 검사.
 * - 로딩: 웹이 첫 `nav.state`를 보낼 때까지 네이티브 스피너가 웹 위를 덮는다(흰 화면·반쯤 그려진 화면을 보이지 않음). 배경은 웹과 같은 `canvas`.
 * - 오류: 연결 실패(`onError`), 문서 HTTP 오류(`onHttpError`), 시간 초과는 네이티브 오류 + 다시 시도(`key`로 다시 마운트).
 *   웹 프로세스 종료(iOS `onContentProcessDidTerminate`, Android `onRenderProcessGone`)는 빈 화면이 되므로 바로 다시 마운트한다.
 * - 웹 안의 인셋: 위쪽 상태 표시줄·좌우는 여기서 패딩으로 처리한다(웹의 `env(safe-area-inset-*)`는 0이 된다).
 *   아래쪽: 두 플랫폼 모두 WebView 프레임이 탭 바 위에서 끝난다(웹의 `position: fixed; bottom: 0` 시트가 탭 바에 가리지 않게).
 *   iOS는 컨테이너 아래 패딩 `insets.bottom`(`NativeTabs`가 탭마다 감싸는 `SafeAreaProvider`의 값 = 탭 바 + 홈 인디케이터).
 *   Android는 `useTabBarInset()`(탭 바 + 내비게이션 인셋, expo-router 자동 감싸기는 react-native-screens#4664로 0을 받아 끔, `core/navigation/app-tabs`).
 *   키보드가 열리면 그 높이가 더 크므로 WebView가 키보드 위에서 끝난다(`useKeyboardInset`, edge-to-edge에서 `adjustResize`가 창을 줄이지 않음).
 * - 글꼴: 시스템 글꼴 배율은 두 플랫폼 모두 브리지 `prefs.fontScale`로 보내고 웹이 루트 글꼴 크기로 적용한다(웹 레이아웃이 배율을 알고 열 수를 정한다).
 *   Android WebView `textZoom`은 100으로 고정한다. 기본값은 시스템 배율을 따라 글자가 두 번 커진다.
 * 토큰은 URL·쿠키·`injectedJavaScript`로 넣지 않는다. 브리지(`post`)로만 보내며, 보내는 쪽(`features/web-tabs`)이 시점을 정한다.
 */
export function WebScreen({ path, initialPath, initialQuery, onMessage, onReload, ref, failureTitle }: WebScreenProps) {
  const webViewRef = useRef<WebView<object>>(null);
  /** 지금 WebView에 열린 문서 주소. 메시지·토큰은 이 주소가 웹 출처일 때만 주고받는다. */
  const currentUrlRef = useRef<string | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);
  // 주소는 마운트(와 재시도) 때 한 번 정한다. `initialQuery`가 바뀔 때마다 `source`가 바뀌면 WebView가 문서를 다시 불러온다.
  const [uri, setUri] = useState(() => webUrl(initialPath ?? path, initialQuery));
  const [phase, setPhase] = useState<Phase>('loading');
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const colors = useNativeColors();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowLayout();
  // 웹이 가운데 두는 가장 좁은 틀(`Page` max-w-2xl = 42rem)에 맞춘다. 웹은 `prefs.fontScale`을 루트 글꼴 크기로 적용해 rem 폭도 배율만큼 커진다.
  // 더 넓은 탭 루트(64rem)는 이 틀 안을 채우므로 어느 웹 화면이든 화면 가운데에 온다.
  const sidePadding = useSidePadding(WEB_PAGE_MAX_WIDTH_REM * WEB_REM_PX * fontScale);
  const topInset = useScreenTopInset();
  const tabBarInset = useTabBarInset();
  const keyboardInset = useKeyboardInset();

  useImperativeHandle(ref, () => ({
    post: (message) => {
      const webView = webViewRef.current;
      if (!webView || !isWebDocument(currentUrlRef.current)) return false;
      webView.postMessage(serializeAppMessage(message));
      return true;
    },
  }));

  function fail(reason: string) {
    // 개발 로그만(주소·토큰 없음). warn은 개발 화면에 LogBox 알림을 띄워 오류 화면을 가린다.
    if (__DEV__) console.info('[web-screen] 불러오기 실패', reason);
    // 연결 실패만 "인터넷 연결을 확인"; HTTP 오류·준비 시간 초과는 "잠시 후 다시 시도"(사용자가 고칠 수 없는 쪽).
    setPhase(reason.startsWith('network:') ? 'network' : 'server');
  }

  function remount() {
    currentUrlRef.current = undefined;
    setLoadedAt(null);
    setPhase('loading');
    setUri(webUrl(path, initialQuery));
    setAttempt((value) => value + 1);
    onReload?.();
  }

  // 문서는 왔는데 웹이 화면을 알리지 않음(스크립트 오류, 브리지 불일치): 무한 스피너 대신 오류 + 다시 시도.
  useEffect(() => {
    if (phase !== 'loading' || loadedAt === null) return undefined;
    const timer = setTimeout(() => fail('READY_TIMEOUT'), READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [phase, loadedAt]);

  function handleMessage(event: WebViewMessageEvent) {
    // 출처가 보장되지 않는 입력: 보낸 쪽이 웹 출처이고 지금 문서가 웹 문서(`/web` 아래)일 때, 계약에 맞는 메시지만 처리한다.
    // 이벤트 주소는 iOS는 보낸 프레임 전체 주소, Android(WebMessageListener)는 출처만(경로 없음)이라 경로는 현재 문서로 확인한다.
    if (!isWebOrigin(event.nativeEvent.url) || !isWebDocument(currentUrlRef.current)) return;
    const message = parseWebMessage(event.nativeEvent.data);
    if (!message) return;
    if (message.type === 'nav.state' && phase === 'loading') setPhase('ready');
    onMessage(message);
  }

  function shouldStartLoad(request: ShouldStartLoadRequest) {
    // `about:blank`(라이브러리가 허용 목록에 늘 넣는다)·`data:`·`file:`·같은 출처의 `/api`는 여기서 거부된다.
    // Android는 첫 주소에 이 콜백을 부르지 않지만(Reference.md) 첫 주소는 `webUrl`이 만든 `/web` 아래 주소이고, 메시지·`post`가 다시 검사한다.
    if (isWebDocument(request.url)) return true;
    // 웹의 전화 링크(고객센터 등): WebView에서 열지 않고 OS 전화 앱으로(`canOpenURL`을 쓰지 않아 iOS `LSApplicationQueriesSchemes`가 필요 없다). 번호는 로그에 남기지 않는다.
    if (TEL.test(request.url)) {
      Linking.openURL(request.url).catch(() => undefined);
      return false;
    }
    // `originWhitelist`가 먼저 걸러 여기 오는 일은 드물다(출처 문자열이 패턴과만 맞는 경우). 사용자가 누른 다른 출처의 https 링크만 밖에서 연다.
    // 같은 출처의 웹 밖 경로(`/api`)는 브라우저로도 열지 않는다.
    const origin = originOf(request.url);
    if (request.isTopFrame !== false && origin !== WEB_ORIGIN && origin?.startsWith('https://')) void Linking.openURL(request.url);
    return false;
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.canvas,
        paddingTop: topInset,
        ...sidePadding,
        // 아래를 가리는 것(safe area·탭 바·키보드) 중 가장 높은 것 위에서 끝난다. iOS는 `insets.bottom`이 탭 바를 포함하고 `tabBarInset`은 0.
        paddingBottom: Math.max(insets.bottom, tabBarInset, keyboardInset),
      }}>
      {/* 상태 화면(`absoluteFill`)이 패딩 안쪽(상태 표시줄 아래)만 덮도록 한 층을 더 둔다. */}
      <View style={{ flex: 1 }}>
        {/* 타입 인자: 패키지 타입의 기본 `P = undefined`가 strict 모드에서 props를 `never`로 만든다(14.0.1). */}
        <WebView<object>
          key={attempt}
          ref={webViewRef}
          source={{ uri }}
          originWhitelist={WHITELIST}
          onShouldStartLoadWithRequest={shouldStartLoad}
          // 새 창 없음: `window.open`·`target=_blank`도 같은 WebView의 이동이 되어 `shouldStartLoad`를 거친다(Android). iOS는 `onOpenWindow`가 없으면
          // 라이브러리가 같은 WebView에서 열어 역시 `shouldStartLoad`를 거친다. 사용자 동작 없는 `window.open`은 막는다(기본값과 같아도 명시).
          setSupportMultipleWindows={false}
          javaScriptCanOpenWindowsAutomatically={false}
          // 파일 접근·혼합 콘텐츠: 라이브러리 기본값과 같지만 보안 설정이므로 명시한다(MASTG WebView 파일 접근 테스트).
          allowFileAccess={false}
          allowFileAccessFromFileURLs={false}
          allowUniversalAccessFromFileURLs={false}
          mixedContentMode="never"
          // 결제·정산 API 응답이 WebView 디스크 캐시에 남지 않게: iOS는 비영속 저장소(캐시·쿠키·저장소 모두 메모리), Android는 캐시 안 씀 + 만들 때 캐시·쿠키 삭제.
          // 웹은 localStorage·sessionStorage·쿠키를 쓰지 않고 토큰은 브리지로만 받으므로 잃는 것은 정적 파일 재다운로드뿐이다.
          // Android 쿠키 삭제는 앱 전체(`CookieManager`, RN `fetch`와 공용)에 미치지만 앱 API는 쿠키 없이 Bearer 토큰만 쓴다.
          // `cacheEnabled`도 끈다: Android에서 두 prop이 같은 캐시 모드를 정하므로 적용 순서와 무관하게 `LOAD_NO_CACHE`가 된다.
          incognito
          cacheEnabled={false}
          // 웹은 쿠키를 쓰지 않는다(Android 기본값 `true`).
          thirdPartyCookiesEnabled={false}
          // iOS 전용 prop: 가장자리 스와이프로 웹 히스토리 뒤로·앞으로(탭 루트에서는 아무 일 없음). Android는 무시한다.
          allowsBackForwardNavigationGestures
          // iOS 전용: 프레임이 이미 탭 바 위에서 끝나므로 스크롤 인셋을 더하지 않는다(`automatic`이면 고정 시트가 탭 바 뒤에 깔리고 여백이 겹친다).
          contentInsetAdjustmentBehavior="never"
          allowsLinkPreview={false}
          // 원격 디버깅(Safari·Chrome inspector)은 개발 빌드만.
          webviewDebuggingEnabled={__DEV__}
          textZoom={100}
          style={{ flex: 1, backgroundColor: colors.canvas }}
          containerStyle={{ backgroundColor: colors.canvas }}
          onLoadStart={({ nativeEvent }) => {
            currentUrlRef.current = nativeEvent.url;
          }}
          onNavigationStateChange={({ url }) => {
            currentUrlRef.current = url;
          }}
          onLoadEnd={({ nativeEvent }) => {
            currentUrlRef.current = nativeEvent.url;
            setLoadedAt(Date.now());
          }}
          onMessage={handleMessage}
          onError={({ nativeEvent }) => fail(`network:${nativeEvent.code}`)}
          onHttpError={({ nativeEvent }) => {
            if (nativeEvent.statusCode >= 400) fail(`http:${nativeEvent.statusCode}`);
          }}
          onContentProcessDidTerminate={remount}
          onRenderProcessGone={remount}
        />
        {phase === 'ready' ? null : <WebScreenStatus failure={phase === 'loading' ? null : phase} failureTitle={failureTitle} onRetry={remount} />}
      </View>
    </View>
  );
}
