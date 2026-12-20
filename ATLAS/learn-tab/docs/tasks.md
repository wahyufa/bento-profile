# ATLAS Learn tab — tasks

Source: *ATLAS Feature Requirements: Learn Tab (v2, for Wahyu)*, Zhi Chuen, 15 Dec 2026 (not copied into this repo).
Step 2 of the doc's workflow: clickable prototype of the new top bar and Learn page, then review with Glenn, PM and UI/UX.

## Done (15 Dec 2026)
- [x] `atlas-learn-prototype.html`: learner top bar Dashboard | Learn | Performance Analytics, and the Learn page.
  - Data from `../career-planner/assets/career-data.js` (roles, skills, paths, 38 content items), so the Learn tab and the Career Planner show the same plan. If the Career Planner admin has saved edits in this browser, they are used.
  - Quick resume (L-03): last activity with progress and Continue. Customer Service Essentials opens the real Courses prototype (`course-ux-prototypes/handover/`, lesson 4). Items without a cover show their type's illustration.
  - Due soon (L-04): items with a deadline, nearest first, beside quick resume (assumption: top of the page).
  - Learning pathways (L-13): overall pathway = the learner's Career Planner plan (Foundation → Role stages, done / now / later) with "Up next" and a link to My Career; skill-category pathways = the same items grouped by the skill tags on each item, with progress and an expandable list.
  - Activity types (L-05): two options to compare, switch in the prototype bar. Filter (proposed): chips filter the sections and search, chips stay pinned. Scroll (as in the doc): illustrated tiles that scroll to each section.
  - Sections per type: everything in the organisation, the learner's own items first (in progress, to do, later in plan, done, then available), 6 at a time with "Show all".
  - Cards (L-06): type, title, status, minutes, skill categories, progress bar (courses only), due date or where the item comes from.
  - Search (L-07) across all types (respects the chip filter), with no-results state and Clear.
  - L-08: "CBL in org: Off" removes CBL from the chips, tiles, sections, pathways, due list and search.
  - Empty states (L-10): New starter shows "You have not started anything yet" with a Start button and "Nothing due".
  - No job role (L-13): Foundation path plus items assigned through Groups, with a note.
  - "Today" top bar for comparison (L-02): the six current entries, as on demo.atlaslearn.ai and the other ATLAS prototypes.
- [x] 10 open questions for Zhi Chuen, shown where they apply (Open questions button; "Show on page" switches the learner when needed; "Discussed" is remembered in this browser).
- [x] Tested on localhost (port 5201, ATLAS root): all three learners, both type-button modes, CBL off, Today top bar, filter, search, no results, Show all, category pathway list, open questions and Show on page. No horizontal scroll at 375px in any view. No console errors.

## Rework after review: too packed, unclear hierarchy (15 Dec 2026)
Feedback from the user: the page felt packed and confusing, with no clear hierarchy, and the content area kept shrinking while scrolling.
Causes: about 225px pinned at the top (prototype bar, app bar, chips + search on two rows), every block the same white panel with similar headings, the same item shown up to five times, 12 question markers.
- [x] New default layout **Tabs (proposed)**: tabs inside Learn (For you, Courses, PALS courses, CBL role-plays, Assessments; arrow keys move between tabs). Search sits in the page header and searches the current tab (all types on For you).
- [x] For you = one focal block (continue, or start, with up to 3 due items beside it), then **Your pathway** as one progress bar + stepper + Up next, then **By skill** as rows with progress that expand to their activities.
- [x] Each type tab lists everything of that type (no "Show all"), the learner's own items first.
- [x] Only the app bar is sticky. The prototype bar scrolls away.
- [x] Question markers are hidden by default ("Question markers: Show" in the bar; "Show on page" turns them on and opens the right tab).
- [x] The one-page version from the doc stays under "Layout: One page (doc)", with tiles that scroll to each section (no longer pinned). The filter-chip option was removed: the tabs replace it.
- [x] Questions now 11: the scroll-vs-filter question became "tabs vs one page", plus a new one on the All courses page from the Courses handover.
- [x] Tested: tabs, arrow keys, search per tab and on For you, clear, By skill rows, Show on page (switches to the PALS tab), CBL off removes its tab, one-page layout, all learners; no horizontal scroll at 375px in 7 views; no console errors.

