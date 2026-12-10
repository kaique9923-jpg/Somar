Somar.define('components/toast', function (require) {
  let timer = null;

  function toast(message, { action, onAction, duration = 2800 } = {}) {
    const el = document.getElementById('toast');
    el.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = message;
    el.appendChild(span);
    if (action) {
      const b = document.createElement('button');
      b.textContent = action;
      b.onclick = () => { el.hidden = true; onAction && onAction(); };
      el.appendChild(b);
    }
    el.hidden = false;
    clearTimeout(timer);
    if (duration) timer = setTimeout(() => { el.hidden = true; }, duration);
  }

  return { toast };
});
