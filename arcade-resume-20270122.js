// The résumé over the hall: the reader the site has (experience-resume.js), as a dialog that is made when it is wanted and gone when it is closed.
import { resumeHTML, attachResumeReader } from './experience-resume.js?v=resume-20270114';

let sheet = null; // its styles are fetched once and stay
const styles = () => (sheet ||= new Promise((yes, no) => { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = 'arcade-resume-20270122.css'; link.onload = yes; link.onerror = () => { sheet = null; link.remove(); no(new Error('The résumé\'s styles did not come.')); }; document.head.append(link); }));

// close(): the visitor wants out (the page then calls shut(), so that the browser's own Back does the same). The page behind is out of reach meanwhile.
export async function openReader({ reduced = false, close }) {
  await styles(); const paper = document.createElement('div'); paper.className = 'exp-sheet'; paper.setAttribute('role', 'dialog'); paper.setAttribute('aria-modal', 'true'); paper.setAttribute('aria-label', 'Résumé'); paper.tabIndex = -1; paper.innerHTML = resumeHTML();
  const behind = [...document.body.children].filter((one) => !one.inert && !/^(SCRIPT|STYLE|LINK)$/.test(one.tagName)); document.body.append(paper); for (const one of behind) one.inert = true;
  const reader = attachResumeReader(paper, { reducedMotion: reduced }), stops = () => [...paper.querySelectorAll('button, a[href], [tabindex="0"]')].filter((one) => !one.disabled && one.getClientRects().length); let shutting = null;
  paper.querySelector('[data-close]').addEventListener('click', () => close());
  function keys(event) {
    if (event.key === 'Escape') { event.preventDefault(); close(); return; } if (event.key !== 'Tab') return;
    const all = stops(), at = all.indexOf(document.activeElement); if (at < 0 || (event.shiftKey ? at === 0 : at === all.length - 1)) { event.preventDefault(); all.at(event.shiftKey ? -1 : 0)?.focus({ preventScroll: true }); }
  }
  addEventListener('keydown', keys, true); paper.getBoundingClientRect(); paper.classList.add('is-here'); paper.querySelector('.exp-sheet__close').focus({ preventScroll: true }); void reader.expand();
  return {
    state: () => reader.getState(),
    shut() {
      return shutting ||= (async () => {
        removeEventListener('keydown', keys, true); paper.classList.remove('is-here'); await new Promise((yes) => setTimeout(yes, reduced ? 0 : 200)); reader.dispose(); paper.remove(); for (const one of behind) one.inert = false;
      })();
    },
  };
}
