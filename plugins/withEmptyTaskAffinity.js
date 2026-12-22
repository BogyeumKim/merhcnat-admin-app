// Android 10 이하: 다른 앱이 이 앱의 작업(task)에 자기 화면을 끼워 넣지 못하게 MainActivity의 taskAffinity를 비운다.
// 빈 문자열 = "어떤 작업에도 속하지 않음"(Android `<activity>` 문서). Android 11+는 OS가 막는다.
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withEmptyTaskAffinity = (config) =>
  withAndroidManifest(config, (cfg) => {
    AndroidConfig.Manifest.getMainActivityOrThrow(cfg.modResults).$['android:taskAffinity'] = '';
    return cfg;
  });

module.exports = withEmptyTaskAffinity;
