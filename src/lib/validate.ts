/**
 * A small schema validator for the shapes Netwrite checks: strings, numbers, booleans, lists,
 * fixed choices and strict objects. It replaces Zod in the content scripts, where Zod was about
 * 174 KB of every script injected on LinkedIn. The surface matches what the callers used:
 * `schema.safeParse(value)` gives `{ success, data }` or `{ success: false, error: { issues } }`.
 */
type PathPart = string | number;
export type Issue = { path: PathPart[]; message: string };
export type ParseResult<T> = { success: true; data: T } | { success: false; error: { issues: Issue[] } };

const FAIL = Symbol("invalid");

export type Schema<T> = {
	/** Type carrier only; never set at runtime. */
	readonly _type?: T;
	run: (value: unknown, path: PathPart[], issues: Issue[]) => T | typeof FAIL;
	safeParse: (value: unknown) => ParseResult<T>;
	/** The same schema, also accepting `undefined`. */
	optional: () => Schema<T | undefined>;
};

export type Infer<S> = S extends Schema<infer T> ? T : never;

const make = <T>(run: Schema<T>["run"]): Schema<T> => {
	const schema: Schema<T> = {
		run,
		safeParse: (value) => {
			const issues: Issue[] = [];
			const data = run(value, [], issues);
			return data === FAIL ? { success: false, error: { issues } } : { success: true, data };
		},
		optional: () => optional(schema),
	};
	return schema;
};

const primitive = <T>(type: "string" | "boolean", label: string) =>
	make<T>((value, path, issues) => {
		if (typeof value === type) {
			return value as T;
		}
		issues.push({ path, message: `Expected ${label}` });
		return FAIL;
	});

export const string = () => primitive<string>("string", "string");
export const boolean = () => primitive<boolean>("boolean", "boolean");

export const number = () =>
	make<number>((value, path, issues) => {
		if (typeof value === "number" && Number.isFinite(value)) {
			return value;
		}
		issues.push({ path, message: "Expected number" });
		return FAIL;
	});

export const array = <T>(item: Schema<T>) =>
	make<T[]>((value, path, issues) => {
		if (!Array.isArray(value)) {
			issues.push({ path, message: "Expected array" });
			return FAIL;
		}
		const out: T[] = [];
		let ok = true;
		for (const [index, entry] of value.entries()) {
			const parsed = item.run(entry, [...path, index], issues);
			if (parsed === FAIL) {
				ok = false;
			} else {
				out.push(parsed);
			}
		}
		return ok ? out : FAIL;
	});

export const oneOf = <const T extends readonly string[]>(choices: T) =>
	make<T[number]>((value, path, issues) => {
		if (typeof value === "string" && (choices as readonly string[]).includes(value)) {
			return value as T[number];
		}
		issues.push({ path, message: `Expected one of: ${choices.join(", ")}` });
		return FAIL;
	});

const optional = <T>(inner: Schema<T>): Schema<T | undefined> =>
	make((value, path, issues) => (value === undefined ? undefined : inner.run(value, path, issues)));

type Shape = Record<string, Schema<unknown>>;
type OptionalKeys<S extends Shape> = { [K in keyof S]: undefined extends Infer<S[K]> ? K : never }[keyof S];
type Simplify<T> = { [K in keyof T]: T[K] } & {};
type ObjectOf<S extends Shape> = Simplify<{ [K in Exclude<keyof S, OptionalKeys<S>>]: Infer<S[K]> } & { [K in OptionalKeys<S>]?: Infer<S[K]> }>;

/** An object with exactly these keys: extra keys are rejected, and optional keys may be missing. */
export const strictObject = <S extends Shape>(shape: S) =>
	make<ObjectOf<S>>((value, path, issues) => {
		if (typeof value !== "object" || value === null || Array.isArray(value)) {
			issues.push({ path, message: "Expected object" });
			return FAIL;
		}
		const input = value as Record<string, unknown>;
		const out: Record<string, unknown> = {};
		let ok = true;
		for (const key of Object.keys(input)) {
			if (!Object.hasOwn(shape, key)) {
				issues.push({ path: [...path, key], message: "Unrecognized key" });
				ok = false;
			}
		}
		for (const [key, schema] of Object.entries(shape)) {
			const parsed = schema.run(input[key], [...path, key], issues);
			if (parsed === FAIL) {
				ok = false;
			} else if (parsed !== undefined || key in input) {
				out[key] = parsed;
			}
		}
		return ok ? (out as ObjectOf<S>) : FAIL;
	});
