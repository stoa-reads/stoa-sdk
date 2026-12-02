// Stoa developer docs: the phone menu starts closed, code blocks get a Copy button, and "On this page" follows the
// reader. Everything works without this script.
const side = document.querySelector('.side');
if (side && matchMedia('(max-width: 899px)').matches) side.open = false;

for (const fig of document.querySelectorAll('figure.code')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy';
  button.textContent = 'Copy';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(fig.querySelector('code').textContent);
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Select and copy';
    }
    setTimeout(() => (button.textContent = 'Copy'), 2000);
  });
  fig.append(button);
}

const links = [...document.querySelectorAll('.toc a')];
if (links.length && 'IntersectionObserver' in window) {
  const byId = new Map(links.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
  const seen = new Set();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) (e.isIntersecting ? seen.add : seen.delete).call(seen, e.target.id);
      const first = [...byId.keys()].find((id) => seen.has(id));
      if (first) for (const [id, a] of byId) a.classList.toggle('on', id === first);
    },
    { rootMargin: '-56px 0px -60% 0px' },
  );
  for (const id of byId.keys()) {
    const h = document.getElementById(id);
    if (h) io.observe(h);
  }
}
