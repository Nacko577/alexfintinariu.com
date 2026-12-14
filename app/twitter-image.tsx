// X/Twitter uses its own image tag; reuse the Open Graph preview.
// (Route segment config like `runtime` must be declared here, not re-exported.)
export { default, alt, size, contentType } from './opengraph-image';
export const runtime = 'edge';