- [x] Pathway count now matches the stepper (option A, chosen by the user): only the Foundation and role stages count (Ayu: 6 of 12, was 6 of 13). Items assigned through Groups left the pathway and show under "Due and assigned" (renamed from "Due soon"): dated items first, then assigned items with no date, labelled "Assigned · <group>". A learner with no role sees "Foundation" as the pathway. Same rule in the one-page layout; questions "due" and "norole" updated.

- [x] Each type tab has its own card (user asked for cards that need not match across tabs). Shared rule: no type label on the cards, groups **Your learning** / **Explore** / **Completed (n)** (folded rows), same status words everywhere (L-06), no "Available" pill inside Explore.
  - Courses: cover cards like the All courses page in the Courses handover (cover tint by skill category; real cover for Customer Service Essentials), "Lesson 4 of 8" progress, Continue / Start / View course.
  - PALS: compact rows; Explore grouped by first skill category (Communication 8, Leadership 3, ...).
  - CBL: scenario cards (who you talk to, one-line situation, attempts and best score, Practise / Try again). Scenario lines and attempts are sample data written in this prototype, not in career-data.js.
  - Assessments: a table (length, status, when it opens or due, Start / Take); stacks into rows on mobile.
  - Search results and the one-page layout keep the mixed cards. Tested at 1280 and 375 for all three learners and CBL off; no console errors.

- [x] "Tab style" switch with three mockups for the user to choose (worry: the underline tabs may go unnoticed): **Tiles** (default; type illustration, count and a hint such as "1 due"; closest to L-05 "category buttons near the top"), **Pills** (segmented control with type icons), **Sidebar** (vertical list with hints on desktop, a pill row on mobile), plus the old **Underline** to compare. URL param `tabs=`. Arrow keys work in all four. No horizontal scroll at 375px; no console errors.

- [x] Tab style decided: **Pills** (the user liked the sidebar, but pills fit the overall structure better). The Tab style switch, tiles, sidebar and underline styles were removed; old `?tabs=` links fall back to pills. Tested at 1280 and 375, CBL off, one-page layout; no console errors.

- [x] Layout fixed to **tabs** (user decision): the Layout switch and the one-page version (resume/due panels, pathway cards, type tiles, Show all) were removed. The "layout" open question now asks Zhi to agree to tabs instead of the doc's one long page.
- [x] **CBL always on** (user decision): the "CBL in org" switch was removed. `kindsOn()` still respects an org setting (L-08), so it can come back if needed.
- [x] message-to-zhi.md updated to match (no one-page or CBL-off mention; tabs with their own cards).
- [x] Tested: all tabs, search and empty search, By skill rows, Show on page (norole), Today top bar; old links with `layout=doc` / `cbl=off` open the tabs with CBL on; no horizontal scroll at 375px; no console errors. (A first try lost the due-list helpers with the one-page code; restored.)

- [x] Courses tab: at most 3 courses per row (2 below 860px, 1 on mobile).

- [x] Less packed hierarchy on the type tabs: the repeated tab heading (icon + "Courses" + SCORM/xAPI description) is gone, so the levels are Learn -> pills -> Your learning / Explore -> cards. Section headings are now 19px with a count chip, with more room around them (32px under the pills, 44px between sections). Course covers no longer repeat the category; items in progress show only a deadline under the title (no "Started by you" / "In your plan"). Question markers moved to the first section heading. Same on all four tabs; tested at 1280 and 375, no console errors.

