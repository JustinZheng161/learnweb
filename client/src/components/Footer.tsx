import { Link } from 'react-router-dom';
import { BookOpen, Github, Twitter, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="flex items-center space-x-2">
              <BookOpen className="h-8 w-8 text-primary-500" />
              <span className="text-xl font-bold text-gray-900">学习笔记平台</span>
            </Link>
            <p className="mt-4 text-gray-500 text-sm leading-relaxed max-w-md">
              一个专为学习者打造的知识共享社区。无论你是小学生还是研究生，
              都能在这里找到优质的学习资源，也能将自己的笔记分享给需要的人。
              知识因分享而更有价值。
            </p>
            <div className="flex space-x-4 mt-6">
              <a href="https://github.com/JustinZheng161/learnweb" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-600 transition-colors">
                <Github className="h-5 w-5" />
              </a>
              <a href="https://x.com/Justin85755" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-600 transition-colors">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="mailto:justin@costarai.us.ci" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-600 transition-colors">
                <Mail className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">快速链接</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <Link to="/" className="text-sm text-gray-500 hover:text-primary-500 transition-colors">
                  首页
                </Link>
              </li>
              <li>
                <Link to="/search" className="text-sm text-gray-500 hover:text-primary-500 transition-colors">
                  笔记浏览
                </Link>
              </li>
              <li>
                <Link to="/forum" className="text-sm text-gray-500 hover:text-primary-500 transition-colors">
                  社区论坛
                </Link>
              </li>
              <li>
                <Link to="/notes/new" className="text-sm text-gray-500 hover:text-primary-500 transition-colors">
                  发布笔记
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">笔记分类</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <Link to="/search?category=学习笔记" className="text-sm text-gray-500 hover:text-primary-500 transition-colors">学习笔记</Link>
              </li>
              <li>
                <Link to="/search?category=考试复习" className="text-sm text-gray-500 hover:text-primary-500 transition-colors">考试复习</Link>
              </li>
              <li>
                <Link to="/search?category=项目文档" className="text-sm text-gray-500 hover:text-primary-500 transition-colors">项目文档</Link>
              </li>
              <li>
                <Link to="/search?category=小学" className="text-sm text-gray-500 hover:text-primary-500 transition-colors">小学</Link>
              </li>
              <li>
                <Link to="/search?category=初中" className="text-sm text-gray-500 hover:text-primary-500 transition-colors">初中</Link>
              </li>
              <li>
                <Link to="/search?category=高中" className="text-sm text-gray-500 hover:text-primary-500 transition-colors">高中</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-100">
          <p className="text-center text-sm text-gray-400">
            &copy; {new Date().getFullYear()} 学习笔记平台. 让知识流动起来.
          </p>
        </div>
      </div>
    </footer>
  );
}
