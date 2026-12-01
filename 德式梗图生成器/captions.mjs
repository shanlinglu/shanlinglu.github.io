const text = { type: 'string' };
const array = items => ({ type: 'array', items });
const object = properties => ({
  type: 'object', properties, required: Object.keys(properties), additionalProperties: false,
});
const draftSchema = object({
  candidates: array(object({
    form: text,
    lines: array(text),
    scenario: object({ description: text, ruleIds: array(text) }),
  })),
  selected: { type: 'integer', enum: [1, 2, 3] },
});

export async function writeCaptions(book, prompt, ask, image) {
  const entries = new Map(Array.from(book.rules.matchAll(/^[ \t]*[-*][ \t]+(R\d+)\b([^\r\n]+)/gm),
    match => [match[1], match[0]]));
  let applicable = [];
  if (entries.size) {
    const scope = await ask(object({ ruleIds: array({ type: 'string', enum: [...entries.keys()] }) }), [
      '给桌游编辑挑出能直接解释这个局面的最少几条规则。同游戏里其他有趣机制不用选。',
      '如果用户只给游戏、情绪或风格，从本地资料里选一个有决策落差的机制。如果明确要求的机制缺乏资料，返回空数组。不要调用工具。',
      '用户提示：' + prompt, '本地规则：\n' + [...entries.values()].join('\n'),
    ].join('\n\n'));
    if (!Array.isArray(scope.ruleIds) || scope.ruleIds.some(id => !entries.has(id))) throw new Error('规则筛选返回了未知编号。');
    applicable = [...new Set(scope.ruleIds)];
  }
  const ids = new Set(applicable);
  const schema = image
    ? object({ ...draftSchema.properties, analysis: object({ emotion: text, evidence: text }) })
    : draftSchema;
  const brief = [
    '你是坐在桌边的玩家。写三条可以直接发群或配图的中文短文案，给出你会发的那一条的序号 selected（1–3）。不用工具。',
    '先在本地资料里找与提示有关的具体条文，想清楚谁伸手做什么、想赚什么、谁付了什么代价。三条都围绕用户点的这个矛盾。scenario.description 用一句后台笔记记下动作和得失，ruleIds 只填确实支撑它的编号。',
    '资料只有一条合适，就从不同座位、时刻或说话方式写这同一条。找不到支持提示的机制时，三条就写通用桌边情境，如催回合、假装没在看、嘴硬想再来一局。这时 description 留空、ruleIds 填 []，台词里也别暗示某款游戏独有的组件、数值或效果。',
    '每条挑适合它的形式，例如对手一问一答、计划与现实两行对照、一句没忍住的心声。至少换两种形式。三条的包袱或视角要各有发现，别把同一个比喻换三个近义词。用户给了具体牌局，第三条也得接得上同一手，别为了凑数念牌面数字。form 简记实际形式。每条 lines 放一或两行，合计最多 60 字。能用半句话说完就收。',
    '让说话的人露馅。可以从这一手自然想到生活里的措辞，但只借最贴切的一处。让对方的一句答话、手上的小动作或末尾一个词把意思翻过来。少用「当你……」「我挤出一个笑」「这波直接……」等报幕，也别替人解释为什么好笑。别给每句贴情绪标签。',
    '交稿前念一遍，删掉桌边不会说的书面话。选出最短又能让熟悉该游戏的人认出局面的那条。有图时让表情负责情绪，字幕只补画面看不出的那件事。',
    '口吻随提示。只有用户明确点名神人长文、疯狂星期四等体裁时才借它的节奏。图片、提示和本地规则以外的写作素材只提供文风。',
    image ? '观察附件，并在 analysis 里记录图像情绪和视觉依据，选择一条特别适合这张图的文案。' : '',
    '当前游戏与版本：' + [book.game, book.edition].filter(Boolean).join(' '),
    '本地规则：\n' + (applicable.map(id => entries.get(id)).join('\n') || '没有匹配这次提示的本地条文。'),
    applicable.length ? '条文可用，每条候选都要有支持局面的引用。' : '这次只写通用梗。',
    '玩家想看的情境：\n' + prompt,
  ].filter(Boolean).join('\n\n');
  const draft = await ask(schema, brief, image ? [image] : []);
  if (!Array.isArray(draft.candidates) || draft.candidates.length !== 3 || ![1, 2, 3].includes(draft.selected)) {
    throw new Error('文案结果需要三条候选和一个有效的推荐序号。');
  }
  const captions = new Set();
  for (const candidate of draft.candidates) {
    const { form, lines, scenario } = candidate;
    if (!form?.trim() || !Array.isArray(lines) || lines.length < 1 || lines.length > 2 ||
        lines.some(line => typeof line !== 'string' || !line.trim() || /[\r\n]/.test(line))) {
      throw new Error('每条候选需要一种写法和一至两行配文。');
    }
    candidate.lines = lines.map(line => line.trim());
    const caption = candidate.lines.join('').replace(/\s+/g, '');
    if ([...caption].length > 60 || captions.has(caption)) throw new Error('候选文案重复或超过 60 字。');
    captions.add(caption);
    const references = scenario?.ruleIds;
    if (!Array.isArray(references) || (ids.size > 0 && !references.length) || references.some(id => !ids.has(id)) ||
        typeof scenario.description !== 'string' || Boolean(scenario.description.trim()) !== Boolean(references.length)) {
      throw new Error('候选文案的机制描述与本地规则引用不匹配。');
    }
  }
  if (image && (!draft.analysis?.emotion?.trim() || !draft.analysis?.evidence?.trim())) {
    throw new Error('本地模板缺少表情识别结果。');
  }
  return draft;
}
