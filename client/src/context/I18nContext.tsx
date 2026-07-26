import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Locale = 'zh' | 'en';

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
}

const translations: Record<Locale, Record<string, string>> = {
  zh: {
    'nav.home': '首页',
    'nav.search': '搜索',
    'nav.forum': '社区',
    'nav.profile': '个人中心',
    'nav.admin': '管理后台',
    'nav.login': '登录',
    'nav.logout': '退出',
    'nav.register': '注册',
    'nav.newNote': '新建笔记',
    'common.search': '搜索',
    'common.submit': '提交',
    'common.cancel': '取消',
    'common.save': '保存',
    'common.delete': '删除',
    'common.edit': '编辑',
    'common.loading': '加载中...',
    'common.noData': '暂无数据',
    'common.more': '查看更多',
    'profile.notes': '笔记',
    'profile.comments': '评论',
    'profile.forum': '帖子',
    'profile.voice': '语音',
    'profile.favorites': '收藏',
    'profile.editProfile': '编辑资料',
    'profile.changePassword': '修改密码',
    'note.like': '点赞',
    'note.favorite': '收藏',
    'note.favorited': '已收藏',
    'note.share': '分享',
    'note.comments': '评论',
    'note.publish': '发表评论',
    'note.translate': '翻译',
    'note.translating': '翻译中...',
    'forum.newPost': '发帖',
    'forum.reply': '回复',
    'forum.views': '浏览',
    'forum.replies': '回复',
    'admin.dashboard': '概览',
    'admin.users': '用户',
    'admin.notes': '笔记',
    'admin.comments': '评论',
    'admin.forum': '论坛',
    'admin.logs': '访问日志',
    'home.welcome': '欢迎来到学习笔记平台',
    'home.subtitle': '发现、分享、学习 —— 让知识触手可及',
    'home.featuredNotes': '精选笔记',
    'home.latestNotes': '最新笔记',
    'home.categories': '笔记分类',
    'search.title': '搜索笔记',
    'search.placeholder': '搜索笔记标题、内容...',
    'login.title': '登录',
    'login.username': '用户名/邮箱/手机号',
    'login.password': '密码',
    'login.submit': '登录',
    'login.noAccount': '没有账号？',
    'login.register': '立即注册',
    'register.title': '注册',
    'register.username': '用户名',
    'register.email': '邮箱',
    'register.password': '密码',
    'register.submit': '注册',
    'register.hasAccount': '已有账号？',
    'register.login': '去登录',
  },
  en: {
    'nav.home': 'Home',
    'nav.search': 'Search',
    'nav.forum': 'Community',
    'nav.profile': 'Profile',
    'nav.admin': 'Admin',
    'nav.login': 'Login',
    'nav.logout': 'Logout',
    'nav.register': 'Register',
    'nav.newNote': 'New Note',
    'common.search': 'Search',
    'common.submit': 'Submit',
    'common.cancel': 'Cancel',
    'common.save': 'Save',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.loading': 'Loading...',
    'common.noData': 'No data',
    'common.more': 'View More',
    'profile.notes': 'Notes',
    'profile.comments': 'Comments',
    'profile.forum': 'Posts',
    'profile.voice': 'Voice',
    'profile.favorites': 'Favorites',
    'profile.editProfile': 'Edit Profile',
    'profile.changePassword': 'Change Password',
    'note.like': 'Like',
    'note.favorite': 'Favorite',
    'note.favorited': 'Favorited',
    'note.share': 'Share',
    'note.comments': 'Comments',
    'note.publish': 'Post Comment',
    'note.translate': 'Translate',
    'note.translating': 'Translating...',
    'forum.newPost': 'New Post',
    'forum.reply': 'Reply',
    'forum.views': 'Views',
    'forum.replies': 'Replies',
    'admin.dashboard': 'Dashboard',
    'admin.users': 'Users',
    'admin.notes': 'Notes',
    'admin.comments': 'Comments',
    'admin.forum': 'Forum',
    'admin.logs': 'Access Logs',
    'home.welcome': 'Welcome to LearnWeb',
    'home.subtitle': 'Discover, Share, Learn — Knowledge at Your Fingertips',
    'home.featuredNotes': 'Featured Notes',
    'home.latestNotes': 'Latest Notes',
    'home.categories': 'Categories',
    'search.title': 'Search Notes',
    'search.placeholder': 'Search note titles, content...',
    'login.title': 'Login',
    'login.username': 'Username / Email / Phone',
    'login.password': 'Password',
    'login.submit': 'Login',
    'login.noAccount': "Don't have an account?",
    'login.register': 'Register Now',
    'register.title': 'Register',
    'register.username': 'Username',
    'register.email': 'Email',
    'register.password': 'Password',
    'register.submit': 'Register',
    'register.hasAccount': 'Already have an account?',
    'register.login': 'Login',
  },
};

const I18nContext = createContext<I18nContextType>({
  locale: 'zh',
  setLocale: () => {},
  t: (key: string) => key,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = localStorage.getItem('locale');
    return (saved === 'en' || saved === 'zh') ? saved : 'zh';
  });

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem('locale', newLocale);
  };

  const t = (key: string): string => {
    return translations[locale]?.[key] || key;
  };

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export const useI18n = () => useContext(I18nContext);
export { I18nContext };
