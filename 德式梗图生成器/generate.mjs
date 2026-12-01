import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { resolveRules } from './rulebooks.mjs';
import { writeCaptions } from './captions.mjs';

const folder = dirname(fileURLToPath(import.meta.url));
const childEnv = { ...process.env };
delete childEnv.IMGFLIP_API_KEY;
delete childEnv.IMGFLIP_HTTPS_PROXY;

function run(command, args, input, env = childEnv) {
  return new Promise((complete, reject) => {
    const child = spawn(command, args, { cwd: folder, env, windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] });
    let diagnostic = '';
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', chunk => { diagnostic = (diagnostic + chunk).slice(-8000); });
    child.stdin.on('error', error => {
      if (error.code !== 'EPIPE') reject(error);
    });
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(command + ' timed out.'));
    }, 180_000);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('close', code => {
      clearTimeout(timer);
      if (code === 0) complete();
      else reject(new Error(command + ' exited with code ' + code + '\n' + diagnostic.trim().split('\n').slice(-10).join('\n')));
    });
    child.stdin.end(input, 'utf8');
  });
}

function runScript(script, args, input, env = childEnv) {
  if ((script === 'fetch-imgflip.ps1' || script === 'create-imgflip.ps1') && process.env.IMGFLIP_HTTPS_PROXY) {
    env = { ...env, HTTPS_PROXY: process.env.IMGFLIP_HTTPS_PROXY };
  }
  return run('pwsh.exe', ['-NoLogo', '-NoProfile', '-File', join(folder, script), ...args], input, env);
}

async function findPictureTop(template) {
  const { data, info } = await sharp(template).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const left = Math.floor(width * 0.08);
  const right = Math.ceil(width * 0.92);
  let runLength = 0;
  for (let y = 0; y < height * 0.67; y++) {
    let ink = 0;
    for (let x = left; x < right; x++) {
      const pixel = (y * width + x) * channels;
      if (Math.min(data[pixel], data[pixel + 1], data[pixel + 2]) < 218) ink++;
    }
    // A header line may have dark text, but the photo usually fills several consecutive rows.
    runLength = ink / (right - left) > 0.66 ? runLength + 1 : 0;
    if (runLength === 8) {
      const top = y - runLength + 1;
      if (top > height * 0.04 && top < height * 0.55) return top;
      break;
    }
  }
  throw new Error('未找到白底标题和图片的分界。可用 --crop-top 指定原图中图片开始的像素行。');
}

async function askModel(temporary, name, outputSchema, prompt, images = []) {
  const schemaPath = join(temporary, name + '-schema.json');
  const responsePath = join(temporary, name + '-result.json');
  await writeFile(schemaPath, JSON.stringify(outputSchema));
  await run('codex.exe', ['exec', '--ephemeral', '--sandbox', 'read-only', '--color', 'never',
    '--output-schema', schemaPath, '--output-last-message', responsePath,
    ...images.flatMap(image => ['--image', image]), '-'], prompt);
  return JSON.parse(await readFile(responsePath, 'utf8'));
}

async function cropPicture(template, cropTop, output) {
  const { width, height } = await sharp(template).metadata();
  const pictureTop = cropTop === undefined ? await findPictureTop(template) : Number(cropTop);
  if (!Number.isInteger(pictureTop) || pictureTop < 0 || pictureTop >= height) throw new Error('--crop-top 必须是原图内的一行像素。');
  await sharp(template).extract({ left: 0, top: pictureTop, width, height: height - pictureTop })
    .resize(752, 1000, { fit: 'inside' }).png().toFile(output);
  return pictureTop;
}

async function renderLocalMeme(temporary, template, cropTop, output, report) {
  const picture = join(temporary, 'picture.png');
  const pictureTop = await cropPicture(template, cropTop, picture);
  await mkdir(dirname(output), { recursive: true });
  await runScript('render-caption.ps1', ['-Picture', picture, '-Output', output], report.caption);
  const reportPath = output.slice(0, -4) + '.json';
  await writeFile(reportPath, JSON.stringify({ ...report, cropTop: pictureTop }, null, 2) + '\n');
  console.log('图片 ' + output + '\n记录 ' + reportPath);
}

