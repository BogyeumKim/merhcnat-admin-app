import type { Language } from '@/shared/i18n';

/** 공지 feature의 쿼리 키. */
export const noticeQueryKeys = {
  all: ['notices'] as const,
  /** 언어별: 요청에 `Accept-Language`가 실린다(홈 요약과 같다). */
  popup: (language: Language) => [...noticeQueryKeys.all, 'popup', language] as const,
};
