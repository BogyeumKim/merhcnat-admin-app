import * as Application from 'expo-application';

/**
 * 사람이 보는 앱 버전 표기: "1.0.0 (42)" = 마케팅 버전 + 빌드 번호(iOS 설정 > 일반 > 정보의 "버전 26.1 (23B85)", App Store·TestFlight와 같은 형식).
 * 플랫폼 이름은 붙이지 않는다(사용자는 자기 기기를 안다, 지원 문의에서는 빌드 번호가 버전을 구분한다). 설정과 홈 하단이 같은 값을 쓴다.
 * 값이 없으면(개발 환경 일부) 있는 부분만, 둘 다 없으면 "-".
 */
export function appVersionLabel(): string {
  const version = Application.nativeApplicationVersion;
  const build = Application.nativeBuildVersion;
  if (version && build) return `${version} (${build})`;
  return version || build || '-';
}
