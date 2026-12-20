#!/usr/bin/env node
/**
 * Verifies that React Compiler can optimize every component/hook in the project (the compiler is on via
 * `experiments.reactCompiler`). A function it cannot compile ("bail-out") silently loses automatic memoization,
 * which includes the caching of inline `style` objects. Run: `npm run check:compiler`.
 * `npx expo lint`(eslint-plugin-react-hooks 7) does not replace this: its preset leaves the compiler's `todo`/`invariant`
 * bail-outs off (e.g. `try` without `catch` in a component compiles to nothing and lint stays silent).
 * 공식 `react-compiler-healthcheck`(1.0.0)로 바꾸지 않는다: `try`(catch 없음) 같은 `todo` bail-out을 세지도 보고하지도 않는다(2026-12-20 확인).
 * Frozen screen backups (`legacy-YYYYMMDD/`) are skipped, like the `ignores` in eslint.config.js.
 * Dependencies (devDependencies): @babel/core, @babel/preset-typescript, @babel/plugin-syntax-jsx, babel-plugin-react-compiler.
 */
const babel = require('@babel/core');
const fs = require('node:fs');
const path = require('node:path');

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]
  );

const files = walk('src').filter(
  (file) => /\.tsx?$/.test(file) && !file.endsWith('.d.ts') && !file.split(path.sep).some((part) => part.startsWith('legacy-'))
);

let compiled = 0;
const problems = [];

for (const file of files) {
  const events = [];
  try {
    babel.transformSync(fs.readFileSync(file, 'utf8'), {
      filename: file,
      babelrc: false,
      configFile: false,
      presets: [['@babel/preset-typescript', { isTSX: file.endsWith('x'), allExtensions: true }]],
      plugins: [['babel-plugin-react-compiler', { logger: { logEvent: (_name, event) => events.push(event) } }], '@babel/plugin-syntax-jsx'],
    });
  } catch (error) {
    problems.push(`${file}: transform failed: ${String(error.message).split('\n')[0]}`);
    continue;
  }
  compiled += events.filter((event) => event.kind === 'CompileSuccess').length;
  for (const event of events) {
    if (event.kind === 'CompileError' || event.kind === 'CompileSkip' || event.kind === 'PipelineError') {
      problems.push(`${file}: ${event.kind} ${event.detail?.reason ?? event.reason ?? ''}`.trim());
    }
  }
}

console.log(`React Compiler: ${compiled} functions compiled, ${problems.length} problem(s).`);
for (const problem of problems) console.log(`  - ${problem}`);
process.exit(problems.length === 0 ? 0 : 1);
