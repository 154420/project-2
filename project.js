const form = document.getElementById("expense-form");
const budgetForm = document.getElementById("budget-form");
const nameInput = document.getElementById("name");
const amountInput = document.getElementById("amount");
const budgetInput = document.getElementById("budget");
const resetAllBtn = document.getElementById("reset-all");
const expenseList = document.getElementById("expense-list");
const totalEl = document.getElementById("total");
const expenseCountEl = document.getElementById("expense-count");
const avgExpenseEl = document.getElementById("avg-expense");
const budgetTotalEl = document.getElementById("budget-total");
const budgetRemainingEl = document.getElementById("budget-remaining");

const STORAGE_KEY = "expense_tracker_items";
const BUDGET_STORAGE_KEY = "expense_tracker_budget";

let expenses = normalizeExpenses(loadExpenses());
let budget = loadBudget();
render();

if (budgetInput) {
  budgetInput.value = budget > 0 ? String(budget) : "";
}

/* ── Add Expense ─────────────────────────────────────────────── */

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = nameInput.value.trim();
  const amount = Number.parseFloat(amountInput.value);

  if (!name || !Number.isFinite(amount) || amount < 0) {
    return;
  }

  expenses.push({
    id: generateId(),
    name,
    amount,
    date: new Date().toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  });

  saveExpenses();
  render();
  form.reset();
  nameInput.focus();
});

if (budgetForm) {
  budgetForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const nextBudget = Number.parseFloat(budgetInput.value);
    if (!Number.isFinite(nextBudget) || nextBudget < 0) {
      return;
    }

    budget = nextBudget;
    saveBudget();
    render();
  });
}

if (resetAllBtn) {
  resetAllBtn.addEventListener("click", () => {
    expenses = [];
    budget = 0;
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(BUDGET_STORAGE_KEY);

    if (budgetInput) {
      budgetInput.value = "";
    }

    form.reset();
    render();
    nameInput.focus();
  });
}

/* ── Delete Expense ──────────────────────────────────────────── */

function deleteExpense(id) {
  expenses = expenses.filter((expense) => expense.id !== id);
  saveExpenses();
  render();
}

/* ── Render ──────────────────────────────────────────────────── */

function render() {
  expenseList.innerHTML = "";

  let total = 0;

  for (const expense of expenses) {
    total += expense.amount;

    const item = document.createElement("li");
    item.className = "expense-item";

    const info = document.createElement("div");

    const nameEl = document.createElement("strong");
    nameEl.textContent = expense.name;

    const dateEl = document.createElement("p");
    dateEl.className = "expense-meta";
    dateEl.textContent = expense.date;

    info.append(nameEl, dateEl);

    const actions = document.createElement("div");
    actions.className = "expense-actions";

    const amountEl = document.createElement("span");
    amountEl.className = "expense-amount";
    amountEl.textContent = formatCurrency(expense.amount);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.type = "button";
    deleteBtn.setAttribute("aria-label", `Delete ${expense.name}`);
    deleteBtn.addEventListener("click", () => deleteExpense(expense.id));

    actions.append(amountEl, deleteBtn);
    item.append(info, actions);
    expenseList.appendChild(item);
  }

  updateSummary(total);
}

function updateSummary(total) {
  const safeTotal = Number.isFinite(total) ? total : 0;
  const safeBudget = Number.isFinite(budget) ? budget : 0;
  const remaining = safeBudget - safeTotal;

  totalEl.textContent = formatCurrency(safeTotal);

  const count = expenses.length;
  if (expenseCountEl) {
    expenseCountEl.textContent = String(count);
  }

  if (avgExpenseEl) {
    const average = count === 0 ? 0 : safeTotal / count;
    avgExpenseEl.textContent = formatCurrency(average);
  }

  if (budgetTotalEl) {
    budgetTotalEl.textContent = formatCurrency(safeBudget);
  }

  if (budgetRemainingEl) {
    budgetRemainingEl.textContent = formatCurrency(remaining);
    budgetRemainingEl.classList.toggle("over-budget", remaining < 0);
  }
}

/* ── Storage ─────────────────────────────────────────────────── */

function loadExpenses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function loadBudget() {
  try {
    const raw = localStorage.getItem(BUDGET_STORAGE_KEY);
    if (raw === null) {
      return 0;
    }
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBudget() {
  localStorage.setItem(BUDGET_STORAGE_KEY, String(budget));
}

/* ── Helpers ─────────────────────────────────────────────────── */

function normalizeExpenses(list) {
  return list
    .filter((item) => item && typeof item.name === "string")
    .map((item) => ({
      id: item.id || generateId(),
      name: item.name.trim(),
      amount: Number.parseFloat(item.amount) || 0,
      date:
        item.date ||
        new Date().toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
    }));
}

function generateId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `exp_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
}

function formatCurrency(value) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}
