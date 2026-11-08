// iPhone's ring/silent switch mutes Web Audio unless the page is treated as
// media playback. iOS 17+ exposes that directly (navigator.audioSession);
// older versions switch over when an <audio> element plays, so a short
// silent clip is started too. Call from inside a tap.

let done = false;

function silentWavUrl(): string {
  const n = 2205, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf); // 0.05 s at 44.1 kHz, 16-bit mono
  const w = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 44100, true); v.setUint32(28, 88200, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, "data"); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

export function playThroughSilentSwitch() {
  if (done) return;
  done = true;
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  try { if (nav.audioSession) nav.audioSession.type = "playback"; } catch {}
  try {
    const a = new Audio(silentWavUrl());
    a.setAttribute("playsinline", "");
    a.play().catch(() => {});
  } catch {}
}
