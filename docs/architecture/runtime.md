# Runtime

Content scripts observe stop controls and assistant response changes. A serialized service worker updates a tab registry in storage.session. Popup and sidebar share a renderer and subscribe to storage changes. Completion notifications use Chrome notifications and an offscreen audio document. No network requests. Detection is heuristic; cancellation and errors are best effort.

## Request duration
The session registry retains `duration` in milliseconds per chat tab after a detected generation ends. The UI uses the live start timestamp while generating and the retained duration otherwise. Marking a response read does not clear duration. Unobserved requests have no duration; navigation to another chat resets it. Completion detection includes the existing debounce.

## Notification routing
Sidebar presence is tracked via runtime ports per window. On completion the worker checks the focused window and active tab, suppresses visual alerts when the sidebar is connected, otherwise injects a local shadow-DOM toast or falls back to system notifications. Sound remains independently configurable.
