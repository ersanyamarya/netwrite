import { afterEach, describe, expect, test } from "bun:test";
import { readSignedInName } from "../../src/content-scripts/extract/signed-in-name";

afterEach(() => {
	document.body.innerHTML = "";
});

describe("readSignedInName", () => {
	test("reads the name from the Me photo alt text", () => {
		document.body.innerHTML = '<nav><img class="global-nav__me-photo" alt="  Ada   Lovelace "></nav>';
		expect(readSignedInName()).toBe("Ada Lovelace");
	});

	test("returns undefined when the page has no such image or an empty alt", () => {
		document.body.innerHTML = "<nav><img alt='Someone else'></nav>";
		expect(readSignedInName()).toBeUndefined();
		document.body.innerHTML = '<img class="global-nav__me-photo" alt="">';
		expect(readSignedInName()).toBeUndefined();
	});
});
