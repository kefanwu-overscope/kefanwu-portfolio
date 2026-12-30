// gzip and the packed numbers of the site's own files, without the tour module that knows more than this page needs
export async function unzip(buffer) { const b = new Uint8Array(buffer); return b[0] === 0x1f && b[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : buffer; }
export { unpack } from '../../../../project-model-tour-assets-20261221.js';
