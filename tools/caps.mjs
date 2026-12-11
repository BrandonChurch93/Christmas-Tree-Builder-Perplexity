#!/usr/bin/env node
// npm run caps. What the workspace's own browser can draw: graphics limits, formats, sizes.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { openCapture, root } from './lib/browser.mjs';

// The Phase 0 test scene, by name: the page's own default is the designed scene.
const cap = await openCapture({ query: 'scene=test' });
try {
  const info = await cap.page.evaluate(() => window.__CTB.info());
  const more = await cap.page.evaluate(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    const ext = (n) => !!gl.getExtension(n);
    return {
      userAgent: navigator.userAgent,
      cores: navigator.hardwareConcurrency,
      memoryGb: navigator.deviceMemory ?? null,
      webgl2: !!gl,
      version: gl.getParameter(gl.VERSION),
      shading: gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
      maxRenderbufferSize: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
      maxViewport: Array.from(gl.getParameter(gl.MAX_VIEWPORT_DIMS)),
      maxTextureUnits: gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS),
      maxVertexUniforms: gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS),
      maxDrawBuffers: gl.getParameter(gl.MAX_DRAW_BUFFERS),
      anisotropy: ext('EXT_texture_filter_anisotropic'),
      floatLinear: ext('OES_texture_float_linear'),
      colorBufferFloat: ext('EXT_color_buffer_float'),
      colorBufferHalfFloat: ext('EXT_color_buffer_half_float'),
      floatBlend: ext('EXT_float_blend'),
      s3tc: ext('WEBGL_compressed_texture_s3tc'),
      etc: ext('WEBGL_compressed_texture_etc'),
      astc: ext('WEBGL_compressed_texture_astc'),
      bptc: ext('EXT_texture_compression_bptc'),
      multiDraw: ext('WEBGL_multi_draw'),
      webgpu: 'gpu' in navigator,
    };
  });
  // The largest picture that draws: try 4K in one piece.
  const uhd = await cap.page.evaluate(async () => {
    const size = window.__CTB.setFormat('uhd');
    const r = await window.__CTB.still({ samples: 1 });
    return { size, ms: Math.round(r.ms), ok: r.width === size.width && r.height === size.height };
  });
  const out = { measuredAt: new Date().toISOString(), graphics: info.graphics, three: info.three, counts: info.counts, limits: { maxTextureSize: info.maxTextureSize, max3dTextureSize: info.max3dTextureSize, maxSamples: info.maxSamples }, ...more, uhdInOnePiece: uhd, errors: cap.errors };
  mkdirSync(join(root, 'out', 'work'), { recursive: true });
  writeFileSync(join(root, 'out', 'work', 'caps.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
} finally {
  await cap.close();
}
