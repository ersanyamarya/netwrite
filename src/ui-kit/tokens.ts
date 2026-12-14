/**
 * Design tokens for the Netwrite UI: the single source of truth for colour, type, space, radius,
 * layers, focus and motion. "Security Envelope Liner": ink navy and liner blue on plain paper,
 * with one seal-red mark. `src/styles/00-tokens.css` mirrors these values as `--nw-*` custom
 * properties; `tests/ui-kit/tokens.test.ts` checks the mirror and the contrast ratios.
 *
 * Pure data and pure functions only: no DOM, no `chrome.*`, no imports from outside `ui-kit`.
 */

export type ThemeName = "light" | "dark";

export type ColorTokens = {
	/** Body text and headings. */
	text: string;
	/** Secondary text: hints, labels, counts. */
	textMuted: string;
	/** Icons that carry meaning on their own. */
	icon: string;
	/** The paper surface: dialogs, panels, inputs. */
	bg: string;
	/** A quiet second surface: read-only fields, footers. */
	bgMuted: string;
	/** Hover and pressed surface (the liner tint). */
	bgHover: string;
	/** Borders of controls (inputs, buttons, switches): at least 3:1 against the surface. */
	border: string;
	/** Decorative dividers and card edges, not control borders. */
	borderLight: string;
	/** Primary action fill. */
	primary: string;
	primaryHover: string;
	/** Text on the primary fill. */
	primaryContrast: string;
	/** Selected and hovered tint over the surface. Semi-transparent. */
	primaryTint: string;
	/** Text links. */
	link: string;
	/** Keyboard focus ring. */
	focus: string;
	/** Errors, warnings and the one seal-red mark. Never the only signal. */
	danger: string;
	dangerTint: string;
	success: string;
	/** Backdrop behind a dialog. */
	scrim: string;
	/** Dialog and popover shadow (a full `box-shadow` value). */
	shadow: string;
	/** Fine lines of the liner pattern (decorative, never behind text). */
	linerLine: string;
};

export const colors: Record<ThemeName, ColorTokens> = {
	// Paper: ink-navy text, white surface, liner-blue accents.
	light: {
		text: "#16233f",
		textMuted: "#4b5876",
		icon: "#4b5876",
		bg: "#ffffff",
		bgMuted: "#f5f7fb",
		bgHover: "#e9eef6",
		border: "#77839f",
		borderLight: "#d6dce8",
		primary: "#16233f",
		primaryHover: "#2f4a7d",
		primaryContrast: "#ffffff",
		primaryTint: "rgba(47, 74, 125, 0.1)",
		link: "#2f4a7d",
		focus: "#2f4a7d",
		danger: "#b54a2e",
		dangerTint: "rgba(181, 74, 46, 0.1)",
		success: "#1f6b45",
		scrim: "rgba(22, 35, 63, 0.5)",
		shadow: "0 4px 16px rgba(22, 35, 63, 0.2)",
		linerLine: "#c9d3e6",
	},
	// The inside of the envelope: liner-navy ground, a slightly lighter paper card.
	dark: {
		text: "#eaf0fa",
		textMuted: "#a9b7d3",
		icon: "#a9b7d3",
		bg: "#1a2745",
		bgMuted: "#15203b",
		bgHover: "#243459",
		border: "#7d8baa",
		borderLight: "#2e3d63",
		primary: "#e9eef6",
		primaryHover: "#ffffff",
		primaryContrast: "#16233f",
		primaryTint: "rgba(157, 184, 240, 0.16)",
		link: "#9db8f0",
		focus: "#9db8f0",
		danger: "#f0a08a",
		dangerTint: "rgba(240, 160, 138, 0.14)",
		success: "#7fd1a3",
		scrim: "rgba(5, 10, 22, 0.7)",
		shadow: "0 4px 16px rgba(0, 0, 0, 0.5)",
		linerLine: "#2a3a62",
	},
};

/** Theme-independent scales. Sizes are CSS pixels; z-index values are layer numbers. */
export const scale = {
	/** Five sizes only. `draft` is the size the user's own text is set in. */
	fontSize: { xs: 12, sm: 13, md: 14, draft: 15, lg: 18 },
	/** A 4px scale. */
	space: { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24 },
	/** `full` is for pills and circles. */
	radius: { sm: 4, md: 8, lg: 12, full: 999 },
	/** Above LinkedIn's own overlays; popover under modal under notice. */
	zIndex: { popover: 10_000, modal: 10_010, notice: 10_020 },
	focus: { width: 2, offset: 2 },
	/** Milliseconds. */
	motion: { fast: 140, base: 180 },
	lineHeight: { text: 1.45, tight: 1.25 },
	fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif',
} as const;

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/iu;

const channel = (value: number): number => {
	const unit = value / 255;
	return unit <= 0.039_28 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
};

/** Relative luminance of a `#rgb` or `#rrggbb` colour (WCAG 2.x). */
const luminance = (hex: string): number => {
	if (!HEX.test(hex)) {
		throw new Error(`Not a hex colour: ${hex}`);
	}
	const digits = hex.slice(1);
	const full = digits.length === 3 ? [...digits].map((d) => d + d).join("") : digits;
	const [r, g, b] = [0, 2, 4].map((i) => channel(Number.parseInt(full.slice(i, i + 2), 16)));
	return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
};

/** WCAG contrast ratio between two opaque hex colours, from 1 to 21. */
export const contrastRatio = (foreground: string, background: string): number => {
	const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
	return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
};

const UPPER = /[A-Z]/gu;
const kebab = (name: string): string => name.replace(UPPER, (letter) => `-${letter.toLowerCase()}`);

/** `--nw-*` custom properties for one theme's colours, e.g. `{ "--nw-text-muted": "#4b5876" }`. */
export const toCssVariables = (theme: ThemeName): Record<string, string> =>
	Object.fromEntries(Object.entries(colors[theme]).map(([name, value]) => [`--nw-${kebab(name)}`, value]));

/** `--nw-*` custom properties for the theme-independent scales. */
export const scaleToCssVariables = (): Record<string, string> => {
	const out: Record<string, string> = {};
	for (const [name, size] of Object.entries(scale.fontSize)) {
		out[`--nw-font-${name}`] = `${size}px`;
	}
	for (const [name, size] of Object.entries(scale.space)) {
		out[`--nw-space-${name}`] = `${size}px`;
	}
	for (const [name, size] of Object.entries(scale.radius)) {
		out[`--nw-radius-${name}`] = `${size}px`;
	}
	for (const [name, layer] of Object.entries(scale.zIndex)) {
		out[`--nw-z-${name}`] = String(layer);
	}
	out["--nw-focus-width"] = `${scale.focus.width}px`;
	out["--nw-focus-offset"] = `${scale.focus.offset}px`;
	out["--nw-motion-fast"] = `${scale.motion.fast}ms`;
	out["--nw-motion-base"] = `${scale.motion.base}ms`;
	out["--nw-line-height"] = String(scale.lineHeight.text);
	out["--nw-line-height-tight"] = String(scale.lineHeight.tight);
	out["--nw-font-family"] = scale.fontFamily;
	return out;
};
