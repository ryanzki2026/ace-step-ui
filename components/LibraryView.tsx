import React, { useMemo, useState } from 'react';
import { Song, Playlist } from '../types';
import { Heart, Plus, Music, Play, MoreHorizontal, Trash2, Search, Wand2, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SongDropdownMenu } from './SongDropdownMenu';
import { ShareModal } from './ShareModal';
import { AlbumCover } from './AlbumCover';
import { useI18n } from '../context/I18nContext';

interface ReferenceTrack {
    id: string;
    filename: string;
    storage_key: string;
    duration: number | null;
    file_size_bytes: number | null;
    tags: string[] | null;
    created_at: string;
    audio_url: string;
}

interface LibraryViewProps {
  allSongs: Song[];
  likedSongs: Song[];
  playlists: Playlist[];
  referenceTracks: ReferenceTrack[];
  onPlaySong: (song: Song, list?: Song[]) => void;
  onCreatePlaylist: () => void;
  onSelectPlaylist: (playlist: Playlist) => void;
  onAddToPlaylist: (song: Song) => void;
  onOpenVideo?: (song: Song) => void;
  onReusePrompt?: (song: Song) => void;
  onDeleteSong?: (song: Song) => void;
  onDeleteReferenceTrack?: (trackId: string) => void;
}

type MoodFilter = 'all' | 'ballad' | 'acoustic' | 'pop' | 'lofi';
type BpmFilter = 'all' | 'slow' | 'mid' | 'fast';

const MOOD_OPTIONS: { id: MoodFilter; label: string; keywords: string[] }[] = [
    { id: 'all', label: 'All Moods', keywords: [] },
    { id: 'ballad', label: 'OPM / Ballad', keywords: ['opm', 'ballad', 'romantic', 'emotional', 'heartfelt'] },
    { id: 'acoustic', label: 'Acoustic / Piano', keywords: ['acoustic', 'piano', 'folk', 'guitar', 'strings'] },
    { id: 'pop', label: 'Pop / Synth', keywords: ['pop', 'synth', 'synthwave', 'anthem', 'electronic', 'upbeat'] },
    { id: 'lofi', label: 'Lo-Fi / Chill', keywords: ['lo-fi', 'lofi', 'chill', 'rhodes', 'mellow'] },
];

const BPM_OPTIONS: { id: BpmFilter; label: string }[] = [
    { id: 'all', label: 'All BPM' },
    { id: 'slow', label: 'Slow (<90)' },
    { id: 'mid', label: 'Mid (90-120)' },
    { id: 'fast', label: 'Fast (>120)' },
];

