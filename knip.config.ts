import { createKnipConfig } from '@syntopica/quality-config/knip'

export default createKnipConfig({
  framework: 'ts-package',
  includeEntryExports: false,
  entry: [
    // The esbuild entry points in build.mjs.
    'src/background/service-worker.ts',
    'src/content/{capture-page,x-collector,x-page-hook}.ts',
    'src/offscreen/offscreen.ts',
    'src/options/options.ts',
    'src/popup/popup.ts',
    'e2e/**/*.e2e.ts',
  ],
})
