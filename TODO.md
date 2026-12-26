# TODO

- [x] Manifest, detector, registry, popup, sidebar, badge, notifications, sound implemented.
- [ ] Validate actual ChatGPT DOM and thinking/tool transitions in Chrome.
- [ ] Validate cancellation, navigation, simultaneous tabs and background notifications.
- [ ] Stabilize and release.

- [x] Retain and display last observed request duration in sidebar.
- [ ] Validate duration retention and cancellation in Chrome.

- [x] Context-sensitive completion notification routing.
- [ ] Verify sidebar lifecycle, toast and desktop notification routing in Chrome.

- [x] Preserve generation on new-chat URL adoption; explicit cancellation; deduplicate completion by timestamp.
- [ ] Verify short requests and server-error detection with live DOM evidence.

## 0.1.25 — multi-provider MVP
Shared providers.js contract: id, name, hosts, icon, stopSelector, getTitle. ChatGPT and Qwen share detector, registry, timers and notifications. Qwen uses temporary Q icon. DOM selectors observed; live integration, collapsed sidebar title and manual cancellation checks pending. Refresh tabs after upgrade.

0.1.27: Qwen original favicon is fetched by the service worker from an allowlisted HTTPS host, without credentials or referrer, normalized to PNG and cached locally per provider. Existing ChatGPT bundled icon is retained. All surfaces use cached icon or bundled fallback. No live browser validation yet.

## Qwen background completion
Reported: completion detected only when activating tab. 0.1.29 observes additional Qwen DOM attributes and exposes bounded transition trace via detector ping. Root cause unconfirmed; if DOM itself freezes, a different signal is needed.
