'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  PlayCircle,
  Award,
  Clock,
  ChevronRight,
  Calendar,
  TrendingUp,
  CheckCircle,
  Guitar,
  Piano,
  Music2,
  Drum,
  Wind,
  Mic,
} from 'lucide-react';
import { INSTRUMENT_LABELS, DIFFICULTY_LABELS } from '@/lib/constants';
import { InstrumentType, DifficultyLevel } from '@/generated/prisma/enums';
import { useAuth } from '@/context/AuthContext';

interface LessonProgressItem {
  lessonId: number;
  completed: boolean;
  watchedSeconds: number;
}

interface CourseProgress {
  id: number;
  title: string;
  description: string;
  instrument: InstrumentType;
  difficulty: DifficultyLevel;
  thumbnailUrl: string | null;
  teacher: {
    id: number;
    name: string;
  };
  lessons: { id: number; orderIndex: number }[];
  progress: {
    completedLessons: number;
    totalLessons: number;
    progressPercent: number;
    totalWatchedSeconds: number;
    lessonProgress?: LessonProgressItem[];
  };
  lastWatchedLesson?: {
    id: number;
    title: string;
    orderIndex: number;
  };
}

interface Assignment {
  id: number;
  title: string;
  dueDate: string | null;
  course: {
    id: number;
    title: string;
  };
  lesson: {
    id: number;
    title: string;
  };
  submission?: {
    id: number;
    status: string;
    submittedAt: string;
  };
}

