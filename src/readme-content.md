# Questlog

[![CI](https://github.com/valentinpetrov420/questlog/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/valentinpetrov420/questlog/actions/workflows/ci.yml)

A productivity tool built on a flat node architecture, inspired by Notion. 
Any node can be a page or a task, enabling recursive nesting and shareable public links.
Built as a daily-iterated React project with Firebase as the backend.

<!-- hide:start -->
Demo: https://questlog-tan-seven.vercel.app/

![Desktop dashboard view](docs/screenshots/desktop-dashboard.png)
![Mobile sidebar view](docs/screenshots/mobile-sidebar.png)
![Mobile dashboard view](docs/screenshots/mobile-dashboard.png)
<!-- hide:end -->

## Stack

React - TypeScript - Vite - React Router - Firebase (Auth + Firestore) - Vitest - ESLint (jsx-a11y)

## Features

- Google OAuth authentication branch with Firebase persistence.
- Guest Mode branch with localStorage persistence. (changing nodes to public/sharing and cross-device persistence require login):
    - Logging in with Google as a guest will migrate the lists over into firebase.
- Full CRUD for nodes (pages and tasks).
- Flat node collection with parentId relationships, hydrated client-side.
- Search and filtering.
- Sidebar navigation.
- Keyboard shortcuts palette.
- Network error handling for node creation, edits, deletion, task reset and page promotion.
- Shareable public node URLs, visibility toggle per node.
- Multiple node types beyond todo (heading, separator, others in the future).
- README.md imported into About Page
- Breadcrumb navigation for nested nodes.
- Any task node promotable to a page with its own /:nodeId.
- Ownership gating - actions hidden from non-owners.
- Dark/light theme with persistence.
- Responsive layout for desktop and mobile devices.
- Drag-and-drop reordering for lists and list items.
- Progress bar for quick task progress scanning.
- Reset all completed tasks in a list with one click.
- Automated test suite with Vitest (see below).
- Accessibility: eslint jsx-a11y rules, vitest-axe setup, keyboard-navigable buttons and PopOver menus with Escape-to-close, focus return and aria labels.
- Skeleton loading states replacing plain text loading.
- Reusable input validation system:
    - Empty input validation.
    - Maximum length validation.
- Pin, archive, restore. 
- Pinned lists with automatic next-task highlighting.
- Dynamic list sorting:
    - Recently created.
    - Custom order.
    - Recently updated.
    - Alphabetical.
    - Archived.
- Route-guarded navigation with auth-aware redirects.
- Dev-only network latency simulation.
- Build-time changelog generated from git commit history.
- CI:
    - typecheck.
    - tests (including Firestore emulator).
    - eslint (including jsx-a11y).

## Keybinds

- ALT+N to create new page/list.
- ALT+K to focus the sidebar's search input field.
- CTRL+K to toggle command palette.

## Automated testing with Vitest

- Component tests for ProgressBar, PopOver, CreateListForm, List, List Item, SideBar and /:id Page (covering permissions per auth mode, drag-and-drop reorder, breadcrumbs, skeleton and 404 states).
- Accessibility linting with eslint-plugin-jsx-a11y and vitest-axe setup.
- Unit tests for localStorageService and firestoreService CRUD, reordering, task resets and recursive deletion.
- Firestore emulation testing.
- NodesContext tests covering authenticated and guest mode hydration and node operations including creation, editing, deletion, archiving/restoring, pinning, visibility, child toggling, task promotion/resetting, and validation/guard paths.
- CI runs the complete test suite alongside TypeScript/eslint checks.

<!-- hide:start -->
## How to run it locally

```
git clone https://github.com/valentinpetrov420/questlog.git
cd questlog
npm install
npm run generate:changelog
npm run dev
```

<!-- hide:end -->

# Future ideas

## Reliability & UX

- Expand network error handling to all CRUD operations.
- Simulated network failure in DevPanel (latency exists, failure does not).
- Better offline and reconnection handling.
- Streaks of completed tasks.
- Untouched nodes for a few days prompt a suggestion to break tasks down.

## Architecture

- Firestore offline persistence to reduce refresh traffic.
- Parent node updatedAt propagation when children are mutated.

## Features

- Collaborative lists.
- Templates.
- Guest Mode data to Firebase data migration on login.
- Command Palette with/and keyboard shortcuts.
- Export/Import data.
- Image nodes.

## DevPanel

- Simulated network failures.
- Test data generation.