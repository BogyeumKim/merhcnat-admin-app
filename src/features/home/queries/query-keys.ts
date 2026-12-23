import type { Language } from '@/shared/i18n';

/** 홈 feature의 쿼리 키. 컴포넌트에 문자열 배열을 직접 쓰지 않는다(`.claude/rules/data-fetching.md`). */
export const homeQueryKeys = {
  all: ['home'] as const,
  /** 언어별: 요청에 `Accept-Language`가 실려 서버(와 더미)의 표시 문구가 언어마다 다르다. 언어를 바꾸면 다시 가져온다. */
  summary: (language: Language) => [...homeQueryKeys.all, 'summary', language] as const,
  unreadCount: () => [...homeQueryKeys.all, 'unread-count'] as const,
};
