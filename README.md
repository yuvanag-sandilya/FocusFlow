# Focus Flow

A personal study dashboard built with React, TypeScript and Vite. Developed and checked with Node 24.20 and npm 11.

## Local development

From this directory, install dependencies once with `npm ci`, then start the development server with `npm run dev -- --host 127.0.0.1`. Open the address Vite prints. Run `npm test` for timer, task lifecycle and scheduling tests and `npm run build` for a type check and production bundle. Use `npm run preview` to serve the built app.

Use the same browser and origin for each visit. Browser storage is separate for localhost, 127.0.0.1 and different ports. Use one tab at a time. This build has no account, server data or cloud sync.

## Where to start

- [App.tsx](src/app/App.tsx) owns the workspace shell and React Router routes. [Sidebar.tsx](src/app/Sidebar.tsx) shares navigation across a desktop rail and mobile drawer.
- [styles.css](src/styles.css) defines the global palette, theme overrides, typography and shared controls. Tailwind handles layout utilities. Feature styles live with the components they style. Motion respects reduced-motion preferences.
- [workspace.ts](src/data/workspace.ts) holds domain types and fixtures. [useWorkspace.ts](src/app/useWorkspace.ts) owns state above the routes and saves changes under `focus-flow.react.v1`. The prototype uses separate storage.
- [FocusPanel.tsx](src/features/focus/FocusPanel.tsx) and [Dial.tsx](src/features/focus/Dial.tsx) render the timer. [session.ts](src/features/focus/session.ts) contains pure timestamp math tested in [session.test.ts](tests/session.test.ts). Rendering frequency does not determine elapsed time.
- [TaskList.tsx](src/features/tasks/TaskList.tsx) filters by subject ID. The play control prepares a session. Press Start focus to begin timing.
- [Overview.tsx](src/features/dashboard/Overview.tsx) uses real recorded minutes and the active session. The initial subjects and tasks are examples. Focus and interruption totals start at zero. Finished sessions count toward their local end date.
- [Planner.tsx](src/features/planner/Planner.tsx) displays daily and weekly time blocks. [schedule.ts](src/features/planner/schedule.ts) handles local dates, overlap validation and upcoming items.
- [TimePicker.tsx](src/ui/TimePicker.tsx) shares three rolling wheels across custom focus, task estimates, daily goals and block durations. Use touch, scrolling, arrow keys or select a middle number to type. Planner start times use a 12-hour clock with AM and PM. Select hours, minutes or seconds and tap or drag on the dial, use the arrow keys or type the digits. Midnight is 12:00 AM and noon is 12:00 PM. Tasks and planner blocks allow 1 second to 6 hours, daily goals up to 24 hours, and custom focus up to 23 hours, 59 minutes and 59 seconds. Saved minute-based fields convert to seconds on load.

## Study workflow

Start from the dashboard to open the dedicated timer, or prepare a task by selecting its play button. Choose a wallpaper from the top left of the timer. The top right control opens the immersive layout. Press Escape to exit it.

Finishing a session saves focused time and each interruption. Completing a task is a separate choice. Completed tasks appear in their own tab and move to Archived after 30 local calendar days. Undo or restore to return them to Active.

In Planner, choose **Study** to use a subject’s colour and optionally link a task. Drag an unscheduled task to the timeline or select it to enter a date and time. **Fixed events** such as classes are grey, **Break** is green and **Other** is amber. These three types work without a subject. Saved exams and deadlines convert to fixed events.

Click a saved block to edit or remove it. Study blocks can also start a focus session and count toward planned study time. Focused and distracted minutes come from finished sessions for the selected period.

Choose **Every day** or **Pick days** to repeat a block. The first occurrence falls on or after the selected date. Repeats continue indefinitely unless you set an inclusive end date. To stop a series, open its first unwanted occurrence, select **This and future dates** and remove it. Earlier occurrences stay on the calendar. Blocks created by the old four-copy repeat option remain independent.

Drag a block to move it or drag its bottom grip to resize it. The preview shows the new start and end times in five-minute steps, inside the block or beside it when space is tight. Press Escape to cancel. Blocks stay within one day and cannot overlap. Drag back to **Unscheduled** or choose **Move to Unscheduled** in the editor to keep a block for later. Dragging, resizing or unscheduling a repeating block affects only that date.

