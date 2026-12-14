import { el, uid } from "../dom";

type ToggleSwitchOptions = {
	title: string;
	description?: string;
	checked?: boolean;
	onChange?: (checked: boolean) => void;
};

export type ToggleSwitch = {
	el: HTMLDivElement;
	isOn: () => boolean;
	setOn: (checked: boolean) => void;
};

/** An on/off setting: a `role="switch"` button named by its title and described by its description. */
export const toggleSwitch = ({ title, description, checked = false, onChange }: ToggleSwitchOptions): ToggleSwitch => {
	let on = checked;
	const titleEl = el("div", { className: "nw-switch-row__title", id: uid("nw-switch-title") }, [title]);
	const descriptionEl = description ? el("small", { className: "nw-hint", id: uid("nw-switch-desc") }, [description]) : undefined;
	const knob = el("span", { className: "nw-switch__knob" });
	const control = el("button", { type: "button", className: "nw-switch", role: "switch" }, [knob]);
	control.setAttribute("aria-labelledby", titleEl.id);
	if (descriptionEl) {
		control.setAttribute("aria-describedby", descriptionEl.id);
	}

	const sync = () => control.setAttribute("aria-checked", String(on));
	const setOn = (next: boolean) => {
		on = next;
		sync();
	};
	control.addEventListener("click", () => {
		setOn(!on);
		onChange?.(on);
	});
	sync();

	const text = el("div", { className: "nw-switch-row__text" }, [titleEl, ...(descriptionEl ? [descriptionEl] : [])]);
	return { el: el("div", { className: "nw-switch-row" }, [text, control]), isOn: () => on, setOn };
};
