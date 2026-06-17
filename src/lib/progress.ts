'use client';

export interface ProgressData {
  watchedSeconds: number;
  completed: boolean;
  lastUpdated: number;
}

export interface LessonProgressResponse {
  id?: number;
  watchedSeconds: number;
  completed: boolean;
  lastWatchedAt: string | null;
}

const getLocalStorageKey = (lessonId: number | string) => `progress_${lessonId}`;

export const saveProgressToLocalStorage = (
  lessonId: number | string,
  watchedSeconds: number,
  completed: boolean
): void => {
  try {
    const data: ProgressData = {
      watchedSeconds,
      completed,
      lastUpdated: Date.now(),
    };
    localStorage.setItem(getLocalStorageKey(lessonId), JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save progress to localStorage:', error);
  }
};

export const getProgressFromLocalStorage = (
  lessonId: number | string
): ProgressData | null => {
  try {
    const stored = localStorage.getItem(getLocalStorageKey(lessonId));
    if (stored) {
      return JSON.parse(stored) as ProgressData;
    }
  } catch (error) {
    console.error('Failed to get progress from localStorage:', error);
  }
  return null;
};

export const saveProgress = async (
  lessonId: number,
  watchedSeconds: number,
  completed: boolean
): Promise<LessonProgressResponse | null> => {
  try {
    const token = localStorage.getItem('token');
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch('/api/progress', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        lessonId,
        watchedSeconds,
        completed,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      saveProgressToLocalStorage(lessonId, watchedSeconds, completed);
      return data;
    }
  } catch (error) {
    console.error('Failed to save progress to API:', error);
  }

  saveProgressToLocalStorage(lessonId, watchedSeconds, completed);
  return null;
};

export const getProgress = async (
  lessonId: number
): Promise<ProgressData> => {
  let apiProgress: ProgressData | null = null;

  try {
    const token = localStorage.getItem('token');
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`/api/progress/${lessonId}`, {
      method: 'GET',
      headers,
    });

    if (response.ok) {
      const data = await response.json() as LessonProgressResponse;
      apiProgress = {
        watchedSeconds: data.watchedSeconds || 0,
        completed: data.completed || false,
        lastUpdated: data.lastWatchedAt ? new Date(data.lastWatchedAt).getTime() : Date.now(),
      };
      saveProgressToLocalStorage(lessonId, apiProgress.watchedSeconds, apiProgress.completed);
    }
  } catch (error) {
    console.error('Failed to get progress from API:', error);
  }

  const localProgress = getProgressFromLocalStorage(lessonId);

  if (apiProgress && localProgress) {
    return {
      watchedSeconds: Math.max(apiProgress.watchedSeconds, localProgress.watchedSeconds),
      completed: apiProgress.completed || localProgress.completed,
      lastUpdated: Math.max(apiProgress.lastUpdated, localProgress.lastUpdated),
    };
  }

  if (apiProgress) {
    return apiProgress;
  }

  if (localProgress) {
    return localProgress;
  }

  return {
    watchedSeconds: 0,
    completed: false,
    lastUpdated: Date.now(),
  };
};

export const formatTime = (seconds: number): string => {
  if (!seconds || isNaN(seconds)) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};
