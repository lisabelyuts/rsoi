document.addEventListener('DOMContentLoaded', () => {
  const path = (location.pathname || '').toLowerCase();
  const isLogin = path.endsWith('/login.html');
  const isRegister = path.endsWith('/register.html');

  const user = getUser();
  const loginLink = document.getElementById('loginLink');
  const regLink = document.getElementById('regLink');
  const logoutLink = document.getElementById('logoutLink');
  const adminLink = document.getElementById('adminLink');

  if (user) {
    loginLink?.classList.add('hidden');
    regLink?.classList.add('hidden');
    logoutLink?.classList.remove('hidden');
    if (user.role === 'admin') adminLink?.classList.remove('hidden');
  }

  logoutLink?.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  // логин
  if (isLogin) {
    const emailEl = document.getElementById('email');
    const passEl = document.getElementById('password');
    const btn = document.getElementById('loginBtn');

    btn?.addEventListener('click', async () => {
      try {
        const email = (emailEl.value || '').trim().toLowerCase();
        const password = passEl.value || '';
        const { token, user } = await apiSend('/api/auth/login', 'POST', { email, password });
        setToken(token, user);
        location.href = '/';
      } catch (e) {
        try {
          const msg = JSON.parse(e.message)?.error || 'Ошибка входа';
          alert(msg);
        } catch {
          alert('Ошибка входа');
        }
        console.error(e);
      }
    });
  }

  // регистрация
  if (isRegister) {
    const usernameEl = document.getElementById('username');
    const emailEl = document.getElementById('email');
    const passEl = document.getElementById('password');
    const btn = document.getElementById('regBtn');

    btn?.addEventListener('click', async () => {
      try {
        const username = (usernameEl.value || '').trim();
        const email = (emailEl.value || '').trim().toLowerCase();
        const password = passEl.value || '';
        const { token, user } = await apiSend('/api/auth/register', 'POST', { username, email, password });
        setToken(token, user);
        location.href = '/';
      } catch (e) {
        try {
          const msg = JSON.parse(e.message)?.error || 'Ошибка регистрации';
          alert(msg);
        } catch {
          alert('Ошибка регистрации');
        }
        console.error(e);
      }
    });
  }
});
