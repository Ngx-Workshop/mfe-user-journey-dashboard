# Dashboard<br><sup>MFE User Journey - Learner</sup>

## Build toolchain compatibility

Keep `@angular-devkit/build-angular` pinned to `21.2.26` and the npm webpack
override at `5.105.2`. Builder `21.2.28` uses webpack `5.112.0`, whose federation
identifiers break `license-webpack-plugin@4.0.2` with an undefined `trim` error.
Both pins keep one compatible webpack runtime. Keep license extraction enabled;
validate a normal production build and non-empty `3rdpartylicenses.txt` before
removing these pins after an upstream fix.
Regenerate the lockfile with CI's Node 22/npm 10, then verify with `npm ci`;
npm 11 can omit optional peer entries required by npm 10.

<img src="https://github.com/Ngx-Workshop/.github/blob/main/readme-assets/angular-gradient-wordmark.gif?raw=true" height="132" alt="Angular Logo" /> <img src="https://github.com/Ngx-Workshop/.github/blob/main/readme-assets/module-federation-logo.svg?raw=true" height="132" style="max-width: 100%;height: 132px;" alt="Module Federation" />

Angular micro-frontend (remote) for the **Learner Dashboard** user journey in the NGX Workshop ecosystem.

Angular 21 standalone micro-frontend that exposes a dashboard experience as a Module Federation remote for NGX Workshop. It ships a dynamic widget orchestrator (drag-drop grid, lazy-loaded widgets, inter-widget event bus) and exposes both the shell component and route config under the remote name `ngx-seed-mfe`.

## Getting Started

- Prereqs: Node 20+ and npm.
- Install: `npm install`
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

## Architectural Overview

- **Entry & Bootstrap**: [src/bootstrap.ts](src/bootstrap.ts#L1-L6) bootstraps the standalone App with providers from [src/app/app.config.ts](src/app/app.config.ts#L1-L17) (HTTP client, animations, zoneless CD).
- **App Shell**: [src/app/app.ts](src/app/app.ts#L1-L55) hosts the router/animations and wires the NGX user metadata service for auth/user context. Routes are defined in [src/app/app.routes.ts](src/app/app.routes.ts#L1-L13).
- **Module Federation**: [webpack.config.js](webpack.config.js#L1-L48) registers the remote as `ngx-seed-mfe`, exposing `./Component` and `./Routes`, sharing Angular, Material, RxJS, and the user metadata lib.
- **Widget Orchestrator Library**: exported via [src/app/widget-orchestrator/index.ts](src/app/widget-orchestrator/index.ts#L1-L24) and used by the demo dashboard.
  - Registry: [services/widget-registry.service.ts](src/app/widget-orchestrator/services/widget-registry.service.ts#L1-L132) validates/organizes widget definitions, categories, and lazy loading.
  - Orchestrator: [services/widget-orchestrator.service.ts](src/app/widget-orchestrator/services/widget-orchestrator.service.ts#L1-L191) owns widget lifecycle (create/load/destroy), configuration and data updates, and an event bus for inter-widget communication.
  - Dashboard UI: [components/widget-dashboard.component.ts](src/app/widget-orchestrator/components/widget-dashboard.component.ts#L1-L120) renders a drag-drop, resizable grid with menus to add/save/export layouts and grid helpers for snapping.
  - Container: [components/widget-container.component.ts](src/app/widget-orchestrator/components/widget-container.component.ts#L1-L130) provides per-widget chrome, actions (refresh/configure/remove), and error/loading boundaries before hosting the dynamic component instance.
  - Contracts: [interfaces/widget.interface.ts](src/app/widget-orchestrator/interfaces/widget.interface.ts#L1-L93) describe widget config, layout, appearance, data sources, permissions, and lifecycle hooks.
- **Sample Widgets**: See [src/app/widgets](src/app/widgets) for example implementations (graph, todo, tests info) used by the demo dashboard.

## Notes

- The released design system `21.0.11` owns scoped dashboard colors, typography,
  Material adapters and marked menu panels. Standalone bootstrap includes its
  document theme; federated routes inherit the host's selected family.
- Add Widget and Retry retain native Material command behavior with `ngxButton`
  and motion disabled. Icon/menu buttons remain Material controls: the published
  directive requires `MatButton`, not icon-button or menu-item implementations.
- Dynamic widget cards, loading/error boundaries and drag/resize placeholders
  retain their existing DOM, keyed instances, geometry and persistence. Static
  `NgxPanel` is not an equivalent for a lazy-loaded, resizable widget container.
- `NgxActionBar` requires a visible heading and introduces sticky/reflow behavior;
  it is not a drop-in equivalent for the existing compact icon toolbar/grid.
  Material toolbar and menus keep their keyboard interaction and overlay lifetime.
- Guarded standalone runtime diagnosis rendered the root outlet but no widget
  dashboard at `/`. The unchanged standalone configuration does not provide its
  router; the exposed host route is `overview` with the existing nested content.
  This is a source-characterized validation gap, not a mounted federation pass.

- Default dev server runs on port 4201; `publicHost` is set accordingly in [angular.json](angular.json#L40-L52).
- The orchestrator relies on Angular CDK drag-drop and Material components; these are shared/singleton via federation to avoid version drift across hosts/remotes.
