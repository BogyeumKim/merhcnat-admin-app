import { router, useFocusEffect, useNavigation } from 'expo-router';
import type { NavigationProp, NavigationState, ParamListBase } from 'expo-router/react-navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

import { useConfirmSignOut, useMockDevScenario } from '@/features/auth';
import { APP_VERSION_INFO } from '@/shared/api/client';
import { ApiError, toErrorCode } from '@/shared/api/errors';
import { markSessionActivity } from '@/shared/api/session-activity';
import { getAccessToken, getTokenRevision, notifyUnauthorized, subscribeAccessToken } from '@/shared/api/session-token';
import { getCurrentLanguage, useCurrentLanguage, type Language } from '@/shared/i18n';
import { navigateToBlockingScreen } from '@/shared/lib/blocking-navigation';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { reportWebError } from '@/shared/observability/sentry';
import { useNativeColors, useWindowLayout } from '@/shared/theme';
import type { AppMessage, NativeScreen, WebMessage, WebScreenController } from '@/shared/ui/web-screen';

import { openWebTab, subscribePendingPath, takePendingPath } from '../model/open-web-tab';
import { getScope, selectScope, subscribeScope } from '../model/scope-store';
import { tabPathOf, WEB_TAB_ROOTS, type WebPath, type WebTab } from '../model/web-paths';

type NavState = { path: string; canGoBack: boolean };

/**
 * `NativeTabs`가 탭 화면에 보내는 이벤트(expo-router 58 `NativeTabNavigationEventMap`, 공개 export가 없어 쓰는 부분만 적는다).
 * 탭 바를 누를 때마다(이미 선택된 탭을 다시 눌러도) 온다.
 */
type NativeTabEvents = { tabPress: { data: { isPrevented: boolean }; canPreventDefault: false } };
type TabScreenNavigation = NavigationProp<ParamListBase, string, string | undefined, NavigationState, object, NativeTabEvents>;

/** 웹이 열어 달라고 할 수 있는 네이티브 화면(계약의 허용 목록과 1:1, 컴파일 강제). */
const NATIVE_ROUTES = { settings: '/settings' } as const satisfies Record<NativeScreen, string>;

let backRequestSeq = 0;

const CLEARED: AppMessage = { type: 'auth.cleared', payload: {} };
const RESELECT: AppMessage = { type: 'tab.reselect', payload: {} };

type Prefs = { hideAmounts: boolean; scheme: 'light' | 'dark'; language: Language; fontScale: number };

/** 지금 메모리 토큰으로 `auth.token`을 만든다. 로그아웃 상태면 `null`(보낼 것 없음). `gen`은 토큰이 바뀔 때마다 오르는 값이다. */
function tokenMessage(reason: 'initial' | 'rotated'): AppMessage | null {
  const token = getAccessToken();
  if (token === null) return null;
  return {
    type: 'auth.token',
    payload: { token, gen: getTokenRevision(), reason, locale: getCurrentLanguage(), ...APP_VERSION_INFO },
  };
}

/** 걸린 경로(`openWebTab`)가 있으면 `nav.open`으로 보낸다. 웹 브리지가 시작된 뒤에만 부른다. */
function postPendingPath(tab: WebTab, controller: WebScreenController | null) {
  const path = takePendingPath(tab);
  if (path !== null) controller?.post({ type: 'nav.open', payload: { path } });
}

/** 고른 범위가 있으면 `scope`로 보낸다(없으면 아무것도 보내지 않는다). 값은 로그에 남기지 않는다. */
function postScope(controller: WebScreenController | null) {
  const path = getScope();
  if (path !== null) controller?.post({ type: 'scope', payload: { path } });
}

/** 웹 계약 범위(0.5–3). 밖이면 웹 zod가 값을 버리므로 경계로 맞춘다(iOS 접근성 최대 글꼴은 3을 넘는다). */
function webFontScale(fontScale: number) {
  // Android fontScale은 float라 1.3이 1.2999999…로 와 웹의 `>= 1.3` 판단이 빗나간다. 소수 둘째 자리로 맞춘다.
  return Math.round(Math.min(Math.max(fontScale, 0.5), 3) * 100) / 100;
}

