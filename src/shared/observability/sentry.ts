import * as Sentry from '@sentry/react-native';
import { useNavigationContainerRef } from 'expo-router';
import { useEffect } from 'react';

import type { ErrorCode } from '@/shared/api/errors';
import { env } from '@/shared/config/env';

import { isSentryEvent, scrubBreadcrumb, scrubEvent, supportCodeOf } from './sentry-policy';

/** 화면 이동 성능(화면 표시 시간 포함)을 잰다. 경로 파라미터는 `sendDefaultPii: false`라 SDK가 붙이지 않는다. */
const navigationIntegration = Sentry.reactNavigationIntegration({ enableTimeToInitialDisplay: true });

/**
 * 오류·크래시와 성능(앱 시작·화면 이동·화면 끊김·API 시간)을 보고한다. 개인정보는 앱 밖으로 보내지 않는다.
 * DSN이 없으면(개발·DSN 발급 전) `enabled: false`로 초기화만 한다: `Sentry.wrap`이 init 전에 불리면 경고가 난다.
 * 성능 표본은 운영 10%, 개발 100%. 프로파일링·세션 리플레이·스크린샷·뷰 계층·세션 추적은 끈다.
 * `tracePropagationTargets: []`라 우리 서버로 추적 헤더를 보내지 않는다(서버 연결은 응답 `X-Request-Id`로 한다).
 * 같은 오류 반복은 기본 `dedupeIntegration`이 거른다(`integrations` 배열은 기본 목록에 합쳐질 뿐 대체하지 않는다).
 */
export function initSentry(): void {
  Sentry.init({
    dsn: env.sentryDsn,
    enabled: Boolean(env.sentryDsn),
    environment: __DEV__ ? 'development' : 'production',
    sampleRate: 1.0,
    tracesSampleRate: __DEV__ ? 1.0 : 0.1,
    sendDefaultPii: false,
    tracePropagationTargets: [],
    attachScreenshot: false,
    attachViewHierarchy: false,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    // 세션(릴리스 상태)은 기기 설치 식별자를 함께 보내므로 끈다.
    enableAutoSessionTracking: false,
    integrations: [Sentry.breadcrumbsIntegration({ console: false }), navigationIntegration],
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSend: scrubEvent,
    beforeSendTransaction: scrubEvent,
  });
}

/** 루트 레이아웃에서 한 번: expo-router 내비게이션 컨테이너를 화면 이동 성능 측정에 연결한다. */
export function useSentryNavigation(): void {
  const ref = useNavigationContainerRef();
  useEffect(() => {
    navigationIntegration.registerNavigationContainer(ref);
  }, [ref]);
}

/** 이미 보고한 렌더 오류 → 오류 코드. 같은 오류를 다시 그려도(StrictMode 이중 렌더, 리렌더) 한 번만 보낸다. */
const reportedRenderErrors = new WeakMap<Error, string | undefined>();

/**
 * 경계가 잡은 렌더 오류를 한 번만 보고하고 문의용 오류 코드(이벤트 ID 앞 8글자, 태그 `support_code`)를 돌려준다.
 * 오류 객체마다 결과가 고정이라 렌더 중에 불러도 된다(effect + setState로 한 번 더 그리지 않는다).
 * 보내지 않는 빌드(DSN 없음)는 Sentry에 없는 ID라 코드를 보이지 않도록 `undefined`.
 */
export function reportRenderError(error: Error): string | undefined {
  if (!reportedRenderErrors.has(error)) {
    const eventId = Sentry.captureException(error);
    reportedRenderErrors.set(error, Sentry.getClient()?.getOptions().enabled ? supportCodeOf(eventId) : undefined);
  }
  return reportedRenderErrors.get(error);
}

/** 로그인 사용자: 서버가 준 무작위 `analyticsId`(UUID)만 쓴다(`scrubEvent`가 다른 값은 버림). 없으면(이전 서버) 비운다. */
export function setSentryUser(analyticsId: string | undefined): void {
  Sentry.setUser(analyticsId ? { id: analyticsId } : null);
}

/** 성공한 API 호출 요약(쿼리 없는 경로, 서버 traceId). 오류 이벤트 앞의 흐름을 보여준다. */
export function reportApiSuccess({ method, path, status, serverTraceId }: Omit<ApiFailure, 'code'>): void {
  Sentry.addBreadcrumb({ category: 'api', level: 'info', data: { method, path, status, server_trace_id: serverTraceId } });
}

type ApiFailure = {
  method: string;
  /** 쿼리를 뗀 경로. */
  path: string;
  status: number;
  code: ErrorCode;
  serverTraceId?: string;
};

/** API 실패는 모두 breadcrumb로 남기고, 서버 장애(5xx, 점검 제외)와 계약 위반(`INVALID_RESPONSE`)만 이벤트로 보낸다. 서버 `detail`은 보내지 않는다. */
export function reportApiFailure({ method, path, status, code, serverTraceId }: ApiFailure): void {
  Sentry.addBreadcrumb({
    category: 'api',
    level: 'warning',
    data: { method, path, status, code, server_trace_id: serverTraceId },
  });
  if (!isSentryEvent({ status, code })) return;
  Sentry.captureMessage(`API ${status} ${code}`, {
    level: 'error',
    tags: { server_trace_id: serverTraceId, api_code: code, api_status: status },
    fingerprint: ['api', method, path, String(status), code],
  });
}

type WebError = {
  /** 보낸 웹 탭(앱 탭 라우트 이름). */
  tab: string;
  /** 브리지 스키마가 검증한 웹 오류 코드(`WEB_ERROR_CODES`). */
  code: string;
  webVersion: string;
  apiStatus?: number;
  apiCode?: string;
};

/** 웹이 브리지 `error.report`로 알린 오류(코드만, 경로·메시지·스택 없음). 같은 오류 반복은 웹이 10초에 한 번으로 거른다. */
export function reportWebError({ tab, code, webVersion, apiStatus, apiCode }: WebError): void {
  Sentry.captureMessage(`web ${code}`, {
    level: 'error',
    tags: { web_tab: tab, web_code: code, web_version: webVersion, api_status: apiStatus, api_code: apiCode },
    fingerprint: ['web', code, String(apiStatus ?? ''), apiCode ?? ''],
  });
}
