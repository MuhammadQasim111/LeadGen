
import { SalesIntelInput, SalesIntelResponse } from "./types";
import { SYSTEM_PROMPT } from "./constants";

// Extracts JSON from a string even if the model wraps it in markdown code fences
function extractJSON(text: string): string {
    const trimmed = text.trim();
    // Strip ```json ... ``` or ``` ... ``` wrappers
    const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
    if (fenceMatch) return fenceMatch[1].trim();
    // Find first { to last } in case there's surrounding text
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
        return trimmed.slice(start, end + 1);
    }
    return trimmed;
}

export const analyzeSalesPerformance = async (data: SalesIntelInput): Promise<SalesIntelResponse> => {
    const apiKey = process.env.API_KEY;

    if (!apiKey) {
        throw new Error("GROK_API_KEY is not set. Please add it to your .env.local file.");
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [
                {
                    role: "system",
                    content: SYSTEM_PROMPT,
                },
                {
                    role: "user",
                    content: `Analyze this sales rep data and return the JSON response:\n\nDATASET_FEED: ${JSON.stringify(data, null, 2)}`,
                },
            ],
            response_format: { type: "json_object" },
            temperature: 0.2,
            max_tokens: 1024,
        }),
    });

    if (!response.ok) {
        const errorBody = await response.text();
        let errorMsg = `Groq API error ${response.status}`;
        try {
            const errJson = JSON.parse(errorBody);
            errorMsg += `: ${errJson?.error?.message || errorBody}`;
        } catch {
            errorMsg += `: ${errorBody}`;
        }
        throw new Error(errorMsg);
    }

    const json = await response.json();
    const text = json.choices?.[0]?.message?.content;

    if (!text) {
        throw new Error("Empty response from Groq API");
    }

    const cleanedText = extractJSON(text);

    let parsed: SalesIntelResponse;
    try {
        parsed = JSON.parse(cleanedText) as SalesIntelResponse;
    } catch (e) {
        console.error("Failed to parse JSON response:", cleanedText);
        throw new Error(`Invalid JSON from model: ${cleanedText.slice(0, 200)}`);
    }

    // Ensure coaching_actions is always an array
    if (!Array.isArray(parsed.coaching_actions)) {
        parsed.coaching_actions = parsed.coaching_actions
            ? [String(parsed.coaching_actions)]
            : ["No coaching actions returned. Please retry."];
    }

    return parsed;
};
