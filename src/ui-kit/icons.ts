/**
 * The one icon registry. Every icon is drawn on a 24 grid with one stroke width, built with
 * createElementNS (no innerHTML), and hidden from assistive tech unless it is the only label.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

/** Stroke width on the 24 grid, shared by every icon so they read as one family. */
export const ICON_STROKE_WIDTH = 1.75;

const PATHS = {
	// A bulb: the Netwrite entry point.
	idea: ["M9 18h6", "M10 22h4", "M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2.3h6c0-1.1.4-1.8 1-2.3A7 7 0 0 0 12 2Z"],
	connect: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z", "M19 8v6", "M22 11h-6"],
	close: ["M18 6 6 18", "m6 6 12 12"],
	warning: ["M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z", "M12 8v4", "M12 16h.01"],
	info: ["M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z", "M12 16v-4", "M12 8h.01"],
	copy: ["M11 9h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z", "M5 15V5a2 2 0 0 1 2-2h10"],
	check: ["M20 6 9 17l-5-5"],
	// A pen: writing the draft (the old sparkle is gone on purpose: Netwrite is not an AI toy).
	pen: ["M12 20h9", "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"],
	lock: ["M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z", "M8 11V7a4 4 0 0 1 8 0v4"],
	"chevron-down": ["m6 9 6 6 6-6"],
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof PATHS;

export const ICON_NAMES = Object.keys(PATHS) as IconName[];

type IconOptions = {
	/** Accessible name. Give one only when the icon is the sole content of its control. */
	label?: string;
	/** Width and height in CSS pixels. */
	size?: number;
};

/** An inline SVG icon from the registry. Decorative (`aria-hidden`) unless `label` is given. */
export const icon = (name: IconName, { label, size = 18 }: IconOptions = {}): SVGSVGElement => {
	const svg = document.createElementNS(SVG_NS, "svg");
	svg.setAttribute("viewBox", "0 0 24 24");
	svg.setAttribute("width", String(size));
	svg.setAttribute("height", String(size));
	svg.setAttribute("fill", "none");
	svg.setAttribute("stroke", "currentColor");
	svg.setAttribute("stroke-width", String(ICON_STROKE_WIDTH));
	svg.setAttribute("stroke-linecap", "round");
	svg.setAttribute("stroke-linejoin", "round");
	svg.setAttribute("focusable", "false");
	if (label) {
		svg.setAttribute("role", "img");
		svg.setAttribute("aria-label", label);
	} else {
		svg.setAttribute("aria-hidden", "true");
	}
	for (const d of PATHS[name]) {
		const path = document.createElementNS(SVG_NS, "path");
		path.setAttribute("d", d);
		svg.append(path);
	}
	return svg;
};
