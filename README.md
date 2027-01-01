# DailyTasks 2.0

A lightweight Persian (RTL) task manager built with plain HTML, CSS, and JavaScript. No framework, build step, package installation, or backend is required.

## Features

- Add, edit, complete, and delete tasks
- Set task priority (low, medium, high)
- Search tasks by title
- Filter all, active, and completed tasks
- View total, completed, remaining, and currently visible task counts
- Remove completed tasks in one action (with confirmation)
- Light and dark themes, saved between visits
- Automatic local browser storage
- Responsive layout and keyboard-accessible controls
- Backward-compatible loading of tasks saved by the earlier DailyTasks version

## Run locally

Open `index.html` in a modern browser. No installation is required.

## Deploy with GitHub Pages

1. Push the project files to the root of the repository's `main` branch.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select `main` and `/(root)`, then save.

## Data storage

Tasks and theme preference are stored in the current browser using `localStorage`. Data is not synchronized between devices or browsers. Clearing browser site data can remove saved tasks. Export/import and cloud sync are not included.

## Technology

- HTML5
- CSS3
- Vanilla JavaScript
- Browser `localStorage`
