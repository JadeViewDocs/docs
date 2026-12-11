// 覆盖 lobehub 的 Content slot：去掉文档正文的「卡片」外观（填充背景 / 阴影 / 圆角），
// 让正文与整页同色、铺平（参考 lobehub.com 文档页）。
//
// 实现：沿用主题原结构（Flexbox > Block > Skeleton + Typography + ContentFooter），
//   仅把 <Block> 由默认 `variant='filled' + shadow` 改成 `variant='borderless' + shadow={false}`，
//   即无背景 / 无边框 / 无阴影；并复用主题 Content 的 styles.content（保留 badge / 表格等正文样式）。
// 导入约束：本地 slot 不引用 `dumi/theme/*` 子路径别名（会致 dev 'dumi' 解析报错），
//   主题内部组件 / 样式一律走 `dumi-theme-lobehub/dist/*`。
import { Block, Typography } from '@lobehub/ui';
import { Spinner } from '../../components/JadeLiquidControls';
import { createStyles, useResponsive } from 'antd-style';
import { useLocation, useRouteMeta } from 'dumi';
import { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import JadeDocBadge from '../../components/JadeDocBadge';
import { Flexbox } from 'react-layout-kit';
// @ts-ignore 主题内部组件 / 样式，深层路径无类型声明
import ContentFooter from 'dumi-theme-lobehub/dist/slots/ContentFooter';
// @ts-ignore
import { styles } from 'dumi-theme-lobehub/dist/slots/Content/style';
// @ts-ignore
import { useSiteStore } from 'dumi-theme-lobehub/dist/store/useSiteStore';

const useTitleStyles = createStyles(({ css }) => ({
  versionBadge: css`
    .markdown .jv-version-badge {
      display: inline-flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;

      min-width: 34px;
      height: 20px;
      margin-inline-start: 6px;
      padding-inline: 7px;
      border-radius: 999px;

      font-size: 11px;
      font-weight: 700;
      line-height: 1;
      color: #fff;
      vertical-align: 2px;
      background: #f97316;
    }

    .markdown :is(h2, h3, h4, h5, h6):has(> .jv-version-badge > .jv-inline-badge-enhancement) {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 10px;
    }

    .markdown .jv-version-badge:has(> .jv-inline-badge-enhancement) {
      min-width: 0;
      height: auto;
      margin-inline-start: 0;
      padding: 0;
      font-size: 0;
      background: none;
    }
  `,
  titleWithBadge: css`
    .markdown > h1 {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
    }

    .markdown > h1:not(:has(> .jv-doc-title-badge))::after {
      content: var(--jv-title-badge);
      display: inline-flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;

      min-width: 34px;
      height: 22px;
      padding-inline: 8px;
      border-radius: 999px;

      font-size: 11px;
      font-weight: 700;
      line-height: 1;
      color: #fff;
      background: #f97316;
    }
  `,
}));

type BadgeTarget = { node: HTMLElement; label: string; title?: boolean };

export default memo(function Content({ children, ...props }: any) {
  const loading = useSiteStore((s: any) => s.siteData.loading);
  const { mobile } = useResponsive();
  const { styles: titleStyles } = useTitleStyles();
  const routeMeta = useRouteMeta();
  const badge = (routeMeta?.frontmatter as any)?.badge;
  const { pathname } = useLocation();
  const scope = useRef<HTMLDivElement>(null);
  const [targets, setTargets] = useState<BadgeTarget[]>([]);

  useEffect(() => {
    const el = scope.current;
    if (!el) return;
    const find = () => {
      const next: BadgeTarget[] = Array.from(el.querySelectorAll<HTMLElement>('.markdown .jv-version-badge')).flatMap(node => {
        const label = Array.from(node.childNodes).filter(child => child.nodeType === Node.TEXT_NODE)
          .map(child => child.textContent || '').join('').trim();
        return label ? [{ node, label }] : [];
      });
      const heading = badge && el.querySelector<HTMLElement>('.markdown > h1');
      if (heading) next.unshift({ node: heading, label: String(badge), title: true });
      setTargets(prev => prev.length === next.length && prev.every((old, i) =>
        old.node === next[i].node && old.label === next[i].label && old.title === next[i].title) ? prev : next);
    };
    find();
    // Dumi can mount the Markdown chunk after the layout has rendered.
    const observer = new MutationObserver(records => {
      if (records.some(record => !(record.target instanceof Element) ||
        !record.target.closest('.jv-doc-glass-badge'))) find();
    });
    observer.observe(el, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [badge, pathname, loading]);

  useEffect(() => {
    document.body.scrollTo(0, 0);
  }, [loading]);

  return (
    <Flexbox gap={mobile ? 0 : 24} width="100%" {...props}>
      <Block
        className={`${styles.content} ${titleStyles.versionBadge}${badge ? ` ${titleStyles.titleWithBadge}` : ''}`}
        shadow={false}
        style={{
          padding: mobile ? '8px 16px' : 0,
          background: 'transparent',
          ['--jv-title-badge' as any]: badge ? `"${badge}"` : undefined,
        }}
        variant="borderless"
      >
        {loading && <Spinner className="jv-lg-spinner" aria-label="Loading" /> }
        <div ref={scope}>
          <Typography headerMultiple={0.5} style={{ display: loading ? 'none' : undefined }}>
            {children}
          </Typography>
        </div>
        {targets.map(({ node, label, title }, index) => createPortal(
          title ? <JadeDocBadge className="jv-doc-title-badge" label={label} />
            : <span className="jv-inline-badge-enhancement" aria-hidden="true"><JadeDocBadge label={label} /></span>,
          node, pathname + ':' + index,
        ))}
      </Block>
      <ContentFooter />
    </Flexbox>
  );
});
