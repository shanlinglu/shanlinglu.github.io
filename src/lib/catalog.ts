import { chapters } from './pi-notebook';
import { readIndex, type CollectionInfo, type Work } from './works';

export type { Work } from './works';
export interface Collection extends CollectionInfo {
  notes: Work[];
}

const markdown = import.meta.glob<string>([
  '../../works/*/index.md', '../../works/*/articles/*/index.md',
], {eager: true, query: '?raw', import: 'default'});
const entries = Object.entries(markdown).map(([path, raw]) => readIndex(path, raw));
const collectionInfo = entries.filter(entry => entry.type === '栏目');
const notebook = collectionInfo.find(collection => collection.slug === 'pi-notebook')!;

const chapterNotes: Work[] = chapters.map(chapter => ({
  id: notebook.slug + '/' + chapter.slug, slug: chapter.slug, href: chapter.href,
  type: '手记', title: chapter.title, summary: chapter.description, author: notebook.author,
  tags: chapter.tags, added: chapter.added, addedTime: chapter.addedTime, chapter: Number(chapter.number),
  coverUrl: notebook.assetBase + 'illustrations/' + chapter.number + '-01.svg',
  assetBase: notebook.assetBase, action: '读手记', target: chapter.href, content: '',
}));

export const works: Work[] = [...entries.filter(entry => entry.type !== '栏目'), ...chapterNotes];
const ids = new Set<string>();
for (const entry of [...works, ...collectionInfo]) {
  if (entry.id === 'pi-notebook/lab' || ids.has(entry.id)) throw new Error('重复的内容地址：' + entry.href);
  ids.add(entry.id);
}

export const collections: Collection[] = collectionInfo.map(info => {
  const notes = works.filter(work => work.type === '手记' && work.tags.includes(info.tag));
  notes.sort((a, b) => {
    if (info.sort === 'chapter' && a.chapter !== b.chapter) {
      return (a.chapter ?? Infinity) - (b.chapter ?? Infinity);
    }
    return (b.date ?? b.added).localeCompare(a.date ?? a.added) || a.title.localeCompare(b.title, 'zh-CN');
  });
  return {...info, notes};
});

export function collectionsFor(work: Work): Collection[] {
  return work.type === '手记' ? collections.filter(collection => work.tags.includes(collection.tag)) : [];
}
