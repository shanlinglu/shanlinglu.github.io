import { statSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';

interface CatalogEntry {
  id: string;
  slug: string;
  title: string;
  author: string;
  summary: string;
  href: string;
  coverUrl?: string;
  assetBase: string;
  content: string;
}

export interface Work extends CatalogEntry {
  type: '游戏' | '手记';
  tags: string[];
  added: string;
  addedTime?: string;
  date?: string;
  chapter?: number;
  spoiler?: string;
  source?: string;
  action: string;
  target: string;
}

export interface CollectionInfo extends CatalogEntry {
  type: '栏目';
  tag: string;
  sort: 'chapter' | 'date';
}

export function readAddedTime(value: unknown, file: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value)) {
    throw new Error(file + ' — addedTime 应为带引号的北京时间 HH:mm:ss。');
  }
  return value;
}

/** Both standalone works and nested notes use the same Markdown metadata. */
export function readIndex(path: string, raw: string): Work | CollectionInfo {
  const directory = path.slice(path.indexOf('works/'), -'/index.md'.length);
  const parts = directory.split('/');
  const nested = parts.length === 4 && parts[2] === 'articles';
  const slug = parts.at(-1)!;
  function invalid(message: string): never {
    throw new Error(directory + '/index.md — ' + message);
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) invalid('目录名应为小写字母、数字和短横线。');
  if (!nested && (slug === 'games' || slug === 'notes')) invalid('games 和 notes 是分类页，请选择其他目录名。');

  const {frontmatter: fields, content} = parseFrontmatter(raw);
  function field(key: string, optional = false): string {
    const value = fields[key];
    if (optional && value === undefined) return '';
    if (typeof value !== 'string' || !value.trim()) invalid('请填写有效的 ' + key + ' 字段。');
    return value.trim();
  }
  function dateField(key: string) {
    const value = field(key, true);
    if (!value) return undefined;
    const parsed = new Date(value + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      invalid(key + ' 应填写有效的 YYYY-MM-DD 日期，并用引号包起来。');
    }
    return value;
  }
  const assetBase = '/assets/' + directory + '/';
  function asset(value: string) {
    const segments = value.split('/');
    if (segments.some(part => !part || part.startsWith('.')) || /[\\?#:]/.test(value)) invalid('无效的相对资源路径：' + value);
    if (!statSync(join(process.cwd(), directory, ...segments), {throwIfNoEntry: false})?.isFile()) invalid('找不到文件：' + value);
    return assetBase + segments.map(encodeURIComponent).join('/');
  }
  const id = nested ? parts[1] + '/' + slug : slug;
  const href = '/works/' + id + '/';
  const cover = field('cover', true);
  const base = {
    id, slug, href, assetBase, content, title: field('title'), author: field('author'),
    summary: field('summary'), coverUrl: cover ? asset(cover) : undefined,
  };
  const entry = field('entry', nested) || 'article';
  if (!nested && entry === 'collection') {
    const sort = field('sort', true) || 'date';
    if (sort !== 'chapter' && sort !== 'date') invalid('sort 应为 chapter 或 date。');
    return {...base, type: '栏目', tag: field('tag'), sort};
  }
  const type = field('type', nested) || '手记';
  if (type !== '手记' && type !== '游戏') invalid('作品类型应为手记或游戏。');
  if ((type === '手记' && entry !== 'article') || (nested && type !== '手记')) invalid('手记使用 entry: article。');
  const tags: unknown = fields.tags ?? [];
  if (!Array.isArray(tags) || tags.some(tag => typeof tag !== 'string' || !tag.trim())) invalid('tags 应为标签名称的列表。');
  const date = dateField('date');
  const added = dateField('added') || invalid('请在 added 填写收录日期。');
  const addedTime = readAddedTime(fields.addedTime, directory + '/index.md');
  const chapter: unknown = fields.chapter;
  if (chapter !== undefined && (typeof chapter !== 'number' || !Number.isInteger(chapter) || chapter < 1)) invalid('chapter 应为正整数章号。');
  const source = field('source', true);
  if (source && (!source.startsWith('https://') || !URL.canParse(source))) invalid('source 应为完整的 HTTPS 网址。');
  let target = href;
  if (type === '游戏') {
    if (entry.startsWith('https://') && URL.canParse(entry)) target = entry;
    else if (/\.html?$/i.test(entry)) target = asset(entry);
    else invalid('游戏 entry 应为 HTML 相对路径或完整的 HTTPS 网址。');
  }
  return {
    ...base, type, tags: [...new Set(tags.map(tag => tag.trim()))], date, added, addedTime, chapter: chapter as number | undefined,
    source: source || undefined, spoiler: field('spoiler', true) || undefined, target,
    action: field('action', true) || (type === '游戏' ? '开始玩' : '读手记'),
  };
}
