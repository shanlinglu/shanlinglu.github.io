'use strict';

const form = document.getElementById('studio-form');
const controls = document.getElementById('controls');
const promptInput = document.getElementById('prompt');
const count = document.getElementById('count');
const inputError = document.getElementById('input-error');
const buttonLabel = document.getElementById('button-label');
const statusText = document.getElementById('status');
const preview = document.getElementById('preview');
const previewLabel = document.getElementById('preview-label');
const placeholder = document.getElementById('placeholder');
const output = document.getElementById('output');
const details = document.getElementById('result-details');
const caption = document.getElementById('caption');
const references = document.getElementById('references');
const save = document.getElementById('save');
const viewResult = document.getElementById('view-result');
const maxLength = 500;
const onGitHubPages = location.hostname === 'shanlinglu.github.io';
const examples = {
  reserve: '玩《璀璨宝石》基础版，攒了三轮宝石，终于能买那张牌。上家看了一眼我的筹码，把牌预订了。我要怎么笑着恭喜他？',
  wait: '轮到我之前，每个人都说“我这步很快”。我从热茶等到凉茶，刚摸到棋子，全桌一起提醒我快点。',
};

function validatePrompt(showEmpty = false) {
  const length = Array.from(promptInput.value.trim()).length;
  let message = '';
  if (length > maxLength) message = '请把提示词缩短到 500 字以内。';
  if (showEmpty && !length) message = '先写一句桌边经历，或选一个示例。';
  count.textContent = length + ' / ' + maxLength;
  count.classList.toggle('invalid', length > maxLength);
  promptInput.setAttribute('aria-invalid', String(Boolean(message)));
  inputError.textContent = message;
  inputError.hidden = !message;
  return !message;
}

function settingsChanged() {
  validatePrompt();
  if (statusText.classList.contains('failure')) {
    statusText.classList.remove('failure');
    statusText.textContent = '本地生成通常需要几十秒。';
    buttonLabel.textContent = '生成梗图';
    placeholder.textContent = '生成的梗图会出现在这里';
  }
}

form.addEventListener('input', settingsChanged);
for (const example of form.querySelectorAll('[data-example]')) {
  example.addEventListener('click', () => {
    promptInput.value = examples[example.dataset.example];
    settingsChanged();
    promptInput.focus();
  });
}

async function displayResult(result) {
  if (typeof result?.image !== 'string' || !result.image.startsWith('data:image/png;base64,') ||
      typeof result.caption !== 'string' || !result.caption.trim()) {
    throw new Error('生成服务返回的图片或配文不完整，请重试。');
  }
  const loadedImage = new Image();
  loadedImage.src = result.image;
  try {
    await loadedImage.decode();
  } catch {
    throw new Error('生成的图片无法打开，请重试。');
  }
  output.src = loadedImage.src;
  output.width = loadedImage.naturalWidth;
  output.height = loadedImage.naturalHeight;
  output.alt = '桌游梗图。' + result.caption;
  output.hidden = false;
  placeholder.hidden = true;
  caption.textContent = result.caption;
  const meta = [result.game, result.edition].filter(Boolean);
  if (Array.isArray(result.ruleIds) && result.ruleIds.length) {
    meta.push('引用规则 ' + result.ruleIds.join('、'));
  }
  if (result.templateName) meta.push('配图 ' + result.templateName);
  references.textContent = meta.join(' · ');
  references.hidden = !meta.length;
  save.href = result.image;
  save.download = (result.game || '桌游') + '-梗图.png';
  previewLabel.textContent = '本次生成';
  previewLabel.hidden = false;
  previewLabel.classList.add('ready');
  details.hidden = false;
  viewResult.hidden = false;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (controls.disabled) return;
  if (!validatePrompt(true)) {
    promptInput.focus();
    return;
  }
  const payload = { prompt: promptInput.value.trim() };
  if (onGitHubPages) {
    const localStudio = new URL('http://127.0.0.1:4321/assets/works/boardgame-meme/play.html');
    localStudio.hash = new URLSearchParams(payload).toString();
    location.assign(localStudio.href);
    return;
  }
  controls.disabled = true;
  form.classList.add('loading');
  statusText.classList.remove('failure');
  statusText.textContent = '正在为这局挑图、写配文，请保持页面打开。';
  buttonLabel.textContent = '正在生成';
  preview.setAttribute('aria-busy', 'true');
  viewResult.hidden = true;
  if (details.hidden) {
    placeholder.textContent = '正在制作梗图…';
  } else {
    previewLabel.textContent = '上次生成';
    previewLabel.classList.remove('ready');
  }
  const waitingNotice = window.setTimeout(() => {
    statusText.textContent = '本地服务仍在处理这次请求，请保持页面打开。';
  }, 60000);
  try {
    let response;
    try {
      response = await fetch('/api/boardgame-meme/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      throw new Error('无法连接本地生成服务，请确认服务正在运行后重试。');
    }
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) {
      throw new Error(result?.error || '未收到本地生成服务的有效响应，请确认服务正在运行后重试。');
    }
    await displayResult(result);
    buttonLabel.textContent = '再生成一张';
    statusText.textContent = '生成完成，可预览并保存 PNG。';
  } catch (error) {
    buttonLabel.textContent = '重新生成';
    statusText.textContent = error.message;
    statusText.classList.add('failure');
    placeholder.textContent = '此次未能生成梗图，可重新生成。';
  } finally {
    window.clearTimeout(waitingNotice);
    controls.disabled = false;
    form.classList.remove('loading');
    preview.removeAttribute('aria-busy');
  }
});

if (onGitHubPages) {
  buttonLabel.textContent = '在本机继续';
  statusText.textContent = '请先在本机启动生成服务，再带着这段提示词继续。';
  placeholder.textContent = '成品将在本机生成后显示';
  document.getElementById('startup-guide').hidden = false;
} else if (['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)) {
  const draft = new URLSearchParams(location.hash.slice(1)).get('prompt');
  if (draft !== null) {
    promptInput.value = draft;
    history.replaceState(history.state, '', location.pathname + location.search);
  }
}
validatePrompt();