Drag items within **Unscheduled** to change their order. The line shows where an item will land. You can also choose **Reorder**, use the arrows, then choose **Done**. This order is saved locally and leaves **My Tasks** unchanged.

## Deleting tasks

Use the trash icon on a task and confirm its name. Deletion is permanent for active, completed and archived tasks. Focus history and running sessions keep their original task details. The planner keeps linked blocks as separate events unless you select the option to remove them as well. Removing a single planner block by itself leaves the task intact.

## Subject folders

Click **My subjects** to open the folder grid. Use the adjacent arrow to show or hide the sidebar shortcuts without navigating. Only the navigation area scrolls.

Create a subject with a name, colour and icon. Open a folder for its tasks or use its three-dot button for editing, pinning, ordering, archiving and deletion. Drag folders to reorder them. Moving into or out of the pinned group changes pin status.

Archives retain tasks and scheduled blocks. If a new block overlaps a saved time, move the conflicting block before restoring. When deleting, choose where to transfer linked items or explicitly discard them. History keeps its original subject name. You must finish the active session before removing its subject.

## Artwork

The built-in image generation tool produced [the lake illustration](public/alpine-lake.jpg), exported as JPEG for the dashboard. The logo and timing dial use SVG.

<details>
<summary>Final image prompt</summary>

A panoramic 3:1 ultra-wide landscape illustration for a calm study app banner. NO text, no UI. Beautiful Japanese alpine lake travel poster, contemporary hand-painted gouache with screen printed grain texture, confident simple clean graphic shapes and intricate small brush details. A tiny red-hulled sailboat with bright ivory triangular sails floats on glassy sparkling turquoise blue water with reflected sails at 73% from left, 74% down. On the RIGHT exquisite layered blue alpine peaks with pale snow lit by warm sun, atmospheric misty blue foothills, deep ink navy pine forest headland reaching in from right frame, individual pine silhouettes at right edge and rocks. Wispy warm cream cumulus clouds, three tiny soaring birds. Bright serene airy pale powder blue sky. Wide low horizon 61% from top. Very important asymmetric composition: keep the entire LEFT HALF empty and very pale icy blue sky fading to white mist over pale water, ALL the subject detail, boat, mountains and trees on RIGHT HALF. Edge-to-edge art, limited palette of azure, cobalt blue, turquoise, dark petrol, cream, white. Sophisticated, inviting, sunlit. No lettering, borders, gradients of purple, people, or buildings.

</details>

The built-in image generation tool also produced [Kyoto dusk](public/twilight.jpg) and [Morning studio](public/studio.jpg). Both are local JPEG files.

<details>
<summary>Kyoto dusk prompt</summary>

Wide landscape 16:10 wallpaper illustration, exceptionally beautiful cozy anime background art with painterly light. An inviting student's study desk next to a large panoramic window overlooking a layered Japanese hillside city at sunset, distant mountains, indigo rooftops dotted with golden window lights, peach and lilac clouds, tiny crescent moon, luminous periwinkle to pink sky. INSIDE a book lined attic study, warm wooden surface, books and vines at left edge, a glowing sculptural cream articulated desk lamp, stack of notebooks and little steaming cup at RIGHT about 85% across and 63% down, notebook with pen on the desk. Leave center calm empty soft lavender sky and city for a future clock overlay, window frames pushed out to edges. Polished original hand painted anime film scenery, deep rich navy shadows, cozy warm pools of amber light, inspiring, peaceful, premium, intricate crisp details at edges. No people, no text, no interface, no clock, no watermark.

</details>

<details>
<summary>Morning studio prompt</summary>

Photorealistic cinematic wide 16:10 wallpaper. A peaceful sunlit architect's home study with an oak writing desk under a huge broad picture window looking onto misty pine hills and early morning sky. Airy cream, sage greens and warm honey oak. Neatly arranged books, sketches and pencils at the left edge, leafy houseplant on the right and beautiful vintage brass reading lamp at far right. The middle of the image should be quiet window with an open view onto hazy rolling green landscape. Small cup of coffee at right. Golden angled morning light and beautiful dappled shadows, tactile fine art analog film photograph with exquisite detail, warm inviting atmosphere, no people, no readable writing, no clock or interface, no watermark.

</details>
