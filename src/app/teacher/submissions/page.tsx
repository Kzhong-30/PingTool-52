'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FileText, Filter, CheckCircle, Clock, AlertCircle, MessageSquare, Star } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Submission, Course, AssignmentStatus } from '@/lib/types';
import { STATUS_LABELS, STATUS_COLORS } from '@/lib/constants';

interface SubmissionWithRelations extends Submission {
  student: { id: number; name: string; email: string; avatarUrl: string | null };
  assignment: {
    id: number;
    title: string;
    course: { id: number; title: string };
    lesson: { id: number; title: string };
  };
  gradedBy: { id: number; name: string } | null;
}

function SubmissionsContent() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [submissions, setSubmissions] = useState<SubmissionWithRelations[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [courseFilter, setCourseFilter] = useState<string>('');
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionWithRelations | null>(null);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [gradeForm, setGradeForm] = useState({
    grade: '',
    feedback: '',
    status: 'GRADED' as 'GRADED' | 'RESUBMIT',
  });

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (user) {
      fetchSubmissions();
      fetchCourses();
    }
  }, [user, statusFilter, courseFilter]);

  const fetchSubmissions = async () => {
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (courseFilter) params.append('courseId', courseFilter);
      
      const assignmentId = searchParams.get('assignmentId');
      if (assignmentId) params.append('assignmentId', assignmentId);
      
      const response = await fetch(`/api/teacher/submissions?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setSubmissions(data);
      }
    } catch (error) {
      console.error('获取提交列表失败:', error);
    }
  };

  const fetchCourses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/teacher/courses', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setCourses(data);
      }
    } catch (error) {
      console.error('获取课程列表失败:', error);
    }
  };

  const openGradeModal = (submission: SubmissionWithRelations) => {
    setSelectedSubmission(submission);
    setGradeForm({
      grade: submission.grade?.toString() || '',
      feedback: submission.feedback || '',
      status: submission.status === 'RESUBMIT' ? 'RESUBMIT' : 'GRADED',
    });
    setShowGradeModal(true);
  };

  const handleGradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedSubmission) return;
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/teacher/submissions/${selectedSubmission.id}/grade`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(gradeForm),
      });
      
      if (response.ok) {
        fetchSubmissions();
        setShowGradeModal(false);
        setSelectedSubmission(null);
      } else {
        const error = await response.json();
        alert(error.error || '评分失败');
      }
    } catch (error) {
      console.error('评分失败:', error);
      alert('评分失败，请稍后重试');
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusIcon = (status: AssignmentStatus) => {
    switch (status) {
      case 'GRADED':
        return <CheckCircle className="w-4 h-4" />;
      case 'SUBMITTED':
        return <Clock className="w-4 h-4" />;
      case 'RESUBMIT':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">加载中...</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <FileText className="w-8 h-8 text-blue-600" />
          作业提交管理
        </h1>
        <p className="text-gray-600 mt-2">查看和评分学生提交的作业</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-gray-500" />
          <h3 className="text-lg font-medium text-gray-900">筛选条件</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              按状态筛选
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">全部状态</option>
              <option value="PENDING">待提交</option>
              <option value="SUBMITTED">已提交</option>
              <option value="GRADED">已评分</option>
              <option value="RESUBMIT">需重新提交</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              按课程筛选
            </label>
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">全部课程</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id.toString()}>
                  {course.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">学生</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">作业</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">课程</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">提交时间</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">状态</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">分数</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {submissions.map((submission) => (
                <tr key={submission.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                        <span className="text-blue-600 font-medium">
                          {submission.student.name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{submission.student.name}</p>
                        <p className="text-sm text-gray-500">{submission.student.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-900">{submission.assignment.title}</p>
                    <p className="text-sm text-gray-500">{submission.assignment.lesson.title}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-gray-700">{submission.assignment.course.title}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-gray-700">{formatDate(submission.submittedAt)}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[submission.status]}`}>
                      {getStatusIcon(submission.status)}
                      {STATUS_LABELS[submission.status]}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {submission.grade !== null ? (
                      <span className="flex items-center gap-1 text-gray-900 font-medium">
                        <Star className="w-4 h-4 text-yellow-500" />
                        {submission.grade}/100
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {submission.comment && (
                        <button
                          className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                          title={`学生评论: ${submission.comment}`}
                        >
                          <MessageSquare className="w-5 h-5" />
                        </button>
                      )}
                      <button
                        onClick={() => router.push(`/teacher/submissions/${submission.id}`)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                      >
                        评分
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {submissions.length === 0 && (
          <div className="text-center py-16">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">暂无提交</h3>
            <p className="text-gray-500">当前筛选条件下没有找到作业提交</p>
          </div>
        )}
      </div>

      {showGradeModal && selectedSubmission && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">评分作业</h2>
              
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                    <span className="text-blue-600 font-medium text-lg">
                      {selectedSubmission.student.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{selectedSubmission.student.name}</p>
                    <p className="text-sm text-gray-500">{selectedSubmission.assignment.title}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 text-sm">
                  <a
                    href={selectedSubmission.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-700"
                  >
                    <FileText className="w-4 h-4" />
                    查看提交文件
                  </a>
                </div>
                
                {selectedSubmission.comment && (
                  <div className="mt-4 p-3 bg-white rounded-lg border border-gray-200">
                    <p className="text-sm font-medium text-gray-700 mb-1">学生评论:</p>
                    <p className="text-gray-600">{selectedSubmission.comment}</p>
                  </div>
                )}
              </div>
              
              <form onSubmit={handleGradeSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    分数 (0-100) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={gradeForm.grade}
                    onChange={(e) => setGradeForm({ ...gradeForm, grade: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="输入分数"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    反馈意见
                  </label>
                  <textarea
                    value={gradeForm.feedback}
                    onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[120px]"
                    placeholder="输入您的反馈意见..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    状态 <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={gradeForm.status}
                    onChange={(e) => setGradeForm({ ...gradeForm, status: e.target.value as 'GRADED' | 'RESUBMIT' })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="GRADED">已评分</option>
                    <option value="RESUBMIT">需重新提交</option>
                  </select>
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowGradeModal(false);
                      setSelectedSubmission(null);
                    }}
                    className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    提交评分
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">加载中...</div>}>
      <SubmissionsContent />
    </Suspense>
  );
}
