const loginForm = document.querySelector('#loginForm');
const loginButton = document.querySelector('#loginButton');
const loginMessage = document.querySelector('#loginMessage');
const emailInput = document.querySelector('#email');
const passwordInput = document.querySelector('#password');
const emailError = document.querySelector('#emailError');
const passwordError = document.querySelector('#passwordError');

function showLoginMessage(text, type) {
  loginMessage.textContent = text;
  loginMessage.className = `message ${type} show`;
}

function validateLogin() {
  emailError.textContent = '';
  passwordError.textContent = '';

  let isValid = true;
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailError.textContent = 'Введите корректный email.';
    isValid = false;
  }

  if (!password) {
    passwordError.textContent = 'Введите пароль.';
    isValid = false;
  }

  return { isValid, email, password };
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const { isValid, email, password } = validateLogin();
  if (!isValid) {
    return;
  }

  loginButton.disabled = true;
  loginButton.textContent = 'Входим...';
  loginMessage.className = 'message';

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Не удалось выполнить вход.');
    }

    window.location.href = '/admin';
  } catch (error) {
    showLoginMessage(error.message, 'error');
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = 'Войти';
  }
});
