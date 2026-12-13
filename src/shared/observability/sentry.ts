import * as Sentry from '@sentry/react-native';

import type { ErrorCode } from '@/shared/api/errors';
import { env } from '@/shared/config/env';

import { isSentryEvent, scrubBreadcrumb, scrubEvent } from './sentry-policy';

/**
 * 오류·크래시 보고만 켠다(개인정보는 앱 밖으로 보내지 않는다). DSN이 없으면 초기화하지 않는다(개발·DSN 발급 전).
 * 성능 추적·세션 리플레이·스크린샷·뷰 계층·세션 추적은 끈다. `tracePropagationTargets: []`라 우리 서버로 추적 헤더를 보내지 않는다.
 * 같은 오류 반복은 기본 `dedupeIntegration`이 거른다(`integrations` 배열은 기본 목록에 합쳐질 뿐 대체하지 않는다).
 */
export function initSentry(): void {
  if (!env.sentryDsn) return;
  Sentry.init({
    dsn: env.sentryDsn,
    sampleRate: 1.0,
    sendDefaultPii: false,
    tracePropagationTargets: [],
    enableAutoPerformanceTracing: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    // 세션(릴리스 상태)은 기기 설치 식별자를 함께 보내므로 끈다.
    enableAutoSessionTracking: false,
    integrations: [Sentry.breadcrumbsIntegration({ console: false })],
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSend: scrubEvent,
  });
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
