import type { Work } from './catalog';

export function newestFirst(a: Work, b: Work) {
  return b.added.localeCompare(a.added)
    || (b.addedTime ?? '').localeCompare(a.addedTime ?? '')
    || (b.chapter ?? 0) - (a.chapter ?? 0)
    || (b.date ?? '').localeCompare(a.date ?? '')
    || a.title.localeCompare(b.title, 'zh-CN')
    || a.id.localeCompare(b.id, 'en');
}

export function latestNotes(works: readonly Work[], limit: number) {
  return works.filter(work => work.type === '手记').sort(newestFirst).slice(0, limit);
}
