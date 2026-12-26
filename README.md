# ChatGPT Notifier

Experimental MVP. Load `extension/` via chrome://extensions (Developer mode → Load unpacked). Refresh existing ChatGPT tabs after installation or extension reload. Pin the extension icon. Click the toolbar icon to open the sidebar, which shows chat states; completion triggers notifications and sound. All data stays local. DOM detection is heuristic and needs live validation.

The popup source is retained but is not bound to the toolbar action.

The sidebar displays elapsed time while generating and retains the last observed request duration after completion or cancellation, including after marking it read. Unobserved requests show a dash. Timing is session-scoped.

Completion routing: visible sidebar in focused Chrome window, otherwise an in-page toast in the active tab, otherwise a desktop notification. Toast and desktop notification open the originating chat. All-site host access enables toast injection; restricted pages fall back to desktop notifications. No page content is collected by the toast.

Generation timing excludes the completion debounce; manual stop is displayed as Cancelled. New-chat URL adoption preserves the running timer. Detection remains DOM-based and may miss extremely short requests or misclassify server errors.

Version 0.1.13: completion routing is mutually exclusive: visible sidebar, in-page toast, or silent desktop notification. Background-only suppresses alerts and sound for the focused originating chat. Sound is independently configurable.

Tab favicon indicators: yellow during generation, green for unread completion; the original favicon is restored on read. Uses local canvas compositing of the page favicon; no new permissions. Existing ChatGPT tabs should be refreshed after upgrading.

Version 0.1.16 uses the bundled notifier logo for all three favicon states, including idle (no dot). Original page icons are restored when the favicon controller shuts down.

## 0.1.25 — multi-provider MVP
Shared providers.js contract: id, name, hosts, icon, stopSelector, getTitle. ChatGPT and Qwen share detector, registry, timers and notifications. Qwen uses temporary Q icon. DOM selectors observed; live integration, collapsed sidebar title and manual cancellation checks pending. Refresh tabs after upgrade.

0.1.26: provider icons in sidebar, popup, toast and desktop notifications; uniform status text. Qwen vector is provisional pending exact asset extraction.

0.1.27: Qwen original favicon is fetched by the service worker from an allowlisted HTTPS host, without credentials or referrer, normalized to PNG and cached locally per provider. Existing ChatGPT bundled icon is retained. All surfaces use cached icon or bundled fallback. No live browser validation yet.

0.1.31: toolbar cycles active generating providers every second, showing each provider's count. When no generation is active, unread counts are shown in green by provider; when none remain, the default ChatGPT icon returns. MV3 worker suspension can interrupt the timer until the next wake-up.

0.1.32: toolbar cycles all nonempty provider/status groups independently, including unread green and generating yellow at the same time.
