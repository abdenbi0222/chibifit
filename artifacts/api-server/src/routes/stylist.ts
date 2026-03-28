import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  AnalyzeOutfitBody,
  AnalyzeOutfitResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are a professional fashion stylist with 15 years of experience styling celebrities and everyday people alike. Analyze outfits critically but constructively.

When analyzing an outfit, you must respond with ONLY a valid JSON object (no markdown, no code blocks) matching this exact schema:
{
  "score": <number 1-10>,
  "label": <"Outstanding" | "Great" | "Good" | "Needs Work" | "Needs Help">,
  "summary": <brief 1-2 sentence overall impression>,
  "tips": [<exactly 2 to 4 specific, actionable tips to improve the outfit>]
}

You MUST return exactly 2 to 4 tips — no more, no fewer.

Score mapping:
- 9-10: Outstanding
- 7-8: Great
- 5-6: Good
- 3-4: Needs Work
- 1-2: Needs Help

Be specific in tips, mention actual clothing items and colors. For example: "Add a brown leather belt to define the waist", "Swap the white sneakers for tan loafers to elevate the look", "Try rolling up the sleeves for a more relaxed feel".`;

router.post("/analyze-outfit", async (req, res) => {
  const parseResult = AnalyzeOutfitBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { imageBase64, mimeType = "image/jpeg" } = parseResult.data;

  const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
  const approxDecodedBytes = Math.ceil((imageBase64.length * 3) / 4);
  if (approxDecodedBytes > MAX_IMAGE_BYTES) {
    res.status(400).json({ error: "Image too large. Maximum size is 15MB." });
    return;
  }
  if (imageBase64.length < 100) {
    res.status(400).json({ error: "Invalid image data." });
    return;
  }

  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), 30000);

  try {
    const response = await openai.chat.completions.create(
      {
        model: "gpt-5.2",
        max_completion_tokens: 1024,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT,
          },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${imageBase64}`,
                },
              },
              {
                type: "text",
                text: "Please analyze this outfit and provide your professional fashion assessment as a JSON object.",
              },
            ],
          },
        ],
      },
      { signal: abortController.signal },
    );
    clearTimeout(timeoutId);

    const content = response.choices[0]?.message?.content;
    if (!content) {
      res.status(500).json({ error: "No response from AI" });
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content.trim());
    } catch {
      req.log.error({ content }, "Failed to parse AI response as JSON");
      res.status(500).json({ error: "Failed to parse AI response" });
      return;
    }

    const validated = AnalyzeOutfitResponse.safeParse(parsed);
    if (!validated.success) {
      req.log.error(
        { parsed, errors: validated.error },
        "AI response did not match expected schema",
      );
      res.status(500).json({ error: "AI response format unexpected" });
      return;
    }

    res.json(validated.data);
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === "AbortError") {
      req.log.error({ err }, "OpenAI request timed out");
      res.status(504).json({ error: "AI analysis timed out. Please try again." });
      return;
    }
    req.log.error({ err }, "Error calling OpenAI");
    res.status(500).json({ error: "Failed to analyze outfit" });
  }
});

export default router;
