// A failed request on a page, as a check takes it: the browser ending its own first request for a video is passed;
// a missing file, a network error, or an ended request for anything else is a fault.
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain module of the tools, with no types of its own
import { ABORTED, requestFault, videoFault } from '../tools/lib/requests.mjs';

const film = 'file:///work/review/film.mp4';
const sound = { readyState: 4, duration: 68, width: 1920, height: 1080, error: null };

describe('failed requests on a page', () => {
  it('passes the browser ending its own request for a video', () => {
    expect(ABORTED).toBe('net::ERR_ABORTED');
    expect(requestFault({ url: film, type: 'media', error: 'net::ERR_ABORTED' })).toBeNull();
  });

  it('fails a missing file and a network error for the same video', () => {
    for (const error of ['net::ERR_FILE_NOT_FOUND', 'net::ERR_CONNECTION_REFUSED', 'net::ERR_CONNECTION_RESET', 'net::ERR_NAME_NOT_RESOLVED', 'net::ERR_FAILED', 'net::ERR_INTERNET_DISCONNECTED', '']) {
      const fault = requestFault({ url: film, type: 'media', error });
      expect(fault, error).toContain('film.mp4');
      expect(fault, error).toContain(error || 'no reason given');
    }
  });

  it('fails an ended request for anything that is not sound or video', () => {
    for (const type of ['image', 'script', 'stylesheet', 'font', 'document', 'fetch', 'xhr', '', undefined]) {
      expect(requestFault({ url: 'file:///work/review/pictures/a.jpg', type, error: 'net::ERR_ABORTED' }), String(type)).not.toBeNull();
    }
  });

  it('asks the video itself, so a file that is missing or broken fails even with no failed request on record', () => {
    expect(videoFault(sound)).toBeNull();
    expect(videoFault(sound, { seconds: 68 })).toBeNull();
    expect(videoFault(null)).toContain('no video');
    expect(videoFault({ ...sound, error: '4 MEDIA_ELEMENT_ERROR: Format error' })).toContain('Format error');
    expect(videoFault({ ...sound, readyState: 0, duration: NaN })).toContain('never got its length');
    expect(videoFault({ ...sound, duration: Infinity })).toContain('no length');
    expect(videoFault({ ...sound, width: 0, height: 0 })).toContain('no picture');
    expect(videoFault({ ...sound, duration: 60 }, { seconds: 68 })).toContain('not 68 s');
  });
});
