// iOS: `NSAllowsLocalNetworking`(Expo 템플릿 Info.plist 기본값)은 Metro·로컬 API용으로 Debug에만 둔다.
// Info.plist 자체는 빌드 구성별로 값을 다르게 줄 수 없으므로, Debug가 아닌 구성에서 빌드된 앱의
// Info.plist에서 키를 지우는 Run Script 단계를 추가한다. prebuild 환경 변수와 무관하게 Xcode 구성
// (Release, Archive, `expo run:ios --configuration Release`, EAS)을 그대로 따른다.
const { withXcodeProject } = require('expo/config-plugins');

const PHASE_NAME = '[Security] Strip NSAllowsLocalNetworking (non-Debug)';
const KEY = ':NSAppTransportSecurity:NSAllowsLocalNetworking';

// pbxproj 문자열로 들어가므로 줄바꿈은 `\n` 이스케이프로 쓴다(따옴표는 xcode 라이브러리가 이스케이프).
const SCRIPT = [
  'set -e',
  'if [ "$CONFIGURATION" = "Debug" ]; then exit 0; fi',
  'PLIST="$TARGET_BUILD_DIR/$INFOPLIST_PATH"',
  `if /usr/libexec/PlistBuddy -c "Print ${KEY}" "$PLIST" >/dev/null 2>&1; then`,
  `  /usr/libexec/PlistBuddy -c "Delete ${KEY}" "$PLIST"`,
  'fi',
].join('\\n');

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withReleaseAts = (config) =>
  withXcodeProject(config, (cfg) => {
    const project = cfg.modResults;
    const phases = project.hash.project.objects.PBXShellScriptBuildPhase ?? {};
    const exists = Object.values(phases).some((phase) => typeof phase === 'object' && phase.name === `"${PHASE_NAME}"`);
    if (!exists) {
      project.addBuildPhase([], 'PBXShellScriptBuildPhase', PHASE_NAME, project.getFirstTarget().uuid, {
        shellPath: '/bin/sh',
        shellScript: SCRIPT,
        // 처리된 Info.plist에 의존하게 해 Info.plist 생성 뒤에 실행되도록 순서를 보장한다.
        // outputPaths에 같은 파일을 적으면 "Multiple commands produce" 오류가 나므로 비운다.
        inputPaths: ['"$(TARGET_BUILD_DIR)/$(INFOPLIST_PATH)"'],
        alwaysOutOfDate: true,
      });
    }
    return cfg;
  });

module.exports = withReleaseAts;
