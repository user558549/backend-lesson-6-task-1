const requestsBody = document.querySelector('#requestsBody');
const emptyState = document.querySelector('#emptyState');
const searchInput = document.querySelector('#searchInput');
const limitSelect = document.querySelector('#limitSelect');
const paginationInfo = document.querySelector('#paginationInfo');
const prevPageButton = document.querySelector('#prevPage');
const nextPageButton = document.querySelector('#nextPage');
const logoutButton = document.querySelector('#logoutButton');
const operatorEmail = document.querySelector('#operatorEmail');

const state = {
  page: 1,
  limit: 10,
  totalPages: 1,
  search: '',
  sortBy: 'createdAt',
  sortOrder: 'desc'
};

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDate(value) {
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value));
}

function buildQuery() {
  const params = new URLSearchParams({
    page: state.page,
    limit: state.limit,
    search: state.search,
    sortBy: state.sortBy,
    sortOrder: state.sortOrder
  });

  return params.toString();
}

function renderRows(items) {
  requestsBody.innerHTML = items
    .map(
      (item) => `
        <tr>
          <td class="nowrap">${formatDate(item.createdAt)}</td>
          <td>${escapeHtml(item.fullName)}</td>
          <td class="nowrap">${escapeHtml(item.phone)}</td>
          <td>${escapeHtml(item.problem) || '<span class="hint">Не указано</span>'}</td>
        </tr>
      `
    )
    .join('');

  emptyState.hidden = items.length > 0;
}

function updateSortHeaders() {
  document.querySelectorAll('th.sortable').forEach((header) => {
    const suffix = header.dataset.sort === state.sortBy ? (state.sortOrder === 'asc' ? ' ↑' : ' ↓') : '';
    header.textContent = header.textContent.replace(/\s[↑↓]$/, '') + suffix;
  });
}

function updatePagination(total, totalPages) {
  state.totalPages = totalPages;
  paginationInfo.textContent = `Страница ${state.page} из ${totalPages}. Всего заявок: ${total}`;
  prevPageButton.disabled = state.page <= 1;
  nextPageButton.disabled = state.page >= totalPages;
}

async function loadRequests() {
  requestsBody.innerHTML = '<tr><td colspan="4">Загрузка...</td></tr>';

  try {
    const response = await fetch(`/api/requests?${buildQuery()}`);

    if (response.status === 401) {
      window.location.href = '/login';
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Не удалось загрузить заявки.');
    }

    renderRows(data.items);
    updatePagination(data.total, data.totalPages);
    updateSortHeaders();
  } catch (error) {
    requestsBody.innerHTML = `<tr><td colspan="4">${escapeHtml(error.message)}</td></tr>`;
    emptyState.hidden = true;
  }
}

async function loadOperator() {
  try {
    const response = await fetch('/api/me');
    if (!response.ok) return;

    const data = await response.json();
    operatorEmail.textContent = `Вы вошли как ${data.email}`;
  } catch (error) {
    operatorEmail.textContent = '';
  }
}

let searchTimer;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = searchInput.value.trim();
    state.page = 1;
    loadRequests();
  }, 300);
});

limitSelect.addEventListener('change', () => {
  state.limit = Number(limitSelect.value);
  state.page = 1;
  loadRequests();
});

prevPageButton.addEventListener('click', () => {
  if (state.page > 1) {
    state.page -= 1;
    loadRequests();
  }
});

nextPageButton.addEventListener('click', () => {
  if (state.page < state.totalPages) {
    state.page += 1;
    loadRequests();
  }
});

document.querySelectorAll('th.sortable').forEach((header) => {
  header.addEventListener('click', () => {
    const nextSortBy = header.dataset.sort;

    if (state.sortBy === nextSortBy) {
      state.sortOrder = state.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      state.sortBy = nextSortBy;
      state.sortOrder = 'asc';
    }

    state.page = 1;
    loadRequests();
  });
});

logoutButton.addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  window.location.href = '/login';
});

loadOperator();
loadRequests();
