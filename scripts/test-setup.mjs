// 앱 코드(.ts)를 Node에서 바로 불러오기 위한 공통 준비. 검사 스크립트 맨 위에서 import한다.
// - 확장자 없는 상대 경로·`@/` 별칭을 .ts로 찾는다(Metro와 같은 해석).
// - `expo-linking`은 순수 함수 파일(`devLaunchURL.js`)만 쓴다(네이티브 모듈 없이).
// - 전역 `URL`/`URLSearchParams`를 앱 런타임과 같은 구현(`whatwg-url-minimum`, expo winter 런타임)으로 바꾼다.
// - 릴리스 빌드(`__DEV__ = false`)와 더미 환경 변수.
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { URL as RuntimeURL, URLSearchParams as RuntimeURLSearchParams } from 'whatwg-url-minimum';

const NodeURL = URL;
const src = fileURLToPath(new NodeURL('../src/', import.meta.url));
const devLaunchUrl = pathToFileURL(fileURLToPath(new NodeURL('../node_modules/expo-linking/build/devLaunchURL.js', import.meta.url))).href;

function asTsFile(path) {
  for (const candidate of [path, `${path}.ts`, `${path}.tsx`, `${path}/index.ts`]) {
    if (/\.[cm]?[jt]sx?$/.test(candidate) && existsSync(candidate)) return candidate;
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'expo-linking') return { url: devLaunchUrl, shortCircuit: true };
    if (specifier.startsWith('@/')) {
      const file = asTsFile(src + specifier.slice(2));
      if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
    }
    if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) {
      const file = asTsFile(fileURLToPath(new NodeURL(specifier, context.parentURL)));
      if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

globalThis.URL = RuntimeURL;
globalThis.URLSearchParams = RuntimeURLSearchParams;
globalThis.__DEV__ = false;
process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.example.test';
process.env.EXPO_PUBLIC_WEB_BASE_URL = 'https://web.example.test/web';
