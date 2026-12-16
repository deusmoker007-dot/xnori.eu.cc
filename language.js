const locale = (() => {
  const root = document.documentElement;
  const buttons = document.querySelectorAll('.language button');
  const updates = [];

  function text(ru, en = ru) {
    return root.lang === 'en' ? en : ru;
  }
  function field(item, key) {
    return text(item[key], item.en?.[key]);
  }
  function bind(update) {
    updates.push(update);
    update();
  }
  function select(lang) {
    root.lang = lang;
    buttons.forEach(button => button.setAttribute('aria-pressed', button.lang === lang));
    updates.forEach(update => update());
  }
  select(cityData.read('language') === 'en' ? 'en' : 'ru');
  buttons.forEach(button => button.addEventListener('click', () => {
    if (button.lang === root.lang) return;
    select(button.lang);
    cityData.write('language', button.lang);
  }));

  // Capture the original Russian copy once, before applying a saved preference.
  document.querySelectorAll('[data-en]').forEach(node => {
    const property = node instanceof HTMLMetaElement ? 'content' : 'textContent';
    const ru = node[property];
    bind(() => { node[property] = text(ru, node.dataset.en); });
  });
  document.querySelectorAll('[data-en-label]').forEach(node => {
    for (const attr of ['aria-label', 'title']) {
      const ru = node.getAttribute(attr);
      if (ru !== null) bind(() => node.setAttribute(attr, text(ru, node.dataset.enLabel)));
    }
  });
  document.querySelectorAll('[data-en-placeholder]').forEach(node => {
    const ru = node.getAttribute('placeholder');
    bind(() => node.setAttribute('placeholder', text(ru, node.dataset.enPlaceholder)));
  });
  return { text, field, bind };
})();
