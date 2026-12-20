import { describe, expect, test } from "bun:test";
import {
	CommentPromptOptionsSchema,
	ConnectionNotePromptOptionsSchema,
	MessagesSchema,
	PostCommentsSchema,
	ProfileSchema,
	RepostPromptOptionsSchema,
	RepostSchema,
} from "../../src/lib/schemas";

const profile = {
	name: "A",
	headline: "B",
	location: "C",
	about: "D",
	experience: "E",
	education: "F",
	skills: "G",
	recentActivity: ["x"],
};

describe("extraction schemas", () => {
	test("accept a valid post and return the data", () => {
		const result = PostCommentsSchema.safeParse({ postText: "p", comments: ["c"] });
		expect(result).toEqual({ success: true, data: { postText: "p", comments: ["c"] } });
	});

	test("reject a missing field, a wrong type and an extra key", () => {
		expect(PostCommentsSchema.safeParse({ postText: "p" }).success).toBe(false);
		expect(PostCommentsSchema.safeParse({ postText: 1, comments: [] }).success).toBe(false);
		expect(PostCommentsSchema.safeParse({ postText: "p", comments: [], extra: 1 }).success).toBe(false);
		expect(PostCommentsSchema.safeParse({ postText: "p", comments: ["ok", 2] }).success).toBe(false);
	});

	test("reject values that are not objects", () => {
		for (const value of [null, undefined, "x", 3, ["a"]]) {
			expect(RepostSchema.safeParse(value).success).toBe(false);
		}
	});

	test("report where the problem is", () => {
		const result = MessagesSchema.safeParse({ senderName: "S", messages: [{ sender: "a", text: 5 }] });
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.error.issues[0]?.path).toEqual(["messages", 0, "text"]);
		}
	});

	test("profile needs every field and a list of activity", () => {
		expect(ProfileSchema.safeParse(profile).success).toBe(true);
		expect(ProfileSchema.safeParse({ ...profile, recentActivity: "x" }).success).toBe(false);
		const { skills: _skills, ...missing } = profile;
		expect(ProfileSchema.safeParse(missing).success).toBe(false);
	});
});

describe("prompt option schemas", () => {
	const comment = { postText: "p", selectedComments: [], yourThoughts: "t", emotion: "thoughtful" as const };

	test("accept the required fields and leave optional ones out", () => {
		const result = CommentPromptOptionsSchema.safeParse(comment);
		expect(result).toEqual({ success: true, data: comment });
	});

	test("accept optional fields and keep them", () => {
		const full = { ...comment, replyTo: "r", maxLengthWords: 40, factCheck: true, extraInstructions: "e", voiceSamples: ["s"] };
		expect(CommentPromptOptionsSchema.safeParse(full)).toEqual({ success: true, data: full });
	});

	test("accept an optional field that is present but undefined", () => {
		expect(CommentPromptOptionsSchema.safeParse({ ...comment, replyTo: undefined }).success).toBe(true);
	});

	test("reject an unknown emotion, a bad optional type and an unknown key", () => {
		expect(CommentPromptOptionsSchema.safeParse({ ...comment, emotion: "angry" }).success).toBe(false);
		expect(CommentPromptOptionsSchema.safeParse({ ...comment, factCheck: "yes" }).success).toBe(false);
		expect(CommentPromptOptionsSchema.safeParse({ ...comment, surprise: 1 }).success).toBe(false);
	});

	test("numbers must be finite", () => {
		const note = { profile, yourThoughts: "t", emotion: "neutral", maxChars: 200 };
		expect(ConnectionNotePromptOptionsSchema.safeParse(note).success).toBe(true);
		expect(ConnectionNotePromptOptionsSchema.safeParse({ ...note, maxChars: Number.NaN }).success).toBe(false);
		expect(ConnectionNotePromptOptionsSchema.safeParse({ ...note, maxChars: Number.POSITIVE_INFINITY }).success).toBe(false);
		expect(ConnectionNotePromptOptionsSchema.safeParse({ ...note, profile: { ...profile, name: 1 } }).success).toBe(false);
	});

	test("repost options reject a comment-only field", () => {
		const repost = { postText: "p", yourThoughts: "t", emotion: "neutral" };
		expect(RepostPromptOptionsSchema.safeParse(repost).success).toBe(true);
		expect(RepostPromptOptionsSchema.safeParse({ ...repost, selectedComments: [] }).success).toBe(false);
	});
});