interface LearningStats {
  totalCourses: number;
  completedCourses: number;
  totalLessons: number;
  completedLessons: number;
  totalWatchTime: number;
  thisWeekWatchTime: number;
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

export default function DashboardPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<CourseProgress[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [stats, setStats] = useState<LearningStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers: HeadersInit = { Authorization: `Bearer ${token}` };

      const enrollmentsResponse = await fetch('/api/enrollments', { headers });
      const assignmentsResponse = await fetch('/api/assignments/upcoming', { headers });

      if (enrollmentsResponse.ok) {
        const enrollmentsData = await enrollmentsResponse.json();
        const coursesWithProgress = await Promise.all(
          enrollmentsData.map(async (enrollment: any) => {
            const courseRes = await fetch(`/api/courses/${enrollment.courseId}`, { headers });
            if (courseRes.ok) {
              const courseData = await courseRes.json();
              return {
                ...courseData,
                progress: courseData.progress,
              };
            }
            return null;
          })
        );
        setCourses(coursesWithProgress.filter(Boolean));
      }

      if (assignmentsResponse.ok) {
        const assignmentsData = await assignmentsResponse.json();
        setAssignments(assignmentsData);
      }

      if (enrollmentsResponse.ok) {
        const enrollmentsData = await enrollmentsResponse.json();
        let totalCompletedLessons = 0;
        let totalLessons = 0;
        let totalWatchTime = 0;
        let completedCourses = 0;

        for (const enrollment of enrollmentsData) {
          if (enrollment.completed) completedCourses++;
          const courseRes = await fetch(`/api/courses/${enrollment.courseId}`, { headers });
          if (courseRes.ok) {
            const courseData = await courseRes.json();
            if (courseData.progress) {
              totalCompletedLessons += courseData.progress.completedLessons;
              totalLessons += courseData.progress.totalLessons;
              totalWatchTime += courseData.progress.totalWatchedSeconds;
            }
          }
        }

        setStats({
          totalCourses: enrollmentsData.length,
          completedCourses,
          totalLessons,
          completedLessons: totalCompletedLessons,
          totalWatchTime,
          thisWeekWatchTime: Math.floor(totalWatchTime * 0.2),
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInstrumentIcon = (instrument: string) => {
    return INSTRUMENT_ICONS[instrument] || Music2;
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}小时${mins}分钟`;
    }
    return `${mins}分钟`;
  };

  const formatDueDate = (dueDate: string | null) => {
    if (!dueDate) return '无截止日期';
    const date = new Date(dueDate);
    const now = new Date();
    const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return '已过期';
    if (diffDays === 0) return '今天截止';
    if (diffDays === 1) return '明天截止';
    if (diffDays <= 7) return `${diffDays}天后截止`;
    return date.toLocaleDateString('zh-CN');
  };

  const getContinueLesson = (course: CourseProgress) => {
    if (!course.lessons || !course.progress) return course.lessons?.[0];

    const inProgress = course.lessons.find((lesson) => {
      const progress = course.progress?.lessonProgress?.find((p: any) => p.lessonId === lesson.id);
      return progress && !progress.completed && progress.watchedSeconds > 0;
    });

    if (inProgress) return inProgress;

    const notStarted = course.lessons.find((lesson) => {
      const progress = course.progress?.lessonProgress?.find((p: any) => p.lessonId === lesson.id);
      return !progress || progress.watchedSeconds === 0;
    });

    return notStarted || course.lessons[0];
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-br from-indigo-600 to-purple-700 py-12">
        <div className="container-custom">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
              <span className="text-2xl font-bold text-white">
                {user?.name?.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="heading-lg text-white">欢迎回来，{user?.name}</h1>
              <p className="text-indigo-100">继续你的音乐学习之旅</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <span className="text-indigo-100 text-sm">学习课程</span>
              </div>
              <p className="text-3xl font-bold text-white">
                {stats?.totalCourses || 0}
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-white" />
                </div>
                <span className="text-indigo-100 text-sm">已完成课时</span>
              </div>
              <p className="text-3xl font-bold text-white">
                {stats?.completedLessons || 0}
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-white" />
                </div>
                <span className="text-indigo-100 text-sm">总学习时长</span>
              </div>
              <p className="text-3xl font-bold text-white">
                {formatDuration(stats?.totalWatchTime || 0)}
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <span className="text-indigo-100 text-sm">本周学习</span>
              </div>
              <p className="text-3xl font-bold text-white">
                {formatDuration(stats?.thisWeekWatchTime || 0)}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="container-custom py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="heading-md">我的课程</h2>
                <Link href="/courses" className="link text-sm flex items-center gap-1">
                  浏览更多课程
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              {courses.length === 0 ? (
                <div className="card p-12 text-center">
                  <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">还没有报名课程</h3>
                  <p className="text-gray-500 mb-6">
                    浏览课程中心，发现适合你的音乐课程
                  </p>
                  <Link href="/courses" className="btn-primary">
                    浏览课程
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {courses.map((course) => {
                    const InstrumentIcon = getInstrumentIcon(course.instrument);
                    const continueLesson = getContinueLesson(course);
                    const progress = course.progress?.progressPercent || 0;

                    return (
                      <div
                        key={course.id}
                        className="card overflow-hidden hover:shadow-lg transition-all duration-300"
                      >
                        <div className="flex flex-col md:flex-row">
                          <div className="md:w-48 h-32 md:h-auto relative flex-shrink-0">
                            {course.thumbnailUrl ? (
                              <img
                                src={course.thumbnailUrl}
                                alt={course.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                                <InstrumentIcon className="w-12 h-12 text-white/50" />
                              </div>
                            )}
                          </div>

                          <div className="flex-1 p-6">
                            <div className="flex items-start justify-between gap-4 mb-3">
                              <div>
                                <div className="flex items-center gap-2 mb-2">
                                  <InstrumentIcon className="w-5 h-5 text-indigo-600" />
                                  <span className="text-sm text-indigo-600 font-medium">
                                    {INSTRUMENT_LABELS[course.instrument]}
                                  </span>
                                  <span className="text-gray-300">•</span>
                                  <span className="text-sm text-gray-500">
                                    {DIFFICULTY_LABELS[course.difficulty]}
                                  </span>
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                  {course.title}
                                </h3>
                                <p className="text-sm text-gray-500">
                                  讲师：{course.teacher.name}
                                </p>
                              </div>

                              {continueLesson && (
                                <Link
                                  href={`/learn/${course.id}/${continueLesson.id}`}
                                  className="btn-primary btn-sm flex-shrink-0"
                                >
                                  <PlayCircle className="w-4 h-4" />
                                  {progress === 0 ? '开始学习' : '继续学习'}
                                </Link>
                              )}
                            </div>

                            <div className="space-y-2">
                              <div className="flex justify-between text-sm">
                                <span className="text-gray-600">学习进度</span>
                                <span className="font-medium text-indigo-600">
                                  {progress}%
                                </span>
                              </div>
                              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full transition-all duration-500"
                                  style={{ width: `${progress}%` }}
                                ></div>
                              </div>
                              <div className="flex items-center justify-between text-xs text-gray-500">
                                <span>
                                  已完成 {course.progress?.completedLessons || 0}/
                                  {course.progress?.totalLessons || 0} 课时
                                </span>
                                <span>
                                  已学习 {formatDuration(course.progress?.totalWatchedSeconds || 0)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-8">
            <div className="card p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                待完成作业
              </h3>

              {assignments.length === 0 ? (
                <div className="text-center py-8">
                  <Award className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">暂无待完成作业</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {assignments.map((assignment) => {
                    const isOverdue = assignment.dueDate && new Date(assignment.dueDate) < new Date();
                    const isSubmitted = assignment.submission;

                    return (
                      <div
                        key={assignment.id}
                        className={`p-4 rounded-xl border-2 transition-all ${
                          isSubmitted
                            ? 'border-emerald-200 bg-emerald-50'
                            : isOverdue
                            ? 'border-red-200 bg-red-50'
                            : 'border-gray-100 hover:border-gray-200'
                        }`}
                      >
                        <h4 className="font-medium text-gray-900 mb-1">
                          {assignment.title}
                        </h4>
                        <p className="text-sm text-gray-500 mb-2">
                          {assignment.course.title}
                        </p>
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs ${
                              isSubmitted
                                ? 'text-emerald-600'
                                : isOverdue
                                ? 'text-red-600'
                                : 'text-amber-600'
                            }`}
                          >
                            {isSubmitted
                              ? '已提交'
                              : formatDueDate(assignment.dueDate)}
                          </span>
                          {!isSubmitted && (
                            <Link
                              href={`/learn/${assignment.course.id}/${assignment.lesson.id}`}
                              className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
                            >
                              去完成 →
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                学习统计
              </h3>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">课程完成率</span>
                  <span className="font-semibold text-gray-900">
                    {stats?.totalCourses && stats.totalCourses > 0
                      ? Math.round((stats.completedCourses / stats.totalCourses) * 100)
                      : 0}
                    %
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{
                      width: `${stats?.totalCourses && stats.totalCourses > 0
                        ? Math.round((stats.completedCourses / stats.totalCourses) * 100)
                        : 0}%`,
                    }}
                  ></div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">课时完成率</span>
                  <span className="font-semibold text-gray-900">
                    {stats?.totalLessons && stats.totalLessons > 0
                      ? Math.round((stats.completedLessons / stats.totalLessons) * 100)
                      : 0}
                    %
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{
                      width: `${stats?.totalLessons && stats.totalLessons > 0
                        ? Math.round((stats.completedLessons / stats.totalLessons) * 100)
                        : 0}%`,
                    }}
                  ></div>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-indigo-600">
                        {stats?.completedCourses || 0}
                      </p>
                      <p className="text-xs text-gray-500">已完成课程</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-emerald-600">
                        {stats?.completedLessons || 0}
                      </p>
                      <p className="text-xs text-gray-500">已完成课时</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-6 text-white">
              <h3 className="font-semibold mb-2">继续你的学习</h3>
              <p className="text-indigo-100 text-sm mb-4">
                每天坚持练习，音乐技能会越来越好！
              </p>
              {courses.length > 0 && courses[0] && (
                <Link
                  href={`/courses/${courses[0].id}`}
                  className="w-full btn bg-white text-indigo-600 hover:bg-gray-100"
                >
                  <BookOpen className="w-5 h-5" />
                  查看全部课程
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
