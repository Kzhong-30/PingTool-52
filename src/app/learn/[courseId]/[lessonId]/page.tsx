'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Clock,
  FileMusic,
  BookOpen,
  Upload,
  User,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import VideoPlayer from '@/components/VideoPlayer';
import AudioPlayer from '@/components/AudioPlayer';
import { ProgressData } from '@/lib/progress';

interface Lesson {
  id: number;
  title: string;
  description: string;
  videoUrl: string | null;
  audioUrl: string | null;
  duration: number;
  orderIndex: number;
  courseId: number;
  sheetMusic: { id: number; title: string; pdfUrl: string }[];
  assignments: {
    id: number;
    title: string;
    description: string;
    dueDate: string | null;
  }[];
}

interface Course {
  id: number;
  title: string;
  lessons: { id: number; title: string; orderIndex: number }[];
}

interface LessonProgress extends ProgressData {
  id?: number;
  lastWatchedAt?: string;
}

interface Submission {
  id: number;
  fileUrl: string;
  fileName: string;
  status: string;
  grade: number | null;
  feedback: string | null;
  submittedAt: string;
}

export default function LearnPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<LessonProgress | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [assignmentComment, setAssignmentComment] = useState('');
  const [initialTime, setInitialTime] = useState(0);
  const [showProgressSaved, setShowProgressSaved] = useState(false);

  const courseId = parseInt(params.courseId as string);
  const lessonId = parseInt(params.lessonId as string);

  useEffect(() => {
    fetchData();
  }, [params.courseId, params.lessonId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers: HeadersInit = { Authorization: `Bearer ${token}` };

      const [courseRes, progressRes] = await Promise.all([
        fetch(`/api/courses/${courseId}`, { headers }),
        fetch(`/api/progress/${lessonId}`, { headers }),
      ]);

      if (courseRes.ok) {
        const courseData = await courseRes.json();
        setCourse(courseData);
        const currentLesson = courseData.lessons.find((l: any) => l.id === lessonId);
        setLesson(currentLesson);
      }

      if (progressRes.ok) {
        const progressData = await progressRes.json();
        setProgress(progressData);
        if (progressData.watchedSeconds > 0 && !progressData.completed) {
          setInitialTime(progressData.watchedSeconds);
        }
      }

      await fetchSubmissions();
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/submissions?lessonId=${lessonId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setSubmissions(data);
      }
    } catch (error) {
      console.error('Error fetching submissions:', error);
    }
  };

  const handleMarkComplete = async () => {
    if (!lesson) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/progress', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          lessonId: lesson.id,
          watchedSeconds: lesson.duration,
          completed: true,
        }),
      });

      if (response.ok) {
        const updatedProgress = await response.json();
        setProgress(updatedProgress);
        setShowProgressSaved(true);
        setTimeout(() => setShowProgressSaved(false), 2000);
      }
    } catch (error) {
      console.error('Error marking complete:', error);
    }
  };

  const handleProgressUpdate = (updatedProgress: ProgressData) => {
    setProgress({
      ...updatedProgress,
      lastWatchedAt: new Date(updatedProgress.lastUpdated).toISOString(),
    });
  };

  const handleComplete = () => {
    setShowProgressSaved(true);
    setTimeout(() => setShowProgressSaved(false), 2000);
  };

  const getCurrentLessonIndex = () => {
    if (!course?.lessons) return -1;
    return course.lessons.findIndex((l) => l.id === lessonId);
  };

  const getPreviousLesson = () => {
    const currentIndex = getCurrentLessonIndex();
    if (currentIndex > 0) {
      return course!.lessons[currentIndex - 1];
    }
    return null;
  };

  const getNextLesson = () => {
    const currentIndex = getCurrentLessonIndex();
    if (course?.lessons && currentIndex < course.lessons.length - 1) {
      return course.lessons[currentIndex + 1];
    }
    return null;
  };

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !lesson?.assignments[0]) return;

    try {
      setSubmitting(true);
      const token = localStorage.getItem('token');

      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('assignmentId', lesson.assignments[0].id.toString());
      formData.append('comment', assignmentComment);

      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.ok) {
        setSelectedFile(null);
        setAssignmentComment('');
        await fetchSubmissions();
      } else {
        const data = await response.json();
        alert(data.error || '上传失败');
      }
    } catch (error) {
      console.error('Error uploading:', error);
      alert('上传失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const previousLesson = getPreviousLesson();
  const nextLesson = getNextLesson();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!lesson || !course) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-white">
          <BookOpen className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">课程不存在</h2>
          <Link href="/courses" className="btn-primary">
            返回课程列表
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="bg-gray-800 border-b border-gray-700 py-4">
        <div className="container-custom">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href={`/courses/${courseId}`}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-6 h-6" />
              </Link>
              <div>
                <p className="text-sm text-gray-400">{course.title}</p>
                <h1 className="text-lg font-semibold text-white">
                  第 {getCurrentLessonIndex() + 1} 课：{lesson.title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {previousLesson && (
                <Link
                  href={`/learn/${courseId}/${previousLesson.id}`}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                  title="上一课"
                >
                  <ChevronLeft className="w-5 h-5" />
                </Link>
              )}
              {nextLesson && (
                <Link
                  href={`/learn/${courseId}/${nextLesson.id}`}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                  title="下一课"
                >
                  <ChevronRight className="w-5 h-5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container-custom py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {showProgressSaved && (
              <div className="mb-4 p-3 bg-emerald-900/50 border border-emerald-700 text-emerald-300 rounded-lg flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                <span>进度已保存</span>
              </div>
            )}

            {lesson.videoUrl ? (
              <VideoPlayer
                src={lesson.videoUrl}
                lessonId={lessonId}
                initialTime={initialTime}
                onProgressUpdate={handleProgressUpdate}
                onComplete={handleComplete}
              />
            ) : lesson.audioUrl ? (
              <AudioPlayer
                src={lesson.audioUrl}
                lessonId={lessonId}
                initialTime={initialTime}
                onProgressUpdate={handleProgressUpdate}
                onComplete={handleComplete}
              />
            ) : (
              <div className="aspect-video flex items-center justify-center bg-gray-800 rounded-2xl">
              <div className="text-center">
                <BookOpen className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400">暂无媒体内容</p>
              </div>
            </div>
            )}

            <div className="flex items-center justify-end gap-4 mt-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm">
                {progress?.completed ? (
                  <span className="flex items-center gap-1 text-emerald-400">
                    <CheckCircle className="w-4 h-4" />
                    已完成
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    学习中
                  </span>
                )}
              </div>
            </div>

            <div className="flex gap-4">
              {!progress?.completed && (
                <button onClick={handleMarkComplete} className="btn-primary flex-1">
                  <CheckCircle className="w-5 h-5" />
                  标记为已完成
                </button>
              )}
              {nextLesson && (
                <Link
                  href={`/learn/${courseId}/${nextLesson.id}`}
                  className="btn-secondary flex-1"
                >
                  下一课
                  <ChevronRight className="w-5 h-5" />
                </Link>
              )}
            </div>

            <div className="card p-6 bg-gray-800 border-gray-700">
              <h2 className="heading-md text-white mb-4">课程介绍</h2>
              <p className="text-gray-300 leading-relaxed">{lesson.description}</p>
            </div>

            {lesson.sheetMusic.length > 0 && (
              <div className="card p-6 bg-gray-800 border-gray-700">
                <h2 className="heading-md text-white mb-4 flex items-center gap-2">
                  <FileMusic className="w-6 h-6" />
                  乐谱资料
                </h2>
                <div className="space-y-3">
                  {lesson.sheetMusic.map((sheet) => (
                    <a
                      key={sheet.id}
                      href={sheet.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 p-4 bg-gray-700/50 rounded-xl hover:bg-gray-700 transition-colors"
                    >
                      <div className="w-12 h-12 bg-indigo-500/20 rounded-lg flex items-center justify-center">
                        <FileMusic className="w-6 h-6 text-indigo-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-white font-medium">{sheet.title}</p>
                        <p className="text-sm text-gray-400">点击查看乐谱</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {lesson.assignments.length > 0 && (
              <div className="card p-6 bg-gray-800 border-gray-700">
                <h2 className="heading-md text-white mb-4 flex items-center gap-2">
                  <BookOpen className="w-6 h-6" />
                  课程作业
                </h2>

                {lesson.assignments.map((assignment) => (
                  <div key={assignment.id} className="space-y-4">
                    <div className="p-4 bg-gray-700/50 rounded-xl">
                      <h3 className="text-white font-medium mb-2">{assignment.title}</h3>
                      <p className="text-gray-300 text-sm mb-3">{assignment.description}</p>
                      {assignment.dueDate && (
                        <p className="text-sm text-amber-400 flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          截止日期：{new Date(assignment.dueDate).toLocaleDateString('zh-CN')}
                        </p>
                      )}
                    </div>

                    <form onSubmit={handleFileUpload} className="space-y-4">
                      <div>
                        <label className="form-label text-gray-300">上传作业</label>
                        <div className="flex items-center gap-4">
                          <label className="flex-1 flex items-center justify-center gap-2 p-6 border-2 border-dashed border-gray-600 rounded-xl cursor-pointer hover:border-indigo-500 hover:bg-gray-700/50 transition-all">
                            <input
                              type="file"
                              className="hidden"
                              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                              accept="video/*,audio/*,image/*,.pdf"
                            />
                            <Upload className="w-8 h-8 text-gray-500" />
                            <div className="text-center">
                              <p className="text-gray-300">
                                {selectedFile ? selectedFile.name : '点击选择文件'}
                              </p>
                              <p className="text-sm text-gray-500">支持视频、音频、图片、PDF 格式</p>
                            </div>
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="form-label text-gray-300">备注（可选）</label>
                        <textarea
                          value={assignmentComment}
                          onChange={(e) => setAssignmentComment(e.target.value)}
                          className="form-textarea bg-gray-700 border-gray-600 text-white placeholder-gray-500"
                          placeholder="添加作业备注..."
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={!selectedFile || submitting}
                        className="btn-primary w-full"
                      >
                        {submitting ? (
                          <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                        ) : (
                          <>
                            <Upload className="w-5 h-5" />
                            提交作业
                          </>
                        )}
                      </button>
                    </form>

                    {submissions.length > 0 && (
                      <div className="pt-4 border-t border-gray-700">
                        <h4 className="text-white font-medium mb-3">提交历史</h4>
                        <div className="space-y-3">
                          {submissions.map((submission) => (
                            <div
                              key={submission.id}
                              className="p-4 bg-gray-700/50 rounded-xl"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-white font-medium">
                                  {submission.fileName}
                                </span>
                                <span
                                  className={`badge ${
                                    submission.status === 'GRADED'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : submission.status === 'SUBMITTED'
                                      ? 'bg-blue-100 text-blue-700'
                                      : submission.status === 'RESUBMIT'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-gray-100 text-gray-700'
                                  }`}
                                >
                                  {submission.status === 'PENDING'
                                    ? '待批改'
                                    : submission.status === 'SUBMITTED'
                                    ? '已提交'
                                    : submission.status === 'GRADED'
                                    ? '已批改'
                                    : '需重交'}
                                </span>
                              </div>
                              <p className="text-sm text-gray-400 mb-2">
                                提交时间：
                                {new Date(submission.submittedAt).toLocaleString('zh-CN')}
                              </p>
                              {submission.grade !== null && (
                                <p className="text-sm text-emerald-400 mb-1">
                                  得分：{submission.grade} 分
                                </p>
                              )}
                              {submission.feedback && (
                                <p className="text-sm text-gray-300">
                                  评语：{submission.feedback}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="card p-6 bg-gray-800 border-gray-700 sticky top-24">
              <h3 className="font-semibold text-white mb-4">课程目录</h3>
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {course.lessons.map((l, index) => {
                  const isActive = l.id === lessonId;
                  return (
                    <Link
                      key={l.id}
                      href={`/learn/${courseId}/${l.id}`}
                      className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                        isActive
                          ? 'bg-indigo-500/20 border border-indigo-500/50'
                          : 'hover:bg-gray-700/50'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                          isActive
                            ? 'bg-indigo-500 text-white'
                            : 'bg-gray-700 text-gray-400'
                        }`}
                      >
                        {index + 1}
                      </div>
                      <span
                        className={`text-sm truncate ${
                          isActive ? 'text-white' : 'text-gray-300'
                        }`}
                      >
                        {l.title}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
