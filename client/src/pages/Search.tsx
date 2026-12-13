import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { notes, forum } from '../services/api';
import { Note, ForumPost } from '../types';
import {
  Search as SearchIcon,
  FileText,
  MessageSquare,
  Eye,
  Calendar,
  User,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Tag,
  FolderOpen,
  X,
} from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const noteCategories = [
  '学习笔记', '考试复习', '项目文档', '小学', '初中', '高中',
];

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim().slice(0, 200);
  const tab = searchParams.get('tab') === 'forum' ? 'forum' : 'notes';
  const rawPage = Number(searchParams.get('page') || 1);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const category = searchParams.get('category') || '';
  const sort = ['popular', 'hottest'].includes(searchParams.get('sort') || '') ? 'popular' : 'newest';
  const limit = 10;

  const [forumCategories, setForumCategories] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState(query);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<
    | { key: string; tab: 'notes'; items: Note[]; total: number }
    | { key: string; tab: 'forum'; items: ForumPost[]; total: number }
    | { key: string; error: true }
    | null
  >(null);
  const key = JSON.stringify([query, tab, page, category, sort, attempt]);
  const current = result?.key === key ? result : null;
  const loading = current === null;
  const failed = current !== null && 'error' in current;
  const noteResults = current && 'items' in current && current.tab === 'notes' ? current.items : [];
  const forumResults = current && 'items' in current && current.tab === 'forum' ? current.items : [];
  const totalResults = current && 'items' in current ? current.total : 0;
  const categories = tab === 'notes' ? noteCategories : forumCategories;

  useEffect(() => {
    setInputValue(query);
  }, [query]);

  useEffect(() => {
    const term = inputValue.trim().slice(0, 200);
    if (term === query) return;
    const timer = setTimeout(() => {
      setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        if (term) next.set('q', term);
        else next.delete('q');
        next.delete('page');
        return next;
      }, { replace: true });
    }, 400);
    return () => clearTimeout(timer);
  }, [inputValue, query, setSearchParams]);

  useEffect(() => {
    if (tab !== 'forum') return;
    const controller = new AbortController();
    forum.getCategories(controller.signal)
      .then(values => { if (!controller.signal.aborted) setForumCategories(values); })
      .catch(() => { if (!controller.signal.aborted) setForumCategories([]); });
    return () => controller.abort();
  }, [tab]);

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      const filters = { page, limit, search: query || undefined, category: category || undefined };
      try {
        if (tab === 'notes') {
          const data = await notes.getNotes({ ...filters, sort }, controller.signal);
          if (!controller.signal.aborted) {
            setResult({ key, tab, items: data.data, total: data.total });
          }
        } else {
          const data = await forum.getPosts({ ...filters, sort: sort === 'popular' ? 'hottest' : 'newest' },
            controller.signal);
          if (!controller.signal.aborted) {
            setResult({ key, tab, items: data.data, total: data.total });
          }
        }
      } catch {
        if (!controller.signal.aborted) setResult({ key, error: true });
      }
    };
    void run();
    return () => controller.abort();
  }, [key, query, tab, page, limit, category, sort]);

  const updateParams = (updates: Record<string, string>) => {
    const newParams = new URLSearchParams(searchParams);
    const scopeChanged = updates.tab !== undefined && updates.tab !== tab;
    Object.entries(updates).forEach(([param, value]) => {
      if (value) newParams.set(param, value);
      else newParams.delete(param);
    });
    if (scopeChanged) newParams.delete('category');
    if (scopeChanged || updates.q !== undefined || updates.category !== undefined || updates.sort !== undefined) {
      newParams.delete('page');
    }
    setSearchParams(newParams);
  };

  const clearCategory = () => {
    updateParams({ category: '' });
  };

  const totalPages = Math.ceil(totalResults / limit);

  const highlightText = (text: string | null | undefined, maxLength = 150) => {
    const truncated = (text ?? '').substring(0, maxLength);
    if (!query) return truncated;
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'i');
    const parts = truncated.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="bg-yellow-200 text-gray-900 px-0.5 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Search input */}
      <div className="mb-8">
        <div className="relative max-w-2xl mx-auto">
          <SearchIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="搜索笔记、帖子..."
            aria-label="搜索笔记、帖子"
            maxLength={200}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl text-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent shadow-sm"
          />
        </div>
      </div>

      {/* Category filter chips */}
      <div className="mb-6">
        <div className="flex items-center space-x-2 overflow-x-auto pb-2">
          <Tag className="h-4 w-4 text-gray-400 flex-shrink-0" />
          <button
            onClick={() => updateParams({ category: '' })}
            className={`flex-shrink-0 px-3 py-1.5 text-sm rounded-full transition-colors ${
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
              className={`flex-shrink-0 px-3 py-1.5 text-sm rounded-full transition-colors ${
                category === cat
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Active category banner */}
      {category && (
        <div className="mb-6 flex items-center justify-between bg-primary-50 border border-primary-100 rounded-xl px-5 py-3">
          <div className="flex items-center space-x-2">
            <FolderOpen className="h-5 w-5 text-primary-500" />
            <span className="text-primary-700 font-medium">
              正在浏览「{category}」分类
            </span>
            {!loading && !failed && (
              <span className="text-primary-500 text-sm">（共 {totalResults} 篇）</span>
            )}
          </div>
          <button
            onClick={clearCategory}
            className="flex items-center space-x-1 text-sm text-primary-600 hover:text-primary-800"
          >
            <X className="h-4 w-4" />
            <span>清除筛选</span>
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center space-x-4 mb-6 border-b border-gray-200">
        <button
          onClick={() => updateParams({ tab: 'notes' })}
          className={`flex items-center space-x-2 pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
            tab === 'notes'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>笔记{tab === 'notes' && !loading && !failed ? ` (${totalResults})` : ''}</span>
        </button>
        <button
          onClick={() => updateParams({ tab: 'forum' })}
          className={`flex items-center space-x-2 pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
            tab === 'forum'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          <span>论坛帖子{tab === 'forum' && !loading && !failed ? ` (${totalResults})` : ''}</span>
        </button>
      </div>

      {/* Sort */}
      <div className="flex items-center space-x-4 mb-6">
        <span className="text-sm text-gray-500">排序：</span>
        <button
          onClick={() => updateParams({ sort: 'newest' })}
          className={`text-sm font-medium ${
            sort === 'newest' ? 'text-primary-600' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          最新
        </button>
        <button
          onClick={() => updateParams({ sort: 'popular' })}
          className={`text-sm font-medium ${
            sort === 'popular' ? 'text-primary-600' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          最热
        </button>
      </div>

      {/* Results */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card p-4 animate-pulse">
              <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : failed ? (
        <div role="alert" className="card p-6">
          <p>搜索暂时不可用，请重试。</p>
          <button className="btn-primary mt-3" onClick={() => setAttempt(value => value + 1)}>重试</button>
        </div>
      ) : tab === 'notes' ? (
        noteResults.length === 0 ? (
          <div className="text-center py-16">
            <BookOpen className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">
              {query
                ? `未找到与"${query}"相关的笔记`
                : category
                ? `「${category}」分类下暂无笔记`
                : '请输入搜索关键词或选择分类浏览'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {noteResults.map((note) => (
              <Link
                key={note.id}
                to={`/notes/${note.id}`}
                className="card p-5 block hover:border-primary-200"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 hover:text-primary-600 transition-colors">
                      {highlightText(note.title, 80)}
                    </h3>
                    <p className="mt-2 text-sm text-gray-500 line-clamp-2">
                      {highlightText(note.content)}
                    </p>
                    <div className="mt-3 flex items-center space-x-4 text-xs text-gray-400">
                      {(note.author?.username || note.username) && (
                        <span className="flex items-center space-x-1">
                          <User className="h-3 w-3" />
                          <span>{note.author?.username || note.username}</span>
                        </span>
                      )}
                      <span className="flex items-center space-x-1">
                        <Eye className="h-3 w-3" />
                        <span>{note.view_count}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>
                          {format(new Date(note.created_at), 'yyyy-MM-dd', { locale: zhCN })}
                        </span>
                      </span>
                      {note.category && (
                        <span className="px-2 py-0.5 bg-primary-50 text-primary-600 rounded-full">
                          {note.category}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : forumResults.length === 0 ? (
        <div className="text-center py-16">
          <MessageSquare className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">
            {query
              ? `未找到与"${query}"相关的帖子`
              : category
              ? `「${category}」分类下暂无帖子`
              : '请输入搜索关键词或选择分类浏览'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {forumResults.map((post) => (
            <Link
              key={post.id}
              to={`/forum/${post.id}`}
              className="card p-5 block hover:border-primary-200"
            >
              <h3 className="text-lg font-semibold text-gray-900 hover:text-primary-600 transition-colors">
                {highlightText(post.title, 80)}
              </h3>
              <p className="mt-2 text-sm text-gray-500 line-clamp-2">
                {highlightText(post.content)}
              </p>
              <div className="mt-3 flex items-center space-x-4 text-xs text-gray-400">
                {(post.author?.username || post.username) && (
                  <span className="flex items-center space-x-1">
                    <User className="h-3 w-3" />
                    <span>{post.author?.username || post.username}</span>
                  </span>
                )}
                <span className="flex items-center space-x-1">
                  <Eye className="h-3 w-3" />
                  <span>{post.view_count}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <MessageSquare className="h-3 w-3" />
                  <span>{post.reply_count}</span>
                </span>
                {post.category && (
                  <span className="px-2 py-0.5 bg-primary-50 text-primary-600 rounded-full">
                    {post.category}
                  </span>
                )}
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
            disabled={page <= 1}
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
            disabled={page >= totalPages}
            className="p-2 rounded-lg border border-gray-200 disabled:opacity-50 hover:bg-gray-50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
