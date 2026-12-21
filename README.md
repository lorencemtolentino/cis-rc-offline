# CIS-RC Offline Coach

React + Vite frontend with 140 original questions across 7 topics, including 28 multiple-answer (choose two) questions. Practice mode gives immediate feedback. Mock exam selects 35 questions with a 45-minute timer and shows results at the end. Progress is saved in browser localStorage. No API key or backend.

Run: `npm install`, then `npm run dev`. Build: `npm run build`. Installing dependencies requires internet once; the built app can run offline from a local static server. Official ServiceNow reference links require internet.

Questions are educational examples, not actual exam items. Multi-answer questions are scored only when all correct choices and no incorrect choices are selected.

The expanded bank has 20 questions per topic. The mock exam still uses 35 randomly selected questions from the larger bank.

## Refresh persistence
The current session (selected topic/difficulty, question order, current question, selected answers, feedback and mock exam responses) is stored in browser localStorage and restored on refresh. The mock exam timer uses a saved deadline, so refreshing does not reset the remaining time. Progress is saved separately. Storage is specific to the browser and site origin; private browsing or clearing site data can erase it.

## Save across browser sessions and backup
The application automatically retains progress and the current question session in browser localStorage when you close and reopen the browser, provided you use the same site address and browser profile. In **My Progress**, select **Download progress backup** to save a JSON file, or **Restore from backup** to import it on another browser or after reinstalling. Restoring replaces existing progress and session. For long-term safety, keep your exported backup file. There is no cloud sync or account login.

## Focus on a topic
Choose one of the seven topics and click **Focus on a topic (20 questions)** for a dedicated practice session. If **All topics** is selected, the app suggests the lowest-accuracy previously attempted topic; without attempts it defaults to Entity Framework. Focus sessions give immediate feedback and a completion summary, and are saved across browser refreshes like other sessions.
