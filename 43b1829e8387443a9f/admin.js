(() => {
  const $ = s => document.querySelector(s);
  const login = $('#login'), editor = $('#editor'), dashboard = $('#dashboard');
  const fields = editor.elements;
  let invite = new URLSearchParams(location.hash.slice(1)).get('setup');
  let token = '', current, image, busy = false;
  if (invite) {
    $('#heading').textContent = 'Первый вход';
    $('#enter').textContent = 'Создать аккаунт';
    login.elements.password.autocomplete = 'new-password';
  }
  $('#enter').disabled = false;
  const message = text => { $('#message').textContent = text; };
  function show(view) {
    for (const panel of [login,dashboard,editor]) panel.hidden = panel !== view;
    $('#out').hidden = view === login;
    $('#secret').value = '';
    $('#created').hidden = true;
    message('');
    window.scrollTo({top:0,behavior:'instant'});
  }
  function request(path, method='GET', data, headers={}) {
    if (token) headers.Authorization = `Bearer ${token}`;
    if (data) headers['Content-Type'] = 'application/json';
    return catalogRequest(path,{method,headers,body:JSON.stringify(data)});
  }
  function action(task) {
    return async event => {
      event.preventDefault();
      if (busy) return;
      busy = true;
      const control = event.submitter || event.currentTarget;
      control.disabled = true;
      const status = document.createElement('p');
      status.setAttribute('role','status');
      status.textContent = 'Подождите…';
      if (control.classList.contains('pin-toggle')) status.className = 'pin-status';
      control.after(status);
      message('');
      try { await task(); }
      catch (error) {
        if (error.status === 401 && token) { token = ''; show(login); }
        message(error instanceof TypeError || error.name==='TimeoutError' ? 'Нет связи с API. Проверьте подключение и повторите.' : error.message);
        $('#message').scrollIntoView({block:'nearest'});
      } finally { status.remove(); control.disabled = false; busy = false; }
    };
  }
  function preview(src) {
    if (src.startsWith('@')) return pixelCover(src);
    const img = new Image();
    img.alt = '';
    img.src = src.startsWith('assets/') ? '../'+src : src;
    return img;
  }
  async function refresh(focusSlug) {
    const projects = await request('/projects');
    $('#total').textContent = projects.length;
    $('#list').replaceChildren();
    let focusPin;
    for (const p of projects) {
      const row = document.createElement('div');
      row.className = 'project-row';
      const button = document.createElement('button');
      button.className = 'entry';
      const label = document.createElement('span');
      const meta = document.createElement('small');
      meta.textContent = `${p.category} · ${p.year}`;
      label.append(p.title,meta);
      button.append(preview(projectCover(p.slug,p.cover)),label);
      button.onclick = () => { if (!busy) edit(p); };
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'pin-toggle';
      pin.title = p.pinOrder ? 'Открепить' : 'Закрепить';
      pin.setAttribute('aria-label',`Закрепить «${p.title}»`);
      pin.setAttribute('aria-pressed',String(!!p.pinOrder));
      pin.onclick = action(async () => {
        try {
          await request('/projects/'+p.slug,'PATCH',{version:p.version,pinned:!p.pinOrder});
        } catch (error) {
          if (error.status===409) await refresh(p.slug);
          throw error;
        }
        await refresh(p.slug);
      });
      if (p.slug===focusSlug) focusPin = pin;
      row.append(button,pin);
      $('#list').append(row);
    }
    if (!projects.length) $('#list').textContent = 'Проектов пока нет.';
    if (!focusSlug) show(dashboard);
    focusPin?.focus();
  }
  login.onsubmit = action(async () => {
    const credentials = Object.fromEntries(new FormData(login));
    const result = await request(invite ? '/setup' : '/login','POST',{...credentials,invite});
    token = result.token;
    history.replaceState(null,'',location.pathname);
    invite = null;
    login.reset();
    $('#heading').textContent = 'Вход в панель';
    $('#enter').textContent = 'Войти';
    login.elements.password.autocomplete = 'current-password';
    $('#keys').open = false;
    await refresh();
  });
  $('#out').onclick = action(async () => {
    try { await request('/logout','POST',{}); }
    finally { token=''; show(login); $('#tokens').replaceChildren(); }
  });
  function edit(p) {
    current = p;
    image = undefined;
    editor.reset();
    $('#editTitle').textContent = p ? 'Редактировать проект' : 'Новый проект';
    $('#save').textContent = p ? 'Сохранить' : 'Опубликовать';
    $('#remove').hidden = !p;
    fields.slug.readOnly = !!p;
    for (const name of ['title','caption','description','slug','url','source']) fields[name].value = p?.[name] || '';
    for (const name of ['Title','Caption','Description']) fields['en'+name].value = p?.en?.[name.toLowerCase()] || '';
    fields.year.value = p?.year || new Date().getFullYear();
    fields.stack.value = p?.stack.join(', ') || '';
    fields.category.value = p?.category || 'Веб';
    fields.cover.length = 2;
    if (p && !p.cover.startsWith('@')) fields.cover.add(new Option('Текущая обложка',p.cover));
    fields.cover.value = p?.cover || '@neon';
    $('#preview').replaceChildren(preview(projectCover(p?.slug,fields.cover.value)));
    editor.querySelector('details').open = false;
    show(editor);
  }
  $('#add').onclick = () => { if (!busy) edit(null); };
  $('#cancel').onclick = action(refresh);
  fields.cover.onchange = () => {
    image = undefined;
    $('#upload').value = '';
    $('#preview').replaceChildren(preview(projectCover(current?.slug,fields.cover.value)));
  };
  $('#upload').onchange = action(async () => {
    const file = $('#upload').files[0];
    if (!file) return;
    image = undefined;
    $('#preview').replaceChildren(preview(projectCover(current?.slug,fields.cover.value)));
    $('#upload').value = '';
    if (file.size > 12*1024*1024 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error('Выберите JPEG, WebP или PNG до 12 МБ.');
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    const scale = Math.min(1,1320/bitmap.width,1000/bitmap.height);
    canvas.width = Math.max(1,Math.round(bitmap.width*scale));
    canvas.height = Math.max(1,Math.round(bitmap.height*scale));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    bitmap.close();
    const data = canvas.toDataURL('image/webp',.85);
    if (data.length > 1398104) throw Error('Обложка больше 1 МБ после сжатия. Выберите картинку поменьше.');
    image = data;
    fields.cover.selectedIndex = -1;
    $('#preview').replaceChildren(preview(image));
    message('Обложка готова. Сохраните проект.');
  });
  editor.onsubmit = action(async () => {
    const data = {image,version:current?.version,en:{}};
    for (const key of ['slug','title','caption','description','category','year','url','source']) data[key] = fields[key].value.trim();
    if (!image) data.cover = fields.cover.value;
    for (const key of ['Title','Caption','Description']) data.en[key.toLowerCase()] = fields['en'+key].value.trim();
    data.stack = fields.stack.value.split(',').map(s=>s.trim()).filter(Boolean);
    if (current) await request('/projects/'+current.slug,'PATCH',data);
    else await request('/projects','POST',data);
    await refresh();
    message('Проект опубликован.');
  });
  $('#remove').onclick = action(async () => {
    if (!confirm(`Удалить «${current.title}» и его обложку из галереи?`)) return;
    await request('/projects/'+current.slug,'DELETE',undefined,{'If-Match':current.version});
    await refresh();
    message('Проект удалён.');
  });
  async function listKeys() {
    const keys = await request('/keys');
    $('#tokens').replaceChildren();
    for (const key of keys) {
      const row = document.createElement('div');
      row.className = 'row';
      const revoke = document.createElement('button');
      revoke.textContent = 'Отозвать';
      revoke.onclick = action(async () => {
        if (!confirm(`Отозвать ключ «${key.label}»?`)) return;
        await request('/keys/'+key.id,'DELETE');
        $('#hide').click();
        await listKeys();
      });
      row.append(`${key.label} · до ${new Date(key.expires*1000).toLocaleDateString('ru')}`,revoke);
      $('#tokens').append(row);
    }
    if (!keys.length) $('#tokens').textContent = 'Активных ключей нет.';
  }
  $('#keys').ontoggle = action(async () => { if ($('#keys').open) await listKeys(); });
  $('#generate').onsubmit = action(async () => {
    const result = await request('/keys','POST',{label:$('#generate').elements.label.value});
    $('#secret').value = result.token;
    $('#created').hidden = false;
    $('#generate').reset();
    await listKeys();
  });
  $('#copy').onclick = action(async () => {
    $('#secret').select();
    await navigator.clipboard.writeText($('#secret').value);
    message('Ключ скопирован.');
  });
  $('#hide').onclick = () => { $('#secret').value = ''; $('#created').hidden = true; };
})();
