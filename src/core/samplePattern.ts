// Which of a frame's samples is being drawn, as a share from 0 (the first) toward 1. The renderer sets it before
// each sample; a drawing that keeps partial cover reads it to cut on a fixed pattern of the pixel that moves on by
// one step with each sample, so the samples of a pixel add up to the cover. Nothing here is random or timed: the
// same frame and sample always give the same number.
export const sampleShare = { value: 0 };
