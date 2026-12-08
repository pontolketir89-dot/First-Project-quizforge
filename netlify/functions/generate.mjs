
const GEMINI_MODEL = "gemini-2.5-flash";

export default async (req) => {
  if (req.method !== "POST") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );
  }

  try {
    const apiKey = Netlify.env.get("GEMINI_API_KEY");

    if (!apiKey) {
      throw new Error("GEMINI_API_KEY belum dikonfigurasi.");
    }

    const body = await req.json();
    const {
      prompt,
      notes,
      count = 5,
      mode = "quiz"
    } = body;

    const input = String(prompt || notes || "").trim();

    if (input.length < 5 || input.length > 12000) {
      return Response.json(
        { error: "Materi harus berisi 5–12000 karakter." },
        { status: 400 }
      );
    }

    const instructions = {
      quiz: `Buat ${Math.min(Math.max(Number(count) || 5, 1), 20)} soal pilihan ganda berdasarkan materi. Sertakan 4 pilihan, jawaban benar, dan pembahasan. Gunakan bahasa Indonesia.`,
      notes: "Buat rangkuman materi yang terstruktur, jelas, dan mudah dipahami dalam bahasa Indonesia.",
      tutor: "Jelaskan materi secara bertahap dengan bahasa Indonesia yang sederhana dan berikan contoh."
    };

    const task = instructions[mode] || instructions.quiz;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `${task}\n\nMateri:\n${input}`
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 3000
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", response.status, data.error);
  return Response.json(
    { error: data.error?.message || `Gemini API error (${response.status})` },
    { status: response.status }
  );
}

    const result = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("\n");

    if (!result) {
      throw new Error("Respons AI kosong.");
    }

    return Response.json({ result });

  } catch (error) {
    console.error("Generate error:", error.message);

    return Response.json(
      { error: "Gagal membuat materi. Periksa konfigurasi backend." },
      { status: 500 }
    );
  }
};
