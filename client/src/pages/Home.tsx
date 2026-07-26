import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notes, forum } from '../services/api';
import { Note, ForumPost } from '../types';
import {
  BookOpen,
  GraduationCap,
  Library,
  ClipboardList,
  FlaskConical,
  FolderOpen,
  MessageSquare,
  ArrowRight,
  Eye,
  User,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const mainCategories = [
  { name: '学习笔记', icon: BookOpen, color: 'text-blue-600 bg-blue-50', desc: '编程、技术等' },
  { name: '考试复习', icon: ClipboardList, color: 'text-orange-600 bg-orange-50', desc: '备考资料' },
  { name: '项目文档', icon: FolderOpen, color: 'text-pink-600 bg-pink-50', desc: '项目实践' },
];

const gradeCategories = [
  { name: '小学', icon: BookOpen, color: 'text-green-600 bg-green-50', desc: '语文、数学、英语' },
  { name: '初中', icon: GraduationCap, color: 'text-purple-600 bg-purple-50', desc: '数理化生史地' },
  { name: '高中', icon: Library, color: 'text-red-600 bg-red-50', desc: '高考各科' },
];

export default function Home() {
  const { isAuthenticated } = useAuth();
  const [recentNotes, setRecentNotes] = useState<Note[]>([]);
  const [popularNotes, setPopularNotes] = useState<Note[]>([]);
  const [forumPosts, setForumPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [notesData, popularData, forumData] = await Promise.all([
          notes.getNotes({ page: 1, limit: 6, sort: 'newest' }),
          notes.getNotes({ page: 1, limit: 6, sort: 'popular' }),
          forum.getPosts({ page: 1, limit: 6 }),
        ]);
        setRecentNotes(notesData.data || []);
        setPopularNotes(popularData.data || []);
        setForumPosts(forumData.data || []);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Hero section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <h1 className="text-2xl sm:text-4xl font-bold text-gray-900 mb-4">
              让知识流动起来
            </h1>
            <p className="text-gray-500 text-sm sm:text-base mb-3 max-w-xl mx-auto">
              在这里，你可以发现来自各学科学霸的优质笔记，也能将自己的学习心得分享给更多人
            </p>
            <p className="text-gray-400 text-xs mb-8 max-w-lg mx-auto">
              从小学到考研，从编程到外语，覆盖全学科的学习资源共享社区
            </p>
            <div className="flex items-center justify-center gap-3">
              {isAuthenticated ? (
                <Link
                  to="/notes/new"
                  className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
                >
                  写笔记
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
                >
                  免费注册，开始分享
                </Link>
              )}
              <Link
                to="/search"
                className="px-6 py-2.5 border border-gray-300 text-gray-700 hover:bg-gray-50 text-sm font-medium rounded-lg transition-colors"
              >
                浏览笔记
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-base font-semibold text-gray-800 mb-4">笔记分类</h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-8">
          {mainCategories.concat(gradeCategories).map((cat) => (
            <Link
              key={cat.name}
              to={`/search?category=${encodeURIComponent(cat.name)}`}
              className="flex flex-col items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-primary-300 hover:shadow-sm transition-all group"
            >
              <div className={`p-2 rounded-lg ${cat.color} group-hover:scale-105 transition-transform`}>
                <cat.icon className="h-5 w-5" />
              </div>
              <span className="mt-1.5 text-xs font-medium text-gray-700">{cat.name}</span>
            </Link>
          ))}
        </div>

        {/* Main content grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent notes - left column */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-gray-800">最新笔记</h2>
              <Link to="/search" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
                查看更多 <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="bg-white border border-gray-200 rounded-lg p-4 animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {recentNotes.map((note) => (
                  <Link
                    key={note.id}
                    to={`/notes/${note.id}`}
                    className="block bg-white border border-gray-200 rounded-lg p-4 hover:border-primary-300 transition-colors"
                  >
                    <h3 className="text-sm font-medium text-gray-900 hover:text-primary-600 line-clamp-1">
                      {note.title}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-1">{note.content?.substring(0, 100)}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                      {note.author && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {note.author.username}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {note.view_count}
                      </span>
                      {note.category && (
                        <span className="px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded text-xs">
                          {note.category}
                        </span>
                      )}
                      <span className="ml-auto flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {format(new Date(note.created_at), 'MM-dd', { locale: zhCN })}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right sidebar */}
          <div className="space-y-6">
            {/* Popular notes */}
            <div>
              <div className="flex items-center gap-1.5 mb-3">
                <TrendingUp className="h-4 w-4 text-orange-500" />
                <h2 className="text-base font-semibold text-gray-800">热门笔记</h2>
              </div>
              {loading ? (
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="bg-white border border-gray-200 rounded-lg p-3 animate-pulse">
                      <div className="h-3 bg-gray-200 rounded w-3/4" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-100">
                  {popularNotes.slice(0, 5).map((note, idx) => (
                    <Link
                      key={note.id}
                      to={`/notes/${note.id}`}
                      className="flex items-start gap-2.5 px-3 py-2.5 hover:bg-gray-50 transition-colors"
                    >
                      <span className={`text-xs font-bold w-5 text-center flex-shrink-0 mt-0.5 ${
                        idx < 3 ? 'text-orange-500' : 'text-gray-400'
                      }`}>
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-800 line-clamp-1 hover:text-primary-600">{note.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{note.view_count} 浏览</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Forum posts */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5">
                  <MessageSquare className="h-4 w-4 text-green-500" />
                  <h2 className="text-base font-semibold text-gray-800">论坛热议</h2>
                </div>
                <Link to="/forum" className="text-xs text-primary-600 hover:text-primary-700">
                  更多
                </Link>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-100">
                {forumPosts.slice(0, 5).map((post) => (
                  <Link
                    key={post.id}
                    to={`/forum/${post.id}`}
                    className="block px-3 py-2.5 hover:bg-gray-50 transition-colors"
                  >
                    <p className="text-sm text-gray-800 line-clamp-1 hover:text-primary-600">{post.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{post.reply_count} 回复</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
