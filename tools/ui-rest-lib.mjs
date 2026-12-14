// The pure rules of tools/ui-rest.mjs, apart from it so that tests/ui-rest.test.ts can hold them without a browser.

/**
 * Rows 130 and 137: what the bytes of the page of 1 sample and of the page of 4 say of the buffer the samples are
 * summed in. It holds on one finding alone: the page of 1 holds less than the page of 4 by exactly that buffer, as
 * the picture's size gives it (width by height by 8 bytes). The same number at both pages is told by name and is a
 * fail since row 137: the buffer was then made before a frame of more than one sample asked for it.
 */
export function stillBuffer(bytes1, bytes4, drawn1, drawn4) {
  if (!bytes1 || !bytes4 || !drawn1 || !drawn4) return { ok: false, found: null, told: 'not read: the bytes or the picture\'s size of one of the two pages' };
  const buffer = drawn4.width * drawn4.height * 8;
  const less = bytes4.bytes - bytes1.bytes;
  const head = `${bytes1.bytes} at 1 and ${bytes4.bytes} at 4 in all; render buffers ${bytes1.bufferBytes} and ${bytes4.bufferBytes}; the picture ${drawn4.width} by ${drawn4.height}, so the buffer is ${buffer} bytes`;
  if (drawn1.width !== drawn4.width || drawn1.height !== drawn4.height) return { ok: false, found: null, told: `${head}; the two pages' pictures are not of one size (${drawn1.width} by ${drawn1.height} at 1)` };
  if (bytes1.bufferBytes !== bytes4.bufferBytes) return { ok: false, found: null, told: `${head}; NEITHER: the render buffers differ` };
  if (less === 0) return { ok: false, found: 'same', told: `${head}; FOUND: THE SAME NUMBER, A FAIL SINCE ROW 137 (the buffer is held on the page of one sample too: made before a frame of more than one sample asked for it)` };
  if (less === buffer) return { ok: true, found: 'less', told: `${head}; FOUND: LESS AT 1 BY EXACTLY THE BUFFER (it is made by the first frame of more than one sample)` };
  return { ok: false, found: null, told: `${head}; NEITHER: the page of 1 holds ${less} bytes less than the page of 4` };
}
