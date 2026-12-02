/**
 * Lighthouse CI: home + NFT detail, 3 runs each, against the production build with mocks on.
 * Desktop preset by default; `LHCI_PRESET=mobile pnpm lighthouse` for the mobile run.
 * Median extraction and the full 2×2 matrix are completed in phase 9 (docs/PLANO.md).
 */
const preset = process.env.LHCI_PRESET === 'mobile' ? 'mobile' : 'desktop'

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'pnpm preview',
      startServerReadyPattern: 'Local',
      url: ['http://localhost:4173/', 'http://localhost:4173/nft/kurio-042'],
      numberOfRuns: 3,
      settings: preset === 'desktop' ? { preset: 'desktop' } : {},
    },
    assert: {
      assertions: {
        'categories:performance': ['warn', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
        'categories:best-practices': ['warn', { minScore: 0.95 }],
        'categories:seo': ['warn', { minScore: 0.9 }],
      },
    },
    upload: {
      target: 'filesystem',
      outputDir: `./lighthouse/reports/${preset}`,
    },
  },
}
