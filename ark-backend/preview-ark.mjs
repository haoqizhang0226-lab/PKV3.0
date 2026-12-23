import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import './dist/ai-scheduling-prompts.js';

const root = fileURLToPath(new URL('./dist', import.meta.url));
const pagesOrigin = process.env.ARK_PAGES_ORIGIN?.trim();
const remote = Boolean(pagesOrigin);
const port = Number(remote ? process.env.PORT || 4173 : process.env.ARK_PREVIEW_PORT || 4173);
const localOrigin = `http://127.0.0.1:${port}`;
const browserOrigin = pagesOrigin || localOrigin;
const inboundToken = process.env.ARK_PREVIEW_ACCESS_TOKEN?.trim();
const apiKey = process.env.ARK_API_KEY?.trim();
const model = process.env.ARK_MODEL?.trim();
if (!apiKey || !model) {
  console.error('请先配置 ARK_API_KEY 和 ARK_MODEL。');
  process.exit(1);
}
if (remote && (!/^https:\/\/[^/\s]+$/.test(pagesOrigin) || !/^[a-zA-Z0-9_-]{32,}$/.test(inboundToken || '') || inboundToken === apiKey)) {
  console.error('请配置 HTTPS 站点来源和独立的 ARK_PREVIEW_ACCESS_TOKEN。');
  process.exit(1);
}

function authorized(request) {
  const received = Buffer.from(request.headers.authorization || '');
  const expected = Buffer.from(`Bearer ${inboundToken}`);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

let requestWindow = 0;
let requestCount = 0;
function requestLimitReached() {
  const currentWindow = Math.floor(Date.now() / 60_000);
  if (currentWindow !== requestWindow) {
    requestWindow = currentWindow;
    requestCount = 0;
  }
  return ++requestCount > 30;
}

const mediaTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.md': 'text/plain; charset=utf-8'
};
const serviceError = '火山方舟调用失败，请检查服务端配置后重试。';

function send(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

async function analyze(request, response) {
  if (request.method !== 'POST' || request.headers.origin !== browserOrigin || !request.headers['content-type']?.startsWith('application/json')) {
    return send(response, 403, { error: '请从已配置的原型站点提交分析。' });
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 64 * 1024) return send(response, 413, { error: '排课要求内容过长。' });
    chunks.push(chunk);
  }
  let input;
  try { input = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { return send(response, 400, { error: '分析请求格式无效。' }); }
  return analyzeConfirmedInput(input || {}, response);
}

async function analyzeConfirmedInput({scene, business, prompt: savedPrompt, supplements = []}, response) {
  const defaults = globalThis.schedulingAiPromptDefaults;
  if (!Object.hasOwn(defaults, scene) || !business) return send(response, 400, { error: '分析场景无效。' });
  const checkOnly = scene === 'conditionCheck';
  if (checkOnly ? typeof business.change_text !== 'string' || !business.change_type :
    !Array.isArray(business.courses) || !business.courses.length || !business.courses.every(course =>
      typeof course?.courses_name === 'string' && Number.isFinite(course.courses_hours) && course.courses_hours > 0)) {
    return send(response, 400, { error: '排课分析入参有缺失。' });
  }
  const submitted = checkOnly ? { change_type: business.change_type, change_text: business.change_text } : {
    courses: business.courses.map(({courses_name, courses_hours}) => ({courses_name, courses_hours})),
    order_text: business.order_text, start: business.start, end: business.end,
    ...(scene === 'change' ? { original_lessons: (business.original_lessons || []).map(({
      courses_name, lesson_date, start_time, end_time
    }) => ({courses_name, lesson_date, start_time, end_time})) } : {})
  };
  if (!Array.isArray(supplements) || !supplements.every((entry, index) =>
    entry?.supplement_order === index + 1 && typeof entry.supplement_text === 'string')) {
    return send(response, 400, { error: '补充要求格式无效。' });
  }
  const template = typeof savedPrompt === 'string' && savedPrompt.trim() ? savedPrompt : defaults[scene];
  if (template.length > 24000) return send(response, 400, { error: '提示词超过长度限制。' });
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  const systemPrompt = template.replaceAll('{{analysis_date}}', today);
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: JSON.stringify(checkOnly ? submitted : [submitted]) },
    ...supplements.map(({supplement_order, supplement_text, previous_confirmation_message}) => ({
      role: 'user', content: JSON.stringify([{supplement_order, supplement_text, previous_confirmation_message}])
    }))
  ];
  try {
    const upstream = await fetch('https://ark.cn-beijing.volces.com/api/v3/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, stream: false, thinking: { type: 'disabled' }, response_format: { type: 'json_object' }, messages }),
      signal: AbortSignal.timeout(45_000)
    });
    if (!upstream.ok) {
      console.error(`火山方舟 HTTP ${upstream.status}`);
      return send(response, 502, { error: serviceError });
    }
    const completion = (await upstream.json()).choices?.[0];
    if (completion?.finish_reason !== 'stop') return send(response, 502, { error: '火山方舟未返回完整分析结果，请重试。' });
    const result = JSON.parse(completion.message.content);
    const audit={input:messages,output:result};
    if (result?.analysis_status === 'NOT_PASS' && typeof result.confirmation_message === 'string' && result.confirmation_message.trim()) {
      return send(response, 200, {questions: [result.confirmation_message],audit});
    }
    if (result?.analysis_status === 'PASS') {
      if (checkOnly && result.confirmation_message === '') return send(response, 200, {questions: [],audit});
      if (!checkOnly && Array.isArray(result.global?.stages) && result.global.stages.length && Array.isArray(result.courses) &&
        result.courses.length === submitted.courses.length && result.courses.every((course, index) =>
          course?.courses_name === submitted.courses[index].courses_name && typeof course.courses_hours === 'number' &&
          course.courses_hours > 0 && course.courses_hours <= submitted.courses[index].courses_hours &&
          course.lesson_hours?.length === 1 && Number.isInteger(course.lesson_hours[0] * 4) && course.lesson_hours[0] > 0 &&
          Array.isArray(course.stages) && course.stages.length)) {
        return send(response, 200, {questions: [], strategy: { global: result.global, courses: result.courses },audit});
      }
    }
    return send(response, 502, { error: '火山方舟返回的分析格式无效，请重试。',audit });
  } catch (error) {
    return send(response, 502, { error: error.name === 'TimeoutError' ? '火山方舟分析超时，请重试。' : serviceError });
  }
}

