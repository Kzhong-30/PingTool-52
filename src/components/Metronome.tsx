'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, Volume2, VolumeX, Plus, Minus, Zap, Settings, Music } from 'lucide-react';

type TimeSignature = '2/4' | '3/4' | '4/4' | '6/8' | '5/4' | '7/8';
type SoundType = 'woodblock' | 'electronic' | 'bell';

interface MetronomeSettings {
  bpm: number;
  timeSignature: TimeSignature;
  volume: number;
  soundType: SoundType;
}

interface SoundFrequencies {
  accent: number;
  normal: number;
}

const TIME_SIGNATURES: TimeSignature[] = ['2/4', '3/4', '4/4', '6/8', '5/4', '7/8'];
const SOUND_TYPES: { value: SoundType; label: string }[] = [
  { value: 'woodblock', label: '木鱼' },
  { value: 'electronic', label: '电子' },
  { value: 'bell', label: '铃铛' },
];

const SOUND_FREQUENCIES: Record<SoundType, SoundFrequencies> = {
  woodblock: { accent: 1000, normal: 600 },
  electronic: { accent: 880, normal: 440 },
  bell: { accent: 1200, normal: 800 },
};

const getBeatsPerMeasure = (timeSig: TimeSignature): number => {
  return parseInt(timeSig.split('/')[0], 10);
};

const formatTimeSignature = (timeSig: TimeSignature): string => {
  return timeSig;
};

const createClickSound = (
  audioContext: AudioContext,
  frequency: number,
  duration: number,
  volume: number,
  soundType: SoundType
): void => {
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.type = soundType === 'electronic' ? 'square' : soundType === 'bell' ? 'sine' : 'triangle';
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

  const normalizedVolume = volume / 100;
  gainNode.gain.setValueAtTime(normalizedVolume, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);

  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + duration);
};

