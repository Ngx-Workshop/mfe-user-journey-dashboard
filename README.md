# Learner dashboard

Angular 21 remote for the [Dashboard journey](https://www.figma.com/design/v0kXPnSMndXtWj4t5h24c0/?node-id=3-2933).
The shell provides navigation and the active Academy or Rewind theme.
The standalone entry renders the dashboard directly in Academy light.
Both federation entries use the same component. The route is `/dashboard/overview`.

## Learner data and behavior

First-time learners can apply the suggested layout or choose their own widgets. Choose **Edit layout → Layout options**
to see Getting started, the widget collection, layout import/export, restore or clear.
Use drag handles or arrow buttons to reorder. Changes stay in a draft until Save layout.
Clearing a dashboard keeps tasks, notes and learning history. A successful layout
import changes the draft only. The version 1 JSON format carries widget type, order,
width and optional session duration. It excludes learner content and account IDs.

The authenticated dashboard API supplies progress, labs, assessments, activity and bookmarks.
The server stores layout, tasks, goals and notes across devices. The focus timer runs
while mounted. Local examples are never uploaded. Standalone development requires
an authenticated gateway for `/api/dashboard`. See [dashboard services](docs/dashboard-services.md).

## Build toolchain compatibility

Keep `@angular-devkit/build-angular` pinned to `21.2.26` and the npm webpack
override at `5.105.2`. Builder `21.2.28` uses webpack `5.112.0`, whose federation
identifiers break `license-webpack-plugin@4.0.2` with an undefined `trim` error.
Both pins keep one compatible webpack runtime. Keep license extraction enabled;
validate a normal production build and non-empty `3rdpartylicenses.txt` before
removing these pins after an upstream fix.
Regenerate the lockfile with CI's Node 22/npm 10, then verify with `npm ci`;
npm 11 can omit optional peer entries required by npm 10.

## Getting Started

- Prereqs: Node 22 and npm 10.
- Install: `npm ci`
- Develop: `npm start` (serves on http://localhost:4201 with `remoteEntry.js`)
- Dev bundle (watch + static server): `npm run dev:bundle`
- Tests: `npm test`
- Build: `npm run build` (outputs to `dist/mfe-user-journey-dashboard`)

### Consuming as a remote

Add the remote to a host’s federation map:

```js
remotes: {
	'ngx-seed-mfe': 'ngx-seed-mfe@http://localhost:4201/remoteEntry.js',
}
```

Consume either the routed entry (`./Routes`) or the standalone component (`./Component`):

```ts
// Example route in a host
{
	path: 'dashboard',
	loadChildren: () => import('ngx-seed-mfe/Routes').then((m) => m.Routes),
}
```

## Implementation

- `DashboardPage` and `DashboardStore` coordinate responsive layout, edit and recovery states.
- `WidgetComponent`, `FlightComponent` and `FocusTimer` render the widgets and local Figma artwork.
- `SheetComponent` contains the widget library, settings and file review dialogs.
- Design-system 21.0.13 supplies theme tokens and button primitives. Angular Material and CDK provide checkboxes, menus and reordering.
- Keep the `dashboard/` artwork directory beside `remoteEntry.js` in the [static deployment](docs/static-deployment.md).
