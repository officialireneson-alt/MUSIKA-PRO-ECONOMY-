import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Volume2, Music, Sparkles } from 'lucide-react';
import { Product, User } from '../types';

interface AudioPlayerProps {
  currentTrack: Product | null;
  isPlaying: boolean;
  onTogglePlay: (playing: boolean) => void;
  token?: string | null;
  user: User | null;
  onBuyClick?: (track: Product) => void;
}

export default function AudioPlayer({ currentTrack, isPlaying, onTogglePlay, token, user, onBuyClick }: AudioPlayerProps) {
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Synth states
  const audioCtxRef = useRef<AudioContext | null>(null);
  const synthIntervalRef = useRef<number | null>(null);
  const [isSynthPlaying, setIsSynthPlaying] = useState(false);
  const [ripples, setRipples] = useState<number[]>([]);

  const checkIsPurchasedOrFree = () => {
    if (!currentTrack) return true;
    if (currentTrack.price === 0) return true;
    if (user && (currentTrack.creatorId === user.id || user.role === 'admin')) return true;
    try {
      const stored = localStorage.getItem('musika_saved_downloads');
      if (stored) {
        const downloads = JSON.parse(stored);
        return downloads.some((d: any) => d.id === currentTrack.id);
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  };

  const isPurchasedOrFree = checkIsPurchasedOrFree();

  useEffect(() => {
    if (!currentTrack) return;

    // Reset progress
    setProgress(0);
    setDuration(0);

    // Stop any existing synth loop
    stopSynth();

    // Check if it is a synthetic mock path
    const isMock = currentTrack.previewUrl.includes('mock') || currentTrack.previewUrl.includes('synthesized') || currentTrack.id.includes('p-kuteera') || currentTrack.id.includes('p-harare-trap') || currentTrack.id.includes('p-guitar-mastery');

    if (isMock) {
      if (isPlaying) {
        startSynth();
      } else {
        stopSynth();
      }
    } else {
      // Use standard HTML Audio Element
      if (audioRef.current) {
        const tokenParam = token ? `&token=${token}` : '';
        audioRef.current.src = `/api/products/${currentTrack.id}/preview-stream?t=${Date.now()}${tokenParam}`;
        if (isPlaying) {
          audioRef.current.play().catch(() => {
            // If physical file stream fails/not found, fallback to beautiful Web Audio Synth automatically!
            startSynth();
          });
        } else {
          audioRef.current.pause();
        }
      }
    }

    return () => {
      stopSynth();
    };
  }, [currentTrack, isPlaying]);

  // Handle standard audio events
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const currentTime = audioRef.current.currentTime;
      setProgress(currentTime);
      
      // Check if the 30-second limit is reached for unpurchased premium tracks
      if (!isPurchasedOrFree && currentTime >= 30) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        setProgress(0);
        onTogglePlay(false);
        if (onBuyClick && currentTrack) {
          onBuyClick(currentTrack);
        }
      }
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleAudioEnded = () => {
    onTogglePlay(false);
    setProgress(0);
  };

  const handleProgressBarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setProgress(val);
    }
  };

  // --- PROCEDURAL MBIRA / MARIMBA SYNTHESIZER ---
  const startSynth = () => {
    if (isSynthPlaying) return;
    setIsSynthPlaying(true);

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      // Traditional Zimbabwean Mbira Scale (Nyamaropa / G Major-ish Pentatonic)
      // Notes: G3, A3, B3, D4, E4, G4, A4, B4, D5
      const scale = [196.00, 220.00, 246.94, 293.66, 329.63, 392.00, 440.00, 493.88, 587.33];
      
      // Fun arpeggio pattern index
      let step = 0;
      const tempo = currentTrack?.category === 'beats' ? 140 : 110; // BPM
      const stepDuration = 60 / tempo / 2; // eighth notes

      // Create interactive audio ripples
      const triggerNote = () => {
        if (!ctx || ctx.state === 'suspended') return;

        // Pattern logic
        const pattern = [0, 3, 5, 2, 4, 7, 3, 5, 1, 4, 6, 2, 5, 8, 4, 3];
        const noteIdx = pattern[step % pattern.length];
        const baseFreq = scale[noteIdx % scale.length];
        
        // Add tiny frequency variety
        const freq = baseFreq * (step % 5 === 0 ? 0.5 : (step % 7 === 0 ? 2 : 1));

        // 1. Mbira Metal Key Tone (Oscillator 1 - Sine + Triangle)
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gainNode = ctx.createGain();

        // 2. Shell Resonator buzzing effect (Highpass Noise)
        const buzzerNode = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        
        // Mbira metallic overtone
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq * 2.01, ctx.currentTime); // Slight detune for metallic resonance

        // Pluck envelope (Attack Decay Sustain Release)
        gainNode.gain.setValueAtTime(0, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.01); // Quick attack
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2); // Slow decay like metal tines

        osc.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(ctx.destination);

        // Buzzing shell/bottle-cap effect (highly traditional)
        if (step % 3 === 0) {
          const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
          const output = noiseBuffer.getChannelData(0);
          for (let i = 0; i < noiseBuffer.length; i++) {
            output[i] = Math.random() * 2 - 1;
          }
          const noise = ctx.createBufferSource();
          noise.buffer = noiseBuffer;
          
          const filter = ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.setValueAtTime(1200, ctx.currentTime);

          buzzerNode.gain.setValueAtTime(0.02, ctx.currentTime);
          buzzerNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);

          noise.connect(filter);
          filter.connect(buzzerNode);
          buzzerNode.connect(ctx.destination);
          
          noise.start();
        }

        osc.start();
        osc2.start();
        osc.stop(ctx.currentTime + 1.5);
        osc2.stop(ctx.currentTime + 1.5);

        // Push ripples to visualizer state
        setRipples(prev => [...prev.slice(-10), Math.random() * 100]);
        setProgress(prev => {
          const nextVal = prev + stepDuration;
          if (!isPurchasedOrFree && nextVal >= 30) {
            stopSynth();
            onTogglePlay(false);
            if (onBuyClick && currentTrack) {
              onBuyClick(currentTrack);
            }
            return 0;
          }
          return nextVal % 180;
        });
        setDuration(180);

        step++;
      };

      // Loop triggering
      synthIntervalRef.current = window.setInterval(triggerNote, stepDuration * 1000);
    } catch (err) {
      console.warn('Web Audio Synth initialization failed:', err);
    }
  };

  const stopSynth = () => {
    setIsSynthPlaying(false);
    if (synthIntervalRef.current) {
      clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setRipples([]);
  };

  const handleTogglePlayClick = () => {
    onTogglePlay(!isPlaying);
  };

  if (!currentTrack) return null;

  const displayDuration = isPurchasedOrFree ? (duration || 100) : 30;

  return (
    <div id="media-player-container" className="fixed bottom-0 left-0 right-0 z-50 bg-slate-950 border-t border-slate-800 text-white shadow-2xl px-4 py-3 md:py-4 transition-all">
      <div className="max-w-7xl mx-auto space-y-2.5">
        
        {/* Unpurchased Paid Tracks Banner Prompt */}
        {!isPurchasedOrFree && (
          <div className="flex flex-col sm:flex-row items-center justify-between bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-2 gap-2 text-center sm:text-left">
            <div className="flex items-center gap-2">
              <span className="p-1 bg-amber-500 text-slate-950 rounded-md font-black text-[9px] uppercase tracking-wider animate-pulse">
                Preview Mode
              </span>
              <p className="text-[11px] text-amber-200 font-bold">
                Currently listening to a 30-second snippet preview of <span className="text-white">"{currentTrack.title}"</span>. Purchase the release to unlock full playback & downloads.
              </p>
            </div>
            <button
              onClick={() => onBuyClick?.(currentTrack)}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider px-3.5 py-1.5 rounded-lg transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer shrink-0"
            >
              🛒 Buy License Now
            </button>
          </div>
        )}

        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          
          {/* Track details */}
          <div className="flex items-center gap-3 w-full md:w-1/4 min-w-0">
            <div className="relative w-12 h-12 bg-slate-800 rounded-md overflow-hidden flex-shrink-0 border border-slate-700">
              {currentTrack.thumbnailUrl ? (
                <img src={currentTrack.thumbnailUrl} alt={currentTrack.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Music className="w-6 h-6 text-slate-400" />
                </div>
              )}
              
              {/* Ambient Ripple Visualizer Indicator */}
              {isPlaying && (
                <div className="absolute inset-0 bg-emerald-500/20 flex items-end gap-0.5 p-1 justify-center">
                  <span className="w-1 bg-emerald-400 h-3 rounded-full animate-bounce [animation-delay:0.1s]"></span>
                  <span className="w-1 bg-emerald-400 h-5 rounded-full animate-bounce [animation-delay:0.3s]"></span>
                  <span className="w-1 bg-emerald-400 h-4 rounded-full animate-bounce [animation-delay:0.5s]"></span>
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-medium text-white truncate">{currentTrack.title}</h4>
              <p className="text-xs text-slate-400 truncate flex items-center gap-1">
                <span>{currentTrack.creatorName}</span>
                {currentTrack.isVerifiedCreator && (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1 rounded-full">Verified</span>
                )}
              </p>
            </div>
          </div>

          {/* Playback Controls & Timeline Progress */}
          <div className="flex flex-col items-center gap-1.5 w-full md:w-2/4">
            <div className="flex items-center gap-4">
              <button
                id="player-play-button"
                onClick={handleTogglePlayClick}
                className="w-10 h-10 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-900 flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-slate-900" /> : <Play className="w-5 h-5 fill-slate-900 ml-0.5" />}
              </button>
              
              {/* Synthesizer Alert badge */}
              {isSynthPlaying && (
                <span className="text-[10px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                  <Sparkles className="w-3 h-3" /> Mbira Synth Active
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full">
              <span className="text-xs font-mono text-slate-400 w-10 text-right">
                {Math.floor(progress / 60)}:{(Math.floor(progress % 60)).toString().padStart(2, '0')}
              </span>
              <input
                type="range"
                min={0}
                max={displayDuration}
                value={progress > displayDuration ? displayDuration : progress}
                onChange={handleProgressBarChange}
                className="flex-1 h-1 bg-slate-700 hover:bg-slate-600 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              />
              <span className="text-xs font-mono text-slate-400 w-10">
                {Math.floor(displayDuration / 60)}:{(Math.floor(displayDuration % 60)).toString().padStart(2, '0')}
              </span>
            </div>
          </div>

          {/* Volume controls and extra metadata */}
          <div className="hidden md:flex items-center justify-end gap-3 w-full md:w-1/4">
            <Volume2 className="w-4 h-4 text-slate-400" />
            <div className="w-20 h-1 bg-slate-700 rounded-full">
              <div className="w-3/4 h-full bg-slate-400 rounded-full"></div>
            </div>
            <span className={`text-[10px] font-bold px-2 py-1 rounded tracking-wider uppercase ${isPurchasedOrFree ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
              {isPurchasedOrFree ? 'Licensed' : 'Preview'}
            </span>
          </div>
        </div>
      </div>

      {/* Hidden Audio Element for physical assets */}
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleAudioEnded}
      />

      {/* Embedded Real-time Synth Frequency Ripple Visuals in Background */}
      {isSynthPlaying && ripples.length > 0 && (
        <div className="absolute top-0 left-0 right-0 h-0.5 overflow-hidden flex justify-around opacity-40">
          {ripples.map((height, i) => (
            <div
              key={i}
              className="bg-emerald-400 flex-1 mx-0.5 rounded transition-all duration-300"
              style={{ height: `${height / 5}px` }}
            ></div>
          ))}
        </div>
      )}
    </div>
  );
}
