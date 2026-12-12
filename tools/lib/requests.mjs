// What a failed request on a page means for a check. A browser that plays a video ends its first request for the
// file once it has read the head of it and asks again by range for the part it plays; the page's log shows the first
// one as failed, with the browser's own word for "I ended it myself". That is no fault of the page. A file that is
// missing, a name that does not resolve, a server that hangs up: those have other words, and they stay faults.

/** The browser's word for a request it ended itself. */
export const ABORTED = 'net::ERR_ABORTED';

/**
 * A failed request, as a check should take it: null when it is the browser ending its own request for sound or
 * video, else a line that says what failed and why. `type` is the browser's kind of resource ('media' for sound and
 * video), `error` its own error text.
 */
export function requestFault({ url, type, error }) {
  const why = typeof error === 'string' && error.length > 0 ? error : 'no reason given';
  if (type === 'media' && why === ABORTED) return null;
  return `failed request: ${url} (${type || 'unknown kind'}, ${why})`;
}

/**
 * What a video on a page must show for an ended request to be passed: it has its length and a picture size, and no
 * error of its own. Returns null when it does, else a line that says what is wrong. A missing or broken file fails
 * here even where the browser's log names no failed request.
 */
export function videoFault(video, { seconds = null, within = 0.25 } = {}) {
  if (!video) return 'the page has no video';
  if (video.error) return `the video says: ${video.error}`;
  if (!(video.readyState >= 1)) return `the video never got its length (ready state ${video.readyState})`;
  if (!(video.duration > 0) || !Number.isFinite(video.duration)) return `the video has no length (${video.duration})`;
  if (!(video.width > 0 && video.height > 0)) return 'the video has no picture';
  if (seconds !== null && Math.abs(video.duration - seconds) > within) return `the video is ${video.duration} s long, not ${seconds} s`;
  return null;
}
