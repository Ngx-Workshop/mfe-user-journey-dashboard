# Dashboard data and services

The [dashboard](https://www.figma.com/design/v0kXPnSMndXtWj4t5h24c0/?node-id=3-2933) uses the signed-in learner's session for all ten widgets. [DashboardData](../src/app/dashboard.data.ts) calls the beta gateway. No example content is imported from local storage.

## Browser contract

The beta edge strips `/api` and sends dashboard requests to `service-bff-ngx-workshop` on port 3002. The session determines the owner. Clients never send a user ID.

| Method and path | Request | Response |
| --- | --- | --- |
| GET /api/dashboard | Optional IANA `zone` and optional `group` of learning, labs or assessments | State, seven daily minute totals, requested projections and an array of unavailable groups |
| PUT /api/dashboard/layout | Revision, ordered layout and lists for new copies | Updated dashboard state |
| PUT /api/dashboard/tasks | Revision and changed lists with stable task IDs | Updated state, including hidden lists |
| PUT /api/dashboard/note | Revision and up to 1,200 characters of text | Updated state |
| PUT /api/dashboard/bookmarks | Revision and workshop/page ID pairs | Updated state |
| PUT /api/dashboard/goal | Revision, weekly target and IANA zone | Updated state |
| POST /api/dashboard/activity | UUID event ID, end time in epoch milliseconds and 1–60 active seconds | 204, safe to repeat with the same ID |

A null layout is a first visit. An empty array means the learner cleared the layout. Layout imports and exports carry presentation settings only. A save increments the current revision. A stale write returns 409 and keeps the draft visible until the learner explicitly reloads. A network failure allows retry. Changing account destroys the scoped store and cancels subscriptions.

## Data ownership

| Owner | Responsibility |
| --- | --- |
| service-user-metadata | Stores layout, goals, timer settings, private content and intervals. Supplies progress for eligible lessons and a code-free lab summary. |
| service-bff-ngx-workshop | Composes visible widgets, handles group retries and projects only display fields and route IDs. |
| service-document | Existing published workshop and reading APIs provide titles, parent workshops and content used by the progress service for estimates. |
| service-coding-labs | Existing published catalog and version reads supply availability and language. Only public sample counts and the overall grade appear in the dashboard. |
| service-assessment-test | Existing learner catalog and history supply eligible tests, current attempts and results. The BFF omits answers. |
| mfe-shell-workshop | One activity clock across focused lesson, lab and assessment routes. Pauses on blur or hidden tabs and after one minute without input. The local focus timer never reports additional minutes. |
| mfe-user-journey-workshops | A rendered active lesson sends the existing seen command on revisits. Completed retakes remain read-only. |

Activity storage lives in user metadata. It merges overlapping intervals, splits them at local midnight and reports Monday–Sunday minutes. Raw intervals expire after ten days. This is best-effort study time and excludes offline history. Recent activity combines the latest visit per lesson and latest record per attempt. Repeated visits and saves update the corresponding entry. Existing progress has no historic visit times to backfill. Reading minutes are estimated from content at 200 words per minute when a visit is recorded.

## Delivery and verification

1. Deploy user metadata first. Confirm unique dashboard owner and interval owner/event indexes, plus interval expiry. Generated OpenAPI and TypeScript models are committed. npm publication is manual.
2. Deploy the BFF and beta proxy route, then the shell, Workshops and Dashboard. The Angular [contract](../src/app/generated/dashboard.contract.ts) mirrors the BFF. Both use a checked-in snapshot of the owner's generated DTOs until the package is published.
3. In beta, sign in with two test accounts. Check welcome versus cleared state, private content across sessions, two-tab revision conflicts, active lesson resume, archived links and group retries. Check weekly minutes across overlapping tabs. Avoid capturing private payloads in logs.

A fresh account starts empty. The dashboard requires a reachable authenticated gateway, including when served standalone. Live deployment and cross-service checks are separate from local automated tests.
