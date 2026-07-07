import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, 
  MapPin, 
  ExternalLink, 
  Copy, 
  Check, 
  AlertCircle, 
  HelpCircle, 
  Sparkles, 
  History, 
  Trash2, 
  Info,
  Layers,
  Compass,
  TrendingUp,
  Award,
  ArrowRight,
  RefreshCw
} from "lucide-react";

interface SearchHistoryItem {
  id: string;
  address: string;
  timestamp: number;
}

export default function App() {
  const [address, setAddress] = useState("");
  const [searchCriteria, setSearchCriteria] = useState<"address" | "complex">("address");
  const [complexList, setComplexList] = useState<{ name: string; address: string }[]>([]);
  const [isSearchingComplexes, setIsSearchingComplexes] = useState(false);
  const [searchComplexError, setSearchComplexError] = useState<string | null>(null);
  const [selectedComplex, setSelectedComplex] = useState<{ name: string; address: string } | null>(null);

  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [showPopupGuide, setShowPopupGuide] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "analysis">("all");

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("real_estate_search_history");
    if (saved) {
      try {
        setSearchHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load search history", e);
      }
    }
  }, []);

  // Save history to localStorage
  const saveHistory = (newHistory: SearchHistoryItem[]) => {
    setSearchHistory(newHistory);
    localStorage.setItem("real_estate_search_history", JSON.stringify(newHistory));
  };

  // Add search item to history
  const addToHistory = (addr: string) => {
    if (!addr.trim()) return;
    const cleanAddr = addr.trim();
    const filtered = searchHistory.filter(item => item.address !== cleanAddr);
    const newItem: SearchHistoryItem = {
      id: Math.random().toString(36).substring(2, 9),
      address: cleanAddr,
      timestamp: Date.now(),
    };
    const updated = [newItem, ...filtered].slice(0, 8); // Keep last 8 searches
    saveHistory(updated);
  };

  // Delete single history item
  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = searchHistory.filter(item => item.id !== id);
    saveHistory(updated);
  };

  // Clear all search history
  const clearHistory = () => {
    saveHistory([]);
  };

  // Clipboard copy helper
  const handleCopyAddress = (textToCopy: string) => {
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Generate deep links
  const getNaverLink = (addr: string) => {
    return `https://new.land.naver.com/search?sk=${encodeURIComponent(addr)}`;
  };

  const getDaumLink = (addr: string) => {
    return `https://map.kakao.com/?q=${encodeURIComponent(addr)}`;
  };

  const getKbLink = (addr: string) => {
    return `https://kbland.kr/map?q=${encodeURIComponent(addr)}`;
  };

  // Single link open handler with automatic copy
  const handleOpenLink = (url: string, name: string) => {
    // Automatically copy address to clipboard for convenience (especially for KB Land)
    navigator.clipboard.writeText(address);
    
    const win = window.open(url, "_blank");
    if (!win) {
      setShowPopupGuide(true);
    }
  };

  // Open all links at once (handling popup blockers)
  const handleOpenAll = () => {
    if (!address.trim()) return;
    
    addToHistory(address);
    setHasSearched(true);

    // Auto copy to clipboard
    navigator.clipboard.writeText(address.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);

    const urls = [
      getNaverLink(address),
      getDaumLink(address),
      getKbLink(address)
    ];

    let popupBlocked = false;

    urls.forEach((url) => {
      try {
        const win = window.open(url, "_blank");
        if (!win) {
          popupBlocked = true;
        }
      } catch (e) {
        popupBlocked = true;
      }
    });

    if (popupBlocked) {
      setShowPopupGuide(true);
    }

    // Trigger AI analysis in background or foreground automatically
    handleAnalyze(address);
  };

  // Run AI analysis
  const handleAnalyze = async (searchAddr: string) => {
    const targetAddr = searchAddr.trim();
    if (!targetAddr) return;

    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisResult(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ address: targetAddr }),
      });

      if (!response.ok) {
        throw new Error("서버 분석 응답에 실패했습니다.");
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      setAnalysisResult(data.analysis);
    } catch (err: any) {
      console.error(err);
      setAnalysisError(err.message || "AI 브리핑을 생성하는 과정에서 오류가 발생했습니다.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSearchComplexes = async (queryText: string) => {
    const query = queryText.trim();
    if (!query) return;

    setIsSearchingComplexes(true);
    setSearchComplexError(null);
    setComplexList([]);
    setSelectedComplex(null);

    try {
      const response = await fetch("/api/search-complexes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) {
        throw new Error("단지 검색에 실패했습니다.");
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      setComplexList(data.complexes || []);
    } catch (err: any) {
      console.error(err);
      setSearchComplexError(err.message || "단지 목록을 가져오는 과정에서 오류가 발생했습니다.");
    } finally {
      setIsSearchingComplexes(false);
    }
  };

  const handleSelectComplex = (item: { name: string; address: string }) => {
    setSelectedComplex(item);
    setAddress(item.address);
    
    // Add search item to history (use the complete address or complex name)
    addToHistory(item.address);
    setHasSearched(true);
    setActiveTab("all");

    // Auto copy to clipboard
    navigator.clipboard.writeText(item.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);

    // Open link maps
    const urls = [
      getNaverLink(item.address),
      getDaumLink(item.address),
      getKbLink(item.address)
    ];

    let popupBlocked = false;
    urls.forEach((url) => {
      try {
        const win = window.open(url, "_blank");
        if (!win) popupBlocked = true;
      } catch (e) {
        popupBlocked = true;
      }
    });

    if (popupBlocked) {
      setShowPopupGuide(true);
    }

    // Run AI analysis
    handleAnalyze(item.address);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim()) return;

    if (searchCriteria === "complex") {
      handleSearchComplexes(address);
    } else {
      setSelectedComplex(null);
      setComplexList([]);
      handleOpenAll();
    }
  };

  const handleHistoryClick = (item: SearchHistoryItem) => {
    setAddress(item.address);
    setHasSearched(true);
    setSelectedComplex(null);
    setComplexList([]);
    
    // Automatically trigger analysis
    handleAnalyze(item.address);
  };

  // Custom high-performance Markdown parser & styler for AI analysis result
  const renderMarkdown = (text: string) => {
    if (!text) return null;

    const lines = text.split("\n");
    let currentSection: "normal" | "list" = "normal";
    const elements: React.ReactNode[] = [];

    lines.forEach((line, idx) => {
      const trimmed = line.trim();

      // Skip empty lines
      if (!trimmed) {
        elements.push(<div key={`space-${idx}`} className="h-2" />);
        return;
      }

      // 1. Headers (e.g., ### Title or 1. Title or **Title**)
      if (trimmed.startsWith("###") || trimmed.startsWith("##") || trimmed.startsWith("#")) {
        const titleText = trimmed.replace(/^#+\s*/, "").replace(/\*\*/g, "");
        elements.push(
          <h3 key={`h-${idx}`} className="text-lg font-bold text-slate-100 mt-4 mb-2 flex items-center gap-2 border-b border-white/5 pb-1">
            <span className="w-1 h-4 bg-teal-400 rounded"></span>
            {titleText}
          </h3>
        );
        return;
      }

      // Match numbers like "1. **제목**" or "1. 제목"
      const numberMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
      if (numberMatch) {
        const num = numberMatch[1];
        const content = numberMatch[2].replace(/\*\*/g, "");
        
        // Icon mapping for 1, 2, 3 items based on standard prompt output
        let icon = <Layers className="w-4 h-4 text-teal-400" />;
        if (num === "1") icon = <Compass className="w-4 h-4 text-emerald-400" />;
        if (num === "2") icon = <TrendingUp className="w-4 h-4 text-amber-400" />;
        if (num === "3") icon = <Award className="w-4 h-4 text-purple-400" />;

        elements.push(
          <div key={`num-${idx}`} className="mt-4 mb-2">
            <h4 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <span className="p-1 rounded-md bg-white/5 border border-white/10 flex items-center justify-center">
                {icon}
              </span>
              <span>{content}</span>
            </h4>
          </div>
        );
        return;
      }

      // 2. Bullet list items (e.g., - item or * item)
      if (trimmed.startsWith("-") || trimmed.startsWith("*")) {
        const bulletText = trimmed.replace(/^[-\*]\s*/, "");
        
        // Parse bold text in bullet
        const boldRegex = /\*\*(.*?)\*\*/g;
        const parts = [];
        let lastIndex = 0;
        let match;

        while ((match = boldRegex.exec(bulletText)) !== null) {
          if (match.index > lastIndex) {
            parts.push(bulletText.substring(lastIndex, match.index));
          }
          parts.push(<strong key={match.index} className="text-teal-300 font-semibold">{match[1]}</strong>);
          lastIndex = boldRegex.lastIndex;
        }
        if (lastIndex < bulletText.length) {
          parts.push(bulletText.substring(lastIndex));
        }

        elements.push(
          <li key={`li-${idx}`} className="ml-5 list-disc text-sm text-slate-300 leading-relaxed my-1 pl-1">
            {parts.length > 0 ? parts : bulletText}
          </li>
        );
        return;
      }

      // 3. Highlighted Card / One-line summary
      if (trimmed.startsWith(">") || trimmed.includes("한 줄 브리핑") || trimmed.includes("한줄 브리핑")) {
        const blockText = trimmed.replace(/^>\s*/, "").replace(/\*\*/g, "");
        elements.push(
          <div key={`quote-${idx}`} className="my-5 p-4 rounded-xl bg-gradient-to-r from-teal-500/10 to-emerald-500/10 border border-teal-500/20 shadow-md">
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-400 block mb-1">💡 AI 한 줄 브리핑</span>
            <p className="text-sm font-medium text-teal-100 leading-relaxed">{blockText}</p>
          </div>
        );
        return;
      }

      // 4. Bold text paragraphs
      const boldRegex = /\*\*(.*?)\*\*/g;
      if (boldRegex.test(trimmed)) {
        boldRegex.lastIndex = 0; // reset
        const parts = [];
        let lastIndex = 0;
        let match;

        while ((match = boldRegex.exec(trimmed)) !== null) {
          if (match.index > lastIndex) {
            parts.push(trimmed.substring(lastIndex, match.index));
          }
          parts.push(<strong key={match.index} className="text-white font-bold">{match[1]}</strong>);
          lastIndex = boldRegex.lastIndex;
        }
        if (lastIndex < trimmed.length) {
          parts.push(trimmed.substring(lastIndex));
        }

        elements.push(
          <p key={`p-${idx}`} className="text-sm text-slate-300 leading-relaxed my-2">
            {parts}
          </p>
        );
        return;
      }

      // Default normal paragraph
      elements.push(
        <p key={`p-def-${idx}`} className="text-sm text-slate-300 leading-relaxed my-2">
          {trimmed}
        </p>
      );
    });

    return <div className="space-y-1 font-sans">{elements}</div>;
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 font-sans selection:bg-teal-500/30 selection:text-teal-200 overflow-x-hidden relative">
      {/* Background Decorative Mesh Gradients */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-gradient-to-br from-teal-500/10 to-indigo-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-[30%] right-10 w-[600px] h-[600px] bg-gradient-to-br from-purple-500/5 to-emerald-500/5 rounded-full blur-[140px] pointer-events-none" />
      
      {/* Top Banner or Subtle Brand Line */}
      <header className="border-b border-white/5 backdrop-blur-md sticky top-0 z-40 bg-[#0b0f19]/80">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center shadow-lg shadow-teal-500/15">
              <Sparkles className="w-4.5 h-4.5 text-slate-900" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight bg-gradient-to-r from-teal-300 to-emerald-400 bg-clip-text text-transparent">
                원클릭 부동산
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400">
                PRO AGENT
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-400 font-medium hidden md:inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              배포 환경 활성화됨
            </span>
            <a 
              href="https://github.com" 
              target="_blank" 
              rel="noreferrer"
              className="text-xs text-slate-400 hover:text-white transition-colors border border-white/5 hover:border-white/10 px-3 py-1.5 rounded-lg bg-white/5"
            >
              도움말
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12 md:py-16 relative z-10">
        {/* Main Brand Section */}
        <div className="text-center mb-10 md:mb-12">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-xs font-semibold text-teal-300 mb-4 tracking-wide">
              <Sparkles className="w-3.5 h-3.5" /> 대화형 부동산 수집 에이전트
            </span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl md:text-5xl font-display font-extrabold tracking-tight text-white leading-[1.15]"
          >
            원클릭으로 흩어진 <br className="sm:hidden" />
            <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-indigo-300 bg-clip-text text-transparent">
              부동산 정보를 한 눈에
            </span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-sm md:text-base text-slate-400 max-w-xl mx-auto mt-4 leading-relaxed"
          >
            번거로운 개별 주소 검색은 이제 끝. 주소 입력 한 번으로 KB시세, 네이버 부동산, 카카오맵 딥링크를 일괄 생성하고 AI 입지 분석 리포트까지 즉시 받아보세요.
          </motion.p>
        </div>

        {/* Search Criteria Selector */}
        <div className="flex gap-2 mb-3 px-1 justify-center sm:justify-start">
          <button
            type="button"
            onClick={() => {
              setSearchCriteria("address");
              setComplexList([]);
              setSelectedComplex(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all duration-300 flex items-center gap-1.5 ${
              searchCriteria === "address"
                ? "bg-teal-500/20 text-teal-300 border border-teal-500/30"
                : "bg-white/5 text-slate-400 hover:text-slate-200 border border-transparent cursor-pointer"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            주소 직접 분석
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchCriteria("complex");
              setComplexList([]);
              setSelectedComplex(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all duration-300 flex items-center gap-1.5 ${
              searchCriteria === "complex"
                ? "bg-teal-500/20 text-teal-300 border border-teal-500/30"
                : "bg-white/5 text-slate-400 hover:text-slate-200 border border-transparent cursor-pointer"
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            아파트/단지명 검색 (동일단지 목록)
          </button>
        </div>

        {/* Search Bar Container */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mb-8 p-1 rounded-2xl bg-gradient-to-b from-white/10 to-white/5 border border-white/10 shadow-2xl backdrop-blur-xl"
        >
          <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 flex items-center pl-4">
              <MapPin className="w-5 h-5 text-teal-400 shrink-0 mr-3" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={searchCriteria === "address" ? "지번 또는 도로명 주소를 입력하세요 (예: 반포동 2-12 또는 서초대로 397)" : "아파트 단지명 또는 도로명을 입력하세요 (예: 태리로 236 또는 은마아파트)"}
                className="w-full py-4 pr-4 bg-transparent border-0 outline-none focus:ring-0 text-slate-100 placeholder:text-slate-500 text-sm md:text-base"
              />
              {address && (
                <button
                  type="button"
                  onClick={() => handleCopyAddress(address)}
                  className="mr-3 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-teal-300 transition-all flex items-center gap-1.5 text-xs shrink-0"
                  title="주소 복사"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{copied ? "복사됨" : "복사"}</span>
                </button>
              )}
            </div>
            
            <button
              type="submit"
              disabled={!address.trim()}
              className={`py-4 px-6 sm:px-8 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer ${
                address.trim() 
                  ? "bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 active:scale-98 shadow-teal-500/20" 
                  : "bg-white/5 text-slate-500 border border-white/5 cursor-not-allowed"
              }`}
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>{searchCriteria === "complex" ? "동일 단지 검색" : "원클릭 수집 및 분석"}</span>
            </button>
          </form>
        </motion.div>

        {/* Complex Search Results */}
        {searchCriteria === "complex" && (
          <AnimatePresence>
            {(isSearchingComplexes || complexList.length > 0 || searchComplexError) && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-8 p-5 rounded-2xl bg-slate-900/60 border border-white/10 shadow-xl backdrop-blur-md"
              >
                <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-2">
                  <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-teal-400" />
                    {isSearchingComplexes ? "검색 결과를 수집 중입니다..." : "동일단지 주소 목록 (분석할 단지를 선택해 주세요)"}
                  </h3>
                  {complexList.length > 0 && !isSearchingComplexes && (
                    <span className="text-xs bg-teal-500/10 text-teal-300 px-2.5 py-0.5 rounded-full border border-teal-500/20 font-medium">
                      {complexList.length}개 단지 매칭
                    </span>
                  )}
                </div>

                {isSearchingComplexes && (
                  <div className="flex flex-col items-center justify-center py-6 gap-3">
                    <RefreshCw className="w-6 h-6 text-teal-400 animate-spin" />
                    <span className="text-xs text-slate-400">Gemini AI가 입력하신 단지명을 바탕으로 실제 주소들을 파악하고 있습니다...</span>
                  </div>
                )}

                {searchComplexError && (
                  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                    <span>{searchComplexError}</span>
                  </div>
                )}

                {!isSearchingComplexes && !searchComplexError && complexList.length === 0 && address.trim() && (
                  <div className="py-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                    <Info className="w-5 h-5 text-slate-600" />
                    검색 결과가 없습니다. 검색어를 바꾼 뒤 다시 검색해 보세요. (예: "태리로 236" 대신 "풍경채")
                  </div>
                )}

                {!isSearchingComplexes && complexList.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
                    {complexList.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSelectComplex(item)}
                        className={`text-left p-3.5 rounded-xl border transition-all flex flex-col gap-1.5 hover:scale-[1.01] group cursor-pointer ${
                          selectedComplex?.address === item.address
                            ? "bg-teal-500/20 border-teal-500/40 shadow-md shadow-teal-500/5"
                            : "bg-white/5 hover:bg-white/10 border-white/5 hover:border-white/10 text-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-semibold text-teal-300 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20 uppercase">
                            APT
                          </span>
                          <span className="text-sm font-bold text-slate-100 truncate">{item.name}</span>
                        </div>
                        <div className="text-xs text-slate-400 flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{item.address}</span>
                        </div>
                        <div className="mt-2 text-[10px] text-teal-400 font-medium flex items-center gap-1 self-end group-hover:text-teal-300 transition-colors">
                          <span>이 단지 분석하기</span>
                          <ArrowRight className="w-3 h-3" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {/* Quick History List */}
        {searchHistory.length > 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-8 flex flex-col gap-2 p-4 rounded-xl bg-white/5 border border-white/5"
          >
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="flex items-center gap-1.5 font-medium">
                <History className="w-3.5 h-3.5 text-teal-400" /> 최근 검색 주소
              </span>
              <button 
                onClick={clearHistory}
                className="text-slate-500 hover:text-red-400 transition-colors flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> 전체 삭제
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {searchHistory.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleHistoryClick(item)}
                  className="group flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-lg bg-white/5 hover:bg-teal-500/10 border border-white/5 hover:border-teal-500/20 text-xs text-slate-300 hover:text-teal-200 cursor-pointer transition-all"
                >
                  <MapPin className="w-3 h-3 text-slate-500 group-hover:text-teal-400" />
                  <span className="truncate max-w-[150px] sm:max-w-[240px]">{item.address}</span>
                  <button
                    onClick={(e) => deleteHistoryItem(item.id, e)}
                    className="p-0.5 rounded hover:bg-white/10 text-slate-500 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Dynamic Display Area after search */}
        <AnimatePresence mode="wait">
          {hasSearched && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.5 }}
              className="space-y-6"
            >
              {/* Tab Selector */}
              <div className="flex border-b border-white/10 gap-6">
                <button
                  onClick={() => setActiveTab("all")}
                  className={`pb-3 text-sm font-medium tracking-tight relative transition-colors ${
                    activeTab === "all" ? "text-teal-300" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  원클릭 부동산 지도/시세 링크
                  {activeTab === "all" && (
                    <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-400" />
                  )}
                </button>
                <button
                  onClick={() => setActiveTab("analysis")}
                  className={`pb-3 text-sm font-medium tracking-tight relative transition-colors flex items-center gap-1.5 ${
                    activeTab === "analysis" ? "text-teal-300" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> AI 입지 분석 리포트
                  {activeTab === "analysis" && (
                    <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-400" />
                  )}
                </button>
              </div>

              {activeTab === "all" && (
                <div className="space-y-6">
                  {/* Action Bar for "Open All" */}
                  <div className="p-5 rounded-2xl bg-slate-900/40 border border-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-400 shrink-0">
                        <Info className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">동시 검색 및 자동 클립보드 복사</h4>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          '모든 사이트 열기' 클릭 시, 주소가 클립보드에 자동 복사되어 KB 부동산 등 검색창 입력 제한이 있는 사이트에서도 <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200 text-[10px]">Ctrl+V</kbd> 로 바로 검색할 수 있습니다.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleOpenAll}
                      className="w-full md:w-auto shrink-0 bg-white/10 hover:bg-white/15 text-white border border-white/10 hover:border-white/20 py-2.5 px-5 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-98"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>모든 사이트 한 번에 열기</span>
                    </button>
                  </div>

                  {/* Desktop Grid / Mobile Cards for individual sites */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* NAVER Real Estate */}
                    <motion.div 
                      whileHover={{ y: -3, scale: 1.01 }}
                      className="p-5 rounded-2xl bg-gradient-to-b from-[#111625] to-[#0e111d] border border-white/5 hover:border-emerald-500/20 shadow-xl flex flex-col justify-between h-48 group cursor-pointer"
                      onClick={() => handleOpenLink(getNaverLink(address), "네이버 부동산")}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-bold text-emerald-400 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 uppercase font-mono">
                            NAVER
                          </span>
                          <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors" />
                        </div>
                        <h3 className="text-base font-bold text-slate-100 group-hover:text-emerald-300 transition-colors">네이버페이 부동산</h3>
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                          해당 위치의 실시간 매물 호가, 평형별 시세, 단지 상세 정보 및 공인중개사 등록 정보를 확인합니다.
                        </p>
                      </div>
                      <div className="flex items-center justify-between border-t border-white/5 pt-3 text-[11px] text-slate-500">
                        <span>매물 및 세부 호가</span>
                        <span className="font-mono flex items-center gap-1 group-hover:text-slate-300">바로가기 <ArrowRight className="w-3 h-3" /></span>
                      </div>
                    </motion.div>

                    {/* KB Land */}
                    <motion.div 
                      whileHover={{ y: -3, scale: 1.01 }}
                      className="p-5 rounded-2xl bg-gradient-to-b from-[#111625] to-[#0e111d] border border-white/5 hover:border-amber-500/20 shadow-xl flex flex-col justify-between h-48 group cursor-pointer"
                      onClick={() => handleOpenLink(getKbLink(address), "KB 부동산")}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-bold text-amber-400 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 uppercase font-mono">
                            KB LAND
                          </span>
                          <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
                        </div>
                        <h3 className="text-base font-bold text-slate-100 group-hover:text-amber-300 transition-colors">KB국민은행 시세</h3>
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                          주택담보대출의 기준이 되는 KB시세 기준가, 대출한도 가이드 및 세무 자문 분석을 확인합니다.
                        </p>
                      </div>
                      <div className="flex items-center justify-between border-t border-white/5 pt-3 text-[11px] text-slate-500">
                        <span>대출 기준 가격 / 시세</span>
                        <span className="font-mono flex items-center gap-1 group-hover:text-slate-300">복사 후 이동 <ArrowRight className="w-3 h-3" /></span>
                      </div>
                    </motion.div>

                    {/* Kakao Map */}
                    <motion.div 
                      whileHover={{ y: -3, scale: 1.01 }}
                      className="p-5 rounded-2xl bg-gradient-to-b from-[#111625] to-[#0e111d] border border-white/5 hover:border-indigo-500/20 shadow-xl flex flex-col justify-between h-48 group cursor-pointer"
                      onClick={() => handleOpenLink(getDaumLink(address), "다음 지도")}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-bold text-indigo-400 px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 uppercase font-mono">
                            DAUM MAP
                          </span>
                          <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
                        </div>
                        <h3 className="text-base font-bold text-slate-100 group-hover:text-indigo-300 transition-colors">카카오맵 (다음지도)</h3>
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                          지번 경계, 로드뷰 실사 정보, 주변 학군 도보 시간 및 인프라까지 지리적 접근성을 실사 확인합니다.
                        </p>
                      </div>
                      <div className="flex items-center justify-between border-t border-white/5 pt-3 text-[11px] text-slate-500">
                        <span>위치 경계 / 로드뷰</span>
                        <span className="font-mono flex items-center gap-1 group-hover:text-slate-300">바로가기 <ArrowRight className="w-3 h-3" /></span>
                      </div>
                    </motion.div>
                  </div>
                </div>
              )}

              {/* AI Report Tab */}
              {(activeTab === "analysis" || isAnalyzing || analysisResult) && (
                <div className="space-y-4">
                  {isAnalyzing ? (
                    <div className="p-6 rounded-2xl bg-slate-900/40 border border-white/5 space-y-4">
                      <div className="flex items-center gap-3">
                        <RefreshCw className="w-5 h-5 text-teal-400 animate-spin" />
                        <span className="text-sm font-semibold text-slate-200">AI가 입력하신 주소의 가치와 입지를 입체 분석 중입니다...</span>
                      </div>
                      <div className="space-y-2">
                        <div className="h-4 bg-white/5 rounded-md w-3/4 animate-pulse" />
                        <div className="h-4 bg-white/5 rounded-md w-5/6 animate-pulse" />
                        <div className="h-4 bg-white/5 rounded-md w-2/3 animate-pulse" />
                        <div className="h-4 bg-white/5 rounded-md w-1/2 animate-pulse" />
                      </div>
                    </div>
                  ) : analysisError ? (
                    <div className="p-6 rounded-2xl bg-red-500/5 border border-red-500/20 flex gap-3">
                      <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-bold text-red-300">분석 실패</h4>
                        <p className="text-xs text-red-400/80 mt-1">{analysisError}</p>
                        <button
                          onClick={() => handleAnalyze(address)}
                          className="mt-3 px-3 py-1.5 rounded-lg bg-red-500/10 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition-all flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" /> 다시 시도
                        </button>
                      </div>
                    </div>
                  ) : analysisResult ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="p-6 md:p-8 rounded-2xl bg-gradient-to-b from-[#111625] to-[#0e111d] border border-white/5 shadow-xl relative overflow-hidden"
                    >
                      {/* Decorative elements inside report */}
                      <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/5 rounded-full blur-2xl pointer-events-none" />
                      
                      <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-lg bg-teal-500/10 text-teal-400">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-white">
                              {selectedComplex ? `${selectedComplex.name} 입지 분석 리포트` : "AI 에이전트 분석 리포트"}
                            </h3>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              {selectedComplex ? selectedComplex.address : "실시간 데이터 연산 및 입지 가치 분석 완료"}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleAnalyze(address)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-slate-200 transition-all"
                          title="다시 분석"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {renderMarkdown(analysisResult)}
                    </motion.div>
                  ) : (
                    <div className="p-8 text-center rounded-2xl bg-white/5 border border-white/5 text-slate-400">
                      <Sparkles className="w-8 h-8 text-slate-600 mx-auto mb-3" />
                      <p className="text-sm">입력된 주소에 대한 입지 분석을 요청해 보세요.</p>
                      <button
                        onClick={() => handleAnalyze(address)}
                        className="mt-4 px-4 py-2 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 text-xs font-semibold transition-all inline-flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> 지금 분석 시작하기
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Guide/Popup Blocker Alert Modal */}
      <AnimatePresence>
        {showPopupGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPopupGuide(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md p-6 rounded-2xl bg-[#111625] border border-white/10 shadow-2xl z-10"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-full bg-amber-500/10 text-amber-400 shrink-0">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">브라우저 팝업 차단 감지</h3>
                  <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                    한 번의 클릭으로 3개 부동산 사이트를 동시에 띄우는 중 일부 창이 차단되었습니다.
                  </p>
                  
                  <div className="mt-4 p-3.5 rounded-xl bg-white/5 border border-white/5 text-xs text-slate-300 space-y-2">
                    <p className="font-semibold text-slate-200">💡 팝업 차단 우회 방법:</p>
                    <ol className="list-decimal pl-4 space-y-1 text-slate-400">
                      <li>브라우저 주소창 우측 상단의 <strong className="text-amber-300">'팝업 차단됨'</strong> 아이콘을 누릅니다.</li>
                      <li><strong className="text-slate-200">'원클릭 부동산'의 팝업 및 리디렉션을 항상 허용</strong>을 선택합니다.</li>
                      <li>확인을 누른 뒤 '모든 사이트 한 번에 열기'를 다시 시도해 주세요.</li>
                    </ol>
                  </div>

                  <p className="text-[11px] text-slate-500 mt-4 leading-relaxed">
                    * 팝업을 허용하지 않으시려면, 하단의 개별 카드들을 하나씩 클릭하여 안전하게 접속하실 수도 있습니다.
                  </p>

                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={() => setShowPopupGuide(false)}
                      className="px-5 py-2.5 rounded-xl bg-teal-400 text-slate-950 font-bold text-xs hover:bg-teal-300 transition-colors"
                    >
                      가이드 닫기
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="border-t border-white/5 mt-20 py-8 bg-[#0b0f19]">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 원클릭 부동산. All rights reserved.</p>
          <div className="flex gap-4">
            <span className="hover:text-slate-400 transition-colors cursor-pointer">이용약관</span>
            <span className="hover:text-slate-400 transition-colors cursor-pointer">개인정보처리방침</span>
            <span className="hover:text-slate-400 transition-colors cursor-pointer">문의하기</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