createServer(async (request, response) => {
  try {
    if (!remote && request.headers.host !== `127.0.0.1:${port}`) return send(response, 403, { error: '请使用本地原型地址。' });
    const { pathname } = new URL(request.url, localOrigin);
    if (remote) {
      if (pathname === '/health' && request.method === 'GET') return send(response, 200, {ready:true});
      if (pathname !== '/api/scheduling-analysis') return send(response, 404, {error:'接口不存在。'});
      if (request.headers.origin !== browserOrigin) return send(response, 403, {error:'原型站点来源未获得授权。'});
      response.setHeader('Access-Control-Allow-Origin', browserOrigin);
      response.setHeader('Vary', 'Origin');
      if (request.method === 'OPTIONS') {
        response.writeHead(204, {'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type'});
        return response.end();
      }
      if (!authorized(request)) return send(response, 401, {error:'连接口令无效。'});
      if (request.method === 'GET') return send(response, 200, {ready:true});
      if (request.method === 'POST' && requestLimitReached()) return send(response, 429, {error:'分析请求过多，请稍后重试。'});
    }
    if (pathname === '/api/scheduling-analysis') return await analyze(request, response);
    if (!['GET', 'HEAD'].includes(request.method)) return send(response, 405, { error: '不支持该请求方式。' });
    const file = resolve(root, '.' + decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
    const contentType = mediaTypes[extname(file)];
    if (!file.startsWith(root + sep) || !contentType) return send(response, 404, { error: '文件不存在。' });
    let content = await readFile(file);
    if (file === resolve(root, 'order-analysis-summary.js')) {
      content = Buffer.concat([Buffer.from('window.liveSchedulingAnalysisEnabled = true;\n'), content]);
    }
    response.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    send(response, error.code === 'ENOENT' ? 404 : 500, { error: error.code === 'ENOENT' ? '文件不存在。' : '本地原型服务处理失败。' });
  }
}).listen(port, remote ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(remote ? `火山方舟分析接口已启动，监听端口 ${port}` : `火山方舟排课原型已启动 ${localOrigin}`);
});
