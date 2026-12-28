// Made-up settings for captures, put into the extension's storage before every screen and journey. The provider points
// at this computer, so no request can reach a real AI service.
chrome.storage.local.set({
	aiProviders: {
		activeId: "demo",
		providers: [
			{
				apiKey: "",
				baseUrl: "http://localhost:11434/v1",
				id: "demo",
				model: "llama3.2",
				models: ["llama3.2", "qwen3"],
				name: "Local model",
			},
		],
	},
	signerName: "Ava Fischer",
	voiceSamples: [
		"Nice write-up. We saw the same thing once reviews had a one day limit.",
		"Curious how you handled the first two weeks. Ours were bumpy.",
	],
});
