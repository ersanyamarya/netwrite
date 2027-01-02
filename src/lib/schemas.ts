import * as v from "./validate";

/**
 * A post and its visible comments, extracted from LinkedIn's feed or single-post page.
 */
export const PostCommentsSchema = v.strictObject({
	postText: v.string(),
	comments: v.array(v.string()),
});

/**
 * A post being reposted, extracted from LinkedIn's feed or single-post page.
 */
export const RepostSchema = v.strictObject({
	postText: v.string(),
});

/**
 * A visited member's profile, extracted from their LinkedIn profile page.
 */
export const ProfileSchema = v.strictObject({
	name: v.string(),
	headline: v.string(),
	location: v.string(),
	about: v.string(),
	experience: v.string(),
	education: v.string(),
	skills: v.string(),
	recentActivity: v.array(v.string()),
});

export type Profile = v.Infer<typeof ProfileSchema>;

/**
 * A single message event in a messaging thread.
 */
const MessageSchema = v.strictObject({
	sender: v.string(),
	text: v.string(),
});

/**
 * Messaging thread extraction output.
 */
export const MessagesSchema = v.strictObject({
	senderName: v.string(),
	messages: v.array(MessageSchema),
});

export type Messages = v.Infer<typeof MessagesSchema>;

export const ALLOWED_EMOTIONS = ["confident", "thoughtful", "inquisitive", "supportive", "optimistic", "critical", "neutral"] as const;

const EmotionsSchema = v.oneOf(ALLOWED_EMOTIONS);
export type Emotion = v.Infer<typeof EmotionsSchema>;

export const CommentPromptOptionsSchema = v.strictObject({
	postText: v.string(),
	/** The comment being answered, when the editor is a reply box under a comment. */
	replyTo: v.string().optional(),
	selectedComments: v.array(v.string()),
	yourThoughts: v.string(),
	emotion: EmotionsSchema,
	maxLengthWords: v.number().optional(),
	factCheck: v.boolean().optional(),
	extraInstructions: v.string().optional(),
	voiceSamples: v.array(v.string()).optional(),
});

export type CommentPromptOptions = v.Infer<typeof CommentPromptOptionsSchema>;

export const RepostPromptOptionsSchema = v.strictObject({
	postText: v.string(),
	yourThoughts: v.string(),
	emotion: EmotionsSchema,
	maxLengthWords: v.number().optional(),
	factCheck: v.boolean().optional(),
	extraInstructions: v.string().optional(),
	voiceSamples: v.array(v.string()).optional(),
});

export type RepostPromptOptions = v.Infer<typeof RepostPromptOptionsSchema>;

/** LinkedIn caps a connection note at 200 characters, or 300 with Premium. */
export const CONNECTION_NOTE_LIMITS = [200, 300] as const;

export const ConnectionNotePromptOptionsSchema = v.strictObject({
	profile: ProfileSchema,
	yourThoughts: v.string(),
	emotion: EmotionsSchema,
	maxChars: v.number(),
	extraInstructions: v.string().optional(),
	voiceSamples: v.array(v.string()).optional(),
});

export type ConnectionNotePromptOptions = v.Infer<typeof ConnectionNotePromptOptionsSchema>;

export const ALLOWED_TONES = ["friendly", "professional", "casual", "direct", "warm"] as const;
const TonesSchema = v.oneOf(ALLOWED_TONES);
export type Tone = v.Infer<typeof TonesSchema>;

export const ALLOWED_LENGTHS = ["short", "medium", "long"] as const;
const LengthsSchema = v.oneOf(ALLOWED_LENGTHS);
export type Length = v.Infer<typeof LengthsSchema>;

export const ALLOWED_INTENTS = ["reply", "follow-up", "close", "qualify-lead"] as const;
const IntentsSchema = v.oneOf(ALLOWED_INTENTS);
export type Intent = v.Infer<typeof IntentsSchema>;

export const ALLOWED_FORMALITIES = ["low", "medium", "high"] as const;
const FormalitiesSchema = v.oneOf(ALLOWED_FORMALITIES);
export type Formality = v.Infer<typeof FormalitiesSchema>;

const MessagePromptOptionsSchema = v.strictObject({
	currentUserName: v.string().optional(),
	recipientName: v.string().optional(),
	tone: TonesSchema.optional(),
	length: LengthsSchema.optional(),
	intent: IntentsSchema.optional(),
	formality: FormalitiesSchema.optional(),
	includeCTA: v.boolean().optional(),
	/** What the user wants to say, or what the AI should know about the conversation. */
	yourContext: v.string().optional(),
	voiceSamples: v.array(v.string()).optional(),
});

export type MessagePromptOptions = v.Infer<typeof MessagePromptOptionsSchema>;
