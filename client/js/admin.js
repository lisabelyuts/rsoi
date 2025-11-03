document.addEventListener('DOMContentLoaded', () => {
  const user = getUser();
  if (!user || user.role !== 'admin') {
    location.href = '/';
    return;
  }

  document.getElementById('logoutLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  const idEl    = document.getElementById('book_id');
  const titleEl = document.getElementById('title');
  const yearEl  = document.getElementById('publication_year');
  const descEl  = document.getElementById('description');
  const coverEl = document.getElementById('cover_url');
  const authorsSelect   = document.getElementById('authorsSelect');
  const genresSelect    = document.getElementById('genresSelect');
  const coverPreview = document.getElementById('coverPreview');
  const checkCoverBtn = document.getElementById('checkCoverBtn');

  const newAuthorName    = document.getElementById('newAuthorName');
  const newAuthorCountry = document.getElementById('newAuthorCountry');
  const addAuthorBtn     = document.getElementById('addAuthorBtn');

  const saveBtn = document.getElementById('saveBook');
  const listEl  = document.getElementById('list');

  const getSelectedValues = (select) =>
    Array.from(select.selectedOptions).map(o => Number(o.value)).filter(Boolean);

  function setSelectedValues(select, values) {
    const set = new Set((values || []).map(Number));
    Array.from(select.options).forEach(o => { o.selected = set.has(Number(o.value)); });
  }

  async function loadDictionaries() {
    const [authors, genres] = await Promise.all([
      apiGet('/api/authors'),
      apiGet('/api/genres')
    ]);

    authorsSelect.innerHTML = authors.map(a =>
      `<option value="${a.author_id}">${escapeHtml(a.full_name)}${a.country ? ' — ' + escapeHtml(a.country) : ''}</option>`
    ).join('');

    genresSelect.innerHTML  = genres.map(g =>
      `<option value="${g.genre_id}">${escapeHtml(g.genre_name)}</option>`
    ).join('');
  }

  async function loadBooks() {
    try {
      const books = await apiGet('/api/books');
      listEl.innerHTML = books.map(b => `
        <div class="card">
          <strong>${escapeHtml(b.title)}</strong> (${b.publication_year ?? '—'})
          <div>Средняя оценка: ${b.avg_rating ?? '-'} | Отзывов: ${b.reviews_count}</div>
          <div style="margin-top:6px;">
            <button data-edit="${b.book_id}">Редактировать</button>
            <button data-del="${b.book_id}">Удалить</button>
          </div>
        </div>
      `).join('');
    } catch (e) {
      console.error(e);
      listEl.innerHTML = `<div class="card">Ошибка загрузки книг</div>`;
    }
  }

const PH =
  'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="180">
      <rect width="120" height="180" fill="#f4f4f5"/>
      <rect x="12" y="12" width="96" height="156" rx="8" ry="8" fill="#e5e7eb"/>
      <text x="60" y="92" text-anchor="middle" font-family="Arial" font-size="12" fill="#9ca3af">NO COVER</text>
    </svg>`
  );
coverPreview.src = PH;

// живое превью при вводе
let coverTimer;
coverEl.addEventListener('input', () => {
  clearTimeout(coverTimer);
  coverTimer = setTimeout(() => {
    const url = (coverEl.value || '').trim();
    coverPreview.src = url || PH;
  }, 250);
});

// проверка кнопкой 
checkCoverBtn?.addEventListener('click', async () => {
  const url = (coverEl.value || '').trim();
  if (!url) return alert('Введите URL обложки');

  const ok = await testImage(url, 6000);
  if (ok) {
    coverPreview.src = url;
    alert('Ссылка рабочая 👍');
  } else {
    coverPreview.src = PH;
    alert('Картинка не загрузилась. Источник блокирует хотлинк или ссылка неверна.');
  }
});

// быстрая проверка, что картинка загружается
function testImage(src, timeout = 5000) {
  return new Promise(resolve => {
    const img = new Image();
    let done = false;
    const timer = setTimeout(() => { if (!done) { done = true; resolve(false); } }, timeout);
    img.onload = () => { if (!done) { done = true; clearTimeout(timer); resolve(true); } };
    img.onerror = () => { if (!done) { done = true; clearTimeout(timer); resolve(false); } };
    img.referrerPolicy = 'no-referrer';
    img.crossOrigin = 'anonymous';
    img.src = src;
  });
}

  // добавить/обновить книгу
  saveBtn?.addEventListener('click', async () => {
    const payload = {
      title: titleEl.value,
      publication_year: Number(yearEl.value) || null,
      description: descEl.value || null,
      cover_url: coverEl.value || null,
      author_ids: getSelectedValues(authorsSelect),
      genre_ids: getSelectedValues(genresSelect)
    };

    const id = Number(idEl.value);
    try {
      if (id) {
        await apiSend(`/api/books/${id}`, 'PUT', payload);
        alert('Книга обновлена');
      } else {
        await apiSend('/api/books', 'POST', payload);
        alert('Книга добавлена');
      }
      // очистка
      idEl.value = '';
      titleEl.value = '';
      yearEl.value = '';
      descEl.value = '';
      coverEl.value = '';
      coverPreview.src = PH;  
      setSelectedValues(authorsSelect, []);
      setSelectedValues(genresSelect, []);
      await loadBooks();
    } catch (e) {
      console.error(e);
      alert('Ошибка при сохранении книги');
    }
  });

  // добавление автора
  addAuthorBtn?.addEventListener('click', async () => {
    try {
      const full_name = (newAuthorName.value || '').trim();
      const country   = (newAuthorCountry.value || '').trim() || null;
      if (!full_name) return alert('Введите ФИО автора');
      const created = await apiSend('/api/authors', 'POST', { full_name, country });
      await loadDictionaries();
      setSelectedValues(authorsSelect, [created.author_id]);
      newAuthorName.value = '';
      newAuthorCountry.value = '';

      alert('Автор добавлен и выбран.');
    } catch (e) {
      console.error(e);
      try {
        const msg = JSON.parse(e.message)?.error || 'Не удалось добавить автора';
        alert(msg);
      } catch {
        alert('Не удалось добавить автора');
      }
    }
  });

listEl?.addEventListener('click', async (e) => {
  const editId = e.target.getAttribute('data-edit');
  const delId  = e.target.getAttribute('data-del');

  if (editId) {
    try {
      const b = await apiGet(`/api/books/${editId}`);
      idEl.value    = b.book_id;
      titleEl.value = b.title || '';
      yearEl.value  = b.publication_year || '';
      descEl.value  = b.description || '';
      coverEl.value = b.cover_url || '';
      coverPreview.src = (b.cover_url && String(b.cover_url).trim()) ? b.cover_url : PH;

      setSelectedValues(authorsSelect, (b.authors || []).map(a => a.author_id));
      setSelectedValues(genresSelect,  (b.genres  || []).map(g => g.genre_id));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      alert('Не удалось загрузить данные книги');
    }
  }
 

    if (delId) {
      if (!confirm('Удалить книгу?')) return;
      try {
        await fetch(`/api/books/${delId}`, { method:'DELETE', headers:{...authHeader()} });
        await loadBooks();
      } catch (err) {
        console.error(err);
        alert('Ошибка при удалении');
      }
    }
  });

  (async () => {
    await loadDictionaries();
    await loadBooks();
  })();
});

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;')
    .replaceAll('"','&quot;')
    .replaceAll("'",'&#39;');
}
