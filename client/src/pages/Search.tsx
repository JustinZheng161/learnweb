import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight, BookOpen, Calendar, ChevronLeft, ChevronRight, AlertCircle,
  Eye, FileText, MessageSquare, Search as SearchIcon, SlidersHorizontal, User, X,
} from 'lucide-react';
import { format, isValid, parseISO } from 'date-fns';
import { notes, forum } from '../services/api';
import type { Note, ForumPost } from '../types';
import './search.css';

const noteCategories = ['学习笔记', '考试复习', '项目文档', '小学', '初中', '高中'];
const limit = 10;
const normalized = (value: string) => value.trim().slice(0, 200);
const iconProps = { size: 17, strokeWidth: 1.7, 'aria-hidden': true } as const;
type SearchResult =
  | { key: string; tab: 'notes'; items: Note[]; total: number }
  | { key: string; tab: 'forum'; items: ForumPost[]; total: number }
  | { key: string; error: true };

function highlighted(text: string, query: string, contextLength?: number) {
  const pattern = query && new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i');
  const clippedLength = contextLength ? Math.max(contextLength, query.length + 40) : 0;
  const match = pattern ? text.search(pattern) : -1;
  const start = clippedLength && match >= 0 ? Math.max(0, match - 32) : 0;
  const end = clippedLength ? start + clippedLength : text.length;
  const snippet = `${start ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
  return pattern ? snippet.split(pattern).map((part, i) =>
    i % 2 ? <mark key={i}>{part}</mark> : part
  ) : snippet;
}

function ResultCard({ item, query }: { item: Note | ForumPost; query: string }) {
  const isForum = 'reply_count' in item;
  const date = parseISO(item.created_at);
  const author = item.author?.username || item.username;
  return (
    <li>
      <Link to={`/${isForum ? 'forum' : 'notes'}/${item.id}`} className="lw-search-card">
        <span className={`lw-search-kind${isForum ? ' is-forum' : ''}`}>
          {isForum ? <MessageSquare {...iconProps} /> : <FileText {...iconProps} />}
        </span>
        <div className="lw-search-card-body">
          <div className="lw-search-card-label">
            {item.category || (isForum ? '论坛帖子' : '笔记')}
            {isForum && Boolean(item.is_pinned) && <span>置顶</span>}
          </div>
          <h3>{highlighted(item.title, query)}</h3>
          {item.content && <p className="lw-search-excerpt">{highlighted(item.content, query, 148)}</p>}
          <ul className="lw-search-meta" aria-label="条目信息">
            {author && <li><User {...iconProps} />{author}</li>}
            <li><Eye {...iconProps} />{item.view_count} 次浏览</li>
            {isForum
              ? <li><MessageSquare {...iconProps} />{item.reply_count} 条回复</li>
              : isValid(date) && <li><Calendar {...iconProps} />
                <time dateTime={format(date, 'yyyy-MM-dd')}>{format(date, 'yyyy-MM-dd')}</time>
              </li>}
          </ul>
        </div>
        <ArrowUpRight className="lw-search-card-arrow" {...iconProps} />
      </Link>
    </li>
  );
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = normalized(searchParams.get('q') || '');
  const tab = searchParams.get('tab') === 'forum' ? 'forum' : 'notes';
  const rawPage = Number(searchParams.get('page') || 1);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const category = searchParams.get('category') || '';
  const sort = ['popular', 'hottest'].includes(searchParams.get('sort') || '') ? 'popular' : 'newest';

  const [forumCategories, setForumCategories] = useState<string[]>([]);
  const [categoryStatus, setCategoryStatus] = useState<'pending' | 'ready' | 'error'>('pending');
  const [categoryAttempt, setCategoryAttempt] = useState(0);
  const [draft, setDraft] = useState({ source: query, value: query });
  const [composing, setComposing] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<SearchResult | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const filterHeading = useRef<HTMLDivElement>(null);
  if (draft.source !== query) setDraft({ source: query, value: query });
  const inputValue = draft.source === query ? draft.value : query;
  const nextQuery = normalized(inputValue);
  const pending = nextQuery !== query;
  const key = JSON.stringify([query, tab, page, category, sort, attempt]);
  const current = result?.key === key ? result : null;
  const loading = pending || current === null;
  const failed = !loading && current !== null && 'error' in current;
  const items = !loading && current && 'items' in current ? current.items : [];
  const total = !loading && current && 'items' in current ? current.total : 0;
  const totalPages = Math.ceil(total / limit);
  const availableCategories = tab === 'notes' ? noteCategories : forumCategories;
  const categories = category && !availableCategories.includes(category)
    ? [...availableCategories, category]
    : availableCategories;
  const scope = tab === 'notes' ? '笔记' : '帖子';
  const beyondLastPage = !loading && !failed && page > Math.max(1, totalPages);

  // Typing updates the shareable URL after a pause; IME pre-edit text is not a query.
  useEffect(() => {
    if (composing || !pending) return;
    const timer = setTimeout(() => {
      setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        if (nextQuery) next.set('q', nextQuery);
        else next.delete('q');
        next.delete('page');
        return next;
      }, { replace: true });
    }, 400);
    return () => clearTimeout(timer);
  }, [composing, pending, nextQuery, setSearchParams]);

  useEffect(() => {
    if (tab !== 'forum') return;
    const controller = new AbortController();
    forum.getCategories(controller.signal)
      .then(values => {
        if (controller.signal.aborted) return;
        setForumCategories(values);
        setCategoryStatus('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategoryStatus('error');
      });
    return () => controller.abort();
  }, [tab, categoryAttempt]);

  useEffect(() => {
    if (pending) return;
    const controller = new AbortController();
    const run = async () => {
      const filters = { page, limit, search: query || undefined, category: category || undefined };
      try {
        if (tab === 'notes') {
          const data = await notes.getNotes({ ...filters, sort }, controller.signal);
          if (!controller.signal.aborted) setResult({ key, tab, items: data.data, total: data.total });
        } else {
          const data = await forum.getPosts({
            ...filters, sort: sort === 'popular' ? 'hottest' : 'newest',
          }, controller.signal);
          if (!controller.signal.aborted) setResult({ key, tab, items: data.data, total: data.total });
        }
      } catch {
        if (!controller.signal.aborted) setResult({ key, error: true });
      }
    };
    void run();
    return () => controller.abort();
  }, [key, pending, query, tab, page, category, sort]);

  function updateParams(updates: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    const scopeChanged = updates.tab !== undefined && updates.tab !== tab;
    if (scopeChanged) next.delete('category');
    if (pending && !composing && updates.q === undefined) updates = { ...updates, q: nextQuery };
    Object.entries(updates).forEach(([param, value]) => {
      if (value) next.set(param, value);
      else next.delete(param);
    });
    if (scopeChanged || updates.q !== undefined || updates.category !== undefined || updates.sort !== undefined) {
      next.delete('page');
    }
    if (next.toString() !== searchParams.toString()) setSearchParams(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (composing) return;
    if (pending || page !== 1) updateParams({ q: nextQuery });
    else if (failed) setAttempt(value => value + 1);
  }

  function clearSearch() {
    setDraft({ source: query, value: '' });
    if (query) updateParams({ q: '' });
    searchInput.current?.focus();
  }

  function retrySearch() {
    resultHeading.current?.focus();
    setAttempt(value => value + 1);
  }

  function goToPage(number: number) {
    resultHeading.current?.focus();
    updateParams({ page: number === 1 ? '' : String(number) });
  }

  const status = pending && !composing ? '正在更新搜索…'
    : loading ? `正在查找${scope}…`
    : failed ? '' : beyondLastPage ? `第 ${page} 页不存在`
    : `共 ${total.toLocaleString('zh-CN')} 条${scope}${totalPages > 1 ? ` · 第 ${page} / ${totalPages} 页` : ''}`;

  return (
    <div className="lw-search" lang="zh-CN">
      <header className="lw-search-hero">
        <div className="lw-search-shell lw-search-intro">
          <div className="lw-search-kicker"><BookOpen {...iconProps} />学习资料库</div>
          <h1>搜索学习资料</h1>
          <p>查找课程笔记、复习资料和同学的讨论。</p>
          <form className="lw-search-form" role="search" aria-label="学习资料" onSubmit={submit}>
            <div className="lw-search-field">
              <SearchIcon {...iconProps} />
              <input
                ref={searchInput}
                type="text"
                aria-label="搜索笔记、帖子"
                placeholder="输入关键词，如：线性代数"
                value={inputValue}
                onChange={event => setDraft({ source: query, value: event.target.value })}
                onCompositionStart={() => setComposing(true)}
                onCompositionEnd={event => {
                  setDraft({ source: query, value: event.currentTarget.value });
                  setComposing(false);
                }}
                maxLength={200}
                enterKeyHint="search"
                autoComplete="off"
              />
              {inputValue && <button type="button" className="lw-search-clear"
                onClick={clearSearch} aria-label="清除关键词"><X {...iconProps} /></button>}
            </div>
            <button type="submit" className="lw-search-submit">搜索</button>
          </form>
        </div>
      </header>
      <div className="lw-search-shell lw-search-layout">
        <div className="lw-search-controls">
          <div className="lw-search-scope" role="group" aria-label="内容范围">
            <button type="button" aria-pressed={tab === 'notes'} onClick={() => updateParams({ tab: '' })}>
              <FileText {...iconProps} />笔记
            </button>
            <button type="button" aria-pressed={tab === 'forum'} onClick={() => updateParams({ tab: 'forum' })}>
              <MessageSquare {...iconProps} />论坛帖子
            </button>
          </div>
          <div className="lw-search-filter">
            <div className="lw-search-filter-title" tabIndex={-1} ref={filterHeading}>
              <SlidersHorizontal {...iconProps} />按分类筛选
            </div>
            <div className="lw-search-chips" role="group" aria-label="分类">
              <button type="button" aria-pressed={!category} onClick={() => updateParams({ category: '' })}>全部</button>
              {categories.map(cat => <button type="button" key={cat} aria-pressed={category === cat}
                onClick={() => updateParams({ category: cat })}>{cat}</button>)}
            </div>
            {tab === 'forum' && categoryStatus === 'error' &&
              <button type="button" className="lw-search-text-button" onClick={() => {
                filterHeading.current?.focus();
                setCategoryStatus('pending');
                setCategoryAttempt(value => value + 1);
              }}>重新加载分类</button>}
          </div>
        </div>
        <section className="lw-search-results" aria-labelledby="lw-search-results-heading">
          <div className="lw-search-results-top">
            <div className="min-w-0">
              <h2 id="lw-search-results-heading" tabIndex={-1} ref={resultHeading}>
                {query ? '搜索结果' : `浏览${scope}`}
              </h2>
              <p className="lw-search-count"><span role="status">{status}</span></p>
            </div>
            <div className="lw-search-sort" role="group" aria-label="排序">
              <button type="button" aria-pressed={sort === 'newest'} onClick={() => updateParams({ sort: '' })}>最新</button>
              <button type="button" aria-pressed={sort === 'popular'} onClick={() => updateParams({ sort: 'popular' })}>最热</button>
            </div>
          </div>
          <div aria-busy={loading}>
            {loading ? (
              <div className="lw-search-skeleton" aria-hidden="true">
                {[1, 2, 3].map(row => <div key={row}><i /><i /><i /></div>)}
              </div>
            ) : failed ? (
              <div className="lw-search-state is-error">
                <AlertCircle {...iconProps} />
                <div>
                  <p role="alert">搜索暂时不可用，请重试。</p>
                  <button type="button" className="lw-search-text-button"
                    onClick={retrySearch}>重试</button>
                </div>
              </div>
            ) : items.length ? (
              <ul className="lw-search-list">
                {items.map(item => <ResultCard key={item.id} item={item} query={query} />)}
              </ul>
            ) : (
              <div className="lw-search-state">
                <BookOpen {...iconProps} />
                <div>
                  <p>{beyondLastPage ? '当前页没有内容'
                    : query ? `未找到与「${query}」相关的${scope}`
                    : category ? `「${category}」分类下暂无${scope}` : `暂无可浏览的${scope}`}</p>
                  {beyondLastPage ? <button type="button" className="lw-search-text-button" onClick={() => goToPage(1)}>返回第 1 页</button>
                    : query || category ? (
                      <div className="lw-search-state-actions">
                        {query && <button type="button" className="lw-search-text-button" onClick={clearSearch}>清除关键词</button>}
                        {category && <button type="button" className="lw-search-text-button"
                          onClick={() => updateParams({ category: '' })}>查看全部分类</button>}
                      </div>
                    ) : <span>试试切换到{tab === 'notes' ? '论坛帖子' : '笔记'}。</span>}
                </div>
              </div>
            )}
            {!beyondLastPage && totalPages > 1 && (
              <nav className="lw-search-pages" aria-label="结果分页">
                <button type="button" onClick={() => goToPage(page - 1)} disabled={page <= 1}
                  aria-label="上一页"><ChevronLeft {...iconProps} /></button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const number = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                  return <button type="button" key={number} onClick={() => goToPage(number)}
                    aria-label={`第 ${number} 页`} aria-current={number === page ? 'page' : undefined}>{number}</button>;
                })}
                <button type="button" onClick={() => goToPage(page + 1)} disabled={page >= totalPages}
                  aria-label="下一页"><ChevronRight {...iconProps} /></button>
              </nav>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
