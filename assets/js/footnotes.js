(() => {
  // 頁尾在不同文章間共用；沒有註腳的頁面直接結束。
  const scope = document.querySelector('.post-single .post-content');
  if (!scope) return;

  const references = scope.querySelectorAll('a.footnote-ref[href^="#"]');
  if (!references.length) return;

  const panel = document.createElement('aside');
  panel.id = 'footnote-popover';
  panel.className = 'footnote-popover';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'false');
  panel.setAttribute('aria-labelledby', 'footnote-popover-title');

  const header = document.createElement('div');
  header.className = 'footnote-popover-header';
  const title = document.createElement('span');
  title.id = 'footnote-popover-title';
  title.className = 'footnote-popover-title';
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'footnote-popover-close';
  closeButton.textContent = '關閉 ×';
  closeButton.setAttribute('aria-label', '關閉註解');
  header.append(title, closeButton);
  const content = document.createElement('div');
  content.className = 'footnote-popover-content';
  panel.append(header, content);
  document.body.append(panel);

  let activeTrigger = null;

  function positionPanel() {
    if (!activeTrigger || panel.hidden) return;
    const anchor = activeTrigger.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    // 捲動離開註解位置時關閉，避免浮窗留在不相干的段落上。
    if (anchor.bottom < 0 || anchor.top > height) {
      close(false);
      return;
    }
    const box = panel.getBoundingClientRect();
    const left = Math.max(12, Math.min(anchor.left, width - box.width - 12));
    const preferredTop = anchor.bottom + 8;
    const top = preferredTop + box.height <= height - 12
      ? preferredTop
      : anchor.top - box.height - 8;
    panel.style.left = `${left}px`;
    panel.style.top = `${Math.max(12, Math.min(top, height - box.height - 12))}px`;
  }

  function close(restoreFocus) {
    if (!activeTrigger) return;
    const trigger = activeTrigger;
    trigger.setAttribute('aria-expanded', 'false');
    panel.hidden = true;
    activeTrigger = null;
    if (restoreFocus) trigger.focus({ preventScroll: true });
  }

  references.forEach(link => {
    let targetId;
    try {
      targetId = decodeURIComponent(link.hash.slice(1));
    } catch {
      return;
    }
    const note = document.getElementById(targetId);
    if (!note || !scope.contains(note)) return;

    const number = link.textContent.trim();
    const fullwidthNumber = number.replace(/[0-9]/g, digit =>
      String.fromCharCode(digit.charCodeAt(0) + 0xFEE0)
    );
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'footnote-trigger';
    button.textContent = `[${fullwidthNumber}]`;
    button.setAttribute('aria-label', `閱讀註解 ${number}`);
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', panel.id);
    if (link.id) button.id = link.id;
    const superscript = link.closest('sup');
    if (superscript) superscript.classList.add('footnote-inline');
    link.replaceWith(button);

    button.addEventListener('click', () => {
      if (activeTrigger === button) {
        close(true);
        return;
      }
      close(false);
      const copy = note.cloneNode(true);
      copy.querySelectorAll('.footnote-backref').forEach(backlink => backlink.remove());
      copy.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
      content.replaceChildren(...copy.childNodes);
      title.textContent = `註解 ${fullwidthNumber}`;
      activeTrigger = button;
      button.setAttribute('aria-expanded', 'true');
      panel.hidden = false;
      positionPanel();
      closeButton.focus({ preventScroll: true });
    });
  });

  closeButton.addEventListener('click', () => close(true));
  document.addEventListener('click', event => {
    if (activeTrigger && !panel.contains(event.target) && !activeTrigger.contains(event.target)) {
      close(false);
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && activeTrigger) {
      event.preventDefault();
      close(true);
    }
  });
  document.addEventListener('focusin', event => {
    if (activeTrigger && !panel.contains(event.target) && event.target !== activeTrigger) close(false);
  });
  window.addEventListener('resize', positionPanel);
  window.addEventListener('scroll', positionPanel, { passive: true });
})();
