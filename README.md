# SAWALAN Budget

**SAWALAN Budget** is the first practical open-source project from **SAWALAN Digital**, the technology initiative of SAWALAN Group.

A lightweight, French-language budget tracker designed for small organisations, associations and independent activities.

## Features

- Record income and expenses in Guinean francs (GNF).
- View income, expenses and current balance.
- Filter the transaction history.
- Delete individual entries or clear all local data.
- Export the history as a CSV spreadsheet and import a previously exported backup.
- Continue working offline after the files have been opened.
- Store data locally in the browser; no financial information is sent to a server.

## Run the application

No installation, account or backend is required.

1. Download or clone this repository.
2. Open `index.html` in a modern web browser.
3. Add your first income or expense.

Your entries stay in the browser and device where they were created. They are not automatically synchronised between devices. Clearing browser site data can erase them, so export regular backups.

## Project structure

- `index.html` — accessible application structure.
- `styles.css` — responsive interface.
- `app.js` — transaction management, local storage and CSV export.
- `docs/TESTING.md` — manual and automated test instructions.
- `tests/budget.spec.js` — automated browser tests.
- `.github/workflows/validate.yml` — checks run on pushes and pull requests.
- `CONTRIBUTING.md` — contribution guidelines.

## Quality and privacy

The project is intentionally dependency-free. Do not enter sensitive financial information into a shared or public device. The application has not yet undergone an independent security audit and should not be treated as accounting or tax software.

## Run automated tests

Install the development dependencies and browser, then run the end-to-end suite:

```bash
npm install
npx playwright install chromium
npm test
```

## Contribute

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and run the checks in [docs/TESTING.md](docs/TESTING.md) before proposing a change.

## Licence

MIT. See [LICENSE](LICENSE).

---

Built by **SAWALAN Digital**.