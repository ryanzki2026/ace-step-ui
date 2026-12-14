import React from 'react';

interface SongwritingWorkbenchProps {
  prompt: string;
  lyrics: string;
  onChangePrompt: (next: string) => void;
  onChangeLyrics: (next: string) => void;
}

const STRUCTURE_TAGS = [
  '[Intro]',
  '[Verse 1]',
  '[Pre-Chorus]',
  '[Chorus]',
  '[Verse 2]',
  '[Bridge]',
  '[Instrumental Break]',
  '[Outro]',
];

const STYLE_PRESETS = [
  { label: 'OPM Piano Ballad', tags: 'OPM, Romantic Ballad, Warm Grand Piano, Emotional Vocals, Strings, 76 BPM' },
  { label: 'Acoustic Sunset', tags: 'Acoustic Guitar, Indie Folk, Warm Male/Female Duet, Intimate, 92 BPM' },
  { label: 'Modern Pop Anthem', tags: 'Pop, Lush Synths, Punchy Drums, Catchy Chorus, Radio Ready, 118 BPM' },
  { label: 'Lo-Fi Study Chill', tags: 'Lo-Fi Hip Hop, Dusty Rhodes Piano, Vinyl Crackle, Mellow Beat, 82 BPM' },
  { label: 'Neon Synthwave', tags: 'Synthwave, Analog Bassline, Retro 80s Arpeggios, Dreamy Reverb, 108 BPM' },
];

const MOOD_CHIPS = [
  'Heartfelt',
  'Cinematic',
  'Warm Piano',
  'Acoustic',
  'Reverb Vocals',
  'Upbeat',
  'Smooth Bass',
  'Studio Master',
];

export const SongwritingWorkbench: React.FC<SongwritingWorkbenchProps> = ({
  prompt,
  lyrics,
  onChangePrompt,
  onChangeLyrics,
}) => {
  const insertSectionTag = (tag: string) => {
    const prefix = lyrics.trim().length > 0 ? `${lyrics.replace(/\s+$/, '')}\n\n` : '';
    onChangeLyrics(`${prefix}${tag}\n`);
  };

  const toggleStyleChip = (chip: string) => {
    const parts = prompt
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = parts.some((p) => p.toLowerCase() === chip.toLowerCase());
    const updated = exists
      ? parts.filter((p) => p.toLowerCase() !== chip.toLowerCase())
      : [...parts, chip];
    onChangePrompt(updated.join(', '));
  };

  const sectionCount = (lyrics.match(/\[[^\]]+\]/g) || []).length;
  const lineCount = lyrics
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('[')).length;

  return (
    <div className="ryden-panel rounded-xl p-3.5 mb-3 space-y-3">
      {/* Header Row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
            RyDen Songwriting Workbench
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700/60">
            {sectionCount} sections
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700/60">
            {lineCount} lyric lines
          </span>
        </div>
      </div>

      {/* Quick Genre & OPM Templates */}
      <div>
        <div className="text-[11px] font-medium text-slate-400 mb-1.5">
          One-Click Sound Templates
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STYLE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onChangePrompt(preset.tags)}
              className="text-xs px-2.5 py-1 rounded-lg bg-violet-500/10 hover:bg-violet-500/25 text-violet-200 border border-violet-500/30 transition"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Style & Instrument Chips */}
      <div>
        <div className="text-[11px] font-medium text-slate-400 mb-1.5">
          Toggle Style & Texture Tags
        </div>
        <div className="flex flex-wrap gap-1.5">
          {MOOD_CHIPS.map((chip) => {
            const active = prompt.toLowerCase().includes(chip.toLowerCase());
            return (
              <button
                key={chip}
                type="button"
                onClick={() => toggleStyleChip(chip)}
                className={`text-[11px] px-2 py-0.5 rounded-md border transition ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
                    : 'bg-slate-900/70 text-slate-300 border-slate-700/70 hover:border-slate-500'
                }`}
              >
                {active ? `✓ ${chip}` : `+ ${chip}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Lyric Structure Inserter */}
      <div>
        <div className="text-[11px] font-medium text-slate-400 mb-1.5">
          Insert Song Section Marker
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STRUCTURE_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => insertSectionTag(tag)}
              className="text-[11px] font-mono px-2 py-1 rounded bg-slate-800/90 hover:bg-indigo-600/30 text-slate-200 hover:text-white border border-slate-700/80 transition"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SongwritingWorkbench;
