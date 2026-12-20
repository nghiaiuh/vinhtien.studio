import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

/** Keep development and production artifacts separate when both run locally. */
export default (phase) => ({
  distDir: process.env.NEXT_DIST_DIR || (phase === PHASE_DEVELOPMENT_SERVER ? '.next' : '.next-build'),
  devIndicators: false,
});