- [x] PALS tab redesigned (the row list felt dull): one **Recommended for you** card on top (due soonest, then assigned, then in progress, then a skill the learner's role needs), then **mastery cards** with a ring and level (Not started / Developing / Proficient), "Builds <skills>", Start / Continue. PALS limited to 6 in this prototype (p1, p2, p3, p5, p8, p13), filtered in the Learn page only; career-data.js is unchanged. Pathway (6 of 12), By skill and Due lists unchanged. Open question "progress" now asks whether PALS tracks mastery like this. Tested at 1280, 800 and 375; fixed the recommended card overlapping on mobile.

- [x] **My Career merged into Learn** (Zhi Chuen asked, 17 Dec 2026). The Career Planner learner side now lives in the Learn tabs; the My Career top-bar item goes away.
  - Tabs in two groups: For you · My path · My skills | Courses · PALS courses · CBL role-plays · Assessments. My path shows "1 due" when a renewal is due. The learning record opens from My path (`?tab=record`), not as its own tab.
  - **My path** (ported from L1): paths in order (done / now / renewal due / opens later), a "Renew your compliance" block, the current path card with done, open and locked stages, Choose-from stages with picks (pick, remove, filter by type and skill), and a Completed paths card.
  - **My skills** (ported from L2): role skills grouped by category with band vs target (these are now the skill-category pathways, L-13), how much of the plan in each category is done, other skills, a Phase 2 next-role teaser, and a skill detail dialog (completed, in your plan, more to explore).
  - **Learning record**: online and offline records with renewal status; filters All / Renewals / Offline.
  - **For you**: the "By skill" rows were replaced by a short "Your skills" summary (they repeated My skills); the pathway card links to My path; expired and soon-due renewals come first in Due and assigned; the hero shows a renewal ("Due again") or "Choose what to learn" when that is the next step.
  - **Learners** now match the Career Planner: Mid-path (`who=ayu`, old links work), Renewal due (nominated, compliance expired, Growth path open), New joiner, No role. Renewals use the path items' renew years and the completion dates.
  - **Simulate**: "Complete next item" and Reset in the yellow bar; Start then Continue on any item also completes it, with a message for a finished stage or path. Changes last until reload or until the learner is switched.
  - PALS in this prototype: 7 (p6 added for the renewal learner).
  - Open questions: 13. "pathway" now asks Zhi to confirm the merge; "catpath" points to My skills; new "scoring" (bands) and "renewal" (this phase or Phase 2).
  - Tested at 1280, 800 and 375 for all four learners on For you, My path, My skills, record and PALS (no horizontal scroll), the simulation from Mid-path to the end of the role path, pick / unpick / filters, renew (start, finish), search from My path, skill dialog, and Show on page for the new questions. No console errors.
  - The old Career Planner learner prototype is unchanged and still works on its own.

- [x] **My Career back as its own top-bar item** (user decision, 20 Dec 2026), still in the same prototype: Dashboard | Learn | My Career (New) | Performance Analytics. My Career has the Career Planner header (name, role, department, joined, plan % and paths complete) and its three tabs: My path, My skills, Learning record ("1 due" on renewals). Learn is back to five pills (For you + the four types); the pathway and skills cards on For you link into My Career. The record no longer has a back link (it is a tab). Open question "pathway" asks Zhi to confirm this merge; "types" now says the prototype keeps My Career. Tested: top-bar and tab navigation, links from For you, simulation, Show on page, all four learners at 375 and 800 with no horizontal scroll; no console errors.

## Next
- [ ] Review with Zhi Chuen, together with the Courses handover. Message draft in `docs/message-to-zhi.md`.
- [ ] L-12 (event tracking for page views, filter use and item starts) is not visible in a prototype; list the events in the handover spec.
- [ ] Not built: Dashboard changes (L-03 asks for quick resume there too; open question), admin views, activity players, Bites (on the Dashboard per the doc).
- [ ] Bahasa Indonesia labels: not done (same open question as the Career Planner).
- [x] Pushed (commit 3516673, 16 Dec 2026). Live and checked: /ATLAS/learn, /ATLAS/courses, /ATLAS/courses/admin redirect to their pages (200); assets load; docs/ stays off Vercel (404).
- [ ] Send the message to Zhi Chuen (docs/message-to-zhi.md).
