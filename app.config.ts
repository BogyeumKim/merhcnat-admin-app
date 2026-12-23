import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Sentry 네이티브 초기화(앱 시작 직후·JS 로드 전 크래시 수집, 2026-12-13 사용자 승인).
 * DSN은 저장소에 두지 않는다: prebuild 환경에 `EXPO_PUBLIC_SENTRY_DSN`이 있을 때만(prebuild는 `.env.production*`을 읽지 않으므로 출시용은
 * 로컬 `npm run prebuild:release`·EAS 환경 변수로 넘김, `docs/architecture/api-conventions.md` §9) 플러그인이 `sentry.options.json`(git 제외)을 만들고 `useNativeInit`으로
 * AppDelegate·MainApplication에 시작 코드를 넣는다. DSN이 없으면(개발) 네이티브 초기화도 파일도 없고, 남은 파일은 지운다.
 * 값은 JS `initSentry()`(`shared/observability/sentry.ts`)와 같게 둔다: JS가 시작되면 SDK가 JS 옵션을 이 값 위에 합쳐 다시 초기화한다.
 */
const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN || undefined;

const sentryProject = { url: 'https://sentry.io/', organization: 'korpay-za', project: 'merchant-app' };

const sentryPlugin: [string, object] = [
  '@sentry/react-native/expo',
  sentryDsn
    ? {
        ...sentryProject,
        useNativeInit: true,
        options: {
          dsn: sentryDsn,
          environment: 'production',
          sampleRate: 1.0,
          tracesSampleRate: 0.1,
          sendDefaultPii: false,
          attachScreenshot: false,
          attachViewHierarchy: false,
          enableAutoSessionTracking: false,
          replaysSessionSampleRate: 0,
          replaysOnErrorSampleRate: 0,
        },
      }
    : sentryProject,
];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'korpay-merchant-admin',
  slug: 'korpay-merchant-admin',
  version: '2.0.0',
  orientation: 'default',
  icon: './assets/images/icon.png',
  scheme: 'korpaymerchantadmin',
  userInterfaceStyle: 'automatic',
  ios: {
    icon: './assets/expo.icon',
    infoPlist: {
      CFBundleLocalizations: [
        'ko',
        'en'
      ],
      UIViewControllerBasedStatusBarAppearance: true,
      LSApplicationQueriesSchemes: [
        'cydia',
        'sileo',
        'zbra',
        'filza',
        'undecimus',
        'activator'
      ]
    },
    // App Attest(로그인 기기 무결성). Xcode가 capability를 추가할 때와 같은 값: 개발 빌드는 sandbox, TestFlight·App Store 배포는
    // Apple이 이 값을 무시하고 production을 쓴다(Apple 문서). App ID에 App Attest capability가 있어야 실기기 서명이 된다.
    entitlements: {
      'com.apple.developer.devicecheck.appattest-environment': 'development'
    },
    bundleIdentifier: 'com.mmsmobile',
    googleServicesFile: './GoogleService-Info.plist',
    buildNumber: '1'
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#FFFFFF',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png'
    },
    predictiveBackGestureEnabled: false,
    // 앱 데이터(SecureStore 기기 ID, SQLite)를 adb/클라우드 백업으로 빼내거나 다른 기기에 복원하지 않는다(보안 점검 L4).
    allowBackup: false,
    // 라이브러리 매니페스트가 넣는 권한 중 쓰지 않는 것: 다른 앱 위 그리기(RN 개발 오버레이), 외부 저장소(Glide·expo-file-system의
    // 로컬 파일 읽기, 앱은 번들·원격 이미지만 쓴다). 병합 매니페스트에 `tools:node="remove"`로 들어간다.
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE'
    ],
    package: 'com.korpay.mms',
    googleServicesFile: './google-services.json',
    versionCode: 42
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#FFFFFF',
        image: './assets/images/splash-logo.png',
        imageWidth: 150,
        dark: {
          backgroundColor: '#0B0F19',
          image: './assets/images/splash-logo-dark.png'
        }
      }
    ],
    'expo-sqlite',
    'expo-secure-store',
    [
      'expo-local-authentication',
      {
        faceIDPermission: '생체 인증 로그인과 민감한 정보를 보이기 전에 본인인지 확인하기 위해 Face ID를 사용합니다.'
      }
    ],
    [
      'expo-localization',
      {
        supportedLocales: {
          ios: [
            'ko',
            'en'
          ],
          android: [
            'ko',
            'en'
          ]
        }
      }
    ],
    [
      'expo-notifications',
      {
        // Android 상태 표시줄 작은 아이콘: 흰 Korpay 심볼 + 투명 배경(96px, 알파만 사용). iOS는 항상 앱 아이콘을 쓴다.
        icon: './assets/images/notification-icon.png',
        color: '#ff003a',
        // channelId 없이 온 FCM 푸시가 OS 기본 "기타" 채널을 새로 만들지 않고 공지 채널로 가게 한다(`shared/lib/notification-channels.ts`).
        defaultChannel: 'notice'
      }
    ],
    'expo-image',
    [
      'expo-navigation-bar',
      {
        enforceContrast: false
      }
    ],
    './plugins/withReleaseAts',
    './plugins/withUploadSigning',
    [
      '@sbaiahmed1/react-native-biometrics',
      {
        faceIDPermission: false
      }
    ],
    sentryPlugin,
    ...(sentryDsn ? [] : ['./plugins/withoutSentryOptionsFile']),
    '@react-native-firebase/app',
    [
      '@react-native-firebase/analytics',
      {
        ios: {
          withoutAdIdSupport: true
        }
      }
    ],
    [
      'expo-build-properties',
      {
        ios: {
          useFrameworks: 'dynamic'
        },
        // 릴리스에서 쓰지 않는 리소스를 뺀다(Google 권장). R8(코드 축소·난독화)은 Expo 58 기본값이 이미 켜짐이지만, 플러그인이 둘을 함께 적게 한다.
        android: {
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true
        }
      }
    ]
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true
  },
  platforms: [
    'ios',
    'android'
  ]
});
