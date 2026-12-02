#!/usr/bin/env node
// PreToolUse (Edit|Write|MultiEdit): bloqueia código que quebra as regras do desafio.
// Saída 2 = bloqueia e devolve o motivo ao Claude. Saída 0 = segue.
import { readFileSync } from 'node:fs'
import path from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8') || '{}')
const ti = input.tool_input ?? {}
const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()

const abs = ti.file_path ?? ''
const rel = path.relative(projectDir, abs).split(path.sep).join('/')

// Texto novo que está sendo escrito (Write, Edit ou MultiEdit)
const added = [
  ti.content,
  ti.new_string,
  ...(Array.isArray(ti.edits) ? ti.edits.map((e) => e.new_string) : []),
]
  .filter(Boolean)
  .join('\n')

const violations = []
const rule = (cond, msg) => cond && violations.push(msg)

const inSrc = rel.startsWith('src/')
const inMocks = rel.startsWith('src/mocks/')
const inE2E = rel.startsWith('e2e/')
const isUnitTest = /\.(test|spec)\.[tj]sx?$/.test(rel) && !inE2E
const isCode = /\.[cm]?[tj]sx?$/.test(rel)

if (isCode && inSrc && !inMocks && !isUnitTest) {
  // 1. Mocks só na camada de rede
  const isBootstrap = rel === 'src/main.tsx' || rel === 'src/main.ts'
  rule(
    /from\s+['"](msw|msw\/[^'"]*|@mswjs\/[^'"]*|@faker-js\/[^'"]*)['"]/.test(added),
    'MSW/faker só podem ser importados dentro de src/mocks/. Componentes, hooks e o cliente Axios não podem ter dados fictícios (CHALLENGE §6).',
  )
  rule(
    /from\s+['"](@\/mocks|(\.\.?\/)+mocks)(\/[^'"]*)?['"]/.test(added),
    'Import estático de src/mocks fora da camada de mocks. Só src/main.tsx pode carregar os mocks, e via import() dinâmico condicionado a VITE_ENABLE_MOCKS.',
  )
  rule(
    !isBootstrap && /import\(\s*['"](@\/mocks|(\.\.?\/)+mocks)/.test(added),
    'Só src/main.tsx pode fazer import() dos mocks.',
  )
  rule(
    /window\.__mock\b|__mock\./.test(added),
    'window.__mock é API de controle do mock (testes e painel dev, que mora em src/mocks/devtools). A UI não pode chamá-la: eventos simulados direto na UI são eliminatórios.',
  )
  rule(
    /['"`]\/assets\/nfts\//.test(added),
    'Caminho de imagem de NFT fixo no código. A URL da imagem deve vir da resposta da API (fixtures em src/mocks).',
  )

  // 2. Transporte: REST só via Axios centralizado, socket só no módulo realtime
  rule(
    /(^|[^.\w])fetch\s*\(/m.test(added),
    'Use Axios (src/shared/api) para REST, não fetch() (CHALLENGE §4).',
  )
  rule(
    !rel.startsWith('src/shared/api/') &&
      /from\s+['"]axios['"]/.test(added) &&
      /axios\.create|axios\.(get|post|put|patch|delete)\(/.test(added),
    'Crie/chame Axios só em src/shared/api/. Features usam a instância exportada (apiClient).',
  )
  rule(
    !rel.startsWith('src/shared/realtime/') && /from\s+['"]socket\.io-client['"]/.test(added),
    'socket.io-client só pode ser importado em src/shared/realtime/. Há um único socket por sessão.',
  )

  // 3. Dinheiro: ETH é string decimal, conta com big.js
  rule(
    /(parseFloat|Number|parseInt)\s*\([^)]*\b(price|amount|total|subtotal|fee|fees|discount|eth|wei|value)\w*/i.test(
      added,
    ),
    'Conversão numérica em valor monetário. ETH trafega como string decimal e as contas usam big.js (src/shared/money) (CHALLENGE §3 Carrinho).',
  )
  rule(
    /\.toFixed\(\s*\d+\s*\)/.test(added) && /\b(price|amount|total|eth)\w*/i.test(added),
    'toFixed em valor monetário. Use os helpers de src/shared/money para formatar ETH.',
  )

  // 4. Cache: nada de dados privados com queryKey sem escopo de usuário
  rule(
    /queryKey\s*:\s*\[\s*['"](favorites|cart|orders|profile|wallets|session)['"]\s*\]/.test(added),
    'queryKey de dado privado sem escopo de usuário. Use as factories de src/shared/query/keys.ts (incluem userId) para não vazar dados entre usuários.',
  )
}

if (isCode && inE2E) {
  rule(/\b(test|it|describe)\.only\s*\(/.test(added), 'Remova .only dos testes E2E.')
  rule(
    /\b(test|it|describe)\.(skip|fixme)\s*\(/.test(added),
    'Não pule testes E2E. Se um teste não passa, corrija o código ou pergunte ao usuário.',
  )
  rule(
    /waitForTimeout\s*\(/.test(added),
    'waitForTimeout deixa o teste instável. Use expect(...).toBeVisible()/toHaveText(), page.clock ou o controle de latência do mock.',
  )
  rule(
    /__queryClient|setQueryData|invalidateQueries/.test(added),
    'Testes E2E não podem mexer no cache do React Query. Observe a UI e use os handlers MSW / socket via window.__mock (CHALLENGE §9).',
  )
}

if (violations.length) {
  process.stderr.write(
    `Guardrail bloqueou a edição de ${rel || abs}:\n- ${violations.join('\n- ')}\n` +
      'Ajuste o código para seguir a regra. Se a regra estiver errada neste caso, explique ao usuário e peça para ele liberar.\n',
  )
  process.exit(2)
}
process.exit(0)
