// Android: 출시(release) 빌드를 공개된 디버그 키가 아니라 업로드 키로 서명한다(사용법 `docs/architecture/android-signing.md`).
// 키 위치·별칭·비밀번호는 저장소가 아니라 `~/.gradle/gradle.properties`에서 읽는다(React Native 서명 가이드와 같은 방식).
// 값이 없으면 release 빌드만 멈춘다. debug 빌드와 Gradle sync는 그대로 된다.
const { CodeGenerator, withAppBuildGradle } = require('expo/config-plugins');

// Gradle의 `android {}`는 여러 번 쓰면 합쳐지므로, 템플릿 블록을 고치지 않고 뒤에서 release 서명만 바꾼다.
const SIGNING = `def missingUploadKeys = ['KORPAY_UPLOAD_STORE_FILE', 'KORPAY_UPLOAD_STORE_PASSWORD', 'KORPAY_UPLOAD_KEY_ALIAS', 'KORPAY_UPLOAD_KEY_PASSWORD'].findAll { !findProperty(it) }
android {
    signingConfigs {
        release {
            if (!missingUploadKeys) {
                storeFile file(KORPAY_UPLOAD_STORE_FILE)
                storePassword KORPAY_UPLOAD_STORE_PASSWORD
                keyAlias KORPAY_UPLOAD_KEY_ALIAS
                keyPassword KORPAY_UPLOAD_KEY_PASSWORD
            }
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
gradle.taskGraph.whenReady { graph ->
    if (graph.hasTask("\${project.path}:preReleaseBuild") && !android.signingConfigs.release.storeFile) {
        throw new GradleException("출시(release) 빌드에 필요한 업로드 키 설정이 없습니다: \${missingUploadKeys.join(', ')}. ~/.gradle/gradle.properties에 추가하세요. 방법: docs/architecture/android-signing.md")
    }
}`;

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withUploadSigning = (config) =>
  withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = CodeGenerator.mergeContents({
      src: cfg.modResults.contents,
      newSrc: SIGNING,
      tag: 'korpay-upload-signing',
      anchor: /^dependencies \{/m,
      offset: 0,
      comment: '//',
    }).contents;
    return cfg;
  });

module.exports = withUploadSigning;