const Metronome: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(120);
  const [timeSignature, setTimeSignature] = useState<TimeSignature>('4/4');
  const [volume, setVolume] = useState(70);
  const [soundType, setSoundType] = useState<SoundType>('woodblock');
  const [currentBeat, setCurrentBeat] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const beatIndexRef = useRef(0);
  const tapTimesRef = useRef<number[]>([]);
  const animationFrameRef = useRef<number | null>(null);

  const beatsPerMeasure = getBeatsPerMeasure(timeSignature);

  useEffect(() => {
    const savedSettings = localStorage.getItem('metronomeSettings');
    if (savedSettings) {
      try {
        const settings: MetronomeSettings = JSON.parse(savedSettings);
        setBpm(settings.bpm || 120);
        setTimeSignature(settings.timeSignature || '4/4');
        setVolume(settings.volume ?? 70);
        setSoundType(settings.soundType || 'woodblock');
      } catch (e) {
        console.error('Failed to parse metronome settings:', e);
      }
    }
  }, []);

  useEffect(() => {
    const settings: MetronomeSettings = { bpm, timeSignature, volume, soundType };
    localStorage.setItem('metronomeSettings', JSON.stringify(settings));
  }, [bpm, timeSignature, volume, soundType]);

  const initAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  }, []);

  const playClick = useCallback((isAccent: boolean) => {
    if (!audioContextRef.current || isMuted) return;

    const frequencies = SOUND_FREQUENCIES[soundType];
    const frequency = isAccent ? frequencies.accent : frequencies.normal;
    const duration = isAccent ? 0.08 : 0.05;

    createClickSound(audioContextRef.current, frequency, duration, volume, soundType);
  }, [soundType, volume, isMuted]);

  const scheduleBeat = useCallback(() => {
    if (!isPlaying) return;

    const beatDuration = 60000 / bpm;
    const isAccent = beatIndexRef.current === 0;

    playClick(isAccent);
    setCurrentBeat(beatIndexRef.current + 1);

    beatIndexRef.current = (beatIndexRef.current + 1) % beatsPerMeasure;

    timeoutRef.current = setTimeout(scheduleBeat, beatDuration);
  }, [isPlaying, bpm, beatsPerMeasure, playClick]);

  const startMetronome = useCallback(() => {
    initAudioContext();
    beatIndexRef.current = 0;
    setIsPlaying(true);
    setCurrentBeat(1);
    scheduleBeat();
  }, [initAudioContext, scheduleBeat]);

  const stopMetronome = useCallback(() => {
    setIsPlaying(false);
    setCurrentBeat(0);
    beatIndexRef.current = 0;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      stopMetronome();
    } else {
      startMetronome();
    }
  }, [isPlaying, startMetronome, stopMetronome]);

  const tapTempo = useCallback(() => {
    const now = Date.now();
    tapTimesRef.current.push(now);

    if (tapTimesRef.current.length > 4) {
      tapTimesRef.current.shift();
    }

    if (tapTimesRef.current.length >= 2) {
      const intervals: number[] = [];
      for (let i = 1; i < tapTimesRef.current.length; i++) {
        intervals.push(tapTimesRef.current[i] - tapTimesRef.current[i - 1]);
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const calculatedBpm = Math.round(60000 / avgInterval);
      const clampedBpm = Math.max(20, Math.min(300, calculatedBpm));
      setBpm(clampedBpm);
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    animationFrameRef.current = requestAnimationFrame(() => {
      setTimeout(() => {
        tapTimesRef.current = [];
      }, 2000);
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        togglePlay();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay]);

  useEffect(() => {
    return () => {
      stopMetronome();
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [stopMetronome]);

  const handleBpmChange = (value: number) => {
    const clampedBpm = Math.max(20, Math.min(300, value));
    setBpm(clampedBpm);
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white rounded-2xl shadow-xl p-6 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-100 rounded-xl">
            <Music className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">节拍器</h2>
            <p className="text-sm text-gray-500">精准控制你的节奏</p>
          </div>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className={`p-3 rounded-xl transition-colors ${
            showSettings ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      <div className="text-center mb-8">
        <div className="text-7xl font-bold text-gray-900 mb-2">{bpm}</div>
        <div className="text-lg text-gray-500">BPM</div>
      </div>

      <div className="flex justify-center gap-3 mb-8">
        {Array.from({ length: beatsPerMeasure }).map((_, index) => (
          <div
            key={index}
            className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-150 ${
              currentBeat === index + 1 && isPlaying
                ? index === 0
                  ? 'bg-red-500 scale-125 shadow-lg shadow-red-200'
                  : 'bg-indigo-500 scale-110 shadow-lg shadow-indigo-200'
                : index === 0
                ? 'bg-red-100 text-red-400'
                : 'bg-gray-100 text-gray-400'
            }`}
          >
            {currentBeat === index + 1 && isPlaying ? (
              <span className="text-white">{index + 1}</span>
            ) : (
              <span>{index + 1}</span>
            )}
          </div>
        ))}
      </div>

      {currentBeat > 0 && isPlaying && (
        <div className="text-center mb-6">
          <span className="text-3xl font-bold text-indigo-600">{currentBeat}</span>
          <span className="text-gray-400 ml-1">/ {beatsPerMeasure}</span>
        </div>
      )}

      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <label className="text-sm font-medium text-gray-700">速度 (BPM)</label>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBpmChange(bpm - 1)}
              className="p-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <Minus className="w-4 h-4 text-gray-600" />
            </button>
            <input
              type="number"
              min={20}
              max={300}
              value={bpm}
              onChange={(e) => handleBpmChange(parseInt(e.target.value, 10) || 120)}
              className="w-16 text-center py-1.5 border border-gray-300 rounded-lg text-lg font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={() => handleBpmChange(bpm + 1)}
              className="p-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <Plus className="w-4 h-4 text-gray-600" />
            </button>
          </div>
        </div>
        <input
          type="range"
          min={20}
          max={300}
          value={bpm}
          onChange={(e) => handleBpmChange(parseInt(e.target.value, 10))}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
        />
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>20</span>
          <span>300</span>
        </div>
      </div>

      <div className="flex gap-3 mb-6">
        <button
          onClick={tapTempo}
          className="flex-1 flex items-center justify-center gap-2 py-4 bg-amber-100 text-amber-700 rounded-xl font-semibold hover:bg-amber-200 transition-colors"
        >
          <Zap className="w-5 h-5" />
          点击测速
        </button>
        <button
          onClick={togglePlay}
          className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-xl font-semibold transition-all ${
            isPlaying
              ? 'bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-200'
              : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200'
          }`}
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          {isPlaying ? '停止' : '开始'}
        </button>
        <button
          onClick={toggleMute}
          className="p-4 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
        >
          {isMuted ? (
            <VolumeX className="w-5 h-5 text-gray-400" />
          ) : (
            <Volume2 className="w-5 h-5 text-gray-600" />
          )}
        </button>
      </div>

      {showSettings && (
        <div className="space-y-6 pt-6 border-t border-gray-100 animate-fade-in">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">拍号</label>
            <div className="grid grid-cols-3 gap-2">
              {TIME_SIGNATURES.map((ts) => (
                <button
                  key={ts}
                  onClick={() => setTimeSignature(ts)}
                  className={`py-2.5 px-4 rounded-lg font-medium transition-colors ${
                    timeSignature === ts
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {formatTimeSignature(ts)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-sm font-medium text-gray-700">音量</label>
              <span className="text-sm text-gray-500">{volume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => setVolume(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              disabled={isMuted}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">音色</label>
            <div className="grid grid-cols-3 gap-2">
              {SOUND_TYPES.map((sound) => (
                <button
                  key={sound.value}
                  onClick={() => setSoundType(sound.value)}
                  className={`py-2.5 px-4 rounded-lg font-medium transition-colors ${
                    soundType === sound.value
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {sound.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 text-center text-sm text-gray-400">
        按 <kbd className="px-2 py-1 bg-gray-100 rounded text-gray-600">空格</kbd> 开始/停止
      </div>
    </div>
  );
};

export default Metronome;
