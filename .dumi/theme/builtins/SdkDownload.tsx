// SDK 下载中心（从旧站 src/pages/sdks.jsx 迁移；布局按「宽行列表」重做，新站 lobehub 风格）。
// 数据源：AtomGit（ituyang/JadeView）优先，取不到有效数据时回退 GitHub。
//   选 AtomGit 是实测结论：api.atomgit.com 的 v5 接口对公开仓库免认证，且回显任意 Origin
//   （预检 204、Allow-Credentials: true）；raw 支持 Range 并原样返回二进制，所以列表与文件都能由浏览器直连。
//   注意必须用 api.atomgit.com 域名，atomgit.com/api/v5 不带任何 Access-Control-* 头，跨域会被拦。
// 布局：每个 SDK 一整行 —— 左侧字徽 + 标题/名称/平台架构作者，右侧版本下拉 + 下载按钮，下方更新日志/介绍可展开。
import { Button, SegmentedControl, Select, Spinner } from '../components/JadeLiquidControls';
import { ArrowUpRight, Download, X } from 'lucide-react';
import { lazy, memo, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '../locales/strings';
import '../../../src/css/hub.css';
import '../../../src/css/sdk-download.css';

// Markdown（@lobehub/ui）内部静态依赖 katex/shiki，builtins 又是静态注册的，
// 会拖进所有页面的首屏 chunk。lazy 化后只在展开 SDK 介绍时加载。
const Markdown = lazy(() => import('@lobehub/ui').then((m) => ({ default: m.Markdown })));

// 主源：AtomGit。公开仓库免认证，raw 可直接取二进制。
const ATOMGIT_REPO = 'ituyang/JadeView';
const ATOMGIT_REF = 'main';
const ATOMGIT_API = `https://api.atomgit.com/api/v5/repos/${ATOMGIT_REPO}`;
const ATOMGIT_RAW = `${ATOMGIT_API}/raw`;
const ATOMGIT_CONTENTS = `${ATOMGIT_API}/contents`;

// 兜底源：GitHub（api 走 contents，文件走 raw）。
const GITHUB_API = 'https://api.github.com/repos/JadeViewDocs/JadeView/contents/SDK';
const GITHUB_RAW = 'https://raw.githubusercontent.com/JadeViewDocs/JadeView/main';

const TIMEOUT_MS = 8000;
// 下载不能只卡「总时长」：慢网下 15MB 可能要几分钟，但断流后挂死更糟。
// 改成停滞超时 —— 只要还有字节到达就续命，连续 STALL 无进展才中断并回退直链。
const DOWNLOAD_STALL_MS = 90_000;

function fetchWithTimeout(url: string, timeout = TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timeoutId));
}

type SdkSource = 'atomgit' | 'github';
type SdkFile = { name: string; type?: string };
type Changelog = { version: string; updateTime?: string; content?: string };
type SdkInfo = {
  title: string;
  name: string;
  version: string;
  platform?: string[];
  chipArch?: string[];
  author?: string;
  compatibleVersion?: string;
  changelog?: Changelog[];
};
type Sdk = {
  dirName: string;
  source: SdkSource;
  info: SdkInfo | null;
  readme: string | null;
  allFiles: SdkFile[];
};

/** 逐段编码，保留路径分隔符（文件名可能含中文/空格）。 */
function encodePath(path: string) {
  return path.split('/').map(encodeURIComponent).join('/');
}

/** 仓库内路径 → 可直接 GET 的地址。 */
function rawUrl(source: SdkSource, path: string) {
  const p = encodePath(path);
  if (source === 'atomgit') return `${ATOMGIT_RAW}/${p}?ref=${ATOMGIT_REF}`;
  return `${GITHUB_RAW}/${p}`;
}

/**
 * 带进度地读完整个响应体。
 * AtomGit 的 raw 是 chunked 传输、不给 content-length，所以总长可能为 0；
 * 此时仍然走流式读取，让调用方按已接收字节数展示进度。
 */
