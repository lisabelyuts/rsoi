document.addEventListener('DOMContentLoaded', async () => {
  const user = getUser();
  const loginLink  = document.getElementById('loginLink');
  const regLink    = document.getElementById('regLink');
  const logoutLink = document.getElementById('logoutLink');
  const adminLink  = document.getElementById('adminLink');

  if (user) {
    loginLink?.classList.add('hidden');
    regLink?.classList.add('hidden');
    logoutLink?.classList.remove('hidden');
    if (user.role === 'admin') adminLink?.classList.remove('hidden');
    document.getElementById('addReview')?.classList.remove('hidden');
  }
  logoutLink?.addEventListener('click', (e) => { e.preventDefault(); logout(); });

  const params      = new URLSearchParams(location.search);
  const book_id     = Number(params.get('book_id'));
  const bookBox     = document.getElementById('book');
  const reviewsBox  = document.getElementById('reviews');

  const PLACEHOLDER =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="144">
      <rect width="96" height="144" fill="#f4f4f5"/>
      <rect x="10" y="10" width="76" height="112" rx="6" ry="6" fill="#e5e7eb"/>
      <text x="48" y="75" text-anchor="middle" font-family="Arial" font-size="10" fill="#9ca3af">NO COVER</text>
    </svg>`);
  function escapeHtml(str) {
    return String(str ?? '')
      .replaceAll('&','&amp;').replaceAll('<','&lt;')
      .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  }

  function mountHearts(container, initial = 0, onChange = () => {}) {
    container.innerHTML = '';
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      const s = document.createElement('span');
      s.className = 'heart';
      s.textContent = '♥';
      s.dataset.value = String(i);
      s.addEventListener('click', () => {
        setActive(i);
        onChange(i);
      });
      container.appendChild(s);
      stars.push(s);
    }
    function setActive(v) {
      stars.forEach((el, idx) => el.classList.toggle('active', idx < v));
    }
    setActive(initial);
    return { set: setActive };
  }

  async function loadBook() {
    try {
      const b = await apiGet(`/api/books/${book_id}`);
      const cover = (b.cover_url && String(b.cover_url).trim()) ? b.cover_url : PLACEHOLDER;

      bookBox.innerHTML = `
        <div class="card">
          <div class="book-row">
            <img class="book-cover" loading="lazy" decoding="async"
                 src="${cover}"
                 alt="Обложка: ${escapeHtml(b.title)}"
                 referrerpolicy="no-referrer" crossorigin="anonymous"
                 onerror="this.onerror=null;this.src='${PLACEHOLDER}'" />
            <div class="book-meta">
              <h2 style="margin:0 0 6px 0;">${escapeHtml(b.title)}</h2>
              <div class="muted">Год: ${b.publication_year ?? '—'}</div>
              <div class="muted">Авторы: ${(b.authors||[]).map(a=>escapeHtml(a.full_name)).join(', ') || '—'}</div>
              <div class="muted">Жанры: ${(b.genres||[]).map(g=>escapeHtml(g.genre_name)).join(', ') || '—'}</div>
              <div class="muted">Средняя оценка: <span class="badge">${b.avg_rating ?? '-'}</span> · Отзывов: ${b.reviews_count}</div>
            </div>
          </div>
          ${b.description ? `<p style="margin-top:10px;">${escapeHtml(b.description)}</p>` : ''}
        </div>
      `;
    } catch (e) {
      console.error(e);
      bookBox.innerHTML = `<div class="card">Книга не найдена</div>`;
    }
  }

  let currentReviews = []; 

  function reviewCardHtml(r, mine) {

    const hearts = Array.from({length:5}, (_,i)=>`<span class="heart ${i<r.rating?'active':''}">♥</span>`).join('');
    return `
      <div class="card" id="rv-${r.review_id}">
        <div><strong>${escapeHtml(r.username)}</strong></div>
        <div class="hearts" aria-hidden="true">${hearts}</div>
        <p class="review-text">${escapeHtml(r.review_text ?? '')}</p>
        ${mine ? `
          <div class="review-actions">
            <button data-edit="${r.review_id}">Редактировать</button>
            <button data-del="${r.review_id}">Удалить</button>
          </div>
        ` : ``}
      </div>
    `;
  }

  async function loadReviews() {
    try {
      const arr = await apiGet(`/api/reviews/books/${book_id}`);
      currentReviews = arr;
      reviewsBox.innerHTML = arr.map(r => {
        const mine = user && (user.role === 'admin' || user.user_id === r.user_id);
        return reviewCardHtml(r, mine);
      }).join('');
    } catch (e) {
      console.error(e);
      reviewsBox.innerHTML = `<div class="card">Не удалось загрузить отзывы</div>`;
    }
  }

  const ratingInput = document.getElementById('rating');
  const heartsMount = document.getElementById('ratingHearts')
    ? mountHearts(document.getElementById('ratingHearts'), 0, (v)=> ratingInput.value = String(v))
    : null;

  document.getElementById('saveReviewBtn')?.addEventListener('click', async () => {
    try {
      const rating = Number(ratingInput.value || 0);
      const review_text = document.getElementById('review_text').value;
      if (!(rating >=1 && rating <=5)) { alert('Поставьте оценку 1..5 сердцами'); return; }

      await apiSend(`/api/reviews/books/${book_id}`, 'POST', { rating, review_text });
      ratingInput.value = '';
      document.getElementById('review_text').value = '';
      heartsMount?.set(0);

      await loadBook(); await loadReviews();
    } catch (e) {
      alert('Не удалось сохранить отзыв');
      console.error(e);
    }
  });

  reviewsBox?.addEventListener('click', async (ev) => {
    const editId = ev.target.getAttribute('data-edit');
    const delId  = ev.target.getAttribute('data-del');
    const saveId = ev.target.getAttribute('data-save');
    const cancelId = ev.target.getAttribute('data-cancel');

    if (editId) {
      const rId = Number(editId);
      const r = currentReviews.find(x => x.review_id === rId);
      if (!r) return;

      const card = document.getElementById(`rv-${rId}`);
      card.innerHTML = `
        <div><strong>${escapeHtml(r.username)}</strong></div>
        <div class="review-edit">
          <div>
            <label>Оценка</label>
            <div id="editHearts-${rId}" class="hearts"></div>
          </div>
          <div>
            <label>Текст</label>
            <textarea id="editText-${rId}" rows="4">${escapeHtml(r.review_text ?? '')}</textarea>
          </div>
          <div class="review-actions">
            <button data-save="${rId}">Сохранить</button>
            <button data-cancel="${rId}">Отменить</button>
          </div>
        </div>
      `;

      const editHearts = document.getElementById(`editHearts-${rId}`);
      const state = { value: r.rating };
      mountHearts(editHearts, r.rating, (v)=> state.value = v);
      card.dataset.editRating = String(state.value);
    }

    if (saveId) {
      const rId = Number(saveId);
      const text = document.getElementById(`editText-${rId}`).value;
      const editHearts = document.getElementById(`editHearts-${rId}`);
      let newRating = 0;
      if (editHearts) {
        newRating = Array.from(editHearts.querySelectorAll('.heart.active')).length;
      }
      if (!(newRating >=1 && newRating <=5)) {
        const old = currentReviews.find(x => x.review_id === rId);
        newRating = old?.rating ?? 0;
      }

      try {
        await apiSend(`/api/reviews/${rId}`, 'PUT', { rating: newRating, review_text: text });
        await loadBook(); await loadReviews();
      } catch (e) {
        alert('Не удалось обновить отзыв');
        console.error(e);
      }
    }

    if (cancelId) {
      const rId = Number(cancelId);
      const r = currentReviews.find(x => x.review_id === rId);
      const mine = user && (user.role === 'admin' || user.user_id === r.user_id);
      const card = document.getElementById(`rv-${rId}`);
      card.innerHTML = reviewCardHtml(r, mine);
    }

    if (delId) {
      if (!confirm('Удалить отзыв?')) return;
      try {
        await fetch(`/api/reviews/${delId}`, { method: 'DELETE', headers: { ...authHeader() } });
        await loadBook(); await loadReviews();
      } catch (e) {
        alert('Не удалось удалить отзыв');
        console.error(e);
      }
    }
  });

  await loadBook();
  await loadReviews();
});
