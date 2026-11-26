// WhatsApp enquiries: collect the details the salon needs, then hand a ready-written message to WhatsApp.
// Nothing is stored or sent by this site. The visitor reviews the message in WhatsApp and presses send.
(() => {
  const PHONE = '26778416589';
  const catalogue = window.BOTHO_CATALOGUE;
  if (!catalogue) return;

  const GROUPS = {
    booking: [['Plaiting', 'plaiting'], ['Treatments', 'treatment'], ['Add-ons', 'addon']],
    order: [['Products', 'product']],
  };
  const COPY = {
    booking: { title: 'Book an <em>appointment</em>', intro: "Hi Botho! I'd like to book an appointment." },
    order: { title: 'Order a <em>product</em>', intro: "Hi Botho! I'd like to order a product." },
    question: { title: 'Ask us <em>anything</em>', intro: 'Hi Botho! I have a question.' },
  };

  const escape = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const find = name => Object.entries(catalogue).flatMap(([type, list]) => list.map(([n, price]) => ({ type, name: n, price }))).find(i => i.name === name);
  const today = () => {
    const now = new Date();
    return new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };

  let count = 0;
  function render(container, { kind = 'booking', item = '', note = '', switcher = false } = {}) {
    const uid = `enq${++count}`;
    let current = COPY[kind] ? kind : 'booking';
    // Keep what the visitor already typed when they switch between booking, ordering and asking
    const typed = {};

    const field = (name, label, control, extra = '') =>
      `<div class="field"${extra}><label for="${uid}-${name}">${label}</label>${control}</div>`;
    const input = (name, attrs = '') => `<input id="${uid}-${name}" name="${name}" value="${escape(typed[name] || '')}" ${attrs}>`;
    const select = (name, options, attrs = '') =>
      `<select id="${uid}-${name}" name="${name}" ${attrs}>${options.map(o => `<option${typed[name] === o ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
    const area = (name, attrs = '') => `<textarea id="${uid}-${name}" name="${name}" rows="3" ${attrs}>${escape(typed[name] || '')}</textarea>`;
    const choices = () => `<option value="">Choose one</option>${GROUPS[current].map(([label, type]) =>
      `<optgroup label="${label}">${catalogue[type].map(([name, price]) =>
        `<option value="${escape(name)}"${name === item ? ' selected' : ''}>${escape(name)}${price ? ` (${price})` : ''}</option>`).join('')}</optgroup>`).join('')}${
      current === 'booking' ? `<option value="Not sure yet"${item === 'Not sure yet' ? ' selected' : ''}>Not sure yet, please advise me</option>` : ''}`;

    const draw = () => {
      let fields = field('name', 'Your name', input('name', 'required autocomplete="name"'));
      if (current === 'booking') {
        fields += field('item', 'Service', `<select id="${uid}-item" name="item" required>${choices()}</select>`)
          + field('date', 'Preferred date', input('date', `type="date" required min="${today()}"`))
          + field('time', 'Preferred time', select('time', ['Any time', 'Morning', 'Midday', 'Afternoon']))
          + field('length', 'Braid length', select('length', ['Not sure', 'Short', 'Shoulder', 'Mid-back', 'Waist']), ' data-hair')
          + field('extensions', 'Hair extensions', select('extensions', ['Please advise me', 'Please supply them', "I'll bring my own"]), ' data-hair')
          + field('visit', 'Have you visited before?', select('visit', ['First visit', "I've been before"]))
          + field('notes', 'Anything we should know? <span>(optional)</span>', area('notes', 'placeholder="Colour, size, scalp sensitivity, reference photo to follow"'));
      } else if (current === 'order') {
        fields += field('item', 'Product', `<select id="${uid}-item" name="item" required>${choices()}</select>`)
          + field('quantity', 'Quantity', input('quantity', 'type="number" min="1" max="99" required inputmode="numeric"').replace('value=""', 'value="1"'))
          + field('method', 'How should you get it?', select('method', ['Delivery in Gaborone', 'Collect from the salon']))
          + field('area', 'Delivery area', input('area', 'required placeholder="Suburb or block, and a landmark"'), ' data-delivery')
          + field('notes', 'Anything we should know? <span>(optional)</span>', area('notes'));
      } else {
        fields += field('notes', 'Your question', area('notes', 'required'));
      }

      container.innerHTML = `<form class="enquiry-form">
        ${switcher ? `<div class="pills" role="group" aria-label="What would you like to do?">${[['booking', 'Book'], ['order', 'Order'], ['question', 'Ask']].map(([k, t]) =>
          `<button type="button" class="pill" data-kind="${k}" aria-pressed="${k === current}">${t}</button>`).join('')}</div>` : ''}
        <div class="fields">${fields}</div>
        <button type="submit" class="btn btn-lg">Continue to WhatsApp</button>
        <p class="small" role="status">WhatsApp opens with your message written out. Check it, then press send.</p>
      </form>`;

      const form = container.querySelector('form');
      if (note && !typed.notes) form.elements.notes.value = note;

      // Only ask for hair or address details when they matter
      const toggle = (selector, show) => form.querySelectorAll(selector).forEach(box => {
        box.hidden = !show;
        box.querySelectorAll('input, select, textarea').forEach(el => { el.disabled = !show; });
      });
      const sync = () => {
        if (current === 'booking') toggle('[data-hair]', find(form.elements.namedItem('item').value)?.type === 'plaiting');
        if (current === 'order') toggle('[data-delivery]', form.elements.method.value.startsWith('Delivery'));
      };
      form.addEventListener('change', () => { item = form.elements.namedItem('item')?.value ?? item; sync(); });
      sync();

      form.addEventListener('click', e => {
        const pill = e.target.closest('[data-kind]');
        if (!pill || pill.dataset.kind === current) return;
        new FormData(form).forEach((value, key) => { typed[key] = value; });
        current = pill.dataset.kind;
        draw();
        container.querySelector(`[data-kind="${current}"]`).focus();
      });

      form.addEventListener('submit', e => {
        e.preventDefault();
        const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
        const blank = [...form.querySelectorAll('[required]:not(:disabled)')].find(el => !el.value.trim());
        if (blank) { blank.value = ''; form.reportValidity(); return; }

        const chosen = find(data.item);
        const priced = chosen?.price ? `${chosen.name} (${chosen.price})` : data.item;
        const date = data.date && new Date(`${data.date}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
        const lines = [
          ['Name', data.name],
          [current === 'order' ? 'Product' : 'Service', priced],
          ['Quantity', data.quantity],
          ['Delivery or collection', data.method],
          ['Delivery area', data.area],
          ['Preferred date', date],
          ['Preferred time', data.time],
          ['Braid length', data.length],
          ['Hair extensions', data.extensions],
          ['Visit', data.visit],
          [current === 'question' ? 'Question' : 'Notes', data.notes],
        ].filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);
        const url = `https://wa.me/${PHONE}?text=${encodeURIComponent(`${COPY[current].intro}\n\n${lines.join('\n')}`)}`;

        const status = form.querySelector('[role="status"]');
        status.innerHTML = `If WhatsApp did not open, <a href="${url}" target="_blank" rel="noopener">tap here to open it</a>.`;
        const tab = window.open(url, '_blank');
        if (tab) tab.opener = null;
      });
    };

    draw();
    return { title: () => COPY[current].title };
  }

  // Contact page: the form sits in the page
  document.querySelectorAll('[data-enquiry-form]').forEach(box => render(box, { switcher: true }));

  // Everywhere else: booking and order links open the form in a dialog.
  // Without JavaScript or <dialog>, the same links go straight to WhatsApp.
  if (typeof HTMLDialogElement !== 'function') return;
  const dialog = document.createElement('dialog');
  dialog.className = 'enquiry';
  dialog.setAttribute('aria-labelledby', 'enquiry-title');
  dialog.innerHTML = `<div class="enquiry-head"><h2 class="h3" id="enquiry-title"></h2>
    <button type="button" class="btn btn-line btn-sm" data-close>Close</button></div><div></div>`;
  document.body.append(dialog);
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  // Close on a backdrop click, but not when a text selection drag ends outside the box
  let pressedBackdrop = false;
  dialog.addEventListener('pointerdown', e => { pressedBackdrop = e.target === dialog; });
  dialog.addEventListener('click', e => { if (pressedBackdrop && e.target === dialog) dialog.close(); });

  document.addEventListener('click', e => {
    const link = e.target.closest('a[data-enquire]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    document.querySelector('.viewer[open]')?.close();
    const { enquire: kind, item, note } = link.dataset;
    const form = render(dialog.lastElementChild, { kind, item, note, switcher: !item });
    const heading = dialog.querySelector('#enquiry-title');
    heading.innerHTML = form.title();
    dialog.lastElementChild.onclick = () => { heading.innerHTML = form.title(); };
    dialog.showModal();
    dialog.scrollTop = 0;
  });
})();
