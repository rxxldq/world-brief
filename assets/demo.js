const levels = ['concise', 'standard', 'detailed'];
const kinds = ['daily', 'weekly'];

function command(kind, level) {
  return 'node bin/world-brief.mjs run --config ollama.json --sources public-sources.json --kind ' + kind + ' --detail ' + level;
}

const linksElement = document.getElementById('demo-links');
if (linksElement) {
  const links = JSON.parse(linksElement.textContent);
  const locale = document.getElementById('demo-language');
  const level = document.getElementById('demo-detail');
  const kind = document.getElementById('demo-kind');
  const reader = document.getElementById('demo-reader');
  const copy = {
    en: {
      labels: ['Edition', 'Detail', 'Language'], kinds: ['Daily', 'Weekly views'],
      levels: ['Concise', 'Standard', 'Detailed'],
      hints: ['Key points only', 'Adds why it matters and the main views', 'Adds background and contrasts between viewpoints'],
      guide: 'Connect your AI locally', reader: 'Open full reader', frame: 'Fictional World Brief reader',
      command: 'Use this command with your own public source file and a local Ollama model.',
    },
    zh: {
      labels: ['刊型', '详细程度', '语言'], kinds: ['日报', '周评'],
      levels: ['简明', '标准', '详尽'],
      hints: ['快速看结论', '补充影响和主要观点', '补充背景和各方分歧'],
      guide: '在本机接入 AI', reader: '打开完整阅读器', frame: '世界简报虚构样本阅读器',
      command: '配置本机 Ollama 和自己的公开材料后，可用此命令生成。',
    },
  };

  function update() {
    const text = copy[locale.value];
    const target = links[locale.value][level.value][kind.value];
    document.documentElement.lang = locale.value === 'zh' ? 'zh-CN' : 'en';
    document.getElementById('notice-en').hidden = locale.value !== 'en';
    document.getElementById('notice-zh').hidden = locale.value !== 'zh';
    ['kind', 'detail', 'language'].forEach((name, i) => {
      document.getElementById('label-' + name).textContent = text.labels[i];
    });
    Array.from(kind.options).forEach((option, i) => { option.textContent = text.kinds[i]; });
    Array.from(level.options).forEach((option, i) => { option.textContent = text.levels[i]; });
    const hint = text.hints[levels.indexOf(level.value)];
    document.getElementById('detail-hint').textContent = hint;
    document.getElementById('demo-status').textContent = text.kinds[kinds.indexOf(kind.value)] + ' · ' + hint;
    if (reader.getAttribute('src') !== target) reader.src = target;
    reader.title = text.frame;
    const full = document.getElementById('open-reader');
    full.href = target;
    full.textContent = text.reader;
    const guide = document.getElementById('local-setup');
    guide.href = 'usage.' + locale.value + '.html?kind=' + kind.value + '&detail=' + level.value + '#local-ai';
    guide.textContent = text.guide;
    document.getElementById('demo-command-label').textContent = text.command;
    document.getElementById('demo-command').textContent = command(kind.value, level.value);
  }

  for (const input of [locale, level, kind]) input.addEventListener('change', update);
  locale.value = navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  update();
} else {
  const setup = document.getElementById('setup-run');
  if (setup) {
    const params = new URLSearchParams(location.search);
    const kind = params.get('kind');
    const level = params.get('detail');
    setup.textContent = command(kinds.includes(kind) ? kind : 'daily', levels.includes(level) ? level : 'standard');
  }
}
