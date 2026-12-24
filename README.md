# ChatGPT Notifier

Experimental MVP. Load `extension/` via chrome://extensions (Developer mode → Load unpacked). Refresh existing ChatGPT tabs after installation or extension reload. Pin the extension icon. Click the toolbar icon to open the sidebar, which shows chat states; completion triggers notifications and sound. All data stays local. DOM detection is heuristic and needs live validation.

The popup source is retained but is not bound to the toolbar action.

The sidebar displays elapsed time while generating and retains the last observed request duration after completion or cancellation, including after marking it read. Unobserved requests show a dash. Timing is session-scoped.

Completion routing: visible sidebar in focused Chrome window, otherwise an in-page toast in the active tab, otherwise a desktop notification. Toast and desktop notification open the originating chat. All-site host access enables toast injection; restricted pages fall back to desktop notifications. No page content is collected by the toast.

Generation timing excludes the completion debounce; manual stop is displayed as Cancelled. New-chat URL adoption preserves the running timer. Detection remains DOM-based and may miss extremely short requests or misclassify server errors.

Version 0.1.10: every detected completion attempts a system notification and sound when enabled, regardless of browser focus or sidebar visibility. In-page toast remains context-sensitive. The background-only setting now applies to the in-page toast only.
