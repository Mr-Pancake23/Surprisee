import { useEffect, useRef, useState } from "react";

const soundscapes = [
  {
    id: "archive",
    label: "The Quiet Archive · original synth",
    kind: "synth",
    waveform: "sine",
    chords: [
      [110, 164.81, 220, 329.63],
      [98, 146.83, 196, 293.66],
      [82.41, 123.47, 164.81, 246.94],
      [98, 146.83, 196, 293.66],
    ],
  },
  {
    id: "mountain",
    label: "Alpine Reverie · original synth",
    kind: "synth",
    waveform: "triangle",
    chords: [
      [130.81, 196, 261.63, 392],
      [116.54, 174.61, 233.08, 349.23],
      [103.83, 155.56, 207.65, 311.13],
      [116.54, 174.61, 233.08, 349.23],
    ],
  },
] as const;

type Soundscape = (typeof soundscapes)[number];

export function AmbientMusicPlayer() {
  const [selectedId, setSelectedId] = useState<string>(soundscapes[0].id);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const selected = soundscapes.find((track) => track.id === selectedId) ?? soundscapes[0];

  useEffect(() => {
    if (!playing) return;

    const track: Soundscape = selected;
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = volume * 0.18;
    master.connect(context.destination);
    audioContextRef.current = context;
    masterGainRef.current = master;

    const voices = track.chords[0].map((frequency, index) => {
      const oscillator = context.createOscillator();
      const voiceGain = context.createGain();
      oscillator.type = track.waveform;
      oscillator.frequency.value = frequency;
      voiceGain.gain.value = index === 0 ? 0.3 : 0.13;
      oscillator.connect(voiceGain);
      voiceGain.connect(master);
      oscillator.start();
      return oscillator;
    });

    let chordIndex = 0;
    const timer = window.setInterval(() => {
      chordIndex = (chordIndex + 1) % track.chords.length;
      track.chords[chordIndex].forEach((frequency, index) => {
        voices[index]?.frequency.setTargetAtTime(frequency, context.currentTime, 2.4);
      });
    }, 9000);

    if (context.state === "suspended") void context.resume();
    return () => {
      window.clearInterval(timer);
      voices.forEach((voice) => {
        voice.stop();
        voice.disconnect();
      });
      master.disconnect();
      audioContextRef.current = null;
      masterGainRef.current = null;
      void context.close();
    };
  }, [playing, selectedId]);

  useEffect(() => {
    if (audioContextRef.current && masterGainRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        volume * 0.18,
        audioContextRef.current.currentTime,
        0.15,
      );
    }
  }, [volume]);

  function changeSoundscape(id: string) {
    setSelectedId(id);
  }

  return (
    <details className="ambient-player">
      <summary aria-label="Open ambient music controls">
        <span aria-hidden="true" className="ambient-player__note">♫</span>
        <span>Soundscapes</span>
        <span aria-hidden="true" className={`ambient-player__pulse${playing ? " is-playing" : ""}`} />
      </summary>
      <div className="ambient-player__panel">
        <label htmlFor="ambient-track">Choose a track</label>
        <select
          id="ambient-track"
          onChange={(event) => changeSoundscape(event.target.value)}
          value={selectedId}
        >
          {soundscapes.map((track) => (
            <option key={track.id} value={track.id}>{track.label}</option>
          ))}
        </select>
        <div className="ambient-player__controls">
          <button
            aria-pressed={playing}
            className="ambient-player__play"
            onClick={() => setPlaying((current) => !current)}
            type="button"
          >
            <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
            {playing ? "Pause" : "Play"}
          </button>
          <label className="ambient-player__volume" htmlFor="ambient-volume">
            <span>Volume</span>
            <input
              id="ambient-volume"
              max="1"
              min="0"
              onChange={(event) => setVolume(Number(event.target.value))}
              step="0.05"
              type="range"
              value={volume}
            />
          </label>
        </div>
        <p aria-live="polite" className="ambient-player__status">
          Original, softly synthesized ambience.
        </p>
      </div>
    </details>
  );
}
