import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import type { Element, Root, RootContent } from 'hast';
import type { VFile } from 'vfile';
import remarkMath from 'remark-math';
import rehypeRaw from 'rehype-raw';
import rehypeKatex from 'rehype-katex';

function element(tagName: string, children: Element['children'], properties: Element['properties'] = {}): Element {
  return {type: 'element', tagName, properties, children};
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
      if (node.tagName === 'img') {
        props.loading = 'lazy';
        props.decoding = 'async';
      }
      for (const key of ['href','src']) {
        const url = props[key];
        if (assetBase && typeof url === 'string' && !/^(?:[a-z][\w+.-]*:|[/#?])/i.test(url)) {
          const resolved = new URL(url, 'https://shanlinglu.github.io' + assetBase);
          props[key] = resolved.pathname + resolved.search + resolved.hash;
        }
      }
      if (node.tagName === 'p' && node.children.length === 1) {
        const img = node.children[0];
        if (img.type === 'element' && img.tagName === 'img') {
          node.tagName = 'figure';
          const caption = img.properties.alt;
          if (typeof caption === 'string' && caption) {
            node.children.push(element('figcaption', [{type:'text', value:caption}]));
          }
        }
      }
      node.children.forEach(prepare);
    }

    const sections: {depth: number; children: RootContent[]}[] = [];
    const children = tree.children;
    tree.children = [];
    sections.push({depth: 0, children: tree.children});
    for (const node of children) {
      prepare(node);
      const heading = node.type === 'element' && /^h[1-6]$/.test(node.tagName) ? node : null;
      if (!heading) {
        sections.at(-1)!.children.push(node);
        continue;
      }
      const depth = Number(heading.tagName[1]);
      while (sections.at(-1)!.depth >= depth) sections.pop();
      if (prefix) {
        heading.properties.id = prefix + '-proof-' + (++headingNumber);
        heading.tagName = 'h' + Math.min(6, depth + 1);
      }
      const body = element('div', [], {className:['fold-body']});
      const details = element('details', [element('summary', [heading]), body], {
        className:['heading-fold'], open: !prefix,
      });
      sections.at(-1)!.children.push(details);
      sections.push({depth, children:body.children});
    }
  };
}

const processor = createMarkdownProcessor({
  remarkPlugins: [remarkMath],
  rehypePlugins: [rehypeRaw, articleStructure, [rehypeKatex, {strict:'ignore', output:'mathml'}]],
  syntaxHighlight: false, smartypants: false,
});

export async function renderArticle(text: string, options: {assetBase?: string; headingPrefix?: string} = {}) {
  const {code} = await (await processor).render(text, {frontmatter:options});
  if (code.includes('katex-error')) throw new Error('公式排版失败：' + text.slice(0, 160));
  return code;
}
