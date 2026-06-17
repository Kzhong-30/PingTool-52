'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  RotateCcw,
} from 'lucide-react';
import { saveProgress, getProgress, formatTime, ProgressData } from '@/lib/progress';

interface VideoPlayerProps {
  src: string;
  poster?: string;
  lessonId: number;
  autoPlay?: boolean;
  initialTime?: number;
  onProgressUpdate?: (progress: ProgressData) => void;
  onComplete?: () => void;
}

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export default function VideoPlayer({
  src,
  poster,
  lessonId,
  autoPlay = false,
  initialTime = 0,
  onProgressUpdate,
  onComplete,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);
  const toastTimer = useRef<NodeJS.Timeout | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [showResumeToast, setShowResumeToast] = useState(false);
  const [resumeTime, setResumeTime] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showSaveToast, setShowSaveToast] = useState(false);

  const hideControlsTimer = useRef<NodeJS.Timeout | null>(null);

  const handleShowControls = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }
    hideControlsTimer.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
      }
    }, 3000);
  }, [isPlaying]);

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
      if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [lessonId, initialTime]);

  useEffect(() => {
    if (videoRef.current && progress && initialTime === 0) {
      const timeToSet = progress.watchedSeconds > 0 ? progress.watchedSeconds : 0;
      if (timeToSet > 0) {
        videoRef.current.currentTime = timeToSet;
        setCurrentTime(timeToSet);
      }
    } else if (videoRef.current && initialTime > 0) {
      videoRef.current.currentTime = initialTime;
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
      if (!videoRef.current) return;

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
        case 'f':
          e.preventDefault();
          handleFullscreen();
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

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleSaveProgress = useCallback(async () => {
    if (!videoRef.current || currentTime === 0) return;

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
    if (!videoRef.current) return;

    if (isPlaying) {
      videoRef.current.pause();
      handleSaveProgress();
    } else {
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  }, [isPlaying, handleSaveProgress]);

  const handleSeek = useCallback((seconds: number) => {
    if (!videoRef.current || duration === 0) return;
    const newTime = Math.max(0, Math.min(duration, videoRef.current.currentTime + seconds));
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  }, [duration]);

  const handleProgressBarClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current || !progressBarRef.current || duration === 0) return;

    const rect = progressBarRef.current.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const newTime = Math.max(0, Math.min(duration, percent * duration));
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  }, [duration]);

  const handleVolumeChange = useCallback((delta: number) => {
    if (!videoRef.current) return;
    const newVolume = Math.max(0, Math.min(1, volume + delta));
    videoRef.current.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  }, [volume]);

  const handleMuteToggle = useCallback(() => {
    if (!videoRef.current) return;
    const newMuted = !isMuted;
    videoRef.current.muted = newMuted;
    setIsMuted(newMuted);
  }, [isMuted]);

  const handleVolumeSlider = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const newVolume = parseFloat(e.target.value);
    videoRef.current.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  }, []);

  const handleFullscreen = useCallback(() => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, []);

  const handleSpeedChange = useCallback((speed: number) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = speed;
    setPlaybackSpeed(speed);
    setShowSpeedMenu(false);
  }, []);

  const handleResume = useCallback(() => {
    setShowResumeToast(false);
  }, []);

  const handleJumpToResume = useCallback(() => {
    if (videoRef.current && resumeTime > 0) {
      videoRef.current.currentTime = resumeTime;
      setCurrentTime(resumeTime);
    }
    setShowResumeToast(false);
  }, [resumeTime]);

  const handleTimeUpdate = useCallback(() => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      setIsLoading(false);
    }
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    handleSaveProgress();
  }, [handleSaveProgress]);

  const handleWatchProgress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedProgress = videoRef.current?.buffered.length
    ? (videoRef.current.buffered.end(videoRef.current.buffered.length - 1) / duration) * 100
    : 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden group"
      onMouseMove={handleShowControls}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        className="w-full h-full object-contain"
        autoPlay={autoPlay}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
        onClick={handlePlayPause}
      />

      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent"></div>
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

      <div
        className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent pt-20 pb-4 px-4 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          ref={progressBarRef}
          className="w-full h-1.5 bg-gray-600/50 rounded-full cursor-pointer group/progress mb-4"
          onClick={handleProgressBarClick}
        >
          <div className="relative h-full">
            <div
              className="absolute inset-y-0 left-0 bg-gray-500/50 rounded-full"
              style={{ width: `${bufferedProgress}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-indigo-500 rounded-full"
              style={{ width: `${handleWatchProgress}%` }}
            >
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover/progress:opacity-100 transition-opacity shadow-lg" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={handlePlayPause}
              className="text-white hover:text-indigo-400 transition-colors p-1"
              aria-label={isPlaying ? '暂停' : '播放'}
            >
              {isPlaying ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8" />}
            </button>

            <div className="flex items-center gap-2 group/volume">
              <button
                onClick={handleMuteToggle}
                className="text-white hover:text-indigo-400 transition-colors p-1"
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
                className="w-0 group-hover/volume:w-20 transition-all duration-300 accent-indigo-500 cursor-pointer"
                aria-label="音量"
              />
            </div>

            <span className="text-white text-sm font-mono min-w-[100px]">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                className="text-white hover:text-indigo-400 transition-colors p-2 rounded-lg hover:bg-white/10 flex items-center gap-1"
                aria-label="播放速度"
              >
                <Settings className="w-4 h-4" />
                <span className="text-sm">{playbackSpeed}x</span>
              </button>

              {showSpeedMenu && (
                <div className="absolute bottom-full right-0 mb-2 bg-gray-900/95 backdrop-blur-sm rounded-xl shadow-2xl border border-gray-700 py-2 min-w-[120px]">
                  {PLAYBACK_SPEEDS.map((speed) => (
                    <button
                      key={speed}
                      onClick={() => handleSpeedChange(speed)}
                      className={`w-full px-4 py-2 text-left text-sm transition-colors ${
                        playbackSpeed === speed
                          ? 'bg-indigo-600 text-white'
                          : 'text-gray-300 hover:bg-white/10'
                      }`}
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleFullscreen}
              className="text-white hover:text-indigo-400 transition-colors p-2 rounded-lg hover:bg-white/10"
              aria-label={isFullscreen ? '退出全屏' : '全屏'}
            >
              {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {!isPlaying && !isLoading && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-black/30 cursor-pointer"
          onClick={handlePlayPause}
        >
          <div className="w-20 h-20 bg-indigo-600/90 rounded-full flex items-center justify-center hover:bg-indigo-600 transition-colors shadow-2xl hover:scale-105 transform duration-200">
            <Play className="w-10 h-10 text-white ml-1" />
          </div>
        </div>
      )}
    </div>
  );
}
