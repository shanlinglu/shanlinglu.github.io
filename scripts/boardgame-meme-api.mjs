import { execFile } from 'node:child_process';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const maxBodyBytes = 8192;

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function isLocalRequest(req) {
  const peer = req.socket.remoteAddress?.replace(/^::ffff:/, '');
  if (peer !== '::1' && !/^127\.\d+\.\d+\.\d+$/.test(peer)) return false;
  const host = req.headers.host;
  if (!/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(host)) return false;
  const protocol = req.socket.encrypted ? 'https:' : 'http:';
  const localUrl = URL.parse(protocol + '//' + host);
  return Boolean(localUrl && req.headers.origin === localUrl.origin);
}

async function readInput(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ApiError(415, '请使用 JSON 提交生成请求。');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBodyBytes) {
      req.resume();
      throw new ApiError(413, '请求内容过长，请缩短提示词。');
    }
    chunks.push(chunk);
  }
  let input;
  try {
    input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ApiError(400, '请提交有效的 JSON。');
  }
  const prompt = typeof input?.prompt === 'string' ? input.prompt.trim() : '';
  if (!prompt || [...prompt].length > 500 || prompt.includes('\0')) {
    throw new ApiError(400, '请填写 1 至 500 字的提示词。');
  }
  return prompt;
}

async function generate(root, prompt) {
  const script = join(root, '德式梗图生成器', 'generate.mjs');
  try {
    await access(script);
  } catch {
    throw new ApiError(503, '本地缺少生成脚本，请检查工作区文件。');
  }
  const directory = await mkdtemp(join(tmpdir(), 'shanlinglu-meme-'));
  try {
    const output = join(directory, 'meme.png');
    const args = ['--env-file-if-exists=.env.local', script, '--auto-template', '--output', output, '--prompt=' + prompt];
    try {
      await run(process.execPath, args, { cwd: root, windowsHide: true, timeout: 600_000, maxBuffer: 256 * 1024 });
    } catch (error) {
      const diagnostic = error.stderr ?? '';
      if (/render-imgflip-boxes\.ps1|文字框|布局信息/.test(diagnostic)) {
        throw new ApiError(502, '无法按这张 Imgflip 模板的文字框排版，请重新生成。');
      }
      if (diagnostic.includes('fetch-imgflip.ps1') || diagnostic.includes('Imgflip 没有返回')) {
        throw new ApiError(502, '无法取回 Imgflip 模板或图片，请检查网络后重试。');
      }
      if (diagnostic.includes('IMGFLIP_API_KEY')) {
        throw new ApiError(502, 'Imgflip 制图鉴权失败，请检查服务端的 IMGFLIP_API_KEY。');
      }
      if (diagnostic.includes('create-imgflip.ps1') || diagnostic.includes('Imgflip caption_image')) {
        throw new ApiError(502, 'Imgflip 制图请求失败，请检查服务状态和账户额度后重试。');
      }
      if (error.killed || diagnostic.includes('timed out')) {
        throw new ApiError(504, '本地生成超时，请稍后重试。');
      }
      if (/ENOENT|ERR_MODULE_NOT_FOUND|Could not load the "sharp" module/i.test(diagnostic)) {
        throw new ApiError(503, '请检查本地 Codex CLI、PowerShell 7 和生成器依赖是否安装。');
      }
      throw new ApiError(502, '本地生成失败，请检查 Codex 的模型访问后重试。');
    }
    const [png, json] = await Promise.all([readFile(output), readFile(join(directory, 'meme.json'), 'utf8')]);
    const { caption, game, edition, scenario, candidates, templateSource } = JSON.parse(json);
    return { image: 'data:image/png;base64,' + png.toString('base64'), caption, game, edition, ruleIds: scenario.ruleIds, candidates, templateName: templateSource.name };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export function createMemeHandler(root) {
  let generating = false;
  return async function handleMeme(req, res, next) {
    const path = req.url?.split('?')[0];
    if (path !== '/api/boardgame-meme' && path !== '/api/boardgame-meme/') return next();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        throw new ApiError(405, '请使用 POST 提交生成请求。');
      }
      if (!isLocalRequest(req)) throw new ApiError(403, '请从本机同一地址打开生成器并提交。');
      const input = await readInput(req);
      if (generating) throw new ApiError(429, '正在生成另一张梗图，请稍后重试。');
      generating = true;
      try {
        res.end(JSON.stringify(await generate(root, input)));
      } finally {
        generating = false;
      }
    } catch (error) {
      res.statusCode = error instanceof ApiError ? error.status : 500;
      res.end(JSON.stringify({ error: error instanceof ApiError ? error.message : '无法读取本地生成结果，请重试。' }));
    }
  };
}

export default function boardgameMemeApi() {
  let preview = false;
  return {
    name: 'boardgame-meme-api',
    hooks: {
      'astro:config:setup': ({ command, config, updateConfig }) => {
        preview = command === 'preview';
        if (command !== 'dev') return;
        const handler = createMemeHandler(fileURLToPath(config.root));
        updateConfig({ vite: { plugins: [{
          name: 'boardgame-meme-local-api',
          enforce: 'post',
          configureServer(server) {
            // Astro prepends its trailing-slash check in a post hook. API URLs accept either form.
            return () => { server.middlewares.stack.unshift({ route: '', handle: handler }); };
          },
        }] } });
      },
      'astro:config:done': ({ setAdapter }) => {
        // Astro's static preview discards user Vite plugins. Use its preview entrypoint API.
        if (preview) setAdapter({
          name: 'boardgame-meme-local-preview',
          entrypointResolution: 'auto',
          adapterFeatures: { buildOutput: 'static' },
          supportedAstroFeatures: { staticOutput: 'stable', sharpImageService: 'stable' },
          previewEntrypoint: fileURLToPath(new URL('./boardgame-meme-preview.mjs', import.meta.url)),
        });
      },
    },
  };
}