async function readBlobWithProgress(
  res: Response,
  onProgress?: (loaded: number, total: number) => void,
): Promise<Blob> {
  const total = Number(res.headers.get('content-length') || 0);
  if (!res.body) return res.blob();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.length;
      onProgress?.(received, total);
    }
  }
  return new Blob(chunks as unknown as BlobPart[], { type: 'application/octet-stream' });
}

/**
 * 取回 SDK 文件并产出 blob。
 * 两个源都直接返回二进制，读流的同时汇报进度，保证按钮上能看到下载百分比。
 * 超时是「停滞」语义：每次收到数据都重置计时器，避免慢网误杀、又能从断流中脱身。
 */
async function fetchSdkBlob(
  source: SdkSource,
  path: string,
  onProgress?: (loaded: number, total: number) => void,
): Promise<Blob> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const arm = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => controller.abort(), DOWNLOAD_STALL_MS);
  };
  arm();
  try {
    const res = await fetch(rawUrl(source, path), { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await readBlobWithProgress(res, (loaded, total) => {
      arm();
      onProgress?.(loaded, total);
    });
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const SdkRow = memo(function SdkRow({ sdk }: { sdk: Sdk }) {
  const t = useT().sdkDownload;
  const info = sdk.info!;
  const [selectedVersion, setSelectedVersion] = useState(info.version);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<{ loaded: number; total: number } | null>(null);
  const lastTick = useRef(0);
  const details = useRef<HTMLDialogElement>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // 「更新日志 / SDK 介绍」用 Segmented 切换显示
  const segOptions = useMemo(
    () => [
        ...(sdk.readme ? [{ label: t.about, value: 'readme' }] : []),
      ...((info.changelog || []).length ? [{ label: t.changelog, value: 'changelog' }] : []),
    ],
    [info.changelog, sdk.readme, t.about, t.changelog],
  );
  const [seg, setSeg] = useState<string | undefined>(segOptions[0]?.value);

  const versions = useMemo(() => {
    const vs = [info.version];
    (info.changelog || []).forEach((c) => {
      if (!vs.includes(c.version)) vs.push(c.version);
    });
    return vs;
  }, [info]);

  const matchedFile = useMemo(() => {
    const files = sdk.allFiles;
    if (!files || files.length === 0) return null;
    if (files.length === 1) return files[0];
    return files.find((f) => f.name.includes(selectedVersion)) || files[0];
  }, [sdk.allFiles, selectedVersion]);

  const downloadName = matchedFile ? matchedFile.name.replace(/^['"]+|['"]+$/g, '') : null;
  const filePath = downloadName ? `SDK/${sdk.dirName}/SDK/${downloadName}` : null;
  const canDownload = Boolean(filePath);

  const handleDownload = async () => {
    if (!filePath || !downloadName) return;
    setDownloading(true);
    setProgress(null);
    lastTick.current = 0;
    try {
      const blob = await fetchSdkBlob(sdk.source, filePath, (loaded, total) => {
        // 分块很密，节流到约 8 次/秒，避免每来一块就整行重渲染
        const now = performance.now();
        if (now - lastTick.current < 120) return;
        lastTick.current = now;
        setProgress({ loaded, total });
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      // 立即 revoke 会让部分浏览器的下载中断，延后释放。
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      // 兜底：直接打开 raw 地址（AtomGit 的 content-disposition 是 inline，文件名可能不理想，但至少能拿到文件）
      window.open(rawUrl(sdk.source, filePath), '_blank', 'noopener');
    } finally {
      setDownloading(false);
      setProgress(null);
    }
  };

  // 有总长就报百分比；AtomGit 走 chunked 没有总长，退化为已接收体积。
  const progressLabel = (() => {
    if (!progress) return null;
    if (progress.total > 0) {
      return `${Math.min(99, Math.round((progress.loaded / progress.total) * 100))}%`;
    }
    if (progress.loaded > 0) {
      return `${(progress.loaded / 1048576).toFixed(1)}MB`;
    }
    return null;
  })();

  const badgeChar = (info.title || info.name || '?').trim().charAt(0).toUpperCase();

  return (
    <article className="jv-sdk-card">
      <div className="jv-sdk-card-head">
        <span className="jv-sdk-icon" aria-hidden="true">{badgeChar}</span>
        <div>
          <div className="jv-sdk-title-line">
            <h2>{info.title}</h2>
            {!canDownload && <span className="jv-sdk-version">v{info.version}</span>}
          </div>
          <span className="jv-sdk-package">{info.name}</span>
        </div>
      </div>

      <div className="jv-sdk-meta">
        {[...new Set([...(info.platform || []), ...(info.chipArch || [])])].map((item) => (
          <span className="jv-sdk-badge" key={item}>{item}</span>
        ))}
        {info.author && <span>{t.authorPrefix}{info.author}</span>}
        {info.compatibleVersion && <span>{t.compatPrefix}{info.compatibleVersion}</span>}
      </div>

      <div className="jv-sdk-actions">
        {canDownload ? (
          <>
            <Select aria-label={t.version} className="jv-sdk-select" onValueChange={setSelectedVersion}
              items={versions.map((v) => ({ label: `v${v}`, value: v }))} value={selectedVersion} />
            <Button loading={downloading} className="jv-sdk-download" onClick={handleDownload}
              type="button" icon={<Download size={16} aria-hidden />}>
              {downloading ? (progressLabel ? `${t.fetching} ${progressLabel}` : t.fetching) : t.download}
            </Button>
          </>
        ) : <span className="jv-sdk-meta">{t.noFile}</span>}
        {segOptions.length > 0 && (
          <button type="button" className="jv-sdk-details-link" aria-haspopup="dialog"
            onClick={() => { details.current?.showModal(); setDetailsOpen(true); }}>
            {t.details}<ArrowUpRight size={14} aria-hidden />
          </button>
        )}
      </div>

      {segOptions.length > 0 && (
        <dialog ref={details} className="jv-sdk-dialog" aria-label={info.title} data-glass-skip=""
          onClose={() => setDetailsOpen(false)}
          onClick={(event) => { if (event.target === event.currentTarget) details.current?.close(); }}>
          <div className="jv-sdk-dialog-inner">
            <div className="jv-sdk-dialog-head">
              <h2>{info.title}</h2>
              <Button type="button" aria-label={t.close} icon={<X size={17} aria-hidden />}
                onClick={() => details.current?.close()} />
            </div>
            {detailsOpen && (
              <div className="jv-sdk-dialog-body">
                {segOptions.length > 1 && (
                  <SegmentedControl onValueChange={(v) => setSeg(v as string)} items={segOptions} value={seg} />
                )}
                {seg === 'changelog' && (
                  <div className="jv-sdk-detail-panel">
                    {(info.changelog || []).map((c, i) => (
                      <div className="jv-sdk-log" key={i}>
                        <div className="jv-sdk-log-head">
                          <strong>v{c.version}</strong>{c.updateTime && <span>{c.updateTime}</span>}
                        </div>
                        {c.content && <p>{c.content}</p>}
                      </div>
                    ))}
                  </div>
                )}
                {seg === 'readme' && sdk.readme && (
                  <div className="jv-sdk-detail-panel">
                    <Suspense><Markdown fontSize={14}>{sdk.readme}</Markdown></Suspense>
                  </div>
                )}
              </div>
            )}
          </div>
        </dialog>
      )}
    </article>
  );
});

export default memo(function SdkDownload() {
  const t = useT().sdkDownload;
  const [sdks, setSdks] = useState<Sdk[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    const fetchJson = async (url: string) => {
      const res = await fetchWithTimeout(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    };
    const fetchText = async (url: string) => {
      const res = await fetchWithTimeout(url);
      if (!res.ok) return null;
      return res.text();
    };
    const dirNames = (items: any): string[] =>
      Array.isArray(items)
        ? items.filter((d: any) => d.type === 'dir').map((d: any) => String(d.name))
        : [];
    const fileList = (items: any): SdkFile[] =>
      Array.isArray(items)
        ? items
            .filter((f: any) => f.type === 'file')
            .map((f: any) => ({ name: String(f.name), type: String(f.type) }))
        : [];

    type Adapter = {
      source: SdkSource;
      listDirs: () => Promise<string[]>;
      readInfo: (dir: string) => Promise<SdkInfo | null>;
      readReadme: (dir: string) => Promise<string | null>;
      listFiles: (dir: string) => Promise<SdkFile[]>;
    };

    /** 各源目录/文件结构同构，只有端点不同；统一走同一条收集流程，避免字段漂移。 */
    const collect = async ({
      source,
      listDirs,
      readInfo,
      readReadme,
      listFiles,
    }: Adapter): Promise<Sdk[]> => {
      const dirs = await listDirs();
      return Promise.all(
        dirs.map(async (dirName): Promise<Sdk> => {
          const [infoRes, readmeRes, filesRes] = await Promise.allSettled([
            readInfo(dirName),
            readReadme(dirName),
            listFiles(dirName),
          ]);
          return {
            dirName,
            source,
            info: infoRes.status === 'fulfilled' ? infoRes.value : null,
            readme: readmeRes.status === 'fulfilled' ? readmeRes.value : null,
            allFiles: filesRes.status === 'fulfilled' ? filesRes.value : [],
          };
        }),
      );
    };

    const fromAtomgit = () =>
      collect({
        source: 'atomgit',
        listDirs: async () => dirNames(await fetchJson(`${ATOMGIT_CONTENTS}/SDK?ref=${ATOMGIT_REF}`)),
        readInfo: (d) => fetchJson(`${ATOMGIT_RAW}/SDK/${encodePath(d)}/Info.json?ref=${ATOMGIT_REF}`),
        readReadme: (d) => fetchText(`${ATOMGIT_RAW}/SDK/${encodePath(d)}/README.md?ref=${ATOMGIT_REF}`),
        listFiles: async (d) =>
          fileList(await fetchJson(`${ATOMGIT_CONTENTS}/SDK/${encodePath(d)}/SDK?ref=${ATOMGIT_REF}`)),
      });

    const fromGithub = () =>
      collect({
        source: 'github',
        listDirs: async () => dirNames(await fetchJson(GITHUB_API)),
        readInfo: (d) => fetchJson(`${GITHUB_RAW}/SDK/${encodePath(d)}/Info.json`),
        readReadme: (d) => fetchText(`${GITHUB_RAW}/SDK/${encodePath(d)}/README.md`),
        listFiles: async (d) => fileList(await fetchJson(`${GITHUB_API}/${encodePath(d)}/SDK`)),
      });

    (async () => {
      let results: Sdk[] = [];
      for (const load of [fromAtomgit, fromGithub]) {
        try {
          results = await load();
        } catch {
          results = []; // 静默降级到下一个源
        }
        if (results.some((s) => s.info)) break; // 拿到有效数据就不再重试
      }
      if (alive) {
        setSdks(results);
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const activeSdks = sdks.filter((s) => s.info);

  return (
    <section className="jv-sdk-hub" aria-labelledby="jv-sdk-hub-title">
      <header className="jv-sdk-hero">
        <div className="jv-sdk-inner">
          <p className="jv-home-kicker">JADEVIEW / SDK DOWNLOADS</p>
          <h1 id="jv-sdk-hub-title">{t.title}</h1>
          <p className="jv-sdk-intro">{t.subtitle}</p>
        </div>
      </header>

      <div className="jv-sdk-inner jv-sdk-main">
        {loading ? (
          <div className="jv-sdk-card"><Spinner className="jv-lg-spinner" aria-label={t.loading} /></div>
        ) : activeSdks.length > 0 ? (
          <div className="jv-sdk-grid">
            {activeSdks.map((sdk) => <SdkRow key={sdk.dirName} sdk={sdk} />)}
          </div>
        ) : <p className="jv-sdk-empty">{t.empty}</p>}
      </div>
    </section>
  );
});
