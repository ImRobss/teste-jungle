/**
 * Lighthouse CI: home + NFT detail, 3 runs each, against the production build with mocks on.
 * `scripts/lighthouse.mjs` runs both presets (KURIO_LH_PRESET) and extracts the medians.
 */
const preset = process.env.KURIO_LH_PRESET === 'mobile' ? 'mobile' : 'desktop'

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'pnpm preview --port 4180 --strictPort',
      startServerReadyPattern: 'Local',
      url: ['http://localhost:4180/', 'http://localhost:4180/nft/kurio-042'],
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
