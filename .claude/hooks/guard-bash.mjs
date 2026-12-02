#!/usr/bin/env node
// PreToolUse (Bash): bloqueia comandos destrutivos e pede confirmação nos sensíveis.
import { readFileSync } from 'node:fs'

const input = JSON.parse(readFileSync(0, 'utf8') || '{}')
const cmd = String(input.tool_input?.command ?? '')

const deny = [
  [/--no-verify\b/, 'Não pule hooks do git (--no-verify).'],
  [/git\s+push\b[^\n]*\s(--force|-f|--force-with-lease)\b/, 'Push forçado é proibido.'],
  [
    /git\s+reset\s+--hard\b/,
    'git reset --hard descarta trabalho. Use git stash ou um commit novo.',
  ],
  [/git\s+clean\s+-[a-z]*f/, 'git clean -f apaga arquivos não versionados.'],
  [
    /\brm\s+-[a-z]*r[a-z]*f?\s+[^\n]*\b(src|e2e|docs|public|\.claude)\b/,
    'Remoção recursiva de pasta do projeto.',
  ],
  [/git\s+checkout\s+--\s+\./, 'git checkout -- . descarta todas as alterações.'],
]

const ask = [
  [
    /(playwright\s+test|test:e2e)[^\n]*(--update-snapshots|\s-u\b)/,
    'Atualizar baselines de regressão visual muda o que conta como "certo". Confirme que a mudança visual é intencional.',
  ],
  [/git\s+push\b/, 'Push para o remoto.'],
  [/\bvercel\b[^\n]*--prod/, 'Deploy de produção na Vercel.'],
  [
    /\b(pnpm|npm|yarn)\s+(add|install\s+\S|i\s+\S|remove|rm|uninstall)\b/,
    'Mudança de dependências. Confirme que a lib é necessária e não substitui uma da stack obrigatória.',
  ],
]

for (const [re, why] of deny) {
  if (re.test(cmd)) {
    process.stderr.write(`Guardrail bloqueou o comando: ${why}\n`)
    process.exit(2)
  }
}
for (const [re, why] of ask) {
  if (re.test(cmd)) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'ask',
          permissionDecisionReason: why,
        },
      }),
    )
    process.exit(0)
  }
}
process.exit(0)
