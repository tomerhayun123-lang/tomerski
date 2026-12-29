(() => {
  const dialog = document.getElementById('wa-service-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const form = document.getElementById('wa-service-form');
  const submit = form.querySelector('[type="submit"]');
  const whatsappLabel = submit.textContent;
  const tripPlanner = 'https://otzrot-sheleg-trip.fastdrift16.chatgpt.site/?src=site';
  const close = form.querySelector('.wa-service-close');
  const field = name => form.elements.namedItem(name);
  const val = name => field(name).value.trim();
  const section = name => form.querySelector('[data-section="' + name + '"]');
  const choices = () => Array.from(form.querySelectorAll('input[name="service"]:checked'));
  const show = (name, visible) => {
    const el = section(name);
    el.hidden = !visible;
    if (el instanceof HTMLFieldSetElement) el.disabled = !visible;
    else el.querySelectorAll('input,select,textarea').forEach(control => { control.disabled = !visible; });
  };
  let trigger = null;
  const formatDate = value => value ? value.split('-').reverse().join('/') : '';
  const buildMessage = () => {
    const lines = ['היי, הגעתי דרך האתר ואשמח לקבל פרטים:', '', 'שירותים:'];
    choices().forEach(choice => lines.push('• ' + choice.value));
    if (!section('skiing').hidden) {
      lines.push('');
      if (!section('ski-count').hidden) lines.push('משתתפים בסקי: ' + val('skiCount'));
      if (!section('snow-count').hidden) lines.push('משתתפים בסנובורד: ' + val('snowCount'));
      if (!section('general-count').hidden) lines.push('מספר משתתפים: ' + val('people'));
      if (!document.getElementById('wa-total').hidden) lines.push('סה״כ משתתפים: ' + (Number(val('skiCount')) + Number(val('snowCount'))));
      lines.push('תאריכי גלישה: ' + (field('datesUnknown').checked ? 'טרם נקבעו' : formatDate(val('skiStart')) + ' – ' + formatDate(val('skiEnd'))));
      lines.push('יעד הגלישה: ' + (val('destination') === 'יעד אחר' ? val('otherDestination') : val('destination')));
    }
    if (!section('transfer').hidden) {
      lines.push('', 'פרטי ההסעה:', 'נקודת איסוף: ' + val('pickup'), 'יעד: ' + val('dropoff'),
        'תאריך ושעת איסוף: ' + formatDate(val('pickupDate')) + ' ' + val('pickupTime'),
        'מספר נוסעים: ' + val('passengers'), 'סוג ההסעה: ' + val('direction'));
      if (!section('return').hidden) lines.push('תאריך ושעת חזרה: ' + formatDate(val('returnDate')) + ' ' + val('returnTime'));
    }
    if (val('notes')) lines.push('', 'פרטים נוספים: ' + val('notes'));
    return lines.join('\n');
  };
  const rates = [0,130,80,70,60,55,55,50,50];
  const priceEstimate = (ski, snow) => {
    const pricing = section('pricing');
    const visible = (ski || snow) && val('destination') === 'גודאורי';
    pricing.hidden = !visible;
    const estimate = document.getElementById('wa-price-estimate');
    if (!visible) { estimate.hidden = true; pricing.querySelector('details').open = false; return; }
    const groups = [];
    if (ski) groups.push(['סקי',Number(val('skiCount'))]);
    if (snow) groups.push(['סנובורד',Number(val('snowCount'))]);
    const lines = [];
    let total = 0;
    let allPriced = true;
    groups.forEach(([label,count]) => {
      if (!Number.isInteger(count) || count < 1) { allPriced = false; return; }
      if (count > 8) { lines.push(label + ': הצעת מחיר אישית'); allPriced = false; return; }
      const rate = rates[count];
      const groupTotal = count * rate;
      total += groupTotal;
      lines.push(label + ': €' + rate + ' לאדם · €' + groupTotal + ' לקבוצה');
    });
    if (groups.length > 1 && allPriced) lines.push('סה״כ לשתי הקבוצות: €' + total);
    estimate.hidden = lines.length === 0;
    estimate.textContent = lines.length ? 'מחיר משוער לשעתיים של הדרכה\n' + lines.join('\n') + '\nהמחיר הסופי ייקבע לפי פרטי ההדרכה והזמינות.' : '';
  };
  const refresh = () => {
    const kinds = choices().map(choice => choice.dataset.kind);
    const ski = kinds.includes('ski'), snow = kinds.includes('snow');
    const packageOnly = kinds.length === 1 && kinds[0] === 'package';
    const skiing = !packageOnly && (ski || snow || kinds.includes('gear') || kinds.includes('package'));
    field('notes').closest('label').hidden = packageOnly;
    field('notes').disabled = packageOnly;
    submit.textContent = packageOnly ? 'המשך לתכנון החופשה' : whatsappLabel;
    show('skiing', skiing);
    show('ski-count', ski);
    show('snow-count', snow);
    show('general-count', skiing && !ski && !snow);
    show('other-destination', skiing && val('destination') === 'יעד אחר');
    const unknown = field('datesUnknown').checked;
    field('skiStart').disabled = !skiing || unknown;
    field('skiEnd').disabled = !skiing || unknown;
    field('skiEnd').min = val('skiStart');
    const both = ski && snow;
    document.getElementById('wa-total').hidden = !both;
    document.getElementById('wa-total-count').textContent = Number(val('skiCount')) + Number(val('snowCount'));
    priceEstimate(ski, snow);
    const transfer = kinds.includes('transfer');
    show('transfer', transfer);
    show('return', transfer && val('direction') === 'הלוך ושוב');
    field('returnDate').min = val('pickupDate');
    const sameDay = val('pickupDate') && val('returnDate') === val('pickupDate');
    field('returnTime').min = sameDay ? val('pickupTime') : '';
    ['pickup','dropoff','otherDestination'].forEach(name => {
      const el = field(name);
      el.setCustomValidity(el.value && !val(name) ? 'יש להזין פרטים' : '');
    });
    submit.disabled = kinds.length === 0;
    return packageOnly;
  };
  document.querySelectorAll('a[data-wa-services]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      form.reset();
      section('pricing').querySelector('details').open = false;
      refresh();
      dialog.showModal();
      dialog.scrollTop = 0;
      document.documentElement.classList.add('wa-service-open');
      close.focus();
    });
  });
  form.addEventListener('reset', () => queueMicrotask(refresh));
  form.addEventListener('input', refresh);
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
    const packageOnly = refresh();
    if (packageOnly) {
      dialog.close();
      window.location.assign(tripPlanner);
      return;
    }
    if (!choices().length || !form.reportValidity()) return;
    const url = 'https://wa.me/972547633664?text=' + encodeURIComponent(buildMessage());
    dialog.close();
    window.location.assign(url);
  });
})();