async function selectImgflipTemplate(temporary, caption, lines) {
  const catalogPath = join(temporary, 'catalog.json');
  await runScript('fetch-imgflip.ps1', ['-Output', catalogPath]);
  const catalog = JSON.parse(await readFile(catalogPath, 'utf8'));
  const entries = (catalog.data?.memes ?? []).filter(entry =>
    /^\d+$/.test(entry.id) && typeof entry.name === 'string' &&
    entry.box_count >= lines.length && /^https:\/\/i\.imgflip\.com\/[a-zA-Z0-9]+\.(?:jpg|jpeg|png|webp)$/.test(entry.url));
  if (!catalog.success || entries.length === 0) throw new Error('Imgflip 没有返回可用的静态模板。');
  const selection = await askModel(temporary, 'select', {
    type: 'object', additionalProperties: false, required: ['templateId'],
    properties: { templateId: { type: 'string', enum: entries.map(entry => entry.id) } },
  }, [
    '给已写好的中文桌游笑话选一个 Imgflip 热门模板。只选 ID，不调用工具。',
    '每行台词按顺序填入一个默认文字框。按说话人、笑点和分镜选模板。两句对话优先两个框，两句分别对应两个角色；独白优先反应图。避免留下需要台词才能看懂的空白格。',
    '笑话：\n' + caption,
    '模板（ID、名称、默认文字框数）：\n' + entries.map(entry => [entry.id, entry.name, entry.box_count].join(' | ')).join('\n'),
  ].join('\n\n'));
  const template = entries.find(entry => entry.id === selection.templateId);
  if (!template) throw new Error('模型返回的模板不在 Imgflip 目录中。');
  return template;
}

async function generateImgflipMeme(temporary, report, lines, output, automeme) {
  const apiKey = process.env.IMGFLIP_API_KEY?.trim();
  const localCaption = !apiKey;
  const template = automeme ? null : await selectImgflipTemplate(temporary, report.caption, lines);
  const templateSource = template && {
    provider: 'Imgflip', id: template.id, name: template.name, imageUrl: template.url,
    pageUrl: 'https://imgflip.com/memetemplate/' + template.id,
  };
  if (localCaption) {
    const original = join(temporary, 'imgflip-template');
    const layoutPath = join(temporary, 'imgflip-layout.json');
    // Both calls write inside the request's temp directory. Complete them before cleanup even on failure.
    const downloads = await Promise.allSettled([
      runScript('fetch-imgflip.ps1', ['-ImageUrl', template.url, '-TemplateId', template.id, '-Output', original]),
      runScript('fetch-imgflip.ps1', ['-Layout', '-TemplateId', template.id, '-Output', layoutPath]),
    ]);
    for (const item of downloads) if (item.status === 'rejected') throw item.reason;
    const layout = JSON.parse(await readFile(layoutPath, 'utf8'));
    // An empty default_settings string in a verified editor entry selects the classic top/bottom layout.
    if (layout.boxes.length === 0) {
      const { width, height } = layout;
      layout.boxes = ['top', 'bottom'].map(alignment => ({
        x: width * 0.015, y: height * (alignment === 'top' ? 0.015 : 0.735),
        w: width * 0.97, h: height * 0.25, text_align: 'center', vertical_align: alignment,
        font_color: '#ffffff', outline_color: '#000000',
      }));
    }
    if (layout.boxes.length < lines.length) throw new Error('Imgflip 模板的可用文字框少于配文行数。');
    layout.boxes = lines.map((text, index) => ({ ...layout.boxes[index], text }));
    const picture = join(temporary, 'imgflip-template.png');
    await sharp(original).png().toFile(picture);
    await mkdir(dirname(output), { recursive: true });
    await runScript('render-imgflip-boxes.ps1', ['-Picture', picture, '-Output', output], JSON.stringify(layout));
    const reportPath = output.slice(0, -4) + '.json';
    await writeFile(reportPath, JSON.stringify({ ...report, templateSource, imgflip: { method: 'get_memes' }, renderer: 'local', layout }, null, 2) + '\n');
    console.log('图片 ' + output + '\n记录 ' + reportPath);
    return;
  }

  const method = automeme ? 'automeme' : 'caption_image';
  const body = automeme ? { text: report.caption } : { template_id: template.id, lines };
  const requestPath = join(temporary, 'request.json');
  const responsePath = join(temporary, 'response.json');
  await writeFile(requestPath, JSON.stringify(body));
  await mkdir(dirname(output), { recursive: true });
  await runScript('create-imgflip.ps1', ['-Method', method, '-Request', requestPath, '-Response', responsePath],
    undefined, { ...process.env, IMGFLIP_API_KEY: apiKey });
  const { data } = JSON.parse(await readFile(responsePath, 'utf8'));
  const templateId = String(template?.id ?? data.template_id);
  const url = data.url;
  const pageUrl = data.page_url;
  const imageFile = join(temporary, 'remote-image');
  // Surface the existing creation URL if saving fails, so recovery needn't submit another creation.
  try {
    await runScript('fetch-imgflip.ps1', ['-ImageUrl', url, '-Output', imageFile]);
    const png = await sharp(imageFile).png().toBuffer();
    const imageReport = {
      ...report,
      templateSource: templateSource ?? {
        provider: 'Imgflip', id: templateId,
        pageUrl: 'https://imgflip.com/memetemplate/' + templateId,
      },
      renderer: 'Imgflip',
      imgflip: { method, url, pageUrl },
    };
    await writeFile(output, png);
    await writeFile(output.slice(0, -4) + '.json', JSON.stringify(imageReport, null, 2) + '\n');
  } catch (error) {
    throw new Error('Imgflip 已完成制图，但本地保存失败。可从成品地址取回：' + url + '\n' + error.message);
  }
  console.log('图片 ' + output + '\n记录 ' + output.slice(0, -4) + '.json\nImgflip ' + pageUrl);
}

