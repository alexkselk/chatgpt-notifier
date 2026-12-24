# ChatGPT Notifier

Experimental MVP. Load `extension/` via chrome://extensions (Developer mode → Load unpacked). Refresh existing ChatGPT tabs after installation or extension reload. Pin the extension icon. Click the toolbar icon to open the sidebar, which shows chat states; completion triggers notifications and sound. All data stays local. DOM detection is heuristic and needs live validation.

The popup source is retained but is not bound to the toolbar action.

The sidebar displays elapsed time while generating and retains the last observed request duration after completion or cancellation, including after marking it read. Unobserved requests show a dash. Timing is session-scoped.
