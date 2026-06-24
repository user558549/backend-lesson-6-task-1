const form = document.querySelector('#requestForm');
const submitButton = document.querySelector('#submitButton');
const message = document.querySelector('#formMessage');
const fields = {
  fullName: document.querySelector('#fullName'),
  phone: document.querySelector('#phone'),
  problem: document.querySelector('#problem')
};
const errors = {
  fullName: document.querySelector('#fullNameError'),
  phone: document.querySelector('#phoneError'),
  problem: document.querySelector('#problemError')
};

function setMessage(text, type) {
  message.textContent = text;
  message.className = `message ${type} show`;
}

function clearMessage() {
  message.textContent = '';
  message.className = 'message';
}

function getPhoneDigits(value) {
  return value.replace(/\D/g, '');
}

function formatPhone(value) {
  let digits = getPhoneDigits(value);

  if (digits.startsWith('8')) {
    digits = `7${digits.slice(1)}`;
  }

  if (!digits.startsWith('7')) {
    digits = `7${digits}`;
  }

  digits = digits.slice(0, 11);

  const country = digits.slice(0, 1);
  const code = digits.slice(1, 4);
  const first = digits.slice(4, 7);
  const second = digits.slice(7, 9);
  const third = digits.slice(9, 11);

  let result = country ? `+${country}` : '';
  if (code) result += ` (${code}`;
  if (code.length === 3) result += ')';
  if (first) result += ` ${first}`;
  if (second) result += `-${second}`;
  if (third) result += `-${third}`;

  return result;
}

function validate() {
  const values = {
    fullName: fields.fullName.value.trim(),
    phone: fields.phone.value.trim(),
    problem: fields.problem.value.trim()
  };

  Object.values(errors).forEach((node) => {
    node.textContent = '';
  });

  let isValid = true;

  if (values.fullName.length < 2) {
    errors.fullName.textContent = 'Укажите ФИО минимум из 2 символов.';
    isValid = false;
  }

  const phoneDigits = getPhoneDigits(values.phone);
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.phone.textContent = 'Укажите корректный номер телефона.';
    isValid = false;
  }

  if (values.problem.length > 1000) {
    errors.problem.textContent = 'Описание не должно быть длиннее 1000 символов.';
    isValid = false;
  }

  return { isValid, values };
}

fields.phone.addEventListener('input', () => {
  fields.phone.value = formatPhone(fields.phone.value);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage();

  const { isValid, values } = validate();
  if (!isValid) {
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = 'Отправляем...';

  try {
    const response = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values)
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Не удалось отправить заявку.');
    }

    form.reset();
    setMessage(data.message || 'Заявка успешно отправлена.', 'success');
  } catch (error) {
    setMessage(error.message, 'error');
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = 'Отправить';
  }
});
