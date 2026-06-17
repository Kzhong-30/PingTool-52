'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Upload, Clock, AlertCircle, CheckCircle, Star, MessageSquare } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Assignment, Submission, AssignmentStatus } from '@/lib/types';
import { STATUS_LABELS, STATUS_COLORS } from '@/lib/constants';


interface AssignmentWithSubmission extends Assignment {
  course: { id: number; title: string };
  lesson: { id: number; title: string };
  submission: Submission | null;
}

export default function StudentAssignmentsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [assignments, setAssignments] = useState<AssignmentWithSubmission[]>([]);
  const [isLoadingAssignments, setIsLoadingAssignments] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (user) {
      fetchAssignments();
    }
  }, [user]);

  const fetchAssignments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/submissions', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const submissions = await response.json();
        
        const assignmentIds = Array.from(new Set<number>(submissions.map((s: any) => s.assignmentId as number)));
        
        const assignmentsWithDetails = await Promise.all(
          assignmentIds.map(async (id: number) => {
            const assignmentResponse = await fetch(`/api/assignments/${id}`, {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            });
            if (assignmentResponse.ok) {
              return assignmentResponse.json();
            }
            return null;
          })
        );
        
        const validAssignments = assignmentsWithDetails.filter(Boolean);
        
        const assignmentsWithSubmissions = validAssignments.map((assignment: any) => {
          const submission = submissions.find(
            (s: any) => s.assignmentId === assignment.id
          );
          return {
            ...assignment,
            submission: submission || null,
          };
        });
        
        setAssignments(assignmentsWithSubmissions);
      }
    } catch (error) {
      console.error('获取作业列表失败:', error);
    } finally {
      setIsLoadingAssignments(false);
    }
  };

  const formatDate = (date: string | Date | null) => {
    if (!date) return '无截止日期';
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

  const getStatus = (assignment: AssignmentWithSubmission): AssignmentStatus => {
    if (!assignment.submission) return 'PENDING';
    return assignment.submission.status;
  };

  const groupedAssignments = assignments.reduce((acc, assignment) => {
    const courseTitle = assignment.course.title;
    if (!acc[courseTitle]) {
      acc[courseTitle] = [];
    }
    acc[courseTitle].push(assignment);
    return acc;
  }, {} as Record<string, AssignmentWithSubmission[]>);

  if (isLoading || isLoadingAssignments) {
    return <div className="flex items-center justify-center min-h-screen">加载中...</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <FileText className="w-8 h-8 text-blue-600" />
          我的作业
        </h1>
        <p className="text-gray-600 mt-2">查看和提交您的课程作业</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-gray-100 rounded-lg">
              <Clock className="w-5 h-5 text-gray-600" />
            </div>
            <span className="text-sm text-gray-600">待提交</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {assignments.filter(a => getStatus(a) === 'PENDING').length}
          </p>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Upload className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-sm text-gray-600">已提交</span>
          </div>
          <p className="text-3xl font-bold text-blue-600">
            {assignments.filter(a => getStatus(a) === 'SUBMITTED').length}
          </p>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <span className="text-sm text-gray-600">已评分</span>
          </div>
          <p className="text-3xl font-bold text-green-600">
            {assignments.filter(a => getStatus(a) === 'GRADED').length}
          </p>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-orange-100 rounded-lg">
              <AlertCircle className="w-5 h-5 text-orange-600" />
            </div>
            <span className="text-sm text-gray-600">需重新提交</span>
          </div>
          <p className="text-3xl font-bold text-orange-600">
            {assignments.filter(a => getStatus(a) === 'RESUBMIT').length}
          </p>
        </div>
      </div>

      <div className="space-y-8">
        {Object.entries(groupedAssignments).map(([courseTitle, courseAssignments]) => (
          <div key={courseTitle} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">{courseTitle}</h3>
              <p className="text-sm text-gray-500">共 {courseAssignments.length} 个作业</p>
            </div>
            
            <div className="divide-y divide-gray-100">
              {courseAssignments.map((assignment) => {
                const status = getStatus(assignment);
                return (
                  <div key={assignment.id} className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="text-lg font-medium text-gray-900">{assignment.title}</h4>
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[status]}`}>
                            {getStatusIcon(status)}
                            {STATUS_LABELS[status]}
                          </span>
                        </div>
                        <p className="text-gray-600 mb-3">{assignment.description}</p>
                        <div className="flex items-center gap-6 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            课时: {assignment.lesson.title}
                          </span>
                          <span className="flex items-center gap-1">
                            <AlertCircle className="w-4 h-4" />
                            截止: {formatDate(assignment.dueDate)}
                          </span>
                        </div>
                        
                        {assignment.submission && (
                          <div className="mt-4 space-y-2">
                            {assignment.submission.status === 'GRADED' && (
                              <div className="flex items-center gap-4 p-3 bg-green-50 rounded-lg">
                                <Star className="w-5 h-5 text-yellow-500" />
                                <span className="font-medium text-green-700">
                                  分数: {assignment.submission.grade}/100
                                </span>
                                {assignment.submission.feedback && (
                                  <span className="text-sm text-gray-600">
                                    反馈: {assignment.submission.feedback}
                                  </span>
                                )}
                              </div>
                            )}
                            
                            {assignment.submission.status === 'RESUBMIT' && assignment.submission.feedback && (
                              <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                                <p className="text-sm font-medium text-orange-700 flex items-center gap-2">
                                  <MessageSquare className="w-4 h-4" />
                                  教师反馈: {assignment.submission.feedback}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      
                      <div className="ml-4">
                        {(status === 'PENDING' || status === 'RESUBMIT') && (
                          <button
                            onClick={() => router.push(`/assignments/${assignment.id}/submit`)}
                            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                          >
                            <Upload className="w-5 h-5" />
                            {status === 'RESUBMIT' ? '重新提交' : '提交作业'}
                          </button>
                        )}
                        
                        {status === 'SUBMITTED' && (
                          <span className="inline-flex items-center gap-2 px-6 py-3 bg-gray-100 text-gray-600 rounded-lg font-medium">
                            <Clock className="w-5 h-5" />
                            等待评分
                          </span>
                        )}
                        
                        {status === 'GRADED' && (
                          <button
                            onClick={() => router.push(`/assignments/${assignment.id}/submit`)}
                            className="flex items-center gap-2 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                          >
                            <FileText className="w-5 h-5" />
                            查看详情
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {assignments.length === 0 && (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">暂无作业</h3>
            <p className="text-gray-500">您目前还没有任何课程作业</p>
          </div>
        )}
      </div>
    </div>
  );
}
