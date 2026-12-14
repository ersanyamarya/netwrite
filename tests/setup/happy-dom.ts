// Gives every `bun test` file a DOM (document, window, focus, events) through happy-dom.
// Preloaded by bunfig.toml. Registered once for the whole run; tests clean up what they add.
import { GlobalRegistrator } from "@happy-dom/global-registrator";

if (!GlobalRegistrator.isRegistered) {
	GlobalRegistrator.register({ url: "https://www.linkedin.com/" });
}