function prefsMessage({ hideAmounts, scheme, language, fontScale }: Prefs): AppMessage {
  return {
    type: 'prefs',
    payload: {
      hideAmounts,
      // 두 플랫폼 모두 웹이 루트 글꼴 크기로 적용한다. Android WebView `textZoom`은 100 고정(`WebScreen`, 이중 확대 방지).
      fontScale: webFontScale(fontScale),
      // 앱은 시스템 테마를 따르지만 Android WebView의 `prefers-color-scheme`은 기기마다 달라 앱 값으로 맞춘다.
      colorScheme: scheme,
      locale: language,
    },
  };
}

/**
 * WebView 탭 하나의 브리지 동작(앱 쪽 계약 처리). 화면(`web-tab-screen.tsx`)은 렌더링만 한다.
 * - 지연 마운트: `NativeTabs`는 모든 탭 화면을 처음부터 렌더한다. 탭이 처음 포커스될 때만 WebView를 만들고, 그 뒤에는 유지한다
 *   (탭을 오가도 웹 상태·스크롤 유지). 로그아웃하면 `(tabs)` 그룹이 `Stack.Protected`에서 빠져 WebView와 JS 힙(토큰 포함)이 함께 사라진다.
 * - 토큰: 웹의 `auth.request`에 `auth.token`(reason `initial`)으로 답한다. 토큰이 바뀌면(비밀번호 변경) `rotated` + 올린 `gen`,
 *   로그아웃(어느 경로든 `setAccessToken(null)`)이면 `auth.cleared`를 보낸다. 웹 출처 확인은 `WebScreen.post`가 한다.
 * - 표시 설정: 처음 열 때 주소에 `?theme=&lang=`(웹이 렌더 전에 읽고 지움, 흰 화면·언어 깜빡임 방지)를 붙이고,
 *   `prefs`(금액 숨김, 테마, 언어, iOS 글꼴 배율)를 `bridge.ready`마다 토큰 다음에, 그리고 값이 바뀔 때마다 보낸다.
 * - Android 뒤로가기: 웹이 준비됐으면 `nav.back { id }`를 보내고 이벤트를 소비한다. 웹이 같은 `id`로 `canGoBack: false`를 답하면
 *   네이티브 기본 동작(탭 네비게이터 뒤로 = 홈 탭, 홈이면 앱 종료)을 대신 실행한다.
 * - 같은 탭 다시 누름(`tabPress`가 이미 포커스된 탭에서 옴) → `tab.reselect`.
 * - 웹 경로 열기(`openWebTab`): WebView가 없으면 그 경로를 첫 주소로 만들고, 웹이 준비 전이면 `bridge.ready` 처리 끝에,
 *   준비됐으면 바로 `nav.open`을 보낸다. 다시 시도·프로세스 종료 후에는 탭 루트를 연다.
 * - 가맹점 범위: 웹의 `scope.select`를 메모리(`scope-store`)에 두고 열린 모든 탭(보낸 탭 포함)에 `scope`로 보낸다.
 *   아직 준비 전인 탭은 `bridge.ready`에서 받는다. 로그아웃하면 버린다.
 * - `bridge.ready` 처리 순서: `auth.token` → `prefs` → `scope`(고른 값이 있을 때만) → 걸린 `nav.open`.
 */
