#!/usr/bin/env node
// Stop: se há código alterado e não commitado, roda typecheck + lint.
// Se falhar, impede o Claude de encerrar o turno e devolve os erros (saída 2).
import { readFileSync, existsSync } from 'node:fs'
import { execSync } from 'node:child_process'
import path from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8') || '{}')
// Evita loop: se já estamos num retorno forçado por este hook, deixa encerrar.
if (input.stop_hook_active) process.exit(0)

const dir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()
const pkgPath = path.join(dir, 'package.json')
if (!existsSync(pkgPath)) process.exit(0) // projeto ainda não criado

const run = (c) => execSync(c, { cwd: dir, stdio: 'pipe', encoding: 'utf8', timeout: 170_000 })

let changed = ''
try {
  changed = run('git status --porcelain -- src e2e')
} catch {
  process.exit(0) // ainda não é repositório git
}
if (!/\.[cm]?[tj]sx?\s*$/m.test(changed)) process.exit(0)

const scripts = JSON.parse(readFileSync(pkgPath, 'utf8')).scripts ?? {}
const failures = []
for (const s of ['typecheck', 'lint']) {
  if (!scripts[s]) continue
  try {
    run(`pnpm -s ${s}`)
  } catch (e) {
    const out = `${e.stdout ?? ''}${e.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n')
    failures.push(`$ pnpm ${s}\n${out}`)
  }
}

if (failures.length) {
  process.stderr.write(
    'Guardrail: há código alterado com erros. Corrija antes de encerrar.\n\n' +
      failures.join('\n\n') +
      '\n',
  )
  process.exit(2)
}
process.exit(0)
