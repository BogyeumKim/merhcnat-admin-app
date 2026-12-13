/** 설정 feature의 쿼리 키. */
export const settingsQueryKeys = {
  all: ['settings'] as const,
  pushPermission: () => [...settingsQueryKeys.all, 'push-permission'] as const,
};
