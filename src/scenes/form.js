// Caixa de texto do navegador por cima do jogo: o Phaser não tem campo de digitação.
let open = null;

/** Pede um texto. Devolve o que foi digitado ou null se a pessoa desistir. */
export function ask({ title, value = '', max = 14, ok = 'OK', upper = false }) {
  open?.(null);
  return new Promise((resolve) => {
    const box = document.createElement('form');
    box.className = 'pergunta';
    box.innerHTML = '<div><label></label><input autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><p><button type="button">Cancelar</button><button type="submit"></button></p></div>';
    const input = box.querySelector('input');
    box.querySelector('label').textContent = title;
    box.querySelector('[type=submit]').textContent = ok;
    input.value = value;
    input.maxLength = max;
    input.setAttribute('aria-label', title);
    if (upper) input.style.textTransform = 'uppercase';
    const done = (v) => { open = null; box.remove(); resolve(v); };
    open = done;
    box.addEventListener('submit', (e) => { e.preventDefault(); done(input.value.trim()); });
    box.querySelector('[type=button]').addEventListener('click', () => done(null));
    // o jogo não pode reagir ao que é digitado ou tocado aqui
    for (const t of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']) box.addEventListener(t, (e) => { e.stopPropagation(); if (e.key === 'Escape') done(null); });
    document.body.append(box);
    input.focus(); input.select();
  });
}
export const closeForm = () => open?.(null);