export function useWebTab(tab: WebTab) {
  const controllerRef = useRef<WebScreenController>(null);
  /** 웹이 브리지를 시작했다(`bridge.ready`/`auth.request`). 그 전에는 토큰·설정을 보내지 않는다(받을 리스너가 없다). */
  const bridgeStartedRef = useRef(false);
  /** 이번 문서 시작(`bridge.ready`)에 토큰을 이미 보냈다. 웹은 시작할 때 `bridge.ready`와 `auth.request`를 연달아 보내므로 한 번만 보낸다. */
  const tokenSentRef = useRef(false);
  /** 웹이 마지막으로 알린 경로·뒤로가기 가능 여부. 아직 모르면 `null`(뒤로가기는 네이티브 기본). */
  const navStateRef = useRef<NavState | null>(null);
  const pendingBackIdRef = useRef<string | null>(null);
  /** WebView를 처음 만들 때 연 경로. `null`이면 아직 만들지 않았다(첫 포커스 전). */
  const [initialPath, setInitialPath] = useState<WebPath | null>(null);
  const mountStartedRef = useRef(false);
  const navigation = useNavigation<TabScreenNavigation>();
  const confirmSignOut = useConfirmSignOut();

  const hideAmounts = useAmountsHidden();
  const { scheme } = useNativeColors();
  const language = useCurrentLanguage();
  const { fontScale } = useWindowLayout();

  const prefs: Prefs = { hideAmounts, scheme, language, fontScale };
  const post: WebScreenController['post'] = (message) => controllerRef.current?.post(message) ?? false;
  const sendToken = (reason: 'initial' | 'rotated') => {
    const message = tokenMessage(reason);
    if (message && post(message)) tokenSentRef.current = true;
  };

  function runNativeBack() {
    if (navigation.canGoBack()) navigation.goBack();
    else BackHandler.exitApp();
  }

  useFocusEffect(
    useCallback(() => {
      if (mountStartedRef.current) return;
      mountStartedRef.current = true;
      setInitialPath(takePendingPath(tab) ?? WEB_TAB_ROOTS[tab]);
    }, [tab]),
  );

  // 웹이 준비됐으면 걸린 경로를 바로 연다. 준비 전이면 걸어 두고 `bridge.ready`에서, WebView가 없으면 첫 포커스에서 꺼낸다.
  useEffect(() => {
    const unsubscribe = subscribePendingPath((target) => {
      if (target === tab && bridgeStartedRef.current) postPendingPath(tab, controllerRef.current);
    });
    return () => {
      unsubscribe();
      // 로그아웃으로 탭이 내려가면 못 전한 경로를 버린다(다음 로그인에 이전 계정의 경로가 열리지 않게).
      takePendingPath(tab);
    };
  }, [tab]);

  // 어느 탭에서든 범위를 고르면 브리지가 시작된 이 탭에도 보낸다(시작 전이면 `bridge.ready`에서 보낸다).
  useEffect(
    () =>
      subscribeScope(() => {
        if (bridgeStartedRef.current) postScope(controllerRef.current);
      }),
    [],
  );

  // 표시 설정이 바뀌면 다시 보낸다(웹이 시작될 때는 `bridge.ready` 처리에서 보낸다).
  useEffect(() => {
    if (bridgeStartedRef.current) controllerRef.current?.post(prefsMessage({ hideAmounts, scheme, language, fontScale }));
  }, [hideAmounts, scheme, language, fontScale]);

  // 토큰 교체·로그아웃을 웹에 알린다. 로그아웃은 동기로 먼저 알리고, 이어서 `(tabs)`가 내려가며 WebView가 사라진다.
  useEffect(
    () =>
      subscribeAccessToken((token) => {
        if (!bridgeStartedRef.current) return;
        const message = token === null ? CLEARED : tokenMessage('rotated');
        if (message) controllerRef.current?.post(message);
      }),
    [],
  );

  useEffect(
    () =>
      navigation.addListener('tabPress', () => {
        // 다른 탭에서 이 탭으로 올 때도 `tabPress`가 오지만 그때는 아직 포커스 전이다. 이미 보고 있던 탭을 다시 누른 경우만 보낸다.
        if (navigation.isFocused()) controllerRef.current?.post(RESELECT);
      }),
    [navigation],
  );

  useFocusEffect(
    useCallback(() => {
      if (process.env.EXPO_OS !== 'android') return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (navStateRef.current === null) return false;
        backRequestSeq += 1;
        const id = `back-${backRequestSeq}`;
        if (!controllerRef.current?.post({ type: 'nav.back', id, payload: {} })) return false;
        pendingBackIdRef.current = id;
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  function onMessage(message: WebMessage) {
    switch (message.type) {
      case 'bridge.ready':
        // 새 문서가 시작됐다(첫 로드, 웹의 새로고침): 토큰 → 표시 설정 → 범위 → 걸린 경로 순서로 한 번씩 보낸다.
        bridgeStartedRef.current = true;
        tokenSentRef.current = false;
        sendToken('initial');
        post(prefsMessage(prefs));
        postScope(controllerRef.current);
        postPendingPath(tab, controllerRef.current);
        break;
      case 'auth.request':
        bridgeStartedRef.current = true;
        if (!tokenSentRef.current) sendToken('initial');
        break;
      case 'auth.unauthorized':
        // 교체 전 토큰(이전 세대)의 401은 무시한다: 이미 새 토큰을 보냈다.
        if (message.payload.gen === getTokenRevision() && getAccessToken() !== null) notifyUnauthorized(toErrorCode(message.payload.code));
        break;
      case 'auth.signOutRequest':
        confirmSignOut();
        break;
      case 'session.activity':
        markSessionActivity(message.payload.at);
        break;
      case 'nav.state':
        navStateRef.current = message.payload;
        if (message.id !== undefined && message.id === pendingBackIdRef.current) {
          pendingBackIdRef.current = null;
          if (!message.payload.canGoBack) runNativeBack();
        }
        break;
      case 'api.blocking': {
        const { code, data } = message.payload;
        navigateToBlockingScreen(new ApiError({ status: code === 'MAINTENANCE' ? 503 : 403, code, extras: { ...data } }));
        break;
      }
      case 'nav.openNative':
        navigateOnce(() => router.push(NATIVE_ROUTES[message.payload.screen]));
        break;
      case 'scope.select':
        // 스키마가 형식(`all` 또는 `<단계>:<ID>`, 128자)을 이미 검사했다. 권한 판단은 서버가 토큰으로 한다.
        selectScope(message.payload.path);
        break;
      case 'nav.openTab': {
        // 그 탭으로 바꾸고 그 탭 WebView에 `nav.open`(홈 카드와 같은 `openWebTab`: 아직 없으면 첫 주소, 준비 전이면 `bridge.ready` 뒤, 준비됐으면 바로).
        // 탭 밖·형식이 틀린 경로는 조용히 버린다(답 없음, 경로 로그 없음).
        const path = tabPathOf(message.payload.tab, message.payload.path);
        if (path !== null) openWebTab(path);
        break;
      }
      case 'error.report':
        // 웹 오류는 코드만 온다(메시지·스택·URL 없음). DSN 없는 빌드(개발)는 Sentry가 보내지 않는다.
        if (__DEV__) console.info('[web-tab] web error', message.payload.code);
        reportWebError({ tab, ...message.payload });
        break;
    }
  }

  /** WebView를 다시 만들었다(재시도·프로세스 종료): 이전 문서의 브리지 상태를 버린다. */
  function onReload() {
    bridgeStartedRef.current = false;
    tokenSentRef.current = false;
    navStateRef.current = null;
    pendingBackIdRef.current = null;
  }

  /** 첫 렌더 전에 웹이 읽는 표시 값(테마·언어). 토큰은 절대 넣지 않는다. `WebScreen`은 마운트·재시도 때만 이 값을 읽는다. */
  // mock 모드에서만 웹 dev 더미 시나리오를 고른다(`devScenario`, 웹 운영 빌드는 무시).
  const devScenario = useMockDevScenario();
  const initialQuery = { theme: scheme, lang: language, ...(devScenario ? { devScenario } : {}) };

  return { initialPath, rootPath: WEB_TAB_ROOTS[tab], controllerRef, initialQuery, onMessage, onReload };
}
