'use strict';
// The hidden recorder behind Death clips: the game's part of the screen as MP4, handed to the app each
// second (main/death-clips.js keeps the newest seconds). The sound is everything the PC plays: Windows
// gives Electron no sound of one program alone.
(() => {
  const poe = window.poe;
  let front = true;
  let rec = null;
  // paused, not only without pictures: time away from the game would be a long still in the clip
  const follow = () => { if (front) rec.resume(); else rec.pause(); };
  poe.on('clips:front', (v) => { front = v; if (rec) follow(); });
  poe.on('clips:start', async ({ run, id, crop }) => {
    const fail = (e) => poe.call('clips:failed', run, String(e?.message || e)).catch(() => {});
    try {
      const capture = (audio) => navigator.mediaDevices.getUserMedia({
        audio,
        video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: id, maxFrameRate: 30, maxWidth: 1920, maxHeight: 1080 } },
      });
      const stream = await capture({ mandatory: { chromeMediaSource: 'desktop' } }).catch(() => capture(false)); // no sound device: picture only
      const [track] = stream.getVideoTracks();
      const [sound] = stream.getAudioTracks();
      if (sound) sound.onended = () => fail('the sound capture ended');
      const game = new MediaStreamTrackGenerator({ kind: 'video' });
      const even = (v) => Math.floor(v / 2) * 2; // video colours are stored per 2x2 pixels
      new MediaStreamTrackProcessor({ track }).readable.pipeThrough(new TransformStream({
        transform(frame, out) {
          try {
            const kx = frame.displayWidth / crop.screenW; const ky = frame.displayHeight / crop.screenH;
            const x = even(Math.max(0, crop.x * kx)); const y = even(Math.max(0, crop.y * ky));
            const width = even(Math.min(frame.displayWidth - x, crop.width * kx)); const height = even(Math.min(frame.displayHeight - y, crop.height * ky));
            out.enqueue(new VideoFrame(frame, { visibleRect: { x, y, width, height } }));
          } finally { frame.close(); }
        },
      })).pipeTo(game.writable).then(() => fail('the screen capture ended'), fail);
      rec = new MediaRecorder(new MediaStream(sound ? [game, sound] : [game]), { mimeType: `video/mp4;codecs=avc1.640033${sound ? ',mp4a.40.2' : ''}`, videoBitsPerSecond: 8e6, videoKeyFrameIntervalDuration: 1000 });
      rec.onerror = (e) => fail(e.error);
      let sent = Promise.resolve(); // in order
      rec.ondataavailable = ({ data }) => { if (data.size) sent = sent.then(async () => poe.call('clips:chunk', run, new Uint8Array(await data.arrayBuffer()))).catch(fail); };
      rec.start(1000);
      follow();
    } catch (e) { fail(e); }
  });
})();
