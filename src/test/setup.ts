import { afterEach } from "bun:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { JSDOM } = require("jsdom") as {
	JSDOM: new (html?: string, options?: { url?: string }) => { window: Window & typeof globalThis };
};

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
	url: "http://localhost/",
});
const { window } = dom;

Object.defineProperty(window.document, "visibilityState", {
	configurable: true,
	value: "visible",
});

Object.defineProperty(window, "matchMedia", {
	writable: true,
	value: (query: string) => ({
		matches: false,
		media: query,
		onchange: null,
		addListener: () => {},
		removeListener: () => {},
		addEventListener: () => {},
		removeEventListener: () => {},
		dispatchEvent: () => false,
	}),
});

const globals = globalThis as Record<string, unknown>;
globals.window = window;
globals.document = window.document;
globals.navigator = window.navigator;
globals.localStorage = window.localStorage;
globals.sessionStorage = window.sessionStorage;
globals.HTMLElement = window.HTMLElement;
globals.Element = window.Element;
globals.Node = window.Node;
globals.Event = window.Event;
globals.MouseEvent = window.MouseEvent;
globals.MutationObserver = window.MutationObserver;
globals.getComputedStyle = window.getComputedStyle.bind(window);
globals.requestAnimationFrame = (cb: FrameRequestCallback) =>
	setTimeout(() => cb(performance.now()), 0) as unknown as number;
globals.cancelAnimationFrame = (id: number) => clearTimeout(id);
globals.IS_REACT_ACT_ENVIRONMENT = true;

const { cleanup } = await import("@testing-library/react");
await import("../i18n");

afterEach(() => {
	cleanup();
});
