import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { projectRoot, readJson } from '../src/config.mjs';
import { renderHtml, renderArchive } from '../src/render.mjs';
import { renderTranslation } from '../src/translation.mjs';
import { demoEdition } from '../content/demo.mjs';
import { details } from '../src/detail.mjs';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STYLE = `:root{color-scheme:light dark}*{box-sizing:border-box}body{margin:0;padding:3rem 1.25rem;font:1rem/1.75 system-ui,sans-serif;background:light-dark(#f4f5f3,#12161b);color:light-dark(#1a1c20,#e8e5de)}main{max-width:760px;margin:auto;border-top:4px double;padding-top:1rem}h1{font:700 2.4rem/1.2 Georgia,serif}h2{font-size:1.2rem;margin-top:2rem}a{color:light-dark(#1d55a6,#93b8ee);text-underline-offset:.2em}.notice{padding:1rem;border:1px solid;border-radius:6px}nav{display:flex;gap:1rem;flex-wrap:wrap}nav a{border:1px solid;padding:.65rem 1rem;border-radius:5px;text-decoration:none}footer{margin-top:3rem;font-size:.9rem}p,li{overflow-wrap:anywhere}pre{padding:1rem;border:1px solid;border-radius:4px;overflow:auto;font-size:.85rem}pre code{white-space:pre-wrap;overflow-wrap:anywhere}.introduction{white-space:pre-wrap}`;
const document = (title, lang, body, { demo = false } = {}) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="World Brief usage guide and fictional reader examples">${demo ? `<meta http-equiv="Content-Security-Policy" content="script-src 'self'; connect-src 'none'; frame-src 'self'; object-src 'none'; form-action 'none'; base-uri 'none'">` : ''}<title>${escape(title)}</title><style>${STYLE}${demo ? demoStyle : ''}</style></head><body>${demo ? '' : renderTranslation(lang === 'zh-CN' ? 'zh' : 'en', { publicPage: true })}<main>${body}<footer><a href="https://github.com/rxxldq/world-brief">Source code &amp; setup / <span lang="zh-CN">源码与使用说明</span></a> · <span translate="no">MIT</span></footer></main></body></html>`;

const demoStyle = `body{padding:.85rem 1rem;line-height:1.55}main{max-width:1040px;padding-top:.6rem}h1{font:750 clamp(1.55rem,4.5vw,2.1rem)/1.2 system-ui,"PingFang SC","Microsoft YaHei UI",sans-serif;margin:.1rem 0 .42rem}.controls{display:grid;grid-template-columns:repeat(3,minmax(0,160px));gap:10px;align-items:end;margin:12px 0}.controls label{display:grid;min-width:0;gap:3px;font-size:.82rem;font-weight:650}.controls select{width:100%;min-width:0;color:inherit;background:light-dark(#fffdfb,#1f242c);border:1px solid light-dark(#909ba6,#707e8d);padding:.35rem .48rem;border-radius:5px;font:inherit;min-height:38px}.notice,.demo-frame{border:1px solid light-dark(#d3d8dc,#3d4855)}.notice{padding:.5rem .7rem;border-inline-start:3px solid light-dark(#1f4e80,#8fb8e8);background:light-dark(#edf2f7,#1c2838);font-size:.92rem}.notice p{margin:0}.demo-controls{display:flex;align-items:end;gap:16px;flex-wrap:wrap;margin:8px 0}.demo-controls .controls,.demo-controls .demo-links{margin:0}.controls{flex:1 1 350px}.introduction{font-size:.95rem}#detail-hint{font-size:.8rem;color:light-dark(#59616b,#a0a8b2);margin:0 0 8px}.demo-links{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 0 12px;font-size:.9rem}#local-setup{padding:.38rem .7rem;border-radius:5px;background:light-dark(#1f4e80,#8fb8e8);color:light-dark(#fff,#12161b);font-weight:650;text-decoration:none}.demo-frame{display:block;background:light-dark(#f4f5f3,#12161b);width:100%;height:clamp(560px,72vh,850px);border-radius:7px}.demo-status{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}code{overflow-wrap:anywhere}#demo-settings{margin:20px 0}@media(max-width:540px){body{padding:.65rem .7rem}.controls{gap:6px}.controls select{padding-inline:3px}}`;

function localSetup(locale) {
  if (locale === 'zh') return `<section id="local-ai"><h2>用自己的 AI 生成</h2>
<ol><li>安装 <a href="https://nodejs.org/en/download">Node.js 22 或以上版本</a>。</li><li><a href="https://github.com/rxxldq/world-brief/archive/refs/heads/main.zip">下载并解压源码</a>，在项目文件夹打开终端。</li><li><a href="https://docs.ollama.com/quickstart">安装 Ollama 并下载模型</a>，准备自己的公开材料 JSON。</li></ol>
<p>实际生成需要在本机启用一个提供方。Ollama 在本机运行，不需要订阅；下载模型后用以下命令配置并检测，检测不会开始生成。公开演示不探测这台电脑，也没有账号登录或密钥输入框。</p>
<pre><code>node bin/world-brief.mjs init --config ollama.json --locale zh --ollama-model MODEL
node bin/world-brief.mjs check-ai --config ollama.json
<span id="setup-run">node bin/world-brief.mjs run --config ollama.json --sources public-sources.json --kind daily --detail standard</span>
node bin/world-brief.mjs serve --config ollama.json</code></pre>
<p>把 MODEL 换成 Ollama 中已经下载的模型名，把 public-sources.json 换成你亲自核对的公开材料。最多 24 条，完整请求上限为 11,500 字节。超出时请减少条数或缩短摘录。<a href="sample-sources.json">查看虚构材料的 JSON 格式</a>。只想观察少量要点可用 concise，需要更多背景和来源对照可用 detailed。</p>
<p>需要模型自己检索新闻时，使用已安装的、能搜索的命令提供方。它应使用你自己的账号，能否使用由客户端和套餐决定。<a href="https://github.com/rxxldq/world-brief/blob/main/docs/configuration.md">命令接口说明</a> · <a href="https://docs.ollama.com/quickstart">Ollama 官方安装</a></p></section>`;
  return `<section id="local-ai"><h2>Generate with your own AI</h2>
<ol><li>Install <a href="https://nodejs.org/en/download">Node.js 22 or later</a>.</li><li><a href="https://github.com/rxxldq/world-brief/archive/refs/heads/main.zip">Download and extract the source</a>, then open a terminal in the project folder.</li><li><a href="https://docs.ollama.com/quickstart">Install Ollama and download a model</a>. Prepare your own public-source JSON file.</li></ol>
<p>Generation requires a provider on your computer. A downloaded Ollama model runs on your device without a subscription. Check the connection before generating. The public demo never checks your computer or collects credentials.</p>
<pre><code>node bin/world-brief.mjs init --config ollama.json --locale en --ollama-model MODEL
node bin/world-brief.mjs check-ai --config ollama.json
<span id="setup-run">node bin/world-brief.mjs run --config ollama.json --sources public-sources.json --kind daily --detail standard</span>
node bin/world-brief.mjs serve --config ollama.json</code></pre>
<p>Replace MODEL with a model you already downloaded and public-sources.json with public evidence you reviewed. Use up to 24 records, with a total request limit of 11,500 bytes. For longer material, use fewer records or shorter excerpts. <a href="sample-sources.json">See the fictional evidence format</a>. Choose concise for a quick scan or detailed for more supported background.</p>
<p>For live research, use a locally installed command provider that can search, authenticated with your own account. Access depends on that client and plan. <a href="https://github.com/rxxldq/world-brief/blob/main/docs/configuration.md">Command provider documentation</a> · <a href="https://docs.ollama.com/quickstart">Official Ollama setup</a></p></section>`;
}

function writePublicPages(root, readers) {
  const intro = readJson(path.join(projectRoot, 'content', 'introduction.json'));
  const usage = readJson(path.join(projectRoot, 'content', 'usage.json'));
  for (const locale of ['en', 'zh']) {
    const u = usage[locale];
    const body = `<a href="index.html">${escape(u.back)}</a><h1>${escape(u.title)}</h1><p class="notice">${escape(u.notice)}</p>${localSetup(locale)}${u.sections.map(s => `<section><h2>${escape(s.title)}</h2><p>${escape(s.text)}</p>${s.commands ? `<pre><code>${escape(s.commands.join('\n'))}</code></pre>` : ''}</section>`).join('')}<p><a href="${locale}/index.html">${escape(u.reader)}</a></p><script defer src="demo.js"></script>`;
    fs.writeFileSync(path.join(root, `usage.${locale}.html`), document(u.title, locale === 'zh' ? 'zh-CN' : 'en', body));
  }
  const introHtml = ['en', 'zh'].filter(locale => typeof intro[locale] === 'string' && intro[locale].trim()).map(locale => `<section class="introduction" lang="${locale === 'zh' ? 'zh-CN' : 'en'}">${escape(intro[locale])}</section>`).join('');
  const initial = readers.en.standard.daily;
  const body = `<h1 translate="no">World Brief <span lang="zh-CN">世界简报</span></h1>
<div class="notice"><p id="notice-en"><strong>Fictional sample.</strong> Generation needs your own AI.</p><p id="notice-zh" lang="zh-CN" hidden><strong>虚构样本。</strong>生成简报需在本机接入 AI。</p></div>
<div class="demo-controls"><div class="controls">
  <label><span id="label-kind">Edition</span><select id="demo-kind"><option value="daily">Daily / 日报</option><option value="weekly">Weekly views / 周评</option></select></label>
  <label><span id="label-detail">Detail</span><select id="demo-detail"><option value="concise">Concise / 简明</option><option value="standard" selected>Standard / 标准</option><option value="detailed">Detailed / 详尽</option></select></label>
  <label><span id="label-language">Language</span><select id="demo-language"><option value="en">English</option><option value="zh">简体中文</option></select></label>
</div>
<p id="demo-status" class="demo-status" role="status">Fictional sample</p>
<div class="demo-links"><a id="local-setup" href="usage.en.html#local-ai">Connect your AI locally</a><a id="open-reader" href="${initial}">Open full reader</a></div></div><p id="detail-hint"></p>
<iframe id="demo-reader" class="demo-frame" title="Fictional World Brief reader" src="${initial}" referrerpolicy="no-referrer"></iframe>
${introHtml}<details id="demo-settings"><summary>Generation command / 本机生成命令</summary><p id="demo-command-label"></p><pre><code id="demo-command"></code></pre></details>
<script type="application/json" id="demo-links">${JSON.stringify(readers)}</script><script defer src="demo.js"></script>`;
  fs.writeFileSync(path.join(root, 'index.html'), document('World Brief · Preview / 预览', 'en', body, { demo: true }));
}

// Public demo is built from the four explicitly synthetic fixtures only.
// Never consult user config, provider, personal output root, environment secrets or runtime briefs.
export function buildDemo(output = path.join(projectRoot, '.world-brief', 'site')) {
  const root = path.resolve(output);
  fs.mkdirSync(root, { recursive: true });
  const readers = {};
  for (const locale of ['en', 'zh']) {
    readers[locale] = Object.fromEntries(Object.keys(details).map(detail => [detail, {}]));
    const archive = path.join(root, locale); fs.mkdirSync(archive, { recursive: true });
    for (const kind of ['daily', 'weekly']) {
      const brief = readJson(path.join(projectRoot, 'examples', `${kind}.${locale}.json`));
      const name = `${brief.date}-${kind}`, dir = path.join(archive, name); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'brief.json'), JSON.stringify(brief, null, 2) + '\n');
      fs.writeFileSync(path.join(dir, 'index.html'), renderHtml(brief, { dir, locale, dirname: name, mode: 'static' }));
      for (const detail of Object.keys(details)) {
        const relative = `read/${locale}/${detail}/${name}/`;
        const sample = path.join(root, relative);
        fs.mkdirSync(sample, { recursive: true });
        const example = demoEdition(brief, locale, detail);
        fs.writeFileSync(path.join(sample, 'brief.json'), JSON.stringify(example, null, 2) + '\n');
        fs.writeFileSync(path.join(sample, 'index.html'), renderHtml(example, { dir: sample, locale, dirname: name, mode: 'static', expanded: detail === 'detailed' }));
        readers[locale][detail][kind] = relative + 'index.html';
      }
    }
    renderArchive(archive, locale, { publicPage: true });
    for (const detail of Object.keys(details)) renderArchive(path.join(root, 'read', locale, detail), locale, { publicPage: true });
  }
  writePublicPages(root, readers);
  fs.copyFileSync(path.join(projectRoot, 'assets', 'demo.js'), path.join(root, 'demo.js'));
  fs.copyFileSync(path.join(projectRoot, 'examples', 'sources.fictional.json'), path.join(root, 'sample-sources.json'));
  fs.writeFileSync(path.join(root, '.nojekyll'), '');
  return root;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) console.log('Built synthetic static preview: ' + buildDemo());
