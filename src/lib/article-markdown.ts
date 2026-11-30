import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Element, Root, RootContent } from 'hast';
import type { VFile } from 'vfile';
import remarkMath from 'remark-math';
import rehypeRaw from 'rehype-raw';
import rehypeKatex from 'rehype-katex';

function element(tagName: string, children: Element['children'], properties: Element['properties'] = {}): Element {
  return {type: 'element', tagName, properties, children};
}

const illustrationSizes = new Map<string, {width: number; height: number}>();

function illustrationSize(url: string) {
  const source = /^\/assets\/works\/([\w-]+)\/illustrations\/([\w.-]+\.svg)(?:[?#].*)?$/.exec(url);
  if (!source) return;
  const [, work, filename] = source;
  const key = work + '/' + filename;
  const cached = illustrationSizes.get(key);
  if (cached) return cached;
  const svg = readFileSync(join(process.cwd(), 'works', work, 'illustrations', filename), 'utf8');
  const viewBox = /<svg\b[^>]*?\bviewBox\s*=\s*["']([^"']+)["']/.exec(svg)?.[1];
  const box = viewBox?.trim().split(/[\s,]+/).map(Number);
  if (!box || box.length !== 4 || !box.every(Number.isFinite) || box[2] <= 0 || box[3] <= 0) return;
  const size = {width: box[2], height: box[3]};
  illustrationSizes.set(key, size);
  return size;
}

function articleStructure() {
  return (tree: Root, file: VFile) => {
    const settings = file.data.astro?.frontmatter ?? {};
    const prefix = settings.headingPrefix as string | undefined;
    const assetBase = settings.assetBase as string | undefined;
    let headingNumber = 0;

    function prepare(node: RootContent) {
      if (node.type !== 'element') return;
      const props = node.properties;
      if (prefix && /^h[1-6]$/.test(node.tagName)) {
        // The enclosing method already supplies h3. Keep published proof anchors.
        const depth = Number(node.tagName[1]);
        node.tagName = 'h' + Math.min(6, depth + 1);
        props.id = prefix + '-proof-' + (++headingNumber);
        props.className = ['proof-heading'];
        const first = node.children[0];
        if (first?.type === 'text') first.value = first.value.replace(/^进一步推导\s*·\s*/, '');
        if (!node.children.some(child => child.type === 'element' && child.tagName === 'a')) {
          node.children = [element('a', node.children, {
            className: ['heading-link'], href: '#' + encodeURIComponent(String(props.id)),
          })];
        }
      }
      for (const key of ['href','src']) {
        const url = props[key];
        if (assetBase && typeof url === 'string' && !/^(?:[a-z][\w+.-]*:|[/#?])/i.test(url)) {
          const resolved = new URL(url, 'https://shanlinglu.github.io' + assetBase);
          props[key] = resolved.pathname + resolved.search + resolved.hash;
        }
      }
      if (node.tagName === 'img') {
        props.loading = 'lazy';
        props.decoding = 'async';
        if (typeof props.src === 'string') {
          const size = illustrationSize(props.src);
          if (size && props.width == null && props.height == null) Object.assign(props, size);
        }
      }
      node.children.forEach(prepare);
      if (node.tagName === 'p' && node.children.length === 1) {
        const img = node.children[0];
        if (img.type === 'element' && img.tagName === 'img') {
          node.tagName = 'figure';
          const caption = img.properties.alt;
          const src = img.properties.src;
          const size = typeof src === 'string' ? illustrationSize(src) : undefined;
          if (size && typeof src === 'string') {
            const name = typeof caption === 'string' && caption ? caption : '原理图';
            const zoom = element('summary', [img], {ariaLabel: '切换原尺寸阅读：' + name});
            const original = element('a', [{type: 'text', value: '单独查看矢量原图'}], {
              href: src, target: '_blank', rel: ['noopener'], ariaLabel: '在新标签页查看矢量原图：' + name,
            });
            node.children = [element('details', [zoom, original], {
              className: ['illustration-zoom'], style: '--illustration-width:' + size.width + 'px',
            })];
          }
          if (typeof caption === 'string' && caption) {
            node.children.push(element('figcaption', [{type:'text', value:caption}]));
          }
        }
      }
    }

    tree.children.forEach(prepare);
    const nodes = tree.children;
    tree.children = [];
    const stack = [{level: 0, children: tree.children}];
    for (const node of nodes) {
      if (node.type === 'element' && /^h[1-6]$/.test(node.tagName)) {
        const level = Number(node.tagName[1]);
        while (stack.at(-1)!.level >= level) stack.pop();
        const content = element('div', [], {className: ['section-content']});
        const section = element('section', [node, content], {className: ['article-section']});
        stack.at(-1)!.children.push(section);
        stack.push({level, children: content.children});
      } else {
        stack.at(-1)!.children.push(node);
      }
    }
  };
}

const processor = createMarkdownProcessor({
  remarkPlugins: [remarkMath],
  rehypePlugins: [rehypeRaw, articleStructure, [rehypeKatex, {strict:'ignore', output:'htmlAndMathml'}]],
  syntaxHighlight: false, smartypants: false,
});

export async function renderArticle(text: string, options: {assetBase?: string; headingPrefix?: string} = {}) {
  const {code} = await (await processor).render(text, {frontmatter:options});
  if (code.includes('katex-error')) throw new Error('公式排版失败：' + text.slice(0, 160));
  return code;
}
