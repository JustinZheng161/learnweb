import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { admin } from '../services/api';
import { User, Note, Comment, ForumPost } from '../types';
import {
  Users,
  FileText,
  MessageSquare,
  TrendingUp,
  Trash2,
  Shield,
  Ban,
  Search,
  Eye,
  Pin,
  Lock,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
  KeyRound,
  User as UserIcon,
  Activity,
} from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

type TabType = 'dashboard' | 'users' | 'notes' | 'comments' | 'forum' | 'logs';

export default function Admin() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [dashboard, setDashboard] = useState({ total_users: 0, total_notes: 0, total_comments: 0, total_posts: 0, new_users_today: 0, new_notes_today: 0 });
  const [users, setUsers] = useState<User[]>([]);
  const [notesList, setNotesList] = useState<Note[]>([]);
  const [commentsList, setCommentsList] = useState<Comment[]>([]);
  const [forumPosts, setForumPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const debounceRef = useRef<NodeJS.Timeout>();
  const [recentNotes, setRecentNotes] = useState<Note[]>([]);
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [confirmAction, setConfirmAction] = useState<{ type: string; id: string; label: string } | null>(null);
  const [resetTarget, setResetTarget] = useState<{ id: string; username: string } | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [logStats, setLogStats] = useState<any>(null);
  const [logFilters, setLogFilters] = useState({ ip: '', method: '', path: '' });
  const [logPage, setLogPage] = useState(1);
  const [logPagination, setLogPagination] = useState({ page: 1, limit: 50, total: 0, pages: 0 });
  const limit = 10;

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [searchQuery]);

  useEffect(() => {
    if (activeTab !== 'dashboard' && activeTab !== 'logs') {
      fetchTabData();
    }
  }, [activeTab, page, debouncedQuery]);

  useEffect(() => {
    if (activeTab === 'logs') {
      fetchLogs();
      fetchLogStats();
    }
  }, [activeTab]);

  const fetchDashboard = async () => {
    try {
      const [dashData, recentNotesData, recentUsersData] = await Promise.all([
        admin.getDashboard(),
        admin.getNotes({ page: 1, limit: 5 }),
        admin.getUsers({ page: 1, limit: 5 }),
      ]);
      setDashboard(dashData);
      setRecentNotes(recentNotesData.data || []);
      setRecentUsers(recentUsersData.data || []);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTabData = async () => {
    setLoading(true);
    try {
      switch (activeTab) {
        case 'users': {
          const data = await admin.getUsers({ page, limit, search: debouncedQuery || undefined });
          setUsers(data.data || []);
          setTotal(data.total || 0);
          break;
        }
        case 'notes': {
          const data = await admin.getNotes({ page, limit, search: debouncedQuery || undefined });
          setNotesList(data.data || []);
          setTotal(data.total || 0);
          break;
        }
        case 'comments': {
          const data = await admin.getComments({ page, limit });
          setCommentsList(data.data || []);
          setTotal(data.total || 0);
          break;
        }
        case 'forum': {
          const data = await admin.getForumPosts({ page, limit, search: searchQuery || undefined });
          setForumPosts(data.data || []);
          setTotal(data.total || 0);
          break;
        }
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async () => {
    if (!confirmAction) return;
    try {
      switch (confirmAction.type) {
        case 'deleteUser':
          await admin.deleteUser(confirmAction.id);
          setUsers(users.filter((u) => u.id !== confirmAction.id));
          break;
        case 'banUser':
          await admin.banUser(confirmAction.id);
          setUsers(users.map((u) => (u.id === confirmAction.id ? { ...u, role: 'user' as const } : u)));
          break;
        case 'deleteNote':
          await admin.deleteNote(confirmAction.id);
          setNotesList(notesList.filter((n) => n.id !== confirmAction.id));
          break;
        case 'deleteComment':
          await admin.deleteComment(confirmAction.id);
          setCommentsList(commentsList.filter((c) => c.id !== confirmAction.id));
          break;
        case 'deletePost':
          await admin.deleteForumPost(confirmAction.id);
          setForumPosts(forumPosts.filter((p) => p.id !== confirmAction.id));
          break;
      }
    } catch (err: any) {
      alert(err.message || '操作失败');
    } finally {
      setConfirmAction(null);
    }
  };

  const handleChangeRole = async (userId: string, role: string) => {
    try {
      await admin.changeUserRole(userId, role);
      setUsers(users.map((u) => (u.id === userId ? { ...u, role: role as 'user' | 'admin' } : u)));
    } catch (err: any) {
      alert(err.message || '操作失败');
    }
  };

  const handleResetPassword = async () => {
    if (!resetTarget || !newPassword) return;
    if (newPassword.length < 6) {
      alert('密码长度至少6位');
      return;
    }
    setResetLoading(true);
    try {
      await admin.resetPassword(resetTarget.id, newPassword);
      alert(`已重置用户 ${resetTarget.username} 的密码`);
      setResetTarget(null);
      setNewPassword('');
    } catch (err: any) {
      alert(err.message || '重置失败');
    } finally {
      setResetLoading(false);
    }
  };

  const fetchLogs = async (page = 1) => {
    try {
      const data = await admin.getLogs({ page, limit: 50, ...logFilters });
      setLogs(data.logs || []);
      setLogPagination(data.pagination || { page: 1, limit: 50, total: 0, pages: 0 });
      setLogPage(page);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    }
  };

  const fetchLogStats = async () => {
    try {
      const data = await admin.getLogStats();
      setLogStats(data);
    } catch (error) {
      console.error('Failed to fetch log stats:', error);
    }
  };

  const totalPages = Math.ceil(total / limit);

  const tabs = [
    { key: 'dashboard', label: '概览', icon: TrendingUp },
    { key: 'users', label: '用户管理', icon: Users },
    { key: 'notes', label: '笔记管理', icon: FileText },
    { key: 'comments', label: '评论管理', icon: MessageSquare },
    { key: 'forum', label: '论坛管理', icon: MessageSquare },
    { key: 'logs', label: '访问日志', icon: Activity },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center gap-2 mb-6">
        <Shield className="h-6 w-6 text-gray-700" />
        <h1 className="text-xl font-bold text-gray-900">管理后台</h1>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 mb-6 border-b border-gray-200 pb-px">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setActiveTab(tab.key as TabType);
              setPage(1);
              setSearchQuery('');
            }}
            className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab.key
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Dashboard */}
      {activeTab === 'dashboard' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: '用户总数', value: dashboard.total_users, sub: `今日新增 ${dashboard.new_users_today}`, icon: Users, color: 'text-primary-600 bg-primary-50' },
              { label: '笔记总数', value: dashboard.total_notes, sub: `今日新增 ${dashboard.new_notes_today}`, icon: FileText, color: 'text-green-600 bg-green-50' },
              { label: '评论总数', value: dashboard.total_comments, sub: '', icon: MessageSquare, color: 'text-purple-600 bg-purple-50' },
              { label: '帖子总数', value: dashboard.total_posts, sub: '', icon: TrendingUp, color: 'text-orange-600 bg-orange-50' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500">{stat.label}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                    {stat.sub && <p className="text-xs text-gray-400 mt-0.5">{stat.sub}</p>}
                  </div>
                  <div className={`p-3 rounded-xl ${stat.color}`}>
                    <stat.icon className="h-6 w-6" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
            {/* Recent Notes */}
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FileText className="h-4 w-4 text-green-500" />
                最新笔记
              </h3>
              <div className="space-y-3">
                {recentNotes.map((note) => (
                  <Link key={note.id} to={`/notes/${note.id}`} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0 hover:bg-gray-50 -mx-2 px-2 rounded">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{note.title}</p>
                      <p className="text-xs text-gray-400">{note.author?.username || '匿名'}</p>
                    </div>
                    <span className="text-xs text-gray-400 ml-3 flex-shrink-0">{format(new Date(note.created_at), 'MM-dd')}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Recent Users */}
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-500" />
                最新用户
              </h3>
              <div className="space-y-3">
                {recentUsers.map((u) => (
                  <div key={u.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                    <div className="flex items-center gap-2">
                      {u.avatar ? (
                        <img src={u.avatar} alt="" className="h-7 w-7 rounded-full object-cover" />
                      ) : (
                        <div className="h-7 w-7 rounded-full bg-gray-200 flex items-center justify-center">
                          <UserIcon className="h-3.5 w-3.5 text-gray-500" />
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-medium text-gray-800">{u.username}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 text-xs rounded-full ${u.role === 'admin' ? 'bg-red-50 text-red-600' : 'bg-gray-100 text-gray-600'}`}>
                      {u.role === 'admin' ? '管理员' : '用户'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Search bar */}
      {activeTab !== 'dashboard' && activeTab !== 'comments' && activeTab !== 'logs' && (
        <div className="mb-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="搜索..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      )}

      {/* Users table */}
      {!loading && activeTab === 'users' && (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">用户</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">邮箱</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">角色</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">注册时间</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {u.avatar ? (
                          <img src={u.avatar} alt="" className="h-7 w-7 rounded-full object-cover" />
                        ) : (
                          <div className="h-7 w-7 rounded-full bg-gray-200 flex items-center justify-center">
                            <Users className="h-3.5 w-3.5 text-gray-500" />
                          </div>
                        )}
                        <span className="text-sm font-medium text-gray-900">{u.username}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => handleChangeRole(u.id, e.target.value)}
                        className="text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      >
                        <option value="user">普通用户</option>
                        <option value="admin">管理员</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {format(new Date(u.created_at), 'yyyy-MM-dd', { locale: zhCN })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setResetTarget({ id: u.id, username: u.username })}
                          className="p-1.5 text-gray-400 hover:text-primary-600 transition-colors"
                          title="重置密码"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() =>
                            setConfirmAction({ type: 'banUser', id: u.id, label: `封禁用户 ${u.username}` })
                          }
                          className="p-1.5 text-gray-400 hover:text-orange-500 transition-colors"
                          title="封禁"
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() =>
                            setConfirmAction({ type: 'deleteUser', id: u.id, label: `删除用户 ${u.username}` })
                          }
                          className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                          title="删除"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Notes table */}
      {!loading && activeTab === 'notes' && (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">标题</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">作者</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">分类</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">浏览</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">时间</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {notesList.map((note) => (
                  <tr key={note.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link
                        to={`/notes/${note.id}`}
                        className="text-sm font-medium text-gray-900 hover:text-primary-600"
                      >
                        {note.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {note.author?.username || '-'}
                    </td>
                    <td className="px-4 py-3">
                      {note.category && (
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                          {note.category}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{note.view_count}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {format(new Date(note.created_at), 'yyyy-MM-dd', { locale: zhCN })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/notes/${note.id}`}
                          className="p-1.5 text-gray-400 hover:text-primary-500 transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() =>
                            setConfirmAction({ type: 'deleteNote', id: note.id, label: `删除笔记 "${note.title}"` })
                          }
                          className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Comments list */}
      {!loading && activeTab === 'comments' && (
        <div className="space-y-2">
          {commentsList.map((comment) => (
            <div key={comment.id} className="bg-white border border-gray-200 rounded-lg p-4 flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-gray-900">
                    {comment.author?.username || '匿名'}
                  </span>
                  <span className="text-xs text-gray-400">
                    {format(new Date(comment.created_at), 'yyyy-MM-dd HH:mm', { locale: zhCN })}
                  </span>
                </div>
                <p className="text-sm text-gray-600 line-clamp-2">{comment.content}</p>
                <p className="text-xs text-gray-400 mt-1">笔记ID: {comment.note_id}</p>
              </div>
              <button
                onClick={() =>
                  setConfirmAction({ type: 'deleteComment', id: comment.id, label: '删除此评论' })
                }
                className="p-1.5 text-gray-400 hover:text-red-500 transition-colors ml-4"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Forum posts */}
      {!loading && activeTab === 'forum' && (
        <div className="space-y-2">
          {forumPosts.map((post) => (
            <div key={post.id} className="bg-white border border-gray-200 rounded-lg p-4 flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {post.is_pinned && (
                    <Pin className="h-3 w-3 text-orange-500" />
                  )}
                  {post.is_locked && (
                    <Lock className="h-3 w-3 text-gray-400" />
                  )}
                  <Link
                    to={`/forum/${post.id}`}
                    className="text-sm font-medium text-gray-900 hover:text-primary-600"
                  >
                    {post.title}
                  </Link>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-400">
                  <span>{post.author?.username || '匿名'}</span>
                  <span>{post.view_count} 浏览</span>
                  <span>{post.reply_count} 回复</span>
                  <span>
                    {format(new Date(post.created_at), 'yyyy-MM-dd', { locale: zhCN })}
                  </span>
                </div>
              </div>
              <button
                onClick={() =>
                  setConfirmAction({ type: 'deletePost', id: post.id, label: `删除帖子 "${post.title}"` })
                }
                className="p-1.5 text-gray-400 hover:text-red-500 transition-colors ml-4"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Logs tab */}
      {!loading && activeTab === 'logs' && (
        <div className="space-y-4">
          {/* Log Stats */}
          {logStats && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-xs text-gray-500">总请求数</p>
                <p className="text-xl font-bold text-gray-900">{logStats.totalRequests}</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-xs text-gray-500">独立IP</p>
                <p className="text-xl font-bold text-blue-600">{logStats.uniqueIPs}</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-xs text-gray-500">登录用户</p>
                <p className="text-xl font-bold text-green-600">{logStats.uniqueUsers}</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-xs text-gray-500">匿名请求</p>
                <p className="text-xl font-bold text-orange-600">{logStats.anonymousRequests}</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-xs text-gray-500">平均耗时</p>
                <p className={`text-xl font-bold ${
                  logStats.avgResponseTime < 100 ? 'text-green-600' :
                  logStats.avgResponseTime < 500 ? 'text-yellow-600' :
                  'text-red-600'
                }`}>{logStats.avgResponseTime}ms</p>
              </div>
            </div>
          )}

          {/* Top IPs */}
          {logStats?.topIPs?.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">访问最多的IP</h3>
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
                {logStats.topIPs.map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between px-3 py-1.5 bg-gray-50 rounded-lg text-xs">
                    <span className="text-gray-600 font-mono">{item.ip}</span>
                    <span className="text-gray-400 ml-2">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">IP地址</label>
                <input
                  className="input-field text-sm w-40"
                  placeholder="筛选IP..."
                  value={logFilters.ip}
                  onChange={(e) => setLogFilters({ ...logFilters, ip: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">请求方法</label>
                <select
                  className="input-field text-sm w-28"
                  value={logFilters.method}
                  onChange={(e) => setLogFilters({ ...logFilters, method: e.target.value })}
                >
                  <option value="">全部</option>
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="DELETE">DELETE</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">路径</label>
                <input
                  className="input-field text-sm w-48"
                  placeholder="筛选路径..."
                  value={logFilters.path}
                  onChange={(e) => setLogFilters({ ...logFilters, path: e.target.value })}
                />
              </div>
              <button onClick={() => fetchLogs(1)} className="btn-primary text-sm">查询</button>
              <button onClick={() => { setLogFilters({ ip: '', method: '', path: '' }); setTimeout(() => fetchLogs(1), 100); }} className="btn-secondary text-sm">重置</button>
            </div>
          </div>

          {/* Log Table */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">时间</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">IP</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">方法</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">路径</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">用户</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">状态</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">耗时</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">请求体</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                      <td className="py-2.5 px-4 text-xs text-gray-500 whitespace-nowrap">
                        {format(new Date(log.created_at), 'MM-dd HH:mm:ss')}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-gray-600 font-mono">{log.ip}</td>
                      <td className="py-2.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          log.method === 'GET' ? 'bg-blue-50 text-blue-600' :
                          log.method === 'POST' ? 'bg-green-50 text-green-600' :
                          log.method === 'PUT' ? 'bg-yellow-50 text-yellow-600' :
                          'bg-red-50 text-red-600'
                        }`}>{log.method}</span>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-gray-600 font-mono max-w-xs truncate">{log.path}</td>
                      <td className="py-2.5 px-4 text-xs">
                        {log.username ? (
                          <span className="text-green-600">{log.username}</span>
                        ) : (
                          <span className="text-gray-400">匿名</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-xs ${
                          log.status < 300 ? 'bg-green-50 text-green-600' :
                          log.status < 400 ? 'bg-blue-50 text-blue-600' :
                          log.status < 500 ? 'bg-yellow-50 text-yellow-600' :
                          'bg-red-50 text-red-600'
                        }`}>{log.status}</span>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-gray-500">
                        <span className={`${
                          log.response_time < 100 ? 'text-green-600' :
                          log.response_time < 500 ? 'text-yellow-600' :
                          'text-red-600'
                        }`}>{log.response_time}ms</span>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-gray-500 max-w-[200px] truncate" title={log.body_summary}>
                        {log.body_summary || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {logs.length === 0 && (
              <div className="text-center py-8 text-gray-400">暂无日志数据</div>
            )}
          </div>

          {/* Pagination */}
          {logPagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button onClick={() => fetchLogs(logPage - 1)} disabled={logPage <= 1} className="btn-secondary text-sm disabled:opacity-50">上一页</button>
              <span className="text-sm text-gray-500">{logPage} / {logPagination.pages}</span>
              <button onClick={() => fetchLogs(logPage + 1)} disabled={logPage >= logPagination.pages} className="btn-secondary text-sm disabled:opacity-50">下一页</button>
            </div>
          )}
        </div>
      )}

      {/* Empty state */}
      {!loading && activeTab !== 'dashboard' && activeTab !== 'logs' && total === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-400 text-sm">暂无数据</p>
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="p-1.5 rounded border border-gray-200 disabled:opacity-50 hover:bg-gray-50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm text-gray-500 px-2">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="p-1.5 rounded border border-gray-200 disabled:opacity-50 hover:bg-gray-50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Confirmation dialog */}
      {confirmAction && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-5 max-w-sm w-full mx-4 shadow-lg border border-gray-200">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <h3 className="text-base font-semibold text-gray-900">确认操作</h3>
            </div>
            <p className="text-sm text-gray-600 mb-5">
              确定要{confirmAction.label}吗？此操作不可撤销。
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setConfirmAction(null)} className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50">
                取消
              </button>
              <button onClick={handleAction} className="px-3 py-1.5 text-sm bg-red-600 hover:bg-red-700 text-white rounded">
                确认
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset password dialog */}
      {resetTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-5 max-w-sm w-full mx-4 shadow-lg border border-gray-200">
            <div className="flex items-center gap-3 mb-3">
              <KeyRound className="h-5 w-5 text-primary-600" />
              <h3 className="text-base font-semibold text-gray-900">重置密码</h3>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              为用户 <strong>{resetTarget.username}</strong> 设置新密码
            </p>
            <input
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="输入新密码（至少6位）"
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500 mb-4"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => { setResetTarget(null); setNewPassword(''); }}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleResetPassword}
                disabled={resetLoading || newPassword.length < 6}
                className="px-3 py-1.5 text-sm bg-primary-600 hover:bg-primary-700 text-white rounded disabled:opacity-50"
              >
                {resetLoading ? '重置中...' : '确认重置'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
