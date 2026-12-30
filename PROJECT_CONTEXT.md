# Focus Flow workspace

This directory contains the React implementation authorized for the individual workspace. The static reference and original planning documents remain in the sibling prototype directory.

The workspace helps a student meet an actual focused-time goal. The circular clock starts at zero. Marking a distraction freezes the clock and ring and starts a separate interruption counter. Resuming closes that interval. Completion occurs when elapsed time minus interruptions reaches the goal. Ending early retains every interval. The browser persists timestamps across reloads.

Use React, TypeScript, Vite, Tailwind CSS, React Router, Lucide React and Motion. Keep the UI responsive, keyboard accessible and compatible with reduced motion. Keep task ownership scoped by subject. Use local state and fixtures during dashboard design. Community functionality, cloud services and authentication are outside this iteration.

The dashboard launches a dedicated focus view with a separate interruption panel. The session goal uses seconds in the picker and milliseconds in the timer. Completing a session never automatically completes a task. Completed tasks remain searchable and recoverable after automatic archival at 30 days. Plan local study blocks, exams and deadlines from the day or week calendar. The default environment is Kyoto dusk, with a morning studio and lake available.
