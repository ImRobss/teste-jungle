/**
 * Lighthouse: home and NFT detail × mobile and desktop × 3 runs, on the production build with the
 * mocks on. Writes the HTML/JSON reports and `lighthouse/RESULTS.md` with the median per category.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { cpus, release, totalmem, type } from 'node:os'
import { join } from 'node:path'

import { chromium } from '@playwright/test'
import { format, resolveConfig } from 'prettier'

const chrome = process.env.CHROME_PATH ?? chromium.executablePath()
const env = { ...process.env, CHROME_PATH: chrome }

function lhci(command, preset) {
  const { status } = spawnSync(`pnpm exec lhci ${command}`, {
    stdio: 'inherit',
    shell: true,
    env: { ...env, KURIO_LH_PRESET: preset },
  })
  return status ?? 1
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo']
const rows = []
let tools
let failed = false
for (const preset of ['mobile', 'desktop']) {
  const dir = join('lighthouse', 'reports', preset)
  rmSync(dir, { recursive: true, force: true })
  if (lhci('collect', preset) !== 0) process.exit(1)
  if (lhci('assert', preset) !== 0) failed = true
  if (lhci('upload', preset) !== 0) process.exit(1)
  // Holds absolute paths of this machine.
  rmSync(join(dir, 'manifest.json'), { force: true })
  const byPath = new Map()
  for (const file of existsSync(dir) ? readdirSync(dir) : []) {
    if (!file.endsWith('.json')) continue
    const lhr = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    tools = { lighthouse: lhr.lighthouseVersion, chrome: lhr.environment.hostUserAgent }
    const path = new URL(lhr.finalDisplayedUrl).pathname
    byPath.set(path, [...(byPath.get(path) ?? []), lhr])
  }
  for (const [path, runs] of byPath) {
    const score = (id) => Math.round(median(runs.map((r) => r.categories[id].score)) * 100)
    const metric = (id) => median(runs.map((r) => r.audits[id].numericValue))
    rows.push([
      path,
      preset,
      runs.length,
      ...CATEGORIES.map(score),
      `${(metric('largest-contentful-paint') / 1000).toFixed(2)} s`,
      metric('cumulative-layout-shift').toFixed(3),
      `${Math.round(metric('total-blocking-time'))} ms`,
    ])
  }
}

const header = ['Página', 'Perfil', 'Medições', 'Perf', 'A11y', 'BP', 'SEO', 'LCP', 'CLS', 'TBT']
const line = (cells) => `| ${cells.join(' | ')} |`
const version = /Chrome\/([\d.]+)/.exec(tools?.chrome ?? '')?.[1] ?? '?'
const markdown = `# Lighthouse: medianas

Gerado por \`pnpm lighthouse\` em ${new Date().toISOString()}. Cada célula é a mediana das medições.
Metas: Perf ≥ 90, A11y ≥ 95, BP ≥ 95, SEO ≥ 90.

${line(header)}
${line(header.map(() => '---'))}
${rows.map(line).join('\n')}

## Ambiente

- Lighthouse ${tools?.lighthouse} · Chrome ${version} (headless) · Node ${process.version}
- ${type()} ${release()} · ${cpus()[0]?.model.trim()} (${cpus().length} threads) · ${Math.round(totalmem() / 2 ** 30)} GB
- Build de produção (\`vite preview\`), cenário \`default\`, mocks ativos, storage limpo a cada medição
- Emulação e throttling padrão de cada perfil do Lighthouse (simulado)

Relatórios HTML e JSON em \`lighthouse/reports\`.
`
const out = join('lighthouse', 'RESULTS.md')
writeFileSync(out, await format(markdown, { ...(await resolveConfig(out)), parser: 'markdown' }))
process.exit(failed ? 1 : 0)
