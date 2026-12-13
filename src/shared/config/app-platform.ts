/** 서버 계약의 플랫폼 값. */
export type AppPlatform = 'IOS' | 'ANDROID';

/** `X-App-Platform` 헤더, 로그인 `device.platform`, 생체 등록 `platform`이 함께 쓴다. 대상은 iOS/Android뿐이다. */
export const APP_PLATFORM: AppPlatform = process.env.EXPO_OS === 'android' ? 'ANDROID' : 'IOS';