function extractSongBpm(song: Song): number | null {
    const paramBpm = Number(song.generationParams?.bpm);
    if (Number.isFinite(paramBpm) && paramBpm > 0) return paramBpm;

    const match = `${song.style || ''} ${(song.tags || []).join(' ')}`.match(/(\d{2,3})\s*bpm/i);
    if (match) {
        const parsed = Number(match[1]);
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    return null;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
    allSongs,
    likedSongs,
    playlists,
    referenceTracks,
    onPlaySong,
    onCreatePlaylist,
    onSelectPlaylist,
    onAddToPlaylist,
    onOpenVideo,
    onReusePrompt,
    onDeleteSong,
    onDeleteReferenceTrack,
}) => {
    const { t } = useI18n();
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState<'all' | 'playlists' | 'liked' | 'uploads'>('all');
    const [shareModalOpen, setShareModalOpen] = useState(false);
    const [shareSong, setShareSong] = useState<Song | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [moodFilter, setMoodFilter] = useState<MoodFilter>('all');
    const [bpmFilter, setBpmFilter] = useState<BpmFilter>('all');

    const formatBytes = (bytes?: number | null) => {
        if (!bytes || bytes <= 0) return '0 B';
        const units = ['B', 'KB', 'MB', 'GB'];
        let size = bytes;
        let unit = 0;
        while (size >= 1024 && unit < units.length - 1) {
            size /= 1024;
            unit += 1;
        }
        return `${size.toFixed(size >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
    };

    const hasActiveFilters = searchQuery.trim().length > 0 || moodFilter !== 'all' || bpmFilter !== 'all';

    const resetFilters = () => {
        setSearchQuery('');
        setMoodFilter('all');
        setBpmFilter('all');
    };

    const filterSongs = (list: Song[]) => {
        const q = searchQuery.trim().toLowerCase();
        const activeMood = MOOD_OPTIONS.find((m) => m.id === moodFilter);

        return list.filter((song) => {
            if (q) {
                const haystack = [
                    song.title || '',
                    song.style || '',
                    song.lyrics || '',
                    ...(song.tags || []),
                ]
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(q)) return false;
            }

            if (activeMood && activeMood.keywords.length > 0) {
                const styleAndTags = `${song.style || ''} ${(song.tags || []).join(' ')}`.toLowerCase();
                const matchesMood = activeMood.keywords.some((kw) => styleAndTags.includes(kw));
                if (!matchesMood) return false;
            }

            if (bpmFilter !== 'all') {
                const bpm = extractSongBpm(song);
                if (bpm === null) return false;
                if (bpmFilter === 'slow' && bpm >= 90) return false;
                if (bpmFilter === 'mid' && (bpm < 90 || bpm > 120)) return false;
                if (bpmFilter === 'fast' && bpm <= 120) return false;
            }

            return true;
        });
    };

    const filteredAllSongs = useMemo(() => filterSongs(allSongs), [allSongs, searchQuery, moodFilter, bpmFilter]);
    const filteredLikedSongs = useMemo(() => filterSongs(likedSongs), [likedSongs, searchQuery, moodFilter, bpmFilter]);

    const renderSongRow = (song: Song, idx: number, sourceList: Song[], showHeart = false) => {
        const bpm = extractSongBpm(song);
        return (
            <div
                key={song.id}
                className="group flex items-center gap-3 sm:gap-4 p-2.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                onClick={() => onPlaySong(song, sourceList)}
            >
                <span className="text-zinc-400 dark:text-zinc-500 w-6 text-center group-hover:hidden text-xs font-mono">
                    {idx + 1}
                </span>
                <span className="text-zinc-900 dark:text-white w-6 text-center hidden group-hover:flex items-center justify-center">
                    <Play size={14} fill="currentColor" />
                </span>

                {song.coverUrl ? (
                    <img
                        src={song.coverUrl}
                        className="w-10 h-10 rounded object-cover shadow-sm flex-shrink-0"
                        alt=""
                        onError={(e) => {
                            e.currentTarget.style.display = 'none';
                        }}
                    />
                ) : (
                    <AlbumCover seed={song.id || song.title} size="sm" className="w-10 h-10 flex-shrink-0" />
                )}

                <div className="flex-1 min-w-0">
                    <div className="text-zinc-900 dark:text-white font-medium truncate">{song.title}</div>
                    <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 text-xs truncate">
                        <span className="truncate">{song.style}</span>
                        {bpm !== null && (
                            <span className="px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/25 font-mono text-[10px] flex-shrink-0">
                                {bpm} BPM
                            </span>
                        )}
                    </div>
                </div>

                {onReusePrompt && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onReusePrompt(song);
                        }}
                        title="Load style, lyrics, and settings into RyDen Create Panel"
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-400/30 transition-colors flex-shrink-0"
                    >
                        <Wand2 size={13} />
                        <span className="hidden sm:inline">Reuse &amp; Tweak</span>
                    </button>
                )}

                <div className="text-zinc-500 dark:text-zinc-400 text-sm font-mono hidden md:block">
                    {song.duration}
                </div>

                {showHeart && (
                    <div className="text-green-500 flex-shrink-0">
                        <Heart fill="#22c55e" size={16} />
                    </div>
                )}

                <div className="relative ml-1" onClick={(e) => e.stopPropagation()}>
                    <button
                        type="button"
                        className="p-2 rounded-full hover:bg-zinc-200 dark:hover:bg-white/5 text-zinc-400 hover:text-black dark:hover:text-white transition-colors"
                        onClick={(e) => {
                            e.stopPropagation();
                            setShareSong((prev) => (prev?.id === song.id ? null : song));
                        }}
                    >
                        <MoreHorizontal size={16} />
                    </button>
                    <SongDropdownMenu
                        song={song}
                        isOpen={shareSong?.id === song.id}
                        onClose={() => setShareSong(null)}
                        isOwner={user ? song.userId === user.id : false}
                        onCreateVideo={() => onOpenVideo?.(song)}
                        onReusePrompt={() => onReusePrompt?.(song)}
                        onAddToPlaylist={() => onAddToPlaylist(song)}
                        onDelete={() => onDeleteSong?.(song)}
                        onShare={() => {
                            setShareModalOpen(true);
                        }}
                    />
                </div>
            </div>
        );
    };

    return (
        <>
        <div className="flex-1 bg-white dark:bg-black overflow-y-auto custom-scrollbar p-6 lg:p-10 pb-32 transition-colors duration-300">
             <div className="flex items-center justify-between mb-8">
                <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">{t('yourLibrary')}</h1>
                <button
                    type="button"
                    onClick={onCreatePlaylist}
                    className="flex items-center gap-2 bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 text-white px-4 py-2 rounded-full font-medium transition-colors shadow-lg shadow-zinc-900/10 dark:shadow-none"
                >
                    <Plus size={18} />
                    <span>{t('newPlaylist')}</span>
                </button>
             </div>

             {/* Tabs */}
             <div className="flex items-center gap-4 mb-6 border-b border-zinc-200 dark:border-white/10 pb-1">
                 <button
                    type="button"
                    onClick={() => setActiveTab('all')}
                    className={`pb-3 text-sm font-bold transition-colors relative ${activeTab === 'all' ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'}`}
                 >
                    All Songs
                    {activeTab === 'all' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-500 rounded-full"></div>}
                 </button>
                 <button
                    type="button"
                    onClick={() => setActiveTab('liked')}
                    className={`pb-3 text-sm font-bold transition-colors relative ${activeTab === 'liked' ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'}`}
                 >
                    {t('likedSongs')}
                    {activeTab === 'liked' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-500 rounded-full"></div>}
                 </button>
                 <button
                    type="button"
                    onClick={() => setActiveTab('playlists')}
                    className={`pb-3 text-sm font-bold transition-colors relative ${activeTab === 'playlists' ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'}`}
                 >
                    {t('playlists')}
                    {activeTab === 'playlists' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-500 rounded-full"></div>}
                 </button>
                 <button
                    type="button"
                    onClick={() => setActiveTab('uploads')}
                    className={`pb-3 text-sm font-bold transition-colors relative ${activeTab === 'uploads' ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'}`}
                 >
                    Uploads
                    {activeTab === 'uploads' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-500 rounded-full"></div>}
                 </button>
             </div>

             {/* Search, Mood & BPM Filter Bar */}
             {(activeTab === 'all' || activeTab === 'liked') && (
                 <div className="ryden-panel rounded-xl p-3.5 mb-6 space-y-3">
                     <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                         <div className="relative flex-1">
                             <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                             <input
                                 type="text"
                                 value={searchQuery}
                                 onChange={(e) => setSearchQuery(e.target.value)}
                                 placeholder="Search title, style tags, or lyrics..."
                                 className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950/70 border border-slate-700/80 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cyan-400"
                             />
                         </div>
                         {hasActiveFilters && (
                             <button
                                 type="button"
                                 onClick={resetFilters}
                                 className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/70 transition-colors"
                             >
                                 <RotateCcw size={13} />
                                 <span>Reset</span>
                             </button>
                         )}
                     </div>

                     <div className="flex flex-wrap items-center justify-between gap-2">
                         <div className="flex flex-wrap items-center gap-1.5">
                             {MOOD_OPTIONS.map((m) => (
                                 <button
                                     key={m.id}
                                     type="button"
                                     onClick={() => setMoodFilter(m.id)}
                                     className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${
                                         moodFilter === m.id
                                             ? 'bg-violet-500/25 text-violet-100 border-violet-400/60'
                                             : 'bg-slate-900/70 text-slate-300 border-slate-700/70 hover:border-slate-500'
                                     }`}
                                 >
                                     {m.label}
                                 </button>
                             ))}
                         </div>

                         <div className="flex flex-wrap items-center gap-1.5">
                             {BPM_OPTIONS.map((b) => (
                                 <button
                                     key={b.id}
                                     type="button"
                                     onClick={() => setBpmFilter(b.id)}
                                     className={`text-xs font-mono px-2.5 py-1 rounded-md border transition-colors ${
                                         bpmFilter === b.id
                                             ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
                                             : 'bg-slate-900/70 text-slate-300 border-slate-700/70 hover:border-slate-500'
                                     }`}
                                 >
                                     {b.label}
                                 </button>
                             ))}
                         </div>
                     </div>
                 </div>
             )}

             {/* Content */}
             {activeTab === 'all' && (
                 <div className="space-y-1">
                    {filteredAllSongs.length === 0 ? (
                        <div className="text-sm text-zinc-500 dark:text-zinc-400 py-4">
                            {allSongs.length === 0 ? 'No songs yet.' : 'No songs match your current search or filter.'}
                        </div>
                    ) : (
                        filteredAllSongs.map((song, idx) => renderSongRow(song, idx, filteredAllSongs, false))
                    )}
                 </div>
             )}
             {activeTab === 'liked' && (
                 <div>
                    <div className="bg-gradient-to-b from-indigo-500/10 to-zinc-50 dark:from-indigo-800/50 dark:to-zinc-900/50 p-6 rounded-xl flex items-end gap-6 mb-8 cursor-pointer hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors group border border-zinc-200 dark:border-white/5" onClick={() => filteredLikedSongs.length > 0 && onPlaySong(filteredLikedSongs[0], filteredLikedSongs)}>
                         <div className="w-40 h-40 bg-gradient-to-br from-indigo-500 to-purple-400 rounded shadow-2xl flex items-center justify-center">
                            <Heart fill="white" size={64} className="text-white" />
                         </div>
                         <div className="mb-2">
                             <h2 className="text-sm font-bold uppercase text-zinc-500 dark:text-white mb-2">{t('playlist')}</h2>
                             <h1 className="text-5xl font-extrabold text-zinc-900 dark:text-white mb-4">{t('likedSongs')}</h1>
                             <div className="text-sm text-zinc-500 dark:text-zinc-300 font-medium">
                                 {filteredLikedSongs.length} {t('songs')}
                             </div>
                         </div>
                         <div className="ml-auto mb-2 opacity-0 group-hover:opacity-100 transition-opacity">
                             <div className="w-14 h-14 rounded-full bg-green-500 flex items-center justify-center shadow-lg hover:scale-105 transition-transform">
                                <Play fill="black" className="text-black ml-1" size={28} />
                             </div>
                         </div>
                    </div>

                    <div className="space-y-1">
                        {filteredLikedSongs.length === 0 ? (
                            <div className="text-sm text-zinc-500 dark:text-zinc-400 py-4">
                                {likedSongs.length === 0 ? 'No liked songs yet.' : 'No liked songs match your current search or filter.'}
                            </div>
                        ) : (
                            filteredLikedSongs.map((song, idx) => renderSongRow(song, idx, filteredLikedSongs, true))
                        )}
                    </div>
                 </div>
             )}
             {activeTab === 'playlists' && (
                 <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                     {playlists.map((playlist) => (
                         <div key={playlist.id} className="bg-white dark:bg-zinc-900/40 p-4 rounded-lg border border-zinc-200 dark:border-white/5 hover:border-zinc-300 dark:hover:border-white/10 hover:shadow-lg dark:hover:bg-zinc-900 transition-all group cursor-pointer" onClick={() => onSelectPlaylist(playlist)}>
                             <div className="relative aspect-square mb-4 rounded-md overflow-hidden bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                                 {playlist.coverUrl ? (
                                     <img src={playlist.coverUrl} className="w-full h-full object-cover" alt={playlist.name} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                                 ) : (
                                     <AlbumCover seed={playlist.id || playlist.name} size="full" className="w-full h-full" />
                                 )}
                             </div>
                             <h3 className="font-bold text-zinc-900 dark:text-white truncate">{playlist.name}</h3>
                             <p className="text-sm text-zinc-500 dark:text-zinc-400 line-clamp-2">{playlist.description || t('byYou')}</p>
                         </div>
                     ))}
                 </div>
             )}
             {activeTab === 'uploads' && (
                 <div className="space-y-2">
                    {referenceTracks.length === 0 ? (
                        <div className="text-sm text-zinc-500 dark:text-zinc-400">No uploads yet.</div>
                    ) : (
                        referenceTracks.map((track) => (
                            <div key={track.id} className="flex items-center gap-4 p-3 rounded-lg border border-zinc-200 dark:border-white/5 bg-white dark:bg-zinc-900/40">
                                <div className="w-10 h-10 rounded bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                                    <Music size={18} className="text-zinc-500 dark:text-zinc-400" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="text-sm font-medium text-zinc-900 dark:text-white truncate">{track.filename}</div>
                                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                                        {formatBytes(track.file_size_bytes)} - {new Date(track.created_at).toLocaleDateString()}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="p-2 rounded-full hover:bg-zinc-200 dark:hover:bg-white/5 text-zinc-500 hover:text-red-600 transition-colors"
                                    onClick={() => onDeleteReferenceTrack?.(track.id)}
                                    title="Delete upload"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))
                    )}
                 </div>
             )}
        </div>
        {shareSong && (
            <ShareModal
                isOpen={shareModalOpen}
                onClose={() => { setShareModalOpen(false); setShareSong(null); }}
                song={shareSong}
            />
        )}
        </>
    );
};
