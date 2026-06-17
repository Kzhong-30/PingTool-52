'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
} from 'lucide-react';
import { saveProgress, getProgress, formatTime, ProgressData } from '@/lib/progress';

interface AudioPlayerProps {
  src: string;
  lessonId: number;
  autoPlay?: boolean;
  initialTime?: number;
  onProgressUpdate?: (progress: ProgressData) => void;
  onComplete?: () => void;
}

export default function AudioPlayer({
  src,
  lessonId,
  autoPlay = false,
  initialTime = 0,
  onProgressUpdate,
  onComplete,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);
  const toastTimer = useRef<NodeJS.Timeout | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [showResumeToast, setShowResumeToast] = useState(false);
  const [resumeTime, setResumeTime] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showSaveToast, setShowSaveToast] = useState(false);

  useEffect(() => {
    const loadProgress = async () => {
      setIsLoading(true);
      try {
        const savedProgress = await getProgress(lessonId);
        setProgress(savedProgress);

        if (savedProgress.watchedSeconds > 0 && !savedProgress.completed && initialTime === 0) {
          setResumeTime(savedProgress.watchedSeconds);
          setShowResumeToast(true);
          toastTimer.current = setTimeout(() => {
            setShowResumeToast(false);
          }, 3000);
        }
      } catch (error) {
        console.error('Failed to load progress:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadProgress();

    return () => {
      if (autoSaveTimer.current) clearInterval(autoSaveTimer.current);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [lessonId, initialTime]);

  useEffect(() => {
    if (audioRef.current && progress && initialTime === 0) {
      const timeToSet = progress.watchedSeconds > 0 ? progress.watchedSeconds : 0;
      if (timeToSet > 0) {
        audioRef.current.currentTime = timeToSet;
        setCurrentTime(timeToSet);
      }
    } else if (audioRef.current && initialTime > 0) {
      audioRef.current.currentTime = initialTime;
      setCurrentTime(initialTime);
    }
  }, [progress, initialTime]);

  useEffect(() => {
    autoSaveTimer.current = setInterval(() => {
      handleSaveProgress();
    }, 10000);

    return () => {
      if (autoSaveTimer.current) {
        clearInterval(autoSaveTimer.current);
      }
    };
  }, [currentTime, duration, lessonId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!audioRef.current) return;

      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault();
          handlePlayPause();
          break;
        case 'arrowleft':
          e.preventDefault();
          handleSeek(-10);
          break;
        case 'arrowright':
          e.preventDefault();
          handleSeek(10);
          break;
        case 'arrowup':
          e.preventDefault();
          handleVolumeChange(0.1);
          break;
        case 'arrowdown':
          e.preventDefault();
          handleVolumeChange(-0.1);
          break;
        case 'm':
          e.preventDefault();
          handleMuteToggle();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isMuted, volume]);

  const handleSaveProgress = useCallback(async () => {
    if (!audioRef.current || currentTime === 0) return;

    const watchedSeconds = Math.floor(currentTime);
    const completed = duration > 0 && watchedSeconds >= duration * 0.9;

    const updatedProgress = await saveProgress(lessonId, watchedSeconds, completed);

    if (updatedProgress) {
      const newProgress: ProgressData = {
        watchedSeconds: updatedProgress.watchedSeconds,
        completed: updatedProgress.completed,
        lastUpdated: Date.now(),
      };
      setProgress(newProgress);
      onProgressUpdate?.(newProgress);

      if (updatedProgress.completed) {
        onComplete?.();
      }

      setShowSaveToast(true);
      setTimeout(() => setShowSaveToast(false), 1500);
    }
  }, [currentTime, duration, lessonId, onProgressUpdate, onComplete]);

  const handlePlayPause = useCallback(() => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      handleSaveProgress();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  }, [isPlaying, handleSaveProgress]);

  const handleSeek = useCallback((seconds: number) => {
    if (!audioRef.current || duration === 0) return;
    const newTime = Math.max(0, Math.min(duration, audioRef.current.currentTime + seconds));
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  }, [duration]);

  const handleProgressBarClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !progressBarRef.current || duration === 0) return;

    const rect = progressBarRef.current.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const newTime = Math.max(0, Math.min(duration, percent * duration));
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  }, [duration]);

  const handleVolumeChange = useCallback((delta: number) => {
    if (!audioRef.current) return;
    const newVolume = Math.max(0, Math.min(1, volume + delta));
    audioRef.current.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  }, [volume]);

  const handleMuteToggle = useCallback(() => {
    if (!audioRef.current) return;
    const newMuted = !isMuted;
    audioRef.current.muted = newMuted;
    setIsMuted(newMuted);
  }, [isMuted]);

  const handleVolumeSlider = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!audioRef.current) return;
    const newVolume = parseFloat(e.target.value);
    audioRef.current.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  }, []);

  const handleResume = useCallback(() => {
    setShowResumeToast(false);
  }, []);

  const handleJumpToResume = useCallback(() => {
    if (audioRef.current && resumeTime > 0) {
      audioRef.current.currentTime = resumeTime;
      setCurrentTime(resumeTime);
    }
    setShowResumeToast(false);
  }, [resumeTime]);

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
      setIsLoading(false);
    }
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    handleSaveProgress();
  }, [handleSaveProgress]);

  const handleWatchProgress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="relative w-full bg-gray-800 rounded-2xl p-6 border border-gray-700">
      <audio
        ref={audioRef}
        src={src}
        autoPlay={autoPlay}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
      />

      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800/80 rounded-2xl z-10">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      )}

      {showResumeToast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50">
          <div className="bg-gray-900/95 backdrop-blur-sm text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-4 border border-gray-700">
            <RotateCcw className="w-5 h-5 text-indigo-400" />
            <span>继续上次播放 ({formatTime(resumeTime)})</span>
            <div className="flex gap-2">
              <button
                onClick={handleJumpToResume}
                className="px-4 py-1 bg-indigo-600 hover:bg-indigo-700 rounded-lg text-sm transition-colors"
              >
                跳转
              </button>
              <button
                onClick={handleResume}
                className="px-4 py-1 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition-colors"
              >
                从头播放
              </button>
            </div>
          </div>
        </div>
      )}

      {showSaveToast && (
        <div className="absolute top-4 right-4 z-50">
          <div className="bg-emerald-900/90 backdrop-blur-sm text-emerald-300 px-4 py-2 rounded-lg flex items-center gap-2 border border-emerald-700">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <span className="text-sm">进度已保存</span>
          </div>
        </div>
      )}

      <div className="flex items-center gap-6">
        <button
          onClick={handlePlayPause}
          className="flex-shrink-0 w-16 h-16 bg-indigo-600 hover:bg-indigo-700 rounded-full flex items-center justify-center transition-colors shadow-lg"
          aria-label={isPlaying ? '暂停' : '播放'}
        >
          {isPlaying ? (
            <Pause className="w-8 h-8 text-white" />
          ) : (
            <Play className="w-8 h-8 text-white ml-1" />
          )}
        </button>

        <div className="flex-1 space-y-3">
          <div
            ref={progressBarRef}
            className="w-full h-2 bg-gray-600/50 rounded-full cursor-pointer group/progress"
            onClick={handleProgressBarClick}
          >
            <div className="relative h-full">
              <div
                className="absolute inset-y-0 left-0 bg-indigo-500 rounded-full"
                style={{ width: `${handleWatchProgress}%` }}
              >
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full opacity-0 group-hover/progress:opacity-100 transition-opacity shadow-lg" />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-gray-300 text-sm font-mono">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleMuteToggle}
                  className="text-gray-400 hover:text-white transition-colors p-1"
                  aria-label={isMuted ? '取消静音' : '静音'}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-5 h-5" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeSlider}
                  className="w-20 accent-indigo-500 cursor-pointer"
                  aria-label="音量"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