async function main() {
  const { values } = parseArgs({ options: {
    template: { type: 'string' },
    'auto-template': { type: 'boolean' },
    automeme: { type: 'boolean' },
    prompt: { type: 'string' },
    game: { type: 'string' },
    edition: { type: 'string' },
    'draft-only': { type: 'boolean' },
    rules: { type: 'string' },
    output: { type: 'string' },
    'crop-top': { type: 'string' },
  } });
  if (!values.prompt?.trim() || [values.template, values['auto-template'], values.automeme].filter(Boolean).length > 1) {
    throw new Error('用法：node generate.mjs --prompt <情境提示> [--automeme | --template <本地图> | --auto-template] [--game <游戏>] [--edition <版本>] [--rules <规则 Markdown>] [--draft-only] [--output <文件>]');
  }
  if (!values.template && values['crop-top'] !== undefined) throw new Error('--crop-top 仅适用于 --template 的本地原图。');
  const localTemplate = values.template ? resolve(values.template) : undefined;
  let outputName = 'Imgflip-' + Date.now() + '.png';
  if (localTemplate) outputName = '工具链-' + basename(localTemplate, extname(localTemplate)) + '.png';
  if (values['auto-template']) outputName = '工具链-网络模板.png';
  const draftOnly = values['draft-only'];
  if (draftOnly) outputName = '文案-' + Date.now() + '.json';
  const output = values.output ? resolve(values.output) : join(folder, '本地样图', outputName);
  const suffix = draftOnly ? '.json' : '.png';
  if (extname(output).toLowerCase() !== suffix) throw new Error('输出路径须以 ' + suffix + ' 结尾。');
  if (output.toLowerCase() === localTemplate?.toLowerCase()) throw new Error('输出路径须与原模板不同。');
  if (!localTemplate && !values['auto-template'] && !draftOnly && !process.env.IMGFLIP_API_KEY?.trim()) {
    throw new Error('Imgflip 在线制图需要 IMGFLIP_API_KEY，可用 --auto-template 在线选图并在本地排字，或用 --draft-only 先看文案。');
  }
  const temporary = await mkdtemp(join(tmpdir(), 'boardgame-meme-'));
  try {
    const book = await resolveRules({
      prompt: values.prompt, game: values.game, edition: values.edition, rulesPath: values.rules,
      ask: (schema, prompt) => askModel(temporary, 'rulebook', schema, prompt),
    });
    let preview;
    if (localTemplate) {
      preview = join(temporary, 'template.png');
      await sharp(localTemplate).resize(1200, 1200, { fit: 'inside', withoutEnlargement: true }).png().toFile(preview);
    }
    const draft = await writeCaptions(book, values.prompt,
      (schema, prompt, images) => askModel(temporary, 'captions', schema, prompt, images), preview);
    const { lines, scenario } = draft.candidates[draft.selected - 1];
    const report = {
      prompt: values.prompt, game: book.game, edition: book.edition, rules: book.rulesPath ? basename(book.rulesPath) : null,
      ...draft, caption: lines.join('\n'), scenario,
    };
    if (draftOnly) {
      await mkdir(dirname(output), { recursive: true });
      await writeFile(output, JSON.stringify(report, null, 2) + '\n');
      draft.candidates.forEach((candidate, index) => {
        const label = index + 1 === draft.selected ? '（推荐）' : '';
        console.log((index + 1) + label + ' ' + candidate.lines.join('\n  '));
      });
      console.log('文案记录 ' + output);
    } else if (localTemplate) {
      await renderLocalMeme(temporary, localTemplate, values['crop-top'], output, { ...report, template: basename(localTemplate) });
    } else {
      await generateImgflipMeme(temporary, report, lines, output, values.automeme);
    }
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
