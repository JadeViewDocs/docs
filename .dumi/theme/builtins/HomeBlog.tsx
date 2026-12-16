import { Glass } from '../components/JadeLiquidSurface';
import { Link, useFullSidebarData } from 'dumi';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { localeHref, useLocaleBase } from '../locales/strings';
import { loadSnapshot } from './PostHeader';

type BlogGroup = { children?: { link: string; title: string; frontmatter?: { description?: string; tags?: string[] } }[] };

export default function HomeBlog() {
  const base = useLocaleBase();
  const en = base !== '/';
  const blog = localeHref(base, '/blog')!;
  const sidebar = useFullSidebarData() as Record<string, BlogGroup[]>;
  const [snapshot, setSnapshot] = useState<Awaited<ReturnType<typeof loadSnapshot>>>(null);

  useEffect(() => {
    let active = true;
    loadSnapshot().then((data) => { if (active) setSnapshot(data); });
    return () => { active = false; };
  }, []);

  const posts = (sidebar[blog] ?? []).flatMap(({ children }) => children ?? []).flatMap(({ link: path, title, frontmatter }) => {
    if (!path.startsWith(blog + '/') || !title) return [];
    const { description, tags } = frontmatter ?? {};
    const key = en ? path.slice(base.replace(/\/$/, '').length) : path;
    const date = snapshot?.posts?.[key]?.date;
    const time = date ? Date.parse(date) : NaN;
    // A new article can be visible in local preview before its first-commit date is indexed.
    return [{ path, title, description, tag: tags?.[0], time: Number.isFinite(time) ? time : Infinity }];
  }).sort((a, b) => (a.time === b.time ? b.path.localeCompare(a.path) : b.time - a.time)).slice(0, 3);

  if (!posts.length) return null;

  return (
    <section className="jv-home-section jv-home-blog" id="jv-home-blog" aria-labelledby="jv-home-blog-title">
      <div className="jv-home-blog-head">
        <div>
          <span className="jv-home-blog-icon"><BookOpen size={17} aria-hidden="true" /></span>
          <h2 id="jv-home-blog-title">{en ? 'From the blog' : '最新博客'}</h2>
        </div>
        <Link className="jv-home-link" to={blog}>{en ? 'Browse the blog' : '浏览博客'} <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
      <ul>
        {posts.map(({ path, title, description, tag }) => (
          <li key={path}>
            <Link to={path}>
              <Glass variant="clear" interactive className="jv-home-blog-card">
                <span className="jv-home-blog-topic">{tag || (en ? 'Blog' : '博客')}</span>
                <ArrowRight size={15} aria-hidden="true" />
                <strong>{title}</strong>
                {description && <small>{description}</small>}
              </Glass>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
