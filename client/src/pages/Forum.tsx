import { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { forum } from '../services/api';
import { ForumPost } from '../types';
import {
  MessageSquare,
  Eye,
  Pin,
  Lock,
  Clock,
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  User,
  Flame,
  TrendingUp,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export default function Forum() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [hotPosts, setHotPosts] = useState<ForumPost[]>([]);

  const page = parseInt(searchParams.get('page') || '1');
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'newest';
  const searchQuery = searchParams.get('q') || '';
  const limit = 10;

  const debounceRef = useRef<NodeJS.Timeout>();
  const [inputValue, setInputValue] = useState(searchQuery);

  useEffect(() => {
    setInputValue(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (inputValue !== searchQuery) {
        updateParams({ q: inputValue });
      }
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [inputValue]);

  useEffect(() => {
    fetchPosts();
  }, [page, category, sort, searchQuery]);

  useEffect(() => {
    fetchCategories();
    fetchHotPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const data = await forum.getPosts({
        page,
        limit,
        category: category || undefined,
        sort,
        search: searchQuery || undefined,
      });
      setPosts(data.data || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error('Failed to fetch posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await forum.getCategories();
      setCategories(data || []);
    } catch {
      // Ignore
    }
  };

  const fetchHotPosts = async () => {
    try {
      const data = await forum.getPosts({ limit: 5, sort: 'popular' });
      setHotPosts(data.data || []);
    } catch {
      // Ignore
    }
  };

  const totalPages = Math.ceil(total / limit);

  const updateParams = (updates: Record<string, string>) => {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        newParams.set(key, value);
      } else {
        newParams.delete(key);
      }
    });
    if (updates.category !== undefined || updates.sort !== undefined || updates.q !== undefined) {
      newParams.set('page', '1');
    }
    setSearchParams(newParams);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main content */}
        <div className="flex-1">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-gray-900">社区论坛</h1>
            {isAuthenticated && (
              <Link
                to="/forum/new"
                className="btn-primary flex items-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>发布帖子</span>
              </Link>
            )}
          </div>

          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="搜索帖子..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="input-field pl-10"
              />
            </div>
          </div>

          {/* Category tabs */}
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => updateParams({ category: '' })}
              className={`px-3 py-1.5 text-sm rounded-full transition-colors ${
                !category
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              全部
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => updateParams({ category: cat })}
                className={`px-3 py-1.5 text-sm rounded-full transition-colors ${
                  category === cat
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Sort */}
          <div className="flex items-center space-x-4 mb-6">
            <button
              onClick={() => updateParams({ sort: 'newest' })}
              className={`flex items-center space-x-1 text-sm font-medium ${
                sort === 'newest' ? 'text-primary-600' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>最新</span>
            </button>
            <button
              onClick={() => updateParams({ sort: 'popular' })}
              className={`flex items-center space-x-1 text-sm font-medium ${
                sort === 'popular' ? 'text-primary-600' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Flame className="h-4 w-4" />
              <span>最热</span>
            </button>
          </div>

          {/* Posts list */}
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="card p-4 animate-pulse">
                  <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-16">
              <MessageSquare className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">暂无帖子</p>
              {isAuthenticated && (
                <Link to="/forum/new" className="btn-primary mt-4 inline-block">
                  发布第一个帖子
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map((post) => (
                <Link
                  key={post.id}
                  to={`/forum/${post.id}`}
                  className="card p-4 block hover:border-primary-200"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        {post.is_pinned ? (
                          <span className="flex items-center space-x-1 text-xs text-orange-500 font-medium">
                            <Pin className="h-3 w-3" />
                            <span>置顶</span>
                          </span>
                        ) : null}
                        {post.is_locked ? (
                          <span className="flex items-center space-x-1 text-xs text-gray-400 font-medium">
                            <Lock className="h-3 w-3" />
                            <span>已锁定</span>
                          </span>
                        ) : null}
                        {post.category && (
                          <span className="px-2 py-0.5 bg-primary-50 text-primary-600 text-xs rounded-full">
                            {post.category}
                          </span>
                        )}
                      </div>
                      <h3 className="font-medium text-gray-900 hover:text-primary-600 transition-colors line-clamp-1">
                        {post.title}
                      </h3>
                      <div className="mt-2 flex items-center space-x-4 text-xs text-gray-400">
                        <span className="flex items-center space-x-1">
                          {post.author?.avatar ? (
                            <img src={post.author.avatar} alt="" className="h-4 w-4 rounded-full" />
                          ) : (
                            <User className="h-3 w-3" />
                          )}
                          <span>{post.author?.username || '匿名'}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Eye className="h-3 w-3" />
                          <span>{post.view_count}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <MessageSquare className="h-3 w-3" />
                          <span>{post.reply_count}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>
                            {formatDistanceToNow(new Date(post.updated_at || post.created_at), {
                              addSuffix: true,
                              locale: zhCN,
                            })}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center space-x-2">
              <button
                onClick={() => updateParams({ page: String(page - 1) })}
                disabled={page === 1}
                className="p-2 rounded-lg border border-gray-200 disabled:opacity-50 hover:bg-gray-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pageNum = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                if (pageNum > totalPages) return null;
                return (
                  <button
                    key={pageNum}
                    onClick={() => updateParams({ page: String(pageNum) })}
                    className={`w-10 h-10 rounded-lg text-sm font-medium ${
                      pageNum === page
                        ? 'bg-primary-500 text-white'
                        : 'border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => updateParams({ page: String(page + 1) })}
                disabled={page === totalPages}
                className="p-2 rounded-lg border border-gray-200 disabled:opacity-50 hover:bg-gray-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="lg:w-80 space-y-6">
          {/* Hot posts */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4 flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 text-orange-500" />
              <span>热门帖子</span>
            </h3>
            <div className="space-y-3">
              {hotPosts.map((post, index) => (
                <Link
                  key={post.id}
                  to={`/forum/${post.id}`}
                  className="flex items-start space-x-3 group"
                >
                  <span
                    className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                      index < 3
                        ? 'bg-orange-100 text-orange-600'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className="text-sm text-gray-700 group-hover:text-primary-600 transition-colors line-clamp-2">
                    {post.title}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
