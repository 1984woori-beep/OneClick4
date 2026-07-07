import { GoogleGenAI, Type } from "@google/genai";

// Lazy initialize Gemini SDK
let ai: GoogleGenAI | null = null;
function getAI() {
  if (!ai) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY가 설정되지 않았습니다.");
    }
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return ai;
}

export default async function handler(req: any, res: any) {
  // CORS configuration
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,PATCH,DELETE,POST,PUT");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(451).json({ error: "Post method required" });
  }

  const { query } = req.body;

  if (!query) {
    return res.status(400).json({ error: "검색어를 입력해 주세요." });
  }

  try {
    const aiInstance = getAI();
    const prompt = `
사용자가 입력한 부동산 검색어: "${query}"

이 검색어에 해당하는 실제 존재하는 대한민국 아파트 단지(들)의 명칭과 정확한 도로명/지번 주소를 매칭해 주세요.
만약 구체적인 아파트명이 아니라 "태리로 236"처럼 도로명 주소나 지번만 입력된 경우, 해당 주소에 위치한 아파트 단지(예: 캐슬앤파밀리에시티 2단지 등)나 해당 인근의 대표 아파트 단지들을 찾아서 목록으로 반환해 주세요.
만약 "은마아파트"처럼 아파트명만 입력한 경우, 서울시 강남구 삼성로 150에 위치한 은마아파트처럼 가장 잘 매칭되는 전국 각지의 아파트 단지의 단지명과 상세 주소를 반환해 주세요.

목록은 최대 6개까지 반환해 주시되, 한국에서 실제 존재하고 가장 인지도 높은 단지들을 추천해 주세요.
`;

    const response = await aiInstance.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description: "아파트 단지명 (예: 은마아파트, 캐슬앤파밀리에시티 2단지)",
              },
              address: {
                type: Type.STRING,
                description: "해당 아파트 단지의 상세 지번 또는 도로명 주소 (예: 경기도 김포시 고촌읍 태리로 236)",
              },
            },
            required: ["name", "address"],
          },
        },
      },
    });

    const list = JSON.parse(response.text || "[]");
    return res.status(200).json({ complexes: list });
  } catch (error: any) {
    console.error("Gemini Search Error:", error);
    return res.status(500).json({ error: "아파트 단지 검색 중 오류가 발생했습니다." });
  }
}
