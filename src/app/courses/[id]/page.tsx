'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { PlayCircle, CheckCircle, Clock, User, BookOpen, Award, ChevronRight, Guitar, Piano, Music2, Drum, Wind, Mic, FileMusic } from 'lucide-react';
import { INSTRUMENT_LABELS, DIFFICULTY_LABELS } from '@/lib/constants';
import { InstrumentType, DifficultyLevel } from '@/generated/prisma/enums';
import { useAuth } from '@/context/AuthContext';

interface Lesson {
  id: number;
  title: string;
  description: string;
  videoUrl: string | null;
  audioUrl: string | null;
  duration: number;
  orderIndex: number;
  sheetMusic: { id: number; title: string; pdfUrl: string }[];
  assignments: { id: number; title: string; dueDate: string | null }[];
}

interface Course {
  id: number;
  title: string;
  description: string;
  instrument: InstrumentType;
  difficulty: DifficultyLevel;
  thumbnailUrl: string | null;
  price: number;
  teacher: {
    id: number;
    name: string;
    avatarUrl: string | null;
    bio: string | null;
  };
  lessons: Lesson[];
  enrollment: any | null;
  progress: {
    enrollment: any;
    lessonProgress: any[];
    completedLessons: number;
    totalLessons: number;
    progressPercent: number;
    totalWatchedSeconds: number;
  } | null;
}

const INSTRUMENT_ICONS: Record<string, any> = {
  GUITAR: Guitar,
  PIANO: Piano,
  VIOLIN: Music2,
  DRUMS: Drum,
  FLUTE: Wind,
  SAXOPHONE: Wind,
  TRUMPET: Wind,
  CLARINET: Wind,
  VOICE: Mic,
  OTHER: Music2,
};

