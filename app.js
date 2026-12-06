"use strict";

const STORAGE_KEY = "sawalan-budget-transactions-v1";
const form = document.querySelector("#transaction-form");
const descriptionInput = document.querySelector("#description");
const amountInput = document.querySelector("#amount");
const typeInput = document.querySelector("#type");
const dateInput = document.querySelector("#date");
const filterInput = document.querySelector("#filter");
const list = document.querySelector("#transaction-list");
const message = document.querySelector("#form-message");

let transactions = loadTransactions();

function todayLocal() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

dateInput.value = todayLocal();
document.querySelector("#year").textContent = new Date().getFullYear();

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) =>
      item && typeof item.id === "string" &&
      typeof item.description === "string" &&
      Number.isSafeInteger(item.amount) && item.amount > 0 &&
      ["income", "expense"].includes(item.type) &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    );
  } catch {
    return [];
  }
}

function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    return true;
  } catch {
    message.textContent = "Impossible d'enregistrer les données dans ce navigateur.";
    return false;
  }
}

function formatMoney(amount) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(amount) + " GNF";
}

function formatDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR").format(new Date(year, month - 1, day));
}

function updateSummary() {
  const income = transactions.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const expense = transactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
  document.querySelector("#balance").textContent = formatMoney(income - expense);
  document.querySelector("#income-total").textContent = formatMoney(income);
  document.querySelector("#expense-total").textContent = formatMoney(expense);
  document.querySelector("#transaction-count").textContent = transactions.length + (transactions.length > 1 ? " opérations" : " opération");
}

function renderTransactions() {
  const filter = filterInput.value;
  const visible = transactions
    .filter((item) => filter === "all" || item.type === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  list.replaceChildren();
  if (visible.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "empty-state";
    cell.textContent = transactions.length ? "Aucune opération dans cette catégorie." : "Aucune opération pour le moment.";
    row.append(cell);
    list.append(row);
  } else {
    for (const item of visible) {
      const row = document.createElement("tr");
      const dateCell = document.createElement("td");
      dateCell.textContent = formatDate(item.date);
      const descriptionCell = document.createElement("td");
      descriptionCell.textContent = item.description;
      const typeCell = document.createElement("td");
      const pill = document.createElement("span");
      pill.className = "type-pill " + (item.type === "income" ? "type-income" : "type-expense");
      pill.textContent = item.type === "income" ? "Recette" : "Dépense";
      typeCell.append(pill);
      const amountCell = document.createElement("td");
      amountCell.className = "amount-cell";
      amountCell.textContent = (item.type === "expense" ? "− " : "+ ") + formatMoney(item.amount);
      const actionCell = document.createElement("td");
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-button";
      remove.textContent = "Supprimer";
      remove.setAttribute("aria-label", "Supprimer " + item.description);
      remove.addEventListener("click", () => removeTransaction(item.id));
      actionCell.append(remove);
      row.append(dateCell, descriptionCell, typeCell, amountCell, actionCell);
      list.append(row);
    }
  }
  updateSummary();
}

function removeTransaction(id) {
  transactions = transactions.filter((item) => item.id !== id);
  if (saveTransactions()) renderTransactions();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const date = dateInput.value;
  if (!description || !Number.isSafeInteger(amount) || amount <= 0 || !date) {
    message.textContent = "Vérifiez la description, le montant entier et la date.";
    return;
  }
  transactions.push({
    id: (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
    description,
    amount,
    type: typeInput.value,
    date
  });
  if (saveTransactions()) {
    form.reset();
    dateInput.value = todayLocal();
    typeInput.value = "income";
    message.textContent = "Opération enregistrée.";
    renderTransactions();
    descriptionInput.focus();
  }
});

filterInput.addEventListener("change", renderTransactions);

function parseCsvRecords(text) {
  const records = [];
  let row = [];
  let field = "";
  let quoted = false;
  const input = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === ";") {
      row.push(field);
      field = "";
    } else if (char.charCodeAt(0) === 10 || char.charCodeAt(0) === 13) {
      if (char.charCodeAt(0) === 13 && input.charCodeAt(i + 1) === 10) i += 1;
      row.push(field);
      if (row.some((value) => value.length > 0)) records.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (quoted) throw new Error("Le fichier CSV contient un champ entre guillemets non terminé.");
  row.push(field);
  if (row.some((value) => value.length > 0)) records.push(row);
  return records;
}

function isValidDate(value) {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

document.querySelector("#import-button").addEventListener("click", () => {
  document.querySelector("#import-file").click();
});

document.querySelector("#import-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const records = parseCsvRecords(await file.text());
    const expectedHeader = ["Date", "Description", "Type", "Montant (GNF)"];
    if (!records.length || records[0].length !== expectedHeader.length ||
        !expectedHeader.every((value, index) => records[0][index].trim() === value)) {
      throw new Error("Colonnes invalides. Utilisez un fichier exporté depuis SAWALAN Budget.");
    }

    const imported = records.slice(1).map((row, index) => {
      if (row.length !== 4) throw new Error("Ligne " + (index + 2) + " : nombre de colonnes incorrect.");
      const [date, descriptionRaw, typeRaw, amountRaw] = row;
      const description = descriptionRaw.trim();
      const type = typeRaw.trim() === "Recette" ? "income" : typeRaw.trim() === "Dépense" ? "expense" : null;
      const amount = Number(amountRaw.trim());
      if (!isValidDate(date.trim()) || !description || description.length > 80 ||
          !type || !/^\\d+$/.test(amountRaw.trim()) || !Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Ligne " + (index + 2) + " : date, description, type ou montant invalide.");
      }
      return {
        id: (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
        date: date.trim(),
        description,
        type,
        amount
      };
    });

    if (!imported.length) throw new Error("Le fichier ne contient aucune opération à importer.");
    if (!window.confirm("Importer " + imported.length + " opération(s) ? Les opérations existantes seront conservées.")) return;

    const previous = transactions;
    transactions = [...transactions, ...imported];
    if (saveTransactions()) {
      message.textContent = imported.length + " opération(s) importée(s) avec succès.";
      renderTransactions();
    } else {
      transactions = previous;
      renderTransactions();
    }
  } catch (error) {
    message.textContent = error.message || "Impossible de lire ce fichier CSV.";
  } finally {
    event.target.value = "";
  }
});

document.querySelector("#export-button").addEventListener("click", () => {
  const rows = [["Date", "Description", "Type", "Montant (GNF)"], ...transactions.map((item) => [item.date, item.description, item.type === "income" ? "Recette" : "Dépense", item.amount])];
  const csv = rows.map((row) => row.map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(";")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "sawalan-budget-export.csv";
  link.click();
  URL.revokeObjectURL(url);
});

document.querySelector("#clear-button").addEventListener("click", () => {
  if (!transactions.length) return;
  if (window.confirm("Effacer définitivement toutes les opérations enregistrées dans ce navigateur ?")) {
    transactions = [];
    if (saveTransactions()) {
      message.textContent = "Toutes les opérations ont été effacées.";
      renderTransactions();
    }
  }
});

renderTransactions();