"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageSquare, User, Clock, MessageCircle, Plus, Search, Filter, ArrowUp } from "lucide-react";
import ForumCategoryBadge from "@/components/ForumCategoryBadge";
import { FORUM_CATEGORY_LABELS } from "@/lib/constants";
import { ForumCategory, ForumPostWithAuthor } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";


interface PostsResponse {
  posts: ForumPostWithAuthor[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const CATEGORIES = [
  { key: "", label: "全部" },
  { key: ForumCategory.GENERAL, label: FORUM_CATEGORY_LABELS.GENERAL },
  { key: ForumCategory.TIPS, label: FORUM_CATEGORY_LABELS.TIPS },
  { key: ForumCategory.REQUEST_SHEET, label: FORUM_CATEGORY_LABELS.REQUEST_SHEET },
  { key: ForumCategory.USED_INSTRUMENTS, label: FORUM_CATEGORY_LABELS.USED_INSTRUMENTS },
  { key: ForumCategory.PERFORMANCE, label: FORUM_CATEGORY_LABELS.PERFORMANCE },
  { key: ForumCategory.THEORY, label: FORUM_CATEGORY_LABELS.THEORY },
];

const SORT_OPTIONS = [
  { key: "newest", label: "最新发布" },
  { key: "oldest", label: "最早发布" },
  { key: "most_comments", label: "评论最多" },
];

export default function ForumPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [posts, setPosts] = useState<ForumPostWithAuthor[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    fetchPosts();
  }, [selectedCategory, searchQuery, sortBy, page]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCategory) params.append("category", selectedCategory);
      if (searchQuery) params.append("search", searchQuery);
      if (sortBy) params.append("sort", sortBy);
      params.append("page", page.toString());
      params.append("limit", "10");

      const response = await fetch(`/api/forum/posts?${params.toString()}`);
      if (response.ok) {
        const data: PostsResponse = await response.json();
        if (page === 1) {
          setPosts(data.posts);
        } else {
          setPosts((prev) => [...prev, ...data.posts]);
        }
        setTotalPages(data.pagination.totalPages);
        setHasMore(data.pagination.page < data.pagination.totalPages);
      }
    } catch (error) {
      console.error("Error fetching posts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setPage(1);
  };

  const handleSortChange = (sort: string) => {
    setSortBy(sort);
    setShowSortMenu(false);
    setPage(1);
  };

  const handleLoadMore = () => {
    if (hasMore && !loading) {
      setPage((prev) => prev + 1);
    }
  };

  const handleCreatePost = () => {
    if (!user) {
      router.push("/login");
      return;
    }
    router.push("/forum/create");
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const getSortLabel = () => {
    return SORT_OPTIONS.find((opt) => opt.key === sortBy)?.label || "最新发布";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-br from-indigo-600 to-purple-700 py-12">
        <div className="container-custom">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="heading-lg text-white mb-4 flex items-center justify-center gap-3">
              <MessageSquare className="w-10 h-10" />
              音乐社区
            </h1>
            <p className="text-indigo-100 text-lg mb-8">
              与音乐爱好者交流，分享技巧，求谱问理，展示演奏
            </p>

            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索帖子..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-input pl-12 pr-4 py-4 rounded-xl"
                />
              </div>
              <button type="submit" className="btn-primary px-8 py-4">
                <Search className="w-5 h-5" />
                搜索
              </button>
              <button
                type="button"
                onClick={handleCreatePost}
                className="btn-secondary px-6 py-4"
              >
                <Plus className="w-5 h-5" />
                发帖
              </button>
            </form>
          </div>
        </div>
      </section>

      <div className="container-custom py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="lg:w-72 flex-shrink-0">
            <div className="card p-6 sticky top-24">
              <h2 className="heading-md text-lg mb-6">分类</h2>
              <div className="space-y-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.key}
                    onClick={() => handleCategoryChange(cat.key)}
                    className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                      selectedCategory === cat.key
                        ? "bg-indigo-50 text-indigo-700 font-medium"
                        : "hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <main className="flex-1">
            <div className="flex items-center justify-between mb-6">
              <div className="flex gap-2 overflow-x-auto pb-2">
                {CATEGORIES.slice(0, 4).map((cat) => (
                  <button
                    key={cat.key}
                    onClick={() => handleCategoryChange(cat.key)}
                    className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                      selectedCategory === cat.key
                        ? "bg-indigo-600 text-white"
                        : "bg-white text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="relative flex-shrink-0">
                <button
                  onClick={() => setShowSortMenu(!showSortMenu)}
                  className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg text-sm text-gray-600 hover:bg-gray-50"
                >
                  <Filter className="w-4 h-4" />
                  {getSortLabel()}
                </button>
                {showSortMenu && (
                  <div className="absolute right-0 mt-2 w-40 bg-white rounded-lg shadow-lg border border-gray-100 z-10">
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        onClick={() => handleSortChange(opt.key)}
                        className={`w-full text-left px-4 py-2 text-sm ${
                          sortBy === opt.key
                            ? "bg-indigo-50 text-indigo-700"
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {loading && page === 1 ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="card p-6 animate-pulse">
                    <div className="h-5 bg-gray-200 rounded w-3/4 mb-3"></div>
                    <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3 mb-4"></div>
                    <div className="flex gap-4">
                      <div className="h-4 bg-gray-200 rounded w-20"></div>
                      <div className="h-4 bg-gray-200 rounded w-20"></div>
                      <div className="h-4 bg-gray-200 rounded w-20"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="card p-12 text-center">
                <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">暂无帖子</h3>
                <p className="text-gray-500 mb-6">
                  成为第一个发帖的人吧！
                </p>
                <button onClick={handleCreatePost} className="btn-primary">
                  <Plus className="w-5 h-5" />
                  发布新帖
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {posts.map((post) => (
                    <Link
                      key={post.id}
                      href={`/forum/posts/${post.id}`}
                      className="card card-hover p-6 block"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <h3 className="text-lg font-semibold text-gray-900 hover:text-indigo-600 transition-colors line-clamp-2 flex-1">
                          {post.title}
                        </h3>
                        <ForumCategoryBadge category={post.category} />
                      </div>

                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                        {post.content}
                      </p>

                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1.5">
                          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-pink-500 flex items-center justify-center">
                            <User className="w-3 h-3 text-white" />
                          </div>
                          <span>{post.author.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4" />
                          <span>{formatRelativeTime(post.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MessageCircle className="w-4 h-4" />
                          <span>{post._count.comments} 评论</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-8 text-center">
                    <button
                      onClick={handleLoadMore}
                      disabled={loading}
                      className="btn-outline px-8 py-3"
                    >
                      {loading ? "加载中..." : "加载更多"}
                    </button>
                  </div>
                )}

                {!hasMore && posts.length > 0 && (
                  <div className="mt-8 text-center text-gray-500">
                    已加载全部帖子
                  </div>
                )}

                <button
                  onClick={scrollToTop}
                  className="fixed bottom-8 right-8 w-12 h-12 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-700 transition-colors flex items-center justify-center"
                >
                  <ArrowUp className="w-5 h-5" />
                </button>
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