const DIFFICULTY_COLORS: Record<string, string> = {
  BEGINNER: 'bg-emerald-100 text-emerald-700',
  INTERMEDIATE: 'bg-amber-100 text-amber-700',
  ADVANCED: 'bg-red-100 text-red-700',
};

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    fetchCourse();
  }, [params.id]);

  const fetchCourse = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/courses/${params.id}`, { headers });
      if (response.ok) {
        const data = await response.json();
        setCourse(data);
      } else if (response.status === 404) {
        router.push('/courses');
      }
    } catch (error) {
      console.error('Error fetching course:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async () => {
    if (!user) {
      router.push('/login');
      return;
    }

    try {
      setEnrolling(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/enroll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ courseId: parseInt(params.id as string) }),
      });

      if (response.ok) {
        fetchCourse();
      } else {
        const data = await response.json();
        alert(data.error || '报名失败');
      }
    } catch (error) {
      console.error('Error enrolling:', error);
      alert('报名失败，请重试');
    } finally {
      setEnrolling(false);
    }
  };

  const getLessonProgress = (lessonId: number) => {
    if (!course?.progress?.lessonProgress) return null;
    return course.progress.lessonProgress.find((p) => p.lessonId === lessonId);
  };

  const getContinueLesson = () => {
    if (!course?.lessons || !course?.progress) return course?.lessons[0];

    const inProgress = course.lessons.find((lesson) => {
      const progress = getLessonProgress(lesson.id);
      return progress && !progress.completed && progress.watchedSeconds > 0;
    });

    if (inProgress) return inProgress;

    const notStarted = course.lessons.find((lesson) => {
      const progress = getLessonProgress(lesson.id);
      return !progress || progress.watchedSeconds === 0;
    });

    return notStarted || course.lessons[0];
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getInstrumentIcon = (instrument: string) => {
    return INSTRUMENT_ICONS[instrument] || Music2;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">课程不存在</h2>
          <Link href="/courses" className="btn-primary">
            返回课程列表
          </Link>
        </div>
      </div>
    );
  }

  const InstrumentIcon = getInstrumentIcon(course.instrument);
  const continueLesson = getContinueLesson();
  const isEnrolled = !!course.enrollment;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-br from-indigo-600 to-purple-700 py-16">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <span className={`badge ${DIFFICULTY_COLORS[course.difficulty]}`}>
                  {DIFFICULTY_LABELS[course.difficulty]}
                </span>
                <span className="badge bg-indigo-100 text-indigo-700 flex items-center gap-1">
                  <InstrumentIcon className="w-3 h-3" />
                  {INSTRUMENT_LABELS[course.instrument]}
                </span>
              </div>

              <h1 className="heading-lg text-white mb-4">{course.title}</h1>
              <p className="text-indigo-100 text-lg mb-6">{course.description}</p>

              <div className="flex flex-wrap items-center gap-6 text-indigo-100">
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  <span>{course.teacher.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  <span>{course.lessons.length} 课时</span>
                </div>
                {isEnrolled && course.progress && (
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5" />
                    <span>已完成 {course.progress.completedLessons}/{course.progress.totalLessons} 课时</span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-1">
              <div className="card p-6">
                <div className="text-3xl font-bold text-indigo-600 mb-6">
                  {course.price === 0 ? '免费课程' : `¥${course.price}`}
                </div>

                {isEnrolled ? (
                  <>
                    <div className="mb-4">
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-gray-600">学习进度</span>
                        <span className="font-medium text-indigo-600">
                          {course.progress?.progressPercent || 0}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full transition-all duration-500"
                          style={{ width: `${course.progress?.progressPercent || 0}%` }}
                        ></div>
                      </div>
                    </div>

                    {continueLesson && (
                      <Link
                        href={`/learn/${course.id}/${continueLesson.id}`}
                        className="btn-primary w-full mb-3"
                      >
                        <PlayCircle className="w-5 h-5" />
                        {course.progress?.progressPercent === 0 ? '开始学习' : '继续学习'}
                      </Link>
                    )}
                  </>
                ) : (
                  <button
                    onClick={handleEnroll}
                    disabled={enrolling}
                    className="btn-primary w-full mb-3"
                  >
                    {enrolling ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    ) : (
                      <>
                        <PlayCircle className="w-5 h-5" />
                        立即报名
                      </>
                    )}
                  </button>
                )}

                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                    <span>终身观看权限</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                    <span>作业批改服务</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                    <span>学习进度跟踪</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container-custom py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="card p-6">
              <h2 className="heading-md mb-4">课程讲师</h2>
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-pink-500 flex items-center justify-center flex-shrink-0">
                  <User className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    {course.teacher.name}
                  </h3>
                  <p className="text-gray-500 text-sm mb-3">专业音乐讲师</p>
                  <p className="text-gray-600">{course.teacher.bio || '资深音乐教育工作者，拥有多年教学经验。'}</p>
                </div>
              </div>
            </div>

            <div className="card p-6">
              <h2 className="heading-md mb-6">课程大纲</h2>
              <div className="space-y-3">
                {course.lessons.map((lesson, index) => {
                  const progress = getLessonProgress(lesson.id);
                  const isCompleted = progress?.completed;
                  const isInProgress = progress && !progress.completed && progress.watchedSeconds > 0;

                  return (
                    <div
                      key={lesson.id}
                      className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                        isCompleted
                          ? 'border-emerald-200 bg-emerald-50'
                          : isInProgress
                          ? 'border-indigo-200 bg-indigo-50'
                          : 'border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                            isCompleted
                              ? 'bg-emerald-500 text-white'
                              : isInProgress
                              ? 'bg-indigo-500 text-white'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {isCompleted ? (
                            <CheckCircle className="w-5 h-5" />
                          ) : isInProgress ? (
                            <Clock className="w-5 h-5" />
                          ) : (
                            <span className="font-semibold">{index + 1}</span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h4
                                className={`font-medium ${
                                  isCompleted ? 'text-emerald-700' : 'text-gray-900'
                                }`}
                              >
                                {lesson.title}
                              </h4>
                              <p className="text-sm text-gray-500 mt-1 line-clamp-1">
                                {lesson.description}
                              </p>
                            </div>

                            {isEnrolled ? (
                              <Link
                                href={`/learn/${course.id}/${lesson.id}`}
                                className="btn-ghost btn-sm flex-shrink-0"
                              >
                                {isCompleted ? '复习' : isInProgress ? '继续' : '学习'}
                                <ChevronRight className="w-4 h-4" />
                              </Link>
                            ) : (
                              <div className="flex items-center gap-2 text-sm text-gray-400 flex-shrink-0">
                                <Clock className="w-4 h-4" />
                                {formatDuration(lesson.duration)}
                              </div>
                            )}
                          </div>

                          {isInProgress && progress && lesson.duration > 0 && (
                            <div className="mt-3">
                              <div className="flex justify-between text-xs text-gray-500 mb-1">
                                <span>观看进度</span>
                                <span>
                                  {formatDuration(progress.watchedSeconds)} / {formatDuration(lesson.duration)}
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-indigo-500 rounded-full"
                                  style={{
                                    width: `${Math.min(
                                      lesson.duration > 0 ? (progress.watchedSeconds / lesson.duration) * 100 : 0,
                                      100
                                    )}%`,
                                  }}
                                ></div>
                              </div>
                            </div>
                          )}

                          {isEnrolled && (lesson.sheetMusic.length > 0 || lesson.assignments.length > 0) && (
                            <div className="flex flex-wrap gap-2 mt-3">
                              {lesson.sheetMusic.length > 0 && (
                                <span className="badge bg-blue-50 text-blue-600 flex items-center gap-1">
                                  <FileMusic className="w-3 h-3" />
                                  {lesson.sheetMusic.length} 份乐谱
                                </span>
                              )}
                              {lesson.assignments.length > 0 && (
                                <span className="badge bg-amber-50 text-amber-600 flex items-center gap-1">
                                  <BookOpen className="w-3 h-3" />
                                  {lesson.assignments.length} 个作业
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="card p-6 sticky top-24">
              <h3 className="font-semibold text-gray-900 mb-4">课程信息</h3>
              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">乐器类型</span>
                  <span className="font-medium text-gray-900">
                    {INSTRUMENT_LABELS[course.instrument]}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">难度等级</span>
                  <span className="font-medium text-gray-900">
                    {DIFFICULTY_LABELS[course.difficulty]}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">课时数量</span>
                  <span className="font-medium text-gray-900">{course.lessons.length} 课时</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">总时长</span>
                  <span className="font-medium text-gray-900">
                    {formatDuration(course.lessons.reduce((sum, l) => sum + l.duration, 0))}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
