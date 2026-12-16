import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/preact";
import {
	obfuscatedItemsSignal,
	randomItemsSignal,
	staticItemsSignal,
} from "../src/store";

if (typeof HTMLElement !== "undefined" && !HTMLElement.prototype.createDiv) {
	HTMLElement.prototype.createDiv = function (
		o?: { cls?: string | string[]; text?: string } | string,
		callback?: (el: HTMLDivElement) => void,
	): HTMLDivElement {
		const div = document.createElement("div");
		if (typeof o === "string") {
			div.className = o;
		} else if (o) {
			if (o.cls) {
				div.className = Array.isArray(o.cls) ? o.cls.join(" ") : o.cls;
			}
			if (o.text !== undefined) {
				div.textContent = o.text;
			}
		}
		this.appendChild(div);
		callback?.(div);
		return div;
	};
}

afterEach(() => {
	cleanup();
	randomItemsSignal.value = [];
	staticItemsSignal.value = [];
	obfuscatedItemsSignal.value = [];
	vi.clearAllMocks();
});
