import { createMarkdownProcessor, parseFrontmatter } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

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
const processor = createMarkdownProcessor({
  remarkPlugins: [remarkMath], rehypePlugins: [[rehypeKatex, {strict: 'ignore'}]],
  syntaxHighlight: false, smartypants: false,
});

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
    return {title, body, id, figure};
  });
  return {
    slug, number, title: String(frontmatter.title), description: String(frontmatter.description),
    intro: content.slice(0, headings[0]?.index), methods, href: notebookPath + slug + '/',
  };
});

export async function mathMarkdown(source: string) {
  const {code} = await (await processor).render(source);
  if (code.includes('katex-error')) throw new Error('公式排版失败：' + source.slice(0, 120));
  return code;
}
