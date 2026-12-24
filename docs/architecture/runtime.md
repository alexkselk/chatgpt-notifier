# Runtime

Content scripts observe stop controls. A serialized service worker updates a tab registry in storage.session. Popup and sidebar share a renderer and subscribe to storage changes. Completion notifications use Chrome notifications and an offscreen audio document. No network requests. Detection is heuristic; cancellation and errors are best effort.

## Request duration
The session registry retains `duration` in milliseconds per chat tab after a detected generation ends. The UI uses the live start timestamp while generating and the retained duration otherwise. Marking a response read does not clear duration. Unobserved requests have no duration; navigation to another chat resets it. Completion is confirmed after a debounce, but duration uses the first observed disappearance of the stop control.

## Notification routing
Sidebar presence is tracked via runtime ports per window. On completion the worker checks the focused window and active tab, suppresses visual alerts when the sidebar is connected, otherwise injects a local shadow-DOM toast or falls back to system notifications. Sound remains independently configurable.

Detector v4 keeps explicit lifecycle state and retries failed state delivery. New-chat URL adoption preserves start time; unrelated navigation resets it. Completion is deduplicated by finish timestamp. Server errors are not yet independently classified.

Version 0.1.13 restores exclusive notification routing with unique notification IDs, absolute PNG icon URL, priority 2 and silent system banners. Detector v3 was restored in 0.1.8; duration again includes the debounce and cancellation is represented as idle. Live routing validation remains pending.
