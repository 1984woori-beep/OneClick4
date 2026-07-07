import { GoogleGenAI } from "@google/genai";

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

  const { address } = req.body;

  if (!address) {
    return res.status(400).json({ error: "주소를 입력해 주세요." });
  }

  try {
    const aiInstance = getAI();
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

    const response = await aiInstance.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    return res.status(200).json({ analysis: response.text });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return res.status(500).json({ error: "AI 분석 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." });
  }
}
