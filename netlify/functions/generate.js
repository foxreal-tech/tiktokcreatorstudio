
const corsHeaders = {
  "Access-Control-Allow-Origin": process.env.SITE_URL || "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

function response(statusCode, data) {
  return {
    statusCode,
    headers: corsHeaders,
    body: JSON.stringify(data)
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: corsHeaders,
      body: ""
    };
  }

  if (event.httpMethod !== "POST") {
    return response(405, {
      success: false,
      error: "POST method only"
    });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return response(500, {
      success: false,
      error: "OPENAI_API_KEY is not configured"
    });
  }

  try {
    const body = JSON.parse(event.body || "{}");

    const prompt =
      body.prompt ||
      body.topic ||
      body.text ||
      body.description ||
      "";

    const language = body.language || "Burmese";
    const contentType = body.type || body.contentType || "caption";

    const image =
      body.image ||
      body.imageData ||
      body.dataUrl ||
      null;

    if (!prompt && !image) {
      return response(400, {
        success: false,
        error: "Please provide a topic or image"
      });
    }

    if (image && (
      typeof image !== "string" ||
      !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(image) ||
      image.length > 8_000_000
    )) {
      return response(400, {
        success: false,
        error: "Invalid image. Use JPEG, PNG or WebP under 6 MB."
      });
    }

    const instructions = `
You are TikTok Creator Studio, a helpful social content assistant.

Create original TikTok content based on the user's request.

Language: ${language}
Content type: ${contentType}

If caption:
- Write an engaging, natural caption.
- Include relevant hashtags.
- Always include #fyp #foryou #tiktokmyanmar.

If hook:
- Create 5 short video hooks.

If script:
- Create a short, structured TikTok video script.

If hashtags:
- Suggest relevant hashtags.

If an image is supplied:
- Describe only visible, relevant content.
- Suggest suitable captions based on the image.

Keep the output clear and ready to use.
Do not claim that content has been published.
`;

    const userContent = [];

    if (prompt) {
      userContent.push({
        type: "text",
        text: prompt
      });
    }

    if (image) {
      userContent.push({
        type: "image_url",
        image_url: {
          url: image,
          detail: "auto"
        }
      });
    }

    const aiResponse = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: instructions
            },
            {
              role: "user",
              content: userContent
            }
          ],
          temperature: 0.8,
          max_tokens: 1200
        })
      }
    );

    const result = await aiResponse.json();

    if (!aiResponse.ok) {
      return response(aiResponse.status, {
        success: false,
        error: result.error?.message || "AI request failed"
      });
    }

    const output =
      result.choices?.[0]?.message?.content || "";

    return response(200, {
      success: true,
      result: output,
      text: output,
      caption: output,
      content: output
    });

  } catch (error) {
    return response(500, {
      success: false,
      error: "Server error. Please try again."
    });
  }
};
