// Android: 시스템 글꼴 크기(`fontScale`)·굵은 텍스트(`fontWeightAdjustment`, API 31+) 변경에 MainActivity를 다시 만들지 않는다.
// Expo SDK 58 템플릿 기본 `configChanges`에는 uiMode(다크 모드)·screenSize/smallestScreenSize/screenLayout/orientation
// (폴더블 접기·펼치기, 창 크기, 회전)·locale 등은 있지만 이 둘이 없다. 그래서 바꾸면 Activity가 재생성되어 같은 JS 런타임에
// 루트가 새로 마운트된다: 탭이 홈으로 돌아가고 WebView 탭이 다시 로드되며, 개발 빌드에서는 이전 루트의 정리 전에 새 루트가
// 등록해 expo-router가 "configured linking in multiple places" 오류를 띄운다.
// 재생성 없이 반영되는 경로: 네이티브 텍스트는 RN `onConfigurationChanged` 재레이아웃(`enableFontScaleChangesUpdatingLayout`),
// JS `useWindowDimensions().fontScale`(→ WebView `textZoom`)은 RN `DeviceInfoModule`이 resume 때 갱신한다. 앱이 앞에 있는 채로
// 글꼴을 바꾸면(폴더블 분할 화면) 다음 resume 때 반영된다(알려진 제한).
// `density`(디스플레이 크기)는 넣지 않는다: RN 화면 배율이 surface 시작 때 정해져 재생성이 더 안전하다.
const { withAndroidManifest, AndroidConfig } = require('expo/config-plugins');

const EXTRA_CONFIG_CHANGES = ['fontScale', 'fontWeightAdjustment'];

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withAndroidConfigChanges = (config) =>
  withAndroidManifest(config, (cfg) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(cfg.modResults);
    const current = (activity.$['android:configChanges'] ?? '').split('|').filter(Boolean);
    const merged = [...current, ...EXTRA_CONFIG_CHANGES.filter((change) => !current.includes(change))];
    activity.$['android:configChanges'] = merged.join('|');
    return cfg;
  });

module.exports = withAndroidConfigChanges;
