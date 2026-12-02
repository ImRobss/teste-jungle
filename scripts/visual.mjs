/**
 * Runs the visual regression inside the official Playwright image, on a copy of the repository
 * (the host's node_modules belong to another OS). Extra arguments go to Playwright, e.g.
 * `pnpm test:visual --update-snapshots`. Needs Docker.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const read = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'))
const playwright = read('node_modules/@playwright/test/package.json').version
const pnpm = read('package.json').packageManager
const baselines = join(root, 'e2e', '__screenshots__')
const report = join(root, 'playwright-report')
const results = join(root, 'test-results')
for (const dir of [baselines, report, results]) mkdirSync(dir, { recursive: true })

const inside = `
set -e
mkdir /work
cd /src
tar --exclude=./node_modules --exclude=./dist --exclude=./.git --exclude=./playwright-report \
  --exclude=./test-results --exclude=./e2e/__screenshots__ -cf - . | tar -xf - -C /work
cd /work
ln -s /out/baselines e2e/__screenshots__
npm install --global --silent ${pnpm}
pnpm config set store-dir /pnpm-store
pnpm install --frozen-lockfile --reporter=silent
set +e
PW_VISUAL=1 pnpm exec playwright test --grep @visual "$@"
code=$?
cp -r playwright-report/. /out/report/ 2>/dev/null
cp -r test-results/. /out/results/ 2>/dev/null
exit $code
`

const { status, error } = spawnSync(
  'docker',
  [
    'run',
    '--rm',
    '--ipc=host',
    ...['-v', `${root}:/src:ro`],
    ...['-v', `${baselines}:/out/baselines`],
    ...['-v', `${report}:/out/report`],
    ...['-v', `${results}:/out/results`],
    ...['-v', 'kurio-pnpm-store:/pnpm-store'],
    ...['-e', 'CI=1'],
    `mcr.microsoft.com/playwright:v${playwright}-noble`,
    ...['bash', '-c', inside, 'visual', ...process.argv.slice(2)],
  ],
  { stdio: 'inherit' },
)
if (error) console.error(`Docker não pôde ser executado: ${error.message}`)
process.exit(status ?? 1)
