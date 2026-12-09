# Planee — Botanical Daily Planner

[![CI/CD Pipeline](https://github.com/kritikatripathi03/planee/actions/workflows/deploy.yml/badge.svg)](https://github.com/kritikatripathi03/planee/actions/workflows/deploy.yml)
[![Live App on AWS Amplify](https://img.shields.io/badge/Live-AWS%20Amplify-52745B?logo=aws-amplify&logoColor=white)](https://main.d3ju1mpjuhkqin.amplifyapp.com/)

Planee is a clean, botanical minimal daily planner built with vanilla HTML, CSS, JavaScript, and **Firebase Firestore** cloud sync (with automatic local storage fallback in Guest Mode).

---

## Visual Aesthetic & Themes

Designed with **Inter** and **DM Sans** typography, soft shadows, rounded surfaces, custom theme-matched dropdown menus, and **zero purple**:

- **Light**: Botanical sage canvas (`#F5F7F2`), soft sage sidebar (`#EEF2E9`), white cards (`#FFFFFF`), forest green actions (`#52745B`).
- **Dark**: Deep botanical moss (`#202922` canvas, `#263229` sidebar, `#29362D` cards, `#91B69A` sage accents).
- **Black**: Obsidian true-black surfaces (`#080908` canvas, `#0F1010` sidebar, `#141515` cards) retaining the green action buttons and semantic accents.

Click the header theme pill to cycle **Light → Dark → Black → Light** (saved in `localStorage`, with system theme fallback on first visit).

---

## Key Features

- **Daily Planner Dashboard**:
  - Time-based **Welcome Hero** with today's date, daily progress ring, and an **Up Next** task preview.
  - **Quick-Add Composer** with notebook picker, priority selector, date presets (`Today`, `Tomorrow`, `Next week`), and custom due date.
  - **Interactive Monthly Calendar** with task status dots (`open`, `overdue`, `done`):
    - **Single click** selects a day as the quick-add due date and default modal date.
    - **Double click** toggles workspace filtering to tasks due on that date.
- **3 Workspace Views** (Board default):
  - **Board (Kanban)**: Columns for **To Do**, **In Progress**, and **Completed**, with inline status dropdowns, per-card quick delete, and a column **Clear all** button for completed tasks.
  - **List**: Grouped sections (`Overdue`, `Today`, `Upcoming`, `Completed`) with inline actions and `Clear all`.
  - **Timeline**: Chronological day-by-day task agenda.
- **Notebooks & Filtering**:
  - Smart views (`All Tasks`, `Today`, `Upcoming`, `Overdue`, `Completed`) + custom color-coded notebooks (`Personal`, `Office Work`, `Learning & Study`, `Shopping & Errands`, `Health & Fitness`, plus custom notebooks).
  - Live search, status pills (`All`, `Active`, `Completed`), priority filter, and multi-mode sorting.
- **Task Details & Checklists**: Subtasks with progress counters, descriptions, due times, tags, and an in-app confirmation modal (`#confirm-modal`) for deletions.
- **Keyboard Shortcuts**:
  - `/` — Focus search bar
  - `N` — Open New Task modal
  - `Esc` — Close open dropdown menus, confirmation dialog, or modals

---

## Running Locally

### Option 1: Full Cloud Sync with Google Sign-In (Recommended)
Google OAuth popups require an HTTP origin (`localhost:8080`). Start the zero-dependency Node server:

```bash
npm start
# or
node server.js
```

Then open [http://localhost:8080](http://localhost:8080) and click **Continue with Google** (or **Continue as Guest**).

### Option 2: Instant Offline Guest Mode
Open [index.html](file:///Users/kritikatripathi/Documents/projects/planee/index.html) directly in a browser and click **Continue as Guest** for local browser persistence via `localStorage`.

---

## Firebase Setup & Security Rules

| Property | Value |
|---|---|
| **Project ID** | `planee-b3710` |
| **Database** | Cloud Firestore |
| **SDK** | Firebase JS SDK v10 (`compat` CDN) |

Recommended per-user Firestore rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## Deployment & CI/CD

- **Hosting**: Deployed statically via **AWS Amplify Hosting** connected to `main` using [amplify.yml](file:///Users/kritikatripathi/Documents/projects/planee/amplify.yml).
- **CI Pipeline**: [.github/workflows/deploy.yml](file:///Users/kritikatripathi/Documents/projects/planee/.github/workflows/deploy.yml) runs `node --check` syntax checks on all JavaScript files, verifies core static assets on pushes/PRs to `main`, and updates the GitHub `Production` environment status.

---

## Project Structure

```text
planee/
├── index.html                  # App shell, bento planner layout, modals
├── css/
│   └── styles.css              # Light / Dark / Black design tokens & components
├── js/
│   ├── firebase-config.js      # Firebase initialisation & auth/Firestore setup
│   ├── store.js                # Dual Firestore / localStorage task & notebook store
│   ├── ui.js                   # View renderers, calendar, and custom dropdown portal
│   └── app.js                  # State management, shortcuts, modals, theme switcher
├── .github/workflows/
│   └── deploy.yml              # GitHub Actions syntax/asset checks & deploy status
├── amplify.yml                 # AWS Amplify static hosting spec
├── server.js                   # Zero-dependency local HTTP server (port 8080)
├── package.json                # Metadata & local run scripts
└── README.md                   # Project documentation
```
