const encode = s => new TextEncoder().encode(s);
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
const secret = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const digest = async value => hex(await crypto.subtle.digest('SHA-256', encode(value)));
const json = (value, status = 200) => Response.json(value, { status });
function requireThat(ok, message, status = 400) {
  if (!ok) throw json({error:message}, status);
}
async function verifier(password, salt) {
  const key = await crypto.subtle.importKey('raw', encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name:'PBKDF2', salt:encode(salt), iterations:100000, hash:'SHA-256' }, key, 256));
}
function string(value, max, required = false) {
  requireThat(typeof value === 'string' && value.length <= max && (!required || value.trim()), `Проверьте текст поля. Максимум ${max} символов.`);
  return value.trim();
}
async function body(request) {
  requireThat(request.headers.get('content-type')?.split(';')[0] === 'application/json', 'Ожидается JSON', 415);
  const limit = 1450000;
  requireThat(Number(request.headers.get('content-length')) <= limit, 'Файл слишком большой', 413);
  let size = 0, raw = '';
  const decoder = new TextDecoder();
  if (request.body) for await (const chunk of request.body) {
    size += chunk.byteLength;
    requireThat(size <= limit, 'Файл слишком большой', 413);
    raw += decoder.decode(chunk,{stream:true});
  }
  let value;
  try { value = JSON.parse(raw + decoder.decode()); } catch { throw json({error:'Некорректный JSON'}, 400); }
  requireThat(value && typeof value === 'object' && !Array.isArray(value), 'Нужен объект JSON');
  return value;
}
async function authenticate(request, db, path, now) {
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const attempts = await db('INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(ip) DO UPDATE SET total=CASE WHEN until<=? THEN 1 ELSE total+1 END, until=CASE WHEN until<=? THEN excluded.until ELSE until END RETURNING total',ip,now+600,now,now).first();
  requireThat(attempts.total <= 10, 'Слишком много попыток. Повторите через 10 минут.',429);
  const {login,password,invite} = await body(request);
  const user = string(login,64,true);
  requireThat(typeof password === 'string' && password.length >= 12 && password.length <= 256,'Пароль должен содержать от 12 до 256 символов');
  const owner = await db('SELECT * FROM owner WHERE id=1').first();
  if (path === '/setup') {
    requireThat(owner?.invite && typeof invite === 'string' && await digest(invite) === owner.invite,'Ссылка недействительна или уже использована',403);
    const salt = secret();
    const saved = await db('UPDATE owner SET invite=NULL,login=?,salt=?,verifier=? WHERE id=1 AND invite=?',user,salt,await verifier(password,salt),owner.invite).run();
    requireThat(saved.meta.changes,'Панель уже настроена',409);
  } else {
    const hash = await verifier(password,owner?.salt || 'empty');
    requireThat(owner?.verifier && crypto.subtle.timingSafeEqual(encode(owner.verifier),encode(hash)) && owner.login === user,'Проверьте логин и пароль',401);
  }
  await db('DELETE FROM attempts WHERE ip=? OR until<=?',ip,now).run();
  await db('DELETE FROM access WHERE expires<=?',now).run();
  return issue(db,'session',user,now+28800);
}
async function issue(db,kind,label,expires) {
  const token = `xn_${kind}_${secret()}`;
  await db('INSERT INTO access VALUES(?,?,?,?,?)',await digest(token),crypto.randomUUID(),kind,label,expires).run();
  return json({token,expires},201);
}
function project(input, prev = {}) {
  const p = {...prev,...input};
  requireThat(Object.keys(input).every(k=>['slug','title','category','caption','description','en','stack','url','source','year','cover','image','version'].includes(k)), 'Неизвестное поле проекта');
  requireThat(typeof p.slug === 'string' && p.slug.length <= 80 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) && (!prev.slug || p.slug===prev.slug),'Проверьте адрес проекта');
  requireThat(['Веб','Игры','Приложения'].includes(p.category),'Укажите категорию');
  requireThat(/^\d{4}$/.test(String(p.year)), 'Укажите год');
  const result = {slug:p.slug,category:p.category,year:String(p.year),en:{}};
  if (prev.pinOrder) result.pinOrder = prev.pinOrder;
  requireThat(!p.en || (typeof p.en==='object' && !Array.isArray(p.en)),'Проверьте перевод');
  for (const [field,max] of Object.entries({title:96,caption:180,description:4000})) {
    result[field] = string(p[field],max,true);
    const translation = string(input.en?.[field] ?? prev.en?.[field] ?? '',max);
    if (translation) result.en[field] = translation;
  }
  for (const field of ['url','source']) {
    const url = string(p[field] ?? '',2048);
    requireThat(!url || (URL.canParse(url) && new URL(url).protocol==='https:'), 'Укажите полную ссылку с https://');
    result[field] = url;
  }
  const stack = p.stack ?? [];
  requireThat(Array.isArray(stack) && stack.length <= 20,'Допустимо до 20 технологий');
  result.stack = stack.map(s=>string(s,48,true));
  result.cover = p.cover ?? '@neon';
  requireThat(result.cover===prev.cover || ['@neon','@grove'].includes(result.cover),'Выберите обложку или загрузите изображение');
  return result;
}
function imageData(value) {
  requireThat(typeof value==='string' && /^data:image\/(png|jpeg|webp);base64,/.test(value),'Нужен PNG, JPEG или WebP');
  const mime = value.slice(5,value.indexOf(';'));
  let bytes;
  try { bytes = Uint8Array.from(atob(value.split(',')[1]),c=>c.charCodeAt(0)); }
  catch { throw json({error:'Ошибка чтения изображения'},400); }
  const header = hex(bytes.slice(0,12));
  const patterns = {'image/png':/^89504e470d0a1a0a/,'image/jpeg':/^ffd8ff/,'image/webp':/^52494646........57454250/};
  requireThat(bytes.length <= 1048576 && patterns[mime].test(header),'Проверьте формат и размер обложки (до 1 МБ)');
  return [bytes.buffer,mime];
}
const unpack = row => ({...JSON.parse(row.data), version:row.version});
async function route(request,env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  const db = (sql,...args) => args.length ? env.DB.prepare(sql).bind(...args) : env.DB.prepare(sql);
  const now = Math.floor(Date.now()/1000);
  if (method==='OPTIONS') return new Response(null,{status:204});
  if (method==='GET' && path==='/projects') {
    const {results} = await db(`SELECT data,version FROM projects
      ORDER BY json_extract(data,'$.pinOrder') ASC NULLS LAST, id DESC`).all();
    return json(results.map(unpack));
  }
  if (path==='/scores' && method==='GET') {
    const game = url.searchParams.get('game');
    requireThat(['run','stars','clouds'].includes(game), 'Неизвестный режим игры');
    const {results} = await db('SELECT nickname,score,created_at FROM scores WHERE game=? ORDER BY score DESC,created_at ASC,id ASC LIMIT 10',game).all();
    return json({entries:results});
  }
  if (path==='/scores' && method==='POST') {
    const input = await body(request);
    requireThat(Object.keys(input).every(key=>['game','nickname','score'].includes(key)), 'Неизвестное поле');
    const game = input.game;
    requireThat(['run','stars','clouds'].includes(game), 'Неизвестный режим игры');
    requireThat(Number.isSafeInteger(input.score) && input.score >= 0 && input.score <= 10000000, 'Недопустимый результат');
    const nickname = string(input.nickname,20,true).normalize('NFC');
    requireThat(/^[\p{L}\p{N}_ -]{2,20}$/u.test(nickname), 'Ник: от 2 до 20 букв, цифр, пробелов, дефисов или подчёркиваний');
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    const ipHash = await digest(ip);
    const windowStart = Math.floor(now / 900) * 900;
    const attempts = await db(`INSERT INTO score_limits VALUES(?,?,1)
      ON CONFLICT(ip_hash) DO UPDATE SET total=CASE WHEN window_start=excluded.window_start THEN total+1 ELSE 1 END,
      window_start=excluded.window_start RETURNING total`,ipHash,windowStart).first();
    requireThat(attempts.total <= 8, 'Слишком много попыток. Попробуйте позже.',429);
    await db('DELETE FROM score_limits WHERE window_start<?',windowStart-900).run();
    const duplicate = await db('SELECT id FROM scores WHERE game=? AND nickname=? AND score=? ORDER BY created_at ASC,id ASC LIMIT 1',game,nickname,input.score).first();
    if (duplicate) {
      const rank = await db(`SELECT COUNT(*)+1 AS rank FROM scores WHERE game=? AND
        (score>? OR (score=? AND (created_at<(SELECT created_at FROM scores WHERE id=?) OR
        (created_at=(SELECT created_at FROM scores WHERE id=?) AND id<?))))`,game,input.score,input.score,duplicate.id,duplicate.id,duplicate.id).first();
      return json({ok:true,rank:rank.rank,duplicate:true});
    }
    const current = await db('SELECT score FROM scores WHERE game=? ORDER BY score DESC,created_at ASC,id ASC LIMIT 10',game).all();
    const lowest = current.results.at(-1)?.score;
    requireThat(current.results.length < 10 || input.score > lowest, 'Результат пока не попал в десятку лучших.',409);
    const inserted = await db('INSERT INTO scores(game,nickname,score,created_at) VALUES(?,?,?,?) RETURNING id',game,nickname,input.score,now).first();
    await db(`DELETE FROM scores WHERE game=? AND id NOT IN
      (SELECT id FROM scores WHERE game=? ORDER BY score DESC,created_at ASC,id ASC LIMIT 10)`,game,game).run();
    const rank = await db(`SELECT COUNT(*)+1 AS rank FROM scores WHERE game=? AND
      (score>? OR (score=? AND (created_at<? OR (created_at=? AND id<?))))`,game,input.score,input.score,now,now,inserted.id).first();
    return json({ok:true,rank:rank.rank},201);
  }
  const match = path.match(/^\/(projects|covers)\/([a-z0-9-]{1,80})$/);
  const slug = match?.[2];
  if (method==='GET' && match) {
    if (match[1]==='covers') {
      const file = await db('SELECT image,mime FROM projects WHERE slug=?',slug).first();
      requireThat(file?.image,'Нет обложки',404);
      const bytes = Array.isArray(file.image) ? Uint8Array.from(file.image) : file.image;
      return new Response(bytes,{headers:{'Content-Type':file.mime,'Cache-Control':'public, max-age=3600'}});
    }
    const row = await db('SELECT data,version FROM projects WHERE slug=?',slug).first();
    requireThat(row,'Проект не найден',404);
    return json(unpack(row));
  }
  if (method==='POST' && ['/login','/setup'].includes(path)) return authenticate(request,db,path,now);
  const token = request.headers.get('Authorization')?.match(/^Bearer (xn_(session|api)_[0-9a-f]{64})$/)?.[1];
  const auth = token && await db('SELECT kind,id FROM access WHERE hash=? AND expires>?',await digest(token),now).first();
  requireThat(auth,'Войдите в панель заново',401);
  if (auth.kind==='session') {
    if (method==='POST' && path==='/logout') {
      await db('DELETE FROM access WHERE id=?',auth.id).run();
      return json({ok:true});
    }
    if (path==='/keys' && method==='GET') return json((await db("SELECT id,label,expires FROM access WHERE kind='api' AND expires>? ORDER BY expires DESC",now).all()).results);
    if (path==='/keys' && method==='POST') return issue(db,'api',string((await body(request)).label,64,true),now+90*86400);
    if (method==='DELETE' && /^\/keys\/[a-f0-9-]{36}$/.test(path)) {
      await db("DELETE FROM access WHERE id=? AND kind='api'",path.slice(6)).run();
      return json({ok:true});
    }
  } else requireThat(method==='POST' && path==='/projects' || method==='PATCH' && match?.[1]==='projects','У ключа нет прав на это действие',403);
  const create = method==='POST' && path==='/projects';
  requireThat(create || (match?.[1]==='projects' && ['PATCH','DELETE'].includes(method)),'Маршрут не найден',404);
  const conflict = 'Проект уже существует или изменился. Обновите список.';
  const prior = !create && await db('SELECT data,version FROM projects WHERE slug=?',slug).first();
  requireThat(create || prior,'Проект не найден',404);
  if (method==='DELETE') {
    const result = await db('DELETE FROM projects WHERE slug=? AND version=?',slug,request.headers.get('If-Match') || '').run();
    requireThat(result.meta.changes,conflict,409);
    return json({ok:true});
  }
  const input = await body(request);
  requireThat(create || input.version===prior.version,conflict,409);
  if (!create && 'pinned' in input) {
    requireThat(auth.kind==='session','Закреплять проекты можно только в панели',403);
    requireThat(typeof input.pinned==='boolean' && Object.keys(input).length===2,'Проверьте параметры закрепления');
    if (Boolean(unpack(prior).pinOrder)===input.pinned) return json(unpack(prior));
    const update = input.pinned
      ? `json_set(data,'$.pinOrder',(SELECT coalesce(max(json_extract(data,'$.pinOrder')),0)+1 FROM projects))`
      : `json_remove(data,'$.pinOrder')`;
    const row = await db(`UPDATE projects SET data=${update}, version=? WHERE slug=? AND version=? RETURNING data,version`,
      crypto.randomUUID(),slug,prior.version).first();
    requireThat(row,conflict,409);
    return json(unpack(row));
  }
  const prev = create ? {} : unpack(prior);
  const p = project(input,prev);
  const version = crypto.randomUUID();
  const file = input.image !== undefined ? imageData(input.image) : null;
  if (file) p.cover = `${url.origin}/covers/${p.slug}?v=${version}`;
  const data = JSON.stringify(p);
  let stmt;
  if (create) stmt = db('INSERT OR IGNORE INTO projects(slug,version,data,image,mime) VALUES(?,?,?,?,?)',p.slug,version,data,...(file || [null,null]));
  else if (file || p.cover!==prev.cover) stmt = db('UPDATE projects SET version=?,data=?,image=?,mime=? WHERE slug=? AND version=?',version,data,...(file || [null,null]),slug,prior.version);
  else stmt = db('UPDATE projects SET version=?,data=? WHERE slug=? AND version=?',version,data,slug,prior.version);
  requireThat((await stmt.run()).meta.changes,conflict,409);
  return json({...p,version},create?201:200);
}
export default {
  async fetch(request,env) {
    let response;
    try { response = await route(request,env); }
    catch (error) {
      if (error instanceof Response) response = error;
      else { console.error(error.name); response = json({error:'Сервис временно недоступен'},500); }
    }
    const h = response.headers;
    h.set('Access-Control-Allow-Origin',env.SITE || 'https://xnori.eu.cc');
    h.set('Access-Control-Allow-Headers','Content-Type, Authorization, If-Match');
    h.set('Access-Control-Allow-Methods','GET, POST, PATCH, DELETE, OPTIONS');
    h.set('X-Content-Type-Options','nosniff');
    if (!h.has('Cache-Control')) h.set('Cache-Control','no-store');
    return response;
  }
};
