(() => {
  const dialog = document.getElementById('wa-service-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const form = document.getElementById('wa-service-form');
  const submit = form.querySelector('[type="submit"]');
  const preview = document.getElementById('wa-service-preview');
  const message = document.getElementById('wa-service-message');
  const close = form.querySelector('.wa-service-close');
  let trigger = null;
  const selected = () => Array.from(form.querySelectorAll('input[name="service"]:checked'), input => input.value);
  const buildMessage = values => "היי, הגעתי דרך האתר ואשמח לקבל פרטים לגבי:" + '\n' + values.map(value => '• ' + value).join('\n');
  const refresh = () => {
    const values = selected();
    submit.disabled = values.length === 0;
    preview.hidden = values.length === 0;
    message.textContent = values.length ? buildMessage(values) : '';
  };
  document.querySelectorAll('a[data-wa-services]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      form.reset();
      refresh();
      dialog.showModal();
      document.documentElement.classList.add('wa-service-open');
      close.focus();
    });
  });
  form.addEventListener('change', refresh);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('wa-service-open');
    if (trigger) trigger.focus();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = selected();
    if (!values.length) return;
    const url = 'https://wa.me/972547633664?text=' + encodeURIComponent(buildMessage(values));
    dialog.close();
    window.location.assign(url);
  });
})();
