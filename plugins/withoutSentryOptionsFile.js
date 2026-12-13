// DSN 없이 prebuild할 때(개발) 이전 출시용 prebuild가 남긴 `sentry.options.json`(DSN 포함, git 제외)을 지운다.
// Sentry 빌드 스크립트(iOS Run Script, Android Gradle)는 프로젝트 루트에 이 파일이 있으면 Debug를 포함한 모든 빌드에 넣는다.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withoutSentryOptionsFile = (config) =>
  ['ios', 'android'].reduce(
    (current, platform) =>
      withDangerousMod(current, [
        platform,
        (mod) => {
          fs.rmSync(path.join(mod.modRequest.projectRoot, 'sentry.options.json'), { force: true });
          return mod;
        },
      ]),
    config,
  );

module.exports = withoutSentryOptionsFile;
