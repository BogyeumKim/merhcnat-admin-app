// jest-expo 프리셋 다음에 실행: 릴리스 빌드 동작(`__DEV__ = false`)과 더미 환경 변수로 검사한다.
Object.assign(globalThis, { __DEV__: false });
process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.example.test';
process.env.EXPO_PUBLIC_WEB_BASE_URL = 'https://web.example.test/web';
