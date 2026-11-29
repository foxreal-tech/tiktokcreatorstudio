const { verifyBearer } = require("../../src/auth");

const MAX_BODY = 90000;
const MAX_SYNOPSIS = 6500;

function json(statusCode, data) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    body: JSON.stringify(data)
  };
}

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

exports.handler = async event => {
  if (event.httpMethod !== "POST") return json(405, { success: false, error: "POST method only" });
  if (Buffer.byteLength(event.body || "", "utf8") > MAX_BODY) {
    return json(413, { success: false, error: "Request too large" });
  }

  try {
    const user = await verifyBearer(event.headers?.authorization || event.headers?.Authorization);
    const body = JSON.parse(event.body || "{}");
    const movieTitle = clean(body.movieTitle, 180);
    const synopsis = clean(body.synopsis, MAX_SYNOPSIS);
    const genre = clean(body.genre, 80);
    const style = clean(body.style, 180);
    const duration = [45, 60, 90].includes(Number(body.duration)) ? Number(body.duration) : 60;

    if (!movieTitle || synopsis.length < 40) {
      return json(400, { success: false, error: "Movie title and a synopsis of at least 40 characters are required." });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return json(503, { success: false, error: "OPENAI_API_KEY is not configured in Netlify environment variables." });

    const prompt = `သင်သည် မြန်မာဘာသာ Movie Recap Script Writer ဖြစ်သည်။ အသုံးပြုသူပေးထားသော အချက်အလက်ကိုသာ အခြေခံပြီး ${duration} စက္ကန့်စာ short recap တစ်ခုရေးပါ။
Movie: ${movieTitle}
Genre: ${genre}
Style: ${style}
User-provided synopsis:
${synopsis}

စည်းမျဉ်းများ:
- မြန်မာဘာသာ သဘာဝကျသော စကားပြောဟန်ဖြင့်ရေးပါ။
- အချက်အလက်မရှိသော ဇာတ်ကွက်၊ ဇာတ်ကောင်အမည်၊ အဆုံးသတ် သို့မဟုတ် twist ကို မတီထွင်ပါနှင့်။ မသေချာသည့်အချက်ကို ချန်ထားပါ။
- မူရင်းဇာတ်ညွှန်း၊ dialogue သို့မဟုတ် ရုပ်ရှင်ထဲက စာသားရှည်များကို မကူးယူပါနှင့်။ ကိုယ်ပိုင်ဝေါဟာရဖြင့် အကျဉ်းချုပ်၊ ဝေဖန်သုံးသပ်ချက်နှင့် narration အသစ်ရေးပါ။
- Hook ကို စိတ်ဝင်စားဖွယ် တစ်ကြောင်းရေးပါ။ Narration ကို duration နဲ့ ကိုက်ညီအောင် အတိုချုံးပါ။
- Scene plan ကို 4 မှ 6 ခန်းအထိ အချိန်အလိုက် ရေးပါ။ Subtitle ကို ဖတ်လို့လွယ်သော စာကြောင်းတိုများအဖြစ် ခွဲပါ။
- Ending ကို synopsis မှ ထောက်ခံနိုင်သည့်အတိုင်းသာ ရေးပါ။ အချက်အလက်မပြည့်စုံပါက spoiler မဖန်တီးပါနှင့်။
- TikTok caption နှင့် hashtags ကို မြန်မာပရိသတ်အတွက် သင့်တော်စွာရေးပါ။

JSON object တစ်ခုတည်း ပြန်ပေးပါ။ Keys: hook, title, narration, scenes, subtitles, caption, hashtags. Value အားလုံး string ဖြစ်ရမည်။ Markdown code fence မထည့်ပါနှင့်.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You create original Burmese short-form movie recap drafts. Follow the user's source facts and return valid JSON only." },
          { role: "user", content: prompt }
        ]
      })
    });

    const result = await response.json();
    if (!response.ok) {
      console.error("OpenAI request failed:", response.status, result?.error?.type || "unknown");
      return json(502, { success: false, error: "AI service request failed. Check the OpenAI API key, model access, and billing." });
    }
    const content = result.choices?.[0]?.message?.content;
    if (!content) return json(502, { success: false, error: "AI returned an empty response." });

    let data;
    try { data = JSON.parse(content); }
    catch { return json(502, { success: false, error: "AI response could not be parsed. Please try again." }); }

    const keys = ["hook", "title", "narration", "scenes", "subtitles", "caption", "hashtags"];
    for (const key of keys) {
      if (typeof data[key] !== "string") data[key] = "";
      data[key] = data[key].slice(0, 12000);
    }
    return json(200, { success: true, data });
  } catch (error) {
    const status = error.statusCode || (error instanceof SyntaxError ? 400 : 500);
    return json(status, { success: false, error: status === 401 ? "Please sign in again." : status >= 500 ? "Server configuration or AI service error." : error.message });
  }
};