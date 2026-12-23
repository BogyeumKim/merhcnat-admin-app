/** 저장되는 모든 설정 키는 여기에 둔다(평문 SQLite). 민감 값(기기 비밀키)은 expo-secure-store, 로그인 토큰은 저장하지 않는다(메모리 전용). */
export const STORAGE_KEYS = {
  language: 'preferences.language',
  /** 화면 모드 'auto' | 'light' | 'dark'. */
  themePreference: 'preferences.theme',
  /** 홈 금액이 가려져 있으면 '1'(계산대에서의 프라이버시). */
  hideAmounts: 'home.hideAmounts',
  /** `{ date, ids }`: 오늘 하루 숨긴 로그인 공지(`features/notices`). */
  noticeHiddenToday: 'notices.hiddenToday',
  /** `{ [계정 구분값]: 공지 id[] }`: [확인]한 필수 공지(`features/notices`). 계정 구분값은 `analyticsId` 또는 아이디 해시(원문 아님). */
  noticeAcknowledged: 'notices.acknowledged',
  /** 이 설치에서 이전 설치의 기기 값(SecureStore)을 정리했으면 '1'. 앱 삭제 때 함께 지워진다(`features/auth`). */
  installMarker: 'install.marker',
  /** 로그인 후 생체 인증 등록 제안에서 "다시 보지 않기"를 고른 계정 구분값(해시). 기기에만 두며 앱 삭제 때 함께 지워진다(`features/auth`). */
  biometricOfferDeclined: 'auth.biometricOfferDeclined',
  /** 서버가 증명을 받아들인 iOS App Attest 키 ID(비밀 아님, Secure Enclave 키의 이름). 설치마다 새 키(앱 삭제 때 함께 지워진다, `features/auth`). */
  appAttestKeyId: 'integrity.appAttestKeyId',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];
