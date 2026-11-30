import { parseFrontmatter } from '@astrojs/markdown-remark';
import {readAddedTime} from './works';

interface SeriesFigure {
  axis: string;
  points: [string, string][];
  caption: string;
}

const pages = import.meta.glob<string>('../../works/pi-notebook/chapters/*.md', {
  eager: true, query: '?raw', import: 'default',
});
const datasets = import.meta.glob<Record<string, SeriesFigure>>('../../works/pi-notebook/figures/*.json', {
  eager: true, import: 'default',
});
const figures: Record<string, SeriesFigure> = Object.assign({}, ...Object.values(datasets));
export const notebookPath = '/works/pi-notebook/';
export type ExperimentName = 'polygon' | 'lattice' | 'scatter' | 'needles' | 'collisions' | 'sums' | 'digits' | 'escape';
const labs = new Map<string, ExperimentName>([
  ['阿基米德的内外接周长', 'polygon'],
  ['高斯圆问题的像素计数', 'lattice'],
  ['四分之一圆投点', 'scatter'],
  ['布丰投针', 'needles'],
  ['伽尔佩林的碰撞计数', 'collisions'],
  ['梅钦的反正切分解', 'sums'],
  ['BBP 公式与十六进制指定位', 'digits'],
  ['曼德勃罗集尖点的逃逸计数', 'escape'],
]);

export const chapters = Object.entries(pages).sort(([a], [b]) => a.localeCompare(b)).map(([file, raw]) => {
  const {frontmatter, content} = parseFrontmatter(raw);
  const filename = file.split('/').at(-1)!.replace('.md', '');
  const [number, slug] = filename.split('-');
  const headings = [...content.matchAll(/^## (.+)$/gm)];
  const methods = headings.map((match, i) => {
    const title = match[1].trim();
    const body = content.slice(match.index! + match[0].length, headings[i + 1]?.index).trim();
    const id = title.replace(/\s+/g, '-');
    const figure = figures[title];
    if (!figure || figure.points.length < 2) throw new Error('缺少逼近记录：' + title);
    const lab = labs.get(title);
    const labId = lab === 'digits' ? 'digit-lab' : lab === 'escape' ? 'escape-lab' : lab;
    return {title, body, id, figure, lab, labId};
  });
  return {
    slug, number, title: String(frontmatter.title), description: String(frontmatter.description),
    tags: frontmatter.tags as string[], added: frontmatter.added as string, addedTime: readAddedTime(frontmatter.addedTime, file),
    intro: content.slice(0, headings[0]?.index), methods, href: notebookPath + slug + '/',
  };
});
