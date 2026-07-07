import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header as instructed
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// API endpoint for AI-powered real estate analysis
app.post("/api/analyze", async (req, res) => {
  const { address } = req.body;

  if (!address) {
    return res.status(400).json({ error: "주소를 입력해 주세요." });
  }

  try {
    const prompt = `
당신은 대한민국 부동산 시장 및 데이터 분석 분야의 저명한 부동산 전문 AI 에이전트입니다.
사용자가 입력한 주소: "${address}"

이 주소(지번 또는 도로명 주소)에 대해 다음과 같은 항목들을 명확하고 설득력 있게 분석해 주세요. 
(상세 주소의 전체 정보가 부족한 경우 주소에서 행정동이나 구/시 수준의 대략적인 입지를 파악하여 설명해 주세요.)

1. **지역 입지 분석**: 해당 주소/지역의 지리적 특징, 교통(지하철, 주요 도로 등), 생활 인프라(학군, 대형 마트, 공원 등)
2. **주요 부동산 호재**: 주변 개발 계획(신설 노선, 정비사업, 상업지구 조성 등)이나 가치 상승 요인
3. **투자 및 실거주 관점 팁**: 실거주자나 투자자 입장에서 고려해야 할 핵심 요소 및 조언
4. **한 줄 브리핑**: 이 지역을 한 마디로 정의하는 요약 멘트

친절하고 신뢰감 있는 전문가 톤(존댓말)으로 설명하고, 마크다운(Markdown) 형식을 사용하여 읽기 편하게 구조화해 주세요. 한 줄 브리핑은 마지막에 잘 눈에 띄게 배치해 주세요.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({ analysis: response.text });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ error: "AI 분석 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." });
  }
});

// API endpoint for finding matching complexes
app.post("/api/search-complexes", async (req, res) => {
  const { query } = req.body;

  if (!query) {
    return res.status(400).json({ error: "검색어를 입력해 주세요." });
  }

  try {
    const prompt = `
사용자가 입력한 부동산 검색어: "${query}"

이 검색어에 해당하는 실제 존재하는 대한민국 아파트 단지(들)의 명칭과 정확한 도로명/지번 주소를 매칭해 주세요.
만약 구체적인 아파트명이 아니라 "태리로 236"처럼 도로명 주소나 지번만 입력된 경우, 해당 주소에 위치한 아파트 단지(예: 캐슬앤파밀리에시티 2단지 등)나 해당 인근의 대표 아파트 단지들을 찾아서 목록으로 반환해 주세요.
만약 "은마아파트"처럼 아파트명만 입력한 경우, 서울시 강남구 삼성로 150에 위치한 은마아파트처럼 가장 잘 매칭되는 전국 각지의 아파트 단지의 단지명과 상세 주소를 반환해 주세요.

목록은 최대 6개까지 반환해 주시되, 한국에서 실제 존재하고 가장 인지도 높은 단지들을 추천해 주세요.
`;

    const response = await ai.models.generateContent({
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
    res.json({ complexes: list });
  } catch (error: any) {
    console.error("Gemini Search Error:", error);
    res.status(500).json({ error: "아파트 단지 검색 중 오류가 발생했습니다." });
  }
});

async function startServer() {
  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
