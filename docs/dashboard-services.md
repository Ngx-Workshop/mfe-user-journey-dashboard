# Dashboard data and service plan

The [dashboard designs](https://www.figma.com/design/v0kXPnSMndXtWj4t5h24c0/?node-id=3-2933) show ten widgets.
The Angular remote currently uses [DashboardData](../src/app/dashboard.data.ts) for example data and browser storage. Only the signed-in profile identifier comes from the shell. None of the proposed endpoints below are called by this implementation.

## Proposed service changes

| Repository | Change | Needed by the dashboard |
| --- | --- | --- |
| `service-bff-ngx-workshop` | Add an authenticated dashboard controller and aggregate read model. The current app controller exposes MFE discovery. | Compose the learner's visible widgets with bounded parallel reads. Return partial results and per-widget failures so a failed assessment request can be retried independently. |
| `service-user-metadata` | Add per-user dashboard preferences, ordered widget instances and sizes, timer duration, goal and time zone. Add private task lists, notes and bookmarks with stable IDs. | Save and restore layouts across devices. Keep content independent of placement. Removing a card must preserve the underlying records. A duplicate task list gets its own ID and initial copy. |
| `service-user-metadata` | Extend workshop progress and coding-lab attempt summaries with last activity timestamps and resume targets. | Continue learning, subject progress, recent activity and coding labs. Reuse viewed pages, page counts, eligible workshops, attempt status and saved revisions. |
| `service-document` | Supply published lesson duration estimates and resolve live titles for bookmarked or resumed content. | Display the lesson title, parent workshop, estimated minutes and correct outline or reader destination. Indicate archived content. |
| `service-coding-labs` | Reuse published lab reads. Add a batch projection for visible lab IDs and versions if the catalog lacks language or title fields. | Join learner attempts to published titles, language and retry eligibility. Expose public test totals only. |
| `service-assessment-test` | Reuse learner catalog and history. Supply a compact next-action and result projection where missing. | Identify an eligible subject to unlock, in-progress attempts and recent scores. Include subject, test and attempt IDs for routing. |
| New `service-learning-activity` | Record deduplicated activity events and active study intervals. Return a time-ordered feed and daily minute totals. | Weekly goal, recent activity and optional focus session history. This can start as a module of `service-user-metadata` if separate deployment is unnecessary. |

No new authentication or navigation service is needed. Use the existing authenticated session and shell rail. The focus countdown itself runs locally.

## What already exists

These controller paths are relative to the owning services. Preserve the existing public gateway prefixes.

| Owner | Existing reads | Use |
| --- | --- | --- |
| User metadata | `GET user-metadata/workshop-progress` | Sections, eligible workshops, viewed page IDs, page totals and ordered journey entries. Count lessons separately from graded assignments. |
| User metadata | `GET user-metadata/coding-lab-attempts` | Owned lab attempts. Select the latest open draft or retry candidate. Exclude solution code from summaries. |
| Coding labs | `GET published-labs` and `GET published-labs/:labId` | Published challenge metadata. |
| Assessments | `GET assessment-test/learner/catalog` and `GET assessment-test/learner/history` | Eligible assessments and owned attempts. |
| Documents | `GET workshop/workshops` and `GET workshop/:objectId` | Resolve accessible workshop and lesson metadata. |

## Suggested delivery order

1. Add versioned layout persistence and private content in user metadata. Provide `GET /api/dashboard` and `PUT /api/dashboard/layout` through the BFF. Derive the user from the authenticated request. Distinguish a missing layout (welcome) from a saved empty array (cleared). Reject stale writes with a revision conflict and keep the local draft available for retry.
2. Add task, note, bookmark and goal mutations under `/api/dashboard`. Validate lengths, widget types, widths and ownership. An exported layout contains configuration only. Never upload local example tasks or notes automatically.
3. Populate the read model from existing learner endpoints. Return resource IDs, status codes, counts and timestamps. Let the MFE format labels and construct allowed links such as `/workshops/overview?workshop=…&page=…`, `/coding-labs/attempts/:id` and `/take-assessment-test/results/:id`. Handle withdrawn and locked resources explicitly.
4. Instrument Workshops, Coding Labs and Assessments for active study intervals. Exclude idle and background time, merge overlapping tabs and avoid counting a timer twice. Group minutes by the learner's local Monday–Sunday week. Use idempotent event IDs for lesson views, draft saves and assessment completions. Never include answers, code or private note text in events.
5. Publish typed contracts, then replace the synchronous adapter with cancellable reads and serialized writes. Check two-account isolation, cross-device conflicts, empty history, time-zone boundaries, partial outages and real shell navigation before removing fixtures.
