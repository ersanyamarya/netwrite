import { afterEach, describe, expect, test } from "bun:test";
import {
	charCounter,
	checkboxList,
	field,
	input,
	pillGroup,
	postPreview,
	segmented,
	select,
	setSelectOptions,
	splitVisible,
	textArea,
	toggleSwitch,
} from "../../src/ui-kit";

afterEach(() => {
	document.body.innerHTML = "";
});

const press = (target: Element, key: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

describe("field", () => {
	test("the label's for points at the control, and both resolve in the document", () => {
		const control = input();
		const f = field({ label: "Name", control, hint: "As on your profile" });
		document.body.append(f.el);
		expect(f.label.htmlFor).toBe(control.id);
		expect(document.querySelector(`[id="${f.label.htmlFor}"]`)).toBe(control);
	});

	test("the hint is linked with aria-describedby", () => {
		const control = textArea();
		const f = field({ label: "Take", control, hint: "One sentence is enough" });
		document.body.append(f.el);
		const hintId = control.getAttribute("aria-describedby") ?? "";
		expect(document.querySelector(`[id="${hintId}"]`)?.textContent).toBe("One sentence is enough");
	});

	test("an error sets aria-invalid, joins the description, and clears again", () => {
		const control = input();
		const f = field({ label: "URL", control, hint: "https://" });
		document.body.append(f.el);
		f.setError("Enter a valid URL");
		expect(control.getAttribute("aria-invalid")).toBe("true");
		const ids = (control.getAttribute("aria-describedby") ?? "").split(" ");
		expect(ids).toHaveLength(2);
		expect(ids.map((id) => document.querySelector(`[id="${id}"]`)?.textContent)).toContain("Enter a valid URL");
		f.setError();
		expect(control.hasAttribute("aria-invalid")).toBe(false);
		expect(control.getAttribute("aria-describedby")?.split(" ")).toHaveLength(1);
	});
});

describe("charCounter", () => {
	test("counts, and flags the textarea and counter once over the limit", () => {
		const box = textArea();
		const counter = charCounter(box, 10);
		document.body.append(box, counter);
		expect(counter.textContent).toBe("0 / 10");
		box.value = "12345678901234";
		box.dispatchEvent(new Event("input"));
		expect(counter.textContent).toBe("4 over the 10 limit");
		expect(counter.dataset.over).toBe("true");
		expect(box.getAttribute("aria-invalid")).toBe("true");
		box.value = "short";
		box.dispatchEvent(new Event("input"));
		expect(box.hasAttribute("aria-invalid")).toBe(false);
		expect(counter.dataset.over).toBe("false");
	});
});

describe("select", () => {
	test("setSelectOptions keeps the value when still offered, otherwise uses the fallback", () => {
		const node = select(["a", "b", "c"], "b");
		setSelectOptions(node, ["b", "c"], "c");
		expect(node.value).toBe("b");
		setSelectOptions(node, ["c", "d"], "d");
		expect(node.value).toBe("d");
	});
});

describe("splitVisible", () => {
	const options = ["a", "b", "c", "d", "e"].map((value) => ({ value, label: value.toUpperCase() }));

	test("shows everything when the count covers all options or is unset", () => {
		expect(splitVisible(options, undefined, "a")).toEqual({ visible: options, more: [] });
		expect(splitVisible(options, 5, "a").more).toEqual([]);
	});

	test("folds the rest behind More, in order", () => {
		const { visible, more } = splitVisible(options, 3, "a");
		expect(visible.map((o) => o.value)).toEqual(["a", "b", "c"]);
		expect(more.map((o) => o.value)).toEqual(["d", "e"]);
	});

	test("a chosen option that would be hidden is always shown", () => {
		const { visible, more } = splitVisible(options, 3, "e");
		expect(visible.map((o) => o.value)).toEqual(["a", "b", "e"]);
		expect(more.map((o) => o.value)).toEqual(["c", "d"]);
	});
});

describe("segmented and pillGroup", () => {
	const options = [
		{ value: "short", label: "Short" },
		{ value: "medium", label: "Medium" },
		{ value: "long", label: "Long" },
	];

	test("is a fieldset whose legend names the group, with one checked radio", () => {
		const group = segmented({ legend: "Length", options, value: "medium" });
		document.body.append(group.el);
		expect(group.el.tagName).toBe("FIELDSET");
		expect(group.el.querySelector("legend")?.textContent).toContain("Length");
		expect(group.el.querySelectorAll("input[type=radio]:checked")).toHaveLength(1);
		expect(group.getValue()).toBe("medium");
	});

	test("both variants lay the legend and its hint out as a header row, so the two never run together", () => {
		for (const create of [segmented, pillGroup]) {
			const legend = create({ legend: "Length", hint: "Word limit", options, value: "medium" }).el.querySelector("legend");
			expect(legend?.classList.contains("nw-pills__header")).toBe(true);
			expect(legend?.classList.contains("nw-label")).toBe(false);
			expect(legend?.querySelector(".nw-label")?.textContent).toBe("Length");
			expect(legend?.querySelector(".nw-hint")?.textContent).toBe("Word limit");
		}
	});

	test("arrow keys move the choice and focus, wrap around, and fire change", () => {
		const group = segmented({ legend: "Length", options, value: "long" });
		document.body.append(group.el);
		const changes: string[] = [];
		group.el.addEventListener("change", () => changes.push(group.getValue()));
		const long = group.el.querySelector<HTMLInputElement>("input[value=long]") as HTMLInputElement;
		long.focus();
		press(long, "ArrowRight");
		expect(group.getValue()).toBe("short");
		expect(document.activeElement).toBe(group.el.querySelector("input[value=short]"));
		press(document.activeElement as Element, "ArrowLeft");
		expect(group.getValue()).toBe("long");
		expect(changes).toEqual(["short", "long"]);
	});

	test("the More button reveals folded options", () => {
		const group = pillGroup({ legend: "Tone", options, value: "short", visibleCount: 2 });
		document.body.append(group.el);
		expect(group.el.querySelectorAll("label")).toHaveLength(2);
		(group.el.querySelector(".nw-choice__more") as HTMLButtonElement).click();
		expect(group.el.querySelectorAll("label")).toHaveLength(3);
		expect(group.el.querySelector(".nw-choice__more")).toBeNull();
	});

	test("setValue reveals and selects a folded option", () => {
		const group = pillGroup({ legend: "Tone", options, value: "short", visibleCount: 2 });
		document.body.append(group.el);
		group.setValue("long");
		expect(group.getValue()).toBe("long");
		expect(group.el.querySelectorAll("label")).toHaveLength(3);
	});
});

describe("checkboxList", () => {
	test("counts the selection and offers Select all and Clear", () => {
		const list = checkboxList({ legend: "Comments", items: ["one", "two", "three"] });
		document.body.append(list.el);
		expect(list.getSelected()).toEqual(["one", "two", "three"]);
		const clear = [...list.el.querySelectorAll("button")].find((b) => b.textContent === "Clear") as HTMLButtonElement;
		clear.click();
		expect(list.getSelected()).toEqual([]);
		expect(list.el.textContent).toContain("0 of 3");
	});

	test("an empty list says so and has nothing selected", () => {
		const list = checkboxList({ legend: "Comments", items: [] });
		expect(list.getSelected()).toEqual([]);
		expect(list.el.textContent).toContain("(none)");
	});
});

describe("toggleSwitch", () => {
	test("is a switch named by its title and described by its description", () => {
		const toggle = toggleSwitch({ title: "Include a call to action", description: "Ends with a next step" });
		document.body.append(toggle.el);
		const control = toggle.el.querySelector("[role=switch]") as HTMLButtonElement;
		expect(document.querySelector(`[id="${control.getAttribute("aria-labelledby") ?? ""}"]`)?.textContent).toBe("Include a call to action");
		expect(document.querySelector(`[id="${control.getAttribute("aria-describedby") ?? ""}"]`)?.textContent).toBe("Ends with a next step");
		expect(control.getAttribute("aria-checked")).toBe("false");
	});

	test("clicking flips it and reports the new state", () => {
		const seen: boolean[] = [];
		const toggle = toggleSwitch({ title: "x", onChange: (on) => seen.push(on) });
		(toggle.el.querySelector("[role=switch]") as HTMLButtonElement).click();
		expect(toggle.isOn()).toBe(true);
		expect(seen).toEqual([true]);
	});
});

describe("postPreview", () => {
	test("shows the quoted text and a toggle that reports its state", () => {
		const preview = postPreview({ text: "Hello world" });
		document.body.append(preview);
		expect(preview.textContent).toContain("Hello world");
		const toggle = preview.querySelector(".nw-post-preview__toggle") as HTMLButtonElement;
		toggle.click();
		expect(toggle.getAttribute("aria-expanded")).toBe("true");
		expect(preview.classList.contains("nw-post-preview--clamped")).toBe(false);
	});
});
