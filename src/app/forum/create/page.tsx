"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, Send } from "lucide-react";
import ForumCategoryBadge from "@/components/ForumCategoryBadge";
import { FORUM_CATEGORY_LABELS } from "@/lib/constants";
import { ForumCategory, CreateForumPostRequest } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";

const CATEGORIES = [
  { key: ForumCategory.GENERAL, label: FORUM_CATEGORY_LABELS.GENERAL },
  { key: ForumCategory.TIPS, label: FORUM_CATEGORY_LABELS.TIPS },
  { key: ForumCategory.REQUEST_SHEET, label: FORUM_CATEGORY_LABELS.REQUEST_SHEET },
  { key: ForumCategory.USED_INSTRUMENTS, label: FORUM_CATEGORY_LABELS.USED_INSTRUMENTS },
  { key: ForumCategory.PERFORMANCE, label: FORUM_CATEGORY_LABELS.PERFORMANCE },
  { key: ForumCategory.THEORY, label: FORUM_CATEGORY_LABELS.THEORY },
];

export default function CreatePostPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<ForumCategory>(ForumCategory.GENERAL);
  const [showPreview, setShowPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<CreateForumPostRequest>>({});

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  const validateForm = (): boolean => {
    const newErrors: Partial<CreateForumPostRequest> = {};

    if (!title.trim()) {
      newErrors.title = "请输入标题";
    } else if (title.length < 5) {
      newErrors.title = "标题至少需要5个字符";
    } else if (title.length > 200) {
      newErrors.title = "标题不能超过200个字符";
    }

    if (!content.trim()) {
      newErrors.content = "请输入内容";
    } else if (content.length < 10) {
      newErrors.content = "内容至少需要10个字符";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setSubmitting(true);
      const response = await fetch("/api/forum/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, category }),
      });

      if (response.ok) {
        const post = await response.json();
        router.push(`/forum/posts/${post.id}`);
      } else {
        const data = await response.json();
        setErrors({ title: data.error });
      }
    } catch (error) {
      console.error("Error creating post:", error);
      setErrors({ title: "发布失败，请稍后重试" });
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="container-custom max-w-4xl">
          <div className="card p-8 animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
            <div className="h-12 bg-gray-200 rounded mb-4"></div>
            <div className="h-12 bg-gray-200 rounded mb-4"></div>
            <div className="h-64 bg-gray-200 rounded mb-4"></div>
            <div className="h-12 bg-gray-200 rounded w-1/4"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container-custom max-w-4xl">
        <Link
          href="/forum"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-indigo-600 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          返回论坛
        </Link>

        <div className="card p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">发布新帖</h1>

          <div className="flex gap-3 mb-6 border-b border-gray-100 pb-4">
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                !showPreview
                  ? "bg-indigo-100 text-indigo-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              编辑
            </button>
            <button
              type="button"
              onClick={() => setShowPreview(true)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                showPreview
                  ? "bg-indigo-100 text-indigo-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Eye className="w-4 h-4" />
              预览
            </button>
          </div>

          {showPreview ? (
            <div className="space-y-6">
              <div className="flex items-start justify-between">
                <h2 className="text-xl font-semibold text-gray-900">
                  {title || "（无标题）"}
                </h2>
                <ForumCategoryBadge category={category} />
              </div>
              <div className="prose prose-indigo max-w-none">
                <p className="text-gray-700 whitespace-pre-wrap">
                  {content || "（无内容）"}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="title" className="form-label">
                  标题
                </label>
                <input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="请输入帖子标题"
                  className={`form-input ${errors.title ? "border-red-500" : ""}`}
                  maxLength={200}
                />
                {errors.title && (
                  <p className="mt-1 text-sm text-red-600">{errors.title}</p>
                )}
                <p className="mt-1 text-sm text-gray-500">
                  {title.length}/200
                </p>
              </div>

              <div>
                <label htmlFor="category" className="form-label">
                  分类
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setCategory(cat.key)}
                      className={`p-3 rounded-lg border-2 transition-all text-left ${
                        category === cat.key
                          ? "border-indigo-500 bg-indigo-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <ForumCategoryBadge category={cat.key} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="content" className="form-label">
                  内容
                </label>
                <textarea
                  id="content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="请输入帖子内容..."
                  rows={12}
                  className={`form-input ${errors.content ? "border-red-500" : ""}`}
                />
                {errors.content && (
                  <p className="mt-1 text-sm text-red-600">{errors.content}</p>
                )}
              </div>

              <div className="flex gap-4 pt-4 border-t border-gray-100">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? "发布中..." : "发布帖子"}
                </button>
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="btn-outline"
                >
                  取消
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
