import { readdir, readFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = dirname(fileURLToPath(import.meta.url));
const defaultGame = '璀璨宝石';
const baseEdition = '基础版';
const identitySchema = {
  type: 'object',
  properties: { game: { type: 'string' }, edition: { type: 'string' } },
  required: ['game', 'edition'],
  additionalProperties: false,
};

function clean(value = '') {
  return value.normalize('NFKC').replace(/^[\s《》〈〉「」“”():-]+|[\s《》〈〉「」“”():-]+$/gu, '');
}

function key(value) {
  return clean(value).toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu, '');
}

function editionName(value) {
  const edition = clean(value);
  if (/^(?:本体|基础(?:版)?|base(?: game| edition)?)$/iu.test(edition)) return baseEdition;
  if (/^(?:duel|对决版?|对決版?)$/iu.test(edition)) return '对决版';
  return edition;
}

function aliasKey(edition) {
  return key(edition).replace(/(\d{4})(?:年版?|版|edition)/gu, '$1').replace(/base(?:game|edition)/gu, baseEdition);
}

function titleIdentity(value, fileGame = '') {
  const title = clean(clean(value).replace(/\s*(?:游戏规则|规则(?:摘要|笔记|整理)?|\brules?)$/iu, ''));
  if (/^(?:游戏|桌游|自定义|手写|本地|自用|参考|摘录|示例|custom|house|game)$/iu.test(title)) {
    return { game: '', edition: '' };
  }
  const splendor = /^(?:璀璨宝石|璀璨寶石|splendor\b)(.*)$/iu.exec(title);
  if (splendor) return { game: defaultGame, edition: editionName(splendor[1]) };
  if (fileGame && title.startsWith(fileGame)) {
    return { game: fileGame, edition: editionName(title.slice(fileGame.length)) };
  }
  const version = /^(.+?)[\s:(-]*(基础版|本体|第[一二三四五六七八九十\d]+版|\bbase (?:game|edition))$/iu.exec(title);
  if (version) return { game: clean(version[1]), edition: editionName(version[2]) };
  return { game: title, edition: '' };
}

async function readBook(path) {
  const rules = await readFile(path, 'utf8');
  const stem = basename(path).match(/^(.*)规则\.md$/iu)?.[1]?.trim() ?? '';
  const heading = rules.match(/^\uFEFF?#[ \t]+(.+?)[ \t]*#*[ \t]*\r?$/mu)?.[1];
  const fileIdentity = titleIdentity(stem);
  const headerIdentity = heading && titleIdentity(heading, fileIdentity.game);
  const identity = headerIdentity?.game ? headerIdentity : fileIdentity;
  if (!identity.edition && key(identity.game) === key(fileIdentity.game)) identity.edition = fileIdentity.edition;
  const aliasLine = rules.match(/^版本别名[：:][ \t]*(.+)$/mu)?.[1] ?? '';
  const aliases = aliasLine.split(/[、，,]/u).map(alias => alias.trim()).filter(Boolean);
  return { ...identity, aliases, path, rules };
}

async function localBooks(rulesPath) {
  if (rulesPath) {
    try {
      return [await readBook(resolve(rulesPath))];
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  }
  const entries = await readdir(folder, { withFileTypes: true });
  const names = entries.filter(entry => entry.isFile() && /规则\.md$/iu.test(entry.name));
  return Promise.all(names.map(entry => readBook(join(folder, entry.name))));
}

async function promptIdentity(ask, prompt, game, edition, books) {
  if (!prompt?.trim() || (game && edition)) return { game: '', edition: '' };
  const identity = await ask(identitySchema, [
    '从用户的梗图提示识别所指桌游与版本。只读输入，不调用工具。',
    '识别自然语句中的游戏名、别名、独立衍生作、扩展、版次或房规。即使本地没有资料也要保留用户指定的游戏和版本。',
    'game 填主游戏名，edition 填提到的版本或扩展名。保留版次年份（如“2014 年基础版”）。Splendor Duel 对应“璀璨宝石”“对决版”。区分两人玩基础版和独立的对决版。',
    '没有提到游戏或版本时，对应字段留空。不要根据情境、文件列表或常识补上默认值。命令行指定游戏时只考虑该游戏的版本。',
    '拼写参考（本地资料实际覆盖的游戏和版本）：' + JSON.stringify(books.map(({ game, edition, aliases }) => ({ game, edition, aliases }))),
    '输入：' + JSON.stringify({ game, edition, prompt }),
  ].join('\n'));
  return { game: identity.game.trim(), edition: identity.edition.trim() };
}

export async function resolveRules({ prompt, game = '', edition = '', rulesPath, ask }) {
  const books = await localBooks(rulesPath);
  const explicitBook = rulesPath && books[0];
  const specified = titleIdentity(game);
  const inferred = await promptIdentity(ask, prompt, specified.game, edition || specified.edition, books);
  const target = titleIdentity(specified.game || inferred.game || explicitBook?.game || (rulesPath ? '未指定' : defaultGame));
  const sameFileGame = !explicitBook?.game || key(explicitBook.game) === key(target.game);
  const requestedEdition = editionName(edition || specified.edition || inferred.edition || target.edition
    || (sameFileGame && explicitBook?.edition) || '');

  // A game-only request can use its base book. A requested expansion must match in full.
  const fullTitle = key(target.game + requestedEdition);
  const book = books.find(item => {
    if (!/^\s*[-*]\s+R\d+\b[^\r\n]*\S/mu.test(item.rules)) return false;
    // The user can supply a numbered excerpt with no game title in the heading or filename.
    if (rulesPath && !item.game) return true;
    if (key(item.game) === key(target.game) && item.aliases.some(alias => aliasKey(alias) === aliasKey(requestedEdition))) return true;
    const bookTitle = key(item.game + item.edition);
    return bookTitle === fullTitle || (!requestedEdition && bookTitle === key(target.game + baseEdition));
  });
  return {
    game: target.game,
    edition: requestedEdition || book?.edition || (target.game === defaultGame ? baseEdition : '未指定'),
    rulesPath: book?.path ?? null,
    rules: book?.rules ?? '',
  };
}
