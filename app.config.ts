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
    bundleIdentifier: 'com.mmsmobile',
    googleServicesFile: './GoogleService-Info.plist',
    buildNumber: '1'
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png'
    },
    predictiveBackGestureEnabled: false,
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
        color: '#ff003a'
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
