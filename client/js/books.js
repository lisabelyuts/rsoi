const PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="96" height="144">
    <rect width="96" height="144" fill="#f4f4f5"/>
    <rect x="10" y="10" width="76" height="112" rx="6" ry="6" fill="#e5e7eb"/>
    <text x="48" y="75" text-anchor="middle" font-family="Arial" font-size="10" fill="#9ca3af">NO COVER</text>
  </svg>`);

document.addEventListener('DOMContentLoaded', async () => {
  const user = getUser();
  const loginLink = document.getElementById('loginLink');
  const regLink   = document.getElementById('regLink');
  const logoutLink= document.getElementById('logoutLink');
  const adminLink = document.getElementById('adminLink');

  if (user) {
    loginLink?.classList.add('hidden');
    regLink?.classList.add('hidden');
    logoutLink?.classList.remove('hidden');
    if (user.role === 'admin') adminLink?.classList.remove('hidden');
  }
  logoutLink?.addEventListener('click', (e) => { e.preventDefault(); logout(); });

  const list = document.getElementById('list');
  if (!list) return;

  try {
    const books = await apiGet('/api/books');
    list.innerHTML = books.map(b => {
      const src = (b.cover_url && String(b.cover_url).trim()) ? b.cover_url : PLACEHOLDER;
      const year = (b.publication_year ?? '—');
      const avg  = (b.avg_rating ?? '-');
      const cnt  = (b.reviews_count ?? 0);

      return `
      <div class="card">
        <div class="book-row">
          <img class="book-cover" loading="lazy" decoding="async"
            src="${src}"
            alt="Обложка: ${escapeHtml(b.title)}"
            referrerpolicy="no-referrer" crossorigin="anonymous"
            onerror="this.onerror=null;this.src='${PLACEHOLDER}'" />

          <div class="book-meta">
            <h3><a href="/book.html?book_id=${b.book_id}">${escapeHtml(b.title)}</a></h3>
            <div class="muted">Год: ${year}</div>
            <div class="muted">Средняя оценка: <span class="badge">${avg}</span> · Отзывов: ${cnt}</div>
          </div>
        </div>
      </div>`;
    }).join('');
  } catch (e) {
    console.error(e);
    list.innerHTML = `<div class="card">Не удалось загрузить список книг</div>`;
  }
});

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}
