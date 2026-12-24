# Runtime

Content scripts observe stop controls and assistant response changes. A serialized service worker updates a tab registry in storage.session. Popup and sidebar share a renderer and subscribe to storage changes. Completion notifications use Chrome notifications and an offscreen audio document. No network requests. Detection is heuristic; cancellation and errors are best effort.
