
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, ExternalLink, Clock, PlayCircle, ChevronRight, Eye, Share2, Zap, ArrowRight, SlidersHorizontal, X, Check, Calendar, FileText, Video, Filter, ArrowLeft, Sparkles, BrainCircuit, TrendingUp, Monitor, Trophy, Bookmark, Type, Minus, Plus, ThumbsUp, ThumbsDown, MessageCircle, Copy, ArrowUp, Maximize, User, Tag, Heart, Mic, Camera, Sun, Cloud, CloudRain, Volume2, PauseCircle, Link2, ShieldCheck, Newspaper, MapPin, Smartphone, Settings, Send, Download, BookOpen, PenTool, FileBadge, History, CalendarDays, ScrollText, Bot, Globe, Map, Scale, BookA, Instagram, Facebook, Youtube } from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { searchNews, chatWithArticle, generateComparison } from '../services/geminiService';
import { SEOHead } from './SEOHead';
import { Language, NewsArticle, TimelineEvent, AIPerspective, KeyFigure, ImpactStat, OfficialDocument, ChatMessage, ComparisonData } from '../types';
import { CATEGORIES_DICT, REGIONS_DICT, TRANSLATIONS, toCyrillic } from '../utils/i18n';

// --- RICH MOCK DATA HELPERS ---

const getMockAuthor = (lang: Language) => {
    return {
        name: "Aziza Umarova",
        role: lang === 'uz' ? "Siyosiy Tahlilchi" : lang === 'oz' ? "Сиёсий Таҳлилчи" : lang === 'ru' ? "Полит. Аналитик" : "Political Analyst",
        avatar: "https://picsum.photos/seed/author1/100/100"
    };
};

const getTimeline = (lang: Language): TimelineEvent[] => {
    return [
        { id: 't1', date: '20 Dek', title: lang === 'uz' ? "Dastlabki muzokaralar boshlandi" : "Initial negotiations started" },
        { id: 't2', date: '22 Dek', title: lang === 'uz' ? "Shartnoma loyihasi e'lon qilindi" : "Draft agreement published" },
        { id: 't3', date: '24 Dek', title: lang === 'uz' ? "Parlament tasdiqladi" : "Parliament approved" },
        { id: 't4', date: 'Bugun', title: lang === 'uz' ? "Rasmiy imzolash marosimi" : "Official signing ceremony" },
    ];
};

const getOfficialDocs = (lang: Language): OfficialDocument[] => [
    { id: 'd1', type: 'decree', title: lang === 'uz' ? "Aholini ijtimoiy qo'llab-quvvatlash tizimini yanada takomillashtirish to'g'risida" : "On further improvement of the social support system for the population", date: '25.12.2025', number: 'PF-158', link: '#' },
    { id: 'd2', type: 'resolution', title: lang === 'uz' ? "2026 yilgi Davlat byudjeti parametrlari to'g'risida" : "On the parameters of the State Budget for 2026", date: '24.12.2025', number: 'PQ-240', link: '#' },
    { id: 'd3', type: 'law', title: lang === 'uz' ? "Sun'iy intellekt texnologiyalarini tartibga solish to'g'risida" : "On regulation of artificial intelligence technologies", date: '22.12.2025', number: 'O\'RQ-980', link: '#' },
];

const getPerspectives = (lang: Language): AIPerspective[] => [
    { type: 'pro', text: lang === 'uz' ? "Iqtisodiy o'sishni 5% ga tezlashtiradi" : "Accelerates economic growth by 5%" },
    { type: 'pro', text: lang === 'uz' ? "Yangi ish o'rinlari yaratiladi" : "New jobs will be created" },
    { type: 'con', text: lang === 'uz' ? "Ekologik xavflar ortishi mumkin" : "Ecological risks might increase" },
    { type: 'con', text: lang === 'uz' ? "Qisqa muddatli inflyatsiya xavfi" : "Risk of short-term inflation" },
];

const getKeyFigures = (): KeyFigure[] => [
    { value: "$5.2 bln", label: "Investitsiya" },
    { value: "25 000", label: "Ish o'rni" },
    { value: "2030", label: "Muddat" },
];

const getImpactStats = (lang: Language): ImpactStat[] => [
    { subject: lang === 'uz' ? 'Iqtisod' : 'Eco', score: 90 },
    { subject: lang === 'uz' ? 'Siyosat' : 'Pol', score: 75 },
    { subject: lang === 'uz' ? 'Jamiyat' : 'Soc', score: 60 },
    { subject: lang === 'uz' ? 'Texno' : 'Tech', score: 85 },
    { subject: lang === 'uz' ? 'Ekologiya' : 'Env', score: 40 },
];

const getVideoNews = (lang: Language) => {
    return [1, 2, 3, 4, 5].map(i => ({
        id: `vid-${i}`,
        title: lang === 'uz' ? "Video: Voqea joyidan maxsus reportaj" : "Video: Special report from the scene",
        image: `https://picsum.photos/seed/video${i}/800/600`,
        duration: "04:20",
        views: 3400 * i
    }));
};

// --- HELPER COMPONENTS ---

const UtilityBar = ({ lang }: { lang: Language }) => (
    <div className="flex items-center gap-4 text-xs font-bold text-slate-500 bg-white/50 px-4 py-2 rounded-full border border-white/60 shadow-sm backdrop-blur-sm">
        <div className="flex items-center gap-1.5 text-blue-600">
            <Sun className="w-4 h-4 text-amber-500" />
            <span>Toshkent +12°C</span>
        </div>
        <div className="w-px h-4 bg-slate-300"></div>
        <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><span className="text-green-600">$</span> 12,850</span>
            <span className="flex items-center gap-1"><span className="text-blue-600">€</span> 13,420</span>
            <span className="flex items-center gap-1"><span className="text-red-600">₽</span> 135</span>
        </div>
    </div>
);

const ReactionBar = () => {
    return (
        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 mt-8">
            <h4 className="font-bold text-slate-700 text-sm">Munosabat bildiring:</h4>
            <div className="flex gap-4">
                {[
                    { icon: "👍", label: "Like" },
                    { icon: "❤️", label: "Love" },
                    { icon: "👏", label: "Clap" },
                    { icon: "🤔", label: "Hmm" },
                    { icon: "😡", label: "Angry" },
                ].map((r, i) => (
                    <button key={i} className="flex flex-col items-center gap-1 group transition-transform hover:scale-110 active:scale-90">
                        <span className="text-2xl group-hover:drop-shadow-md filter">{r.icon}</span>
                        <span className="text-[10px] text-slate-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity">{r.label}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}

// --- ARTICLE CHAT COMPONENT ---
const ArticleAIChat = ({ article }: { article: NewsArticle }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    const handleSend = async () => {
        if (!input.trim()) return;
        const userMsg: ChatMessage = { role: 'user', text: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);

        try {
            const response = await chatWithArticle(article.content || article.summary, userMsg.text);
            setMessages(prev => [...prev, { role: 'ai', text: response }]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    return (
        <>
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-6 right-6 z-[60] p-4 bg-slate-900 text-white rounded-full shadow-2xl hover:scale-110 transition-transform border-4 border-white/20"
            >
                {isOpen ? <X className="w-6 h-6" /> : <Bot className="w-6 h-6" />}
            </button>

            {isOpen && (
                <div className="fixed bottom-24 right-6 z-[60] w-80 sm:w-96 bg-white/95 backdrop-blur-xl rounded-[2rem] shadow-2xl border border-white/50 overflow-hidden flex flex-col h-[500px] animate-in slide-in-from-bottom-10 fade-in">
                    <div className="p-4 bg-slate-900 text-white flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h4 className="font-bold text-sm">Maqola Tahlilchisi</h4>
                            <p className="text-[10px] opacity-70">Gemini 2.5 tomonidan quvvatlanadi</p>
                        </div>
                    </div>
                    
                    <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                        {messages.length === 0 && (
                            <div className="text-center p-6 text-slate-400">
                                <Bot className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                <p className="text-xs font-medium">Bu maqola bo'yicha savollaringiz bormi? Menga yozing.</p>
                                <div className="mt-4 flex flex-wrap justify-center gap-2">
                                    {["Qisqacha mazmuni", "Asosiy sanalar", "Kimlar tilga olingan?"].map(q => (
                                        <button key={q} onClick={() => setInput(q)} className="text-[10px] px-2 py-1 bg-white border border-slate-200 rounded-lg hover:border-blue-400">
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                        {messages.map((m, i) => (
                            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] p-3 rounded-2xl text-xs font-medium ${m.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white border border-slate-100 text-slate-700 rounded-bl-none shadow-sm'}`}>
                                    {m.text}
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="flex justify-start">
                                <div className="bg-white p-3 rounded-2xl rounded-bl-none shadow-sm flex gap-1">
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-100"></span>
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200"></span>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="p-3 bg-white border-t border-slate-100 flex gap-2">
                        <input 
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                            placeholder="Savol bering..."
                            className="flex-1 bg-slate-100 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 ring-blue-100"
                        />
                        <button onClick={handleSend} disabled={loading} className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50">
                            <Send className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};

// --- MAIN COMPONENT ---

interface NewsFrontendProps {
    activeCategory?: string;
    language: Language;
    articles: NewsArticle[];
    setArticles: (articles: NewsArticle[]) => void;
}

export const NewsFrontend: React.FC<NewsFrontendProps> = ({ activeCategory = "Barchasi", language, articles, setArticles }) => {
  const [query, setQuery] = useState('');
  const [aiResult, setAiResult] = useState<{text: string, sources: any[]} | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [activeRegion, setActiveRegion] = useState<string | null>(null);
  
  // States for viewing and settings
  const [fontSize, setFontSize] = useState(18);
  const [readingProgress, setReadingProgress] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showSubscribeModal, setShowSubscribeModal] = useState(false);
  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'sepia'>('light');
  const [isPaperMode, setIsPaperMode] = useState(false);
  const [showAppearanceMenu, setShowAppearanceMenu] = useState(false);
  const [visibleCount, setVisibleCount] = useState(9);
  
  // Innovation States
  const [isComparing, setIsComparing] = useState(false);
  
  // New States
  const [archiveDate, setArchiveDate] = useState<string>('');

  // Computed Data
  const t = TRANSLATIONS.ui;
  const officialDocs = useMemo(() => getOfficialDocs(language), [language]);
  
  // Infinite Marquee Items
  const breakingNewsRaw = useMemo(() => [
      "O'zbekiston Jahon Savdo Tashkilotiga a'zo bo'ldi",
      "Toshkentda yangi metro liniyasi ishga tushdi",
      "Ilon Mask Samarqandga tashrif buyurdi",
      "Yangi soliq imtiyozlari e'lon qilindi",
      "Markaziy Bank asosiy stavkani tushirdi"
  ], [language]);

  const breakingNews = useMemo(() => [...breakingNewsRaw, ...breakingNewsRaw], [breakingNewsRaw]);

  // Filter News
  const filteredNews = useMemo(() => {
      let filtered = articles.filter(item => {
          // Only show published articles in public view
          if (item.status !== 'published') return false;

          const matchCategory = activeCategory === "Barchasi" || item.category === activeCategory;
          const matchRegion = !activeRegion || item.region === activeRegion;
          
          if (query) {
              const titleMatch = item.title.toLowerCase().includes(query.toLowerCase()) || 
                                 (item.translations?.[language]?.title || "").toLowerCase().includes(query.toLowerCase());
              return matchCategory && matchRegion && titleMatch;
          }

          return matchCategory && matchRegion;
      });
      return filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [articles, activeCategory, activeRegion, query, language]);

  const mainArticle = useMemo(() => filteredNews.length > 0 ? filteredNews[0] : null, [filteredNews]);
  const videoNews = useMemo(() => getVideoNews(language), [language]);

  // Scroll Listener
  useEffect(() => {
    const handleScroll = () => {
        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        const currentProgress = (window.scrollY / totalHeight) * 100;
        setReadingProgress(currentProgress);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Reset pagination on filter change
  useEffect(() => {
      setVisibleCount(9);
  }, [activeCategory, activeRegion, query]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;
    // Local filtering happens in useMemo
  };

  const handleLoadMore = () => {
      setVisibleCount(prev => prev + 9);
  };

  const handleArticleClick = (article: NewsArticle | any) => {
    // Increment views logic
    const updatedArticles = articles.map(a => 
        a.id === article.id ? { ...a, views: (a.views || 0) + 1 } : a
    );
    setArticles(updatedArticles);

    // Determine content language fallback
    let displayTitle = article.title;
    let displayContent = article.content;
    let displaySummary = article.summary;

    if (article.translations && article.translations[language]) {
        if (article.translations[language].title) displayTitle = article.translations[language].title;
        if (article.translations[language].content) displayContent = article.translations[language].content;
        if (article.translations[language].summary) displaySummary = article.translations[language].summary;
    }

    const enrichedArticle = {
        ...article,
        title: displayTitle,
        content: displayContent,
        summary: displaySummary,
        author: article.author || getMockAuthor(language),
        tags: article.tags || ["News", "Uzbekistan", article.category],
        image: article.imageUrl || article.image || `https://picsum.photos/seed/${article.id}/1200/800`,
        factCheckScore: article.factCheckScore || Math.floor(Math.random() * 20) + 80, 
        timeline: article.timeline || getTimeline(language),
        perspectives: article.perspectives || getPerspectives(language),
        keyFigures: article.keyFigures || getKeyFigures(),
        impactStats: article.impactStats || getImpactStats(language),
    };
    setSelectedArticle(enrichedArticle);
    if(enrichedArticle.isEditorial || enrichedArticle.type === 'article') {
        setIsPaperMode(true);
    } else {
        setIsPaperMode(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyLink = () => {
    alert("Nusxalandi!");
  };

  const handleSubscribe = () => {
      alert("Tabriklaymiz! Siz muvaffaqiyatli obuna bo'ldingiz.");
      setShowSubscribeModal(false);
  };

  const handleCompare = async () => {
      if(!selectedArticle) return;
      setIsComparing(true);
      try {
          const comparison = await generateComparison(selectedArticle.content || selectedArticle.summary);
          if (comparison) {
              setSelectedArticle(prev => prev ? {...prev, aiComparison: comparison} : null);
          }
      } finally {
          setIsComparing(false);
      }
  };

  const getThemeStyles = () => {
      switch(themeMode) {
          case 'dark': return 'bg-slate-900 text-slate-100';
          case 'sepia': return 'bg-[#f4ecd8] text-[#5b4636]';
          default: return 'bg-white text-slate-800';
      }
  };

  const renderArticleView = () => {
     if (!selectedArticle) return null;
     const themeClass = getThemeStyles();
     const containerClass = isPaperMode ? "max-w-4xl" : "max-w-6xl";
     const fontClass = isPaperMode ? "font-serif" : "font-sans";

     return (
        <div className={`pb-32 animate-in fade-in slide-in-from-bottom-8 duration-700 relative ${themeMode === 'dark' ? 'bg-slate-950' : ''} ${themeMode === 'sepia' ? 'bg-[#f4ecd8]' : ''}`}>
             
             {/* NEW: Article AI Chat */}
             <ArticleAIChat article={selectedArticle} />

             <SEOHead 
                title={selectedArticle.title}
                description={selectedArticle.summary || selectedArticle.title}
                image={selectedArticle.image}
            />
            
            <div className="fixed top-0 left-0 h-1.5 bg-slate-100 z-[60] w-full">
                <div className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 transition-all duration-150 ease-out" style={{ width: `${readingProgress}%` }}></div>
            </div>

            <div className={`container mx-auto ${containerClass} px-4 pt-6 flex justify-between items-center relative z-50`}>
                <button onClick={() => setSelectedArticle(null)} className="mb-6 flex items-center gap-2 px-5 py-3 bg-white/80 backdrop-blur-md rounded-2xl shadow-sm hover:shadow-lg hover:bg-white transition-all text-slate-600 font-bold hover:text-blue-600 group border border-white/50 active:scale-95">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                    </div>
                    {t.home[language]}
                </button>
                
                <div className="flex gap-2">
                    <button 
                        onClick={() => setIsPaperMode(!isPaperMode)}
                        className={`p-3 rounded-2xl shadow-sm hover:shadow-lg transition-all flex items-center gap-2 ${isPaperMode ? 'bg-slate-900 text-white' : 'bg-white/80 text-slate-600'}`}
                        title={t.paperMode[language]}
                    >
                        <BookOpen className="w-5 h-5" />
                        <span className="text-xs font-bold hidden sm:inline">{t.paperMode[language]}</span>
                    </button>

                    <div className="relative">
                        <button onClick={() => setShowAppearanceMenu(!showAppearanceMenu)} className="p-3 bg-white/80 rounded-2xl shadow-sm hover:shadow-lg transition-all text-slate-600">
                            <Settings className="w-5 h-5" />
                        </button>
                        {showAppearanceMenu && (
                            <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 animate-in fade-in slide-in-from-top-2 z-50">
                                <h5 className="text-xs font-bold text-slate-400 uppercase mb-3">{t.accessibility[language]}</h5>
                                <div className="flex justify-between items-center mb-4 bg-slate-50 rounded-xl p-1">
                                    <button onClick={() => setFontSize(Math.max(14, fontSize - 2))} className="p-2 hover:bg-white rounded-lg flex-1 flex justify-center"><Minus className="w-4 h-4"/></button>
                                    <span className="text-xs font-bold">{fontSize}px</span>
                                    <button onClick={() => setFontSize(Math.min(32, fontSize + 2))} className="p-2 hover:bg-white rounded-lg flex-1 flex justify-center"><Plus className="w-4 h-4"/></button>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => setThemeMode('light')} className={`flex-1 py-2 rounded-xl text-xs font-bold border ${themeMode === 'light' ? 'bg-slate-100 border-slate-300' : 'bg-white border-slate-100'}`}>A</button>
                                    <button onClick={() => setThemeMode('sepia')} className={`flex-1 py-2 rounded-xl text-xs font-bold border bg-[#f4ecd8] text-[#5b4636] ${themeMode === 'sepia' ? 'ring-2 ring-amber-400' : ''}`}>A</button>
                                    <button onClick={() => setThemeMode('dark')} className={`flex-1 py-2 rounded-xl text-xs font-bold border bg-slate-900 text-white ${themeMode === 'dark' ? 'ring-2 ring-blue-500' : ''}`}>A</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className={`container mx-auto ${containerClass} px-4 grid grid-cols-1 ${isPaperMode ? 'lg:grid-cols-1' : 'lg:grid-cols-12'} gap-10 relative`}>
                <div className={`${isPaperMode ? 'lg:col-span-1 max-w-3xl mx-auto' : 'lg:col-span-8'}`}>
                     <div className={`rounded-[2.5rem] p-6 md:p-12 mb-10 relative overflow-hidden shadow-2xl transition-colors duration-500 border border-white/10 ${themeClass} ${isPaperMode ? 'bg-[url("https://www.transparenttextures.com/patterns/cream-paper.png")]' : ''}`}>
                         <div className="flex flex-wrap items-center gap-4 mb-8 justify-center lg:justify-start">
                            <span className="px-4 py-1.5 bg-blue-600 text-white text-xs font-bold uppercase tracking-widest rounded-full shadow-lg shadow-blue-500/30">{selectedArticle.category}</span>
                            <span className={`flex items-center gap-2 text-sm font-semibold px-3 py-1 rounded-full ${themeMode === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-500'}`}><Clock className="w-4 h-4" /> 25 Dek, 16:45</span>
                            <span className={`flex items-center gap-2 text-sm font-semibold px-3 py-1 rounded-full ${themeMode === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-500'}`}><Eye className="w-4 h-4" /> {selectedArticle.views}</span>
                         </div>
                         
                         <h1 className={`text-3xl md:text-4xl lg:text-6xl font-black mb-8 leading-tight tracking-tight text-center lg:text-left ${fontClass}`}>{selectedArticle.title}</h1>
                         
                         {isPaperMode && selectedArticle.author && (
                             <div className="flex items-center justify-center lg:justify-start gap-4 mb-8 border-y border-slate-200 py-6">
                                 <img src={(selectedArticle.author as any).avatar} className="w-16 h-16 rounded-full border-4 border-slate-100" />
                                 <div>
                                     <h4 className="font-bold text-lg text-slate-800 font-serif">{(selectedArticle.author as any).name}</h4>
                                     <p className="text-sm text-slate-500 font-medium uppercase tracking-wider">{(selectedArticle.author as any).role}</p>
                                 </div>
                             </div>
                         )}

                         {/* INNOVATION: Glossary Helper Button (Mock) */}
                         <div className="flex justify-end mb-4">
                             <button className="flex items-center gap-2 text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors">
                                 <BookA className="w-4 h-4" /> {t.glossary[language]}
                             </button>
                         </div>

                         {!isPaperMode && (
                             <div className={`flex items-center gap-4 mb-8 rounded-2xl p-3 border ${themeMode === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                                 <button 
                                    onClick={() => setIsPlaying(!isPlaying)}
                                    className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all flex-shrink-0"
                                 >
                                     {isPlaying ? <PauseCircle className="w-6 h-6" /> : <PlayCircle className="w-6 h-6" />}
                                 </button>
                                 <div className="flex-1">
                                     <h5 className="text-xs font-bold uppercase tracking-wider mb-1 opacity-70">{t.listen[language]}</h5>
                                     <div className="h-1.5 bg-slate-200/20 rounded-full overflow-hidden">
                                         <div className={`h-full bg-blue-500 rounded-full transition-all duration-1000 ${isPlaying ? 'w-2/3' : 'w-0'}`}></div>
                                     </div>
                                 </div>
                                 <span className="text-xs font-bold opacity-70">03:45</span>
                             </div>
                         )}

                         <div className="h-[250px] sm:h-[500px] w-full rounded-[2rem] overflow-hidden mb-12 shadow-xl relative group cursor-zoom-in" onClick={() => setLightboxOpen(true)}>
                            <img src={selectedArticle.imageUrl || selectedArticle.image} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={selectedArticle.title} />
                            <div className="absolute bottom-0 left-0 right-0 p-4 bg-black/50 text-white text-xs backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">
                                Foto: Xalq So'zi / Arxiv
                            </div>
                         </div>

                         {/* NEW: Fact Check with Google Search Grounding */}
                         {!isPaperMode && (
                             <div className="mb-8 flex flex-col gap-4 p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
                                 <div className="flex items-center justify-between">
                                     <div className="flex items-center gap-3">
                                         <div className="p-2 bg-blue-100 text-blue-600 rounded-full">
                                             <Globe className="w-5 h-5" />
                                         </div>
                                         <div>
                                             <h5 className="font-bold text-slate-800 text-sm">Fact Check (Google Search)</h5>
                                             <p className="text-xs text-slate-500">Maqola ishonchliligini real vaqtda tekshirish</p>
                                         </div>
                                     </div>
                                     <button onClick={() => {
                                         // Logic to simulate checking, would call searchNews service in real integration
                                         alert("Google Search orqali ma'lumotlar tekshirilmoqda...");
                                     }} className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-blue-600 transition-colors">
                                         Tekshirish
                                     </button>
                                 </div>
                                 {selectedArticle.factCheckScore && (
                                     <div className="flex items-center gap-2 mt-2">
                                         <div className="h-2 flex-1 bg-slate-100 rounded-full overflow-hidden">
                                             <div className="h-full bg-green-500" style={{ width: `${selectedArticle.factCheckScore}%` }}></div>
                                         </div>
                                         <span className="text-xs font-bold text-green-600">{selectedArticle.factCheckScore}% Ishonchli</span>
                                     </div>
                                 )}
                             </div>
                         )}

                         <div className={`prose prose-lg max-w-none marker:text-blue-500 ${themeMode === 'dark' ? 'prose-invert' : 'prose-slate'} ${fontClass} ${isPaperMode ? 'columns-1 md:columns-2 gap-10 text-justify hyphens-auto' : ''}`} style={{ fontSize: `${fontSize}px` }}>
                            <div dangerouslySetInnerHTML={{ __html: selectedArticle.content }} />
                         </div>

                         {/* INNOVATION: Comparative Analysis */}
                         {!isPaperMode && (
                             <div className="my-10 border border-slate-200 rounded-[2rem] p-6 bg-slate-50">
                                 <div className="flex items-center justify-between mb-4">
                                     <div className="flex items-center gap-3">
                                         <div className="p-2 bg-purple-100 text-purple-600 rounded-xl">
                                             <Scale className="w-6 h-6" />
                                         </div>
                                         <div>
                                             <h4 className="font-black text-slate-800 text-lg">{t.comparison[language]}</h4>
                                             <p className="text-xs text-slate-500">{t.compareDesc[language]}</p>
                                         </div>
                                     </div>
                                     {!selectedArticle.aiComparison && (
                                         <button 
                                            onClick={handleCompare} 
                                            disabled={isComparing}
                                            className="px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-bold shadow-lg hover:bg-purple-700 transition-all flex items-center gap-2"
                                         >
                                             {isComparing ? <Sparkles className="w-4 h-4 animate-spin"/> : "Solishtirish"}
                                         </button>
                                     )}
                                 </div>
                                 
                                 {selectedArticle.aiComparison && (
                                     <div className="bg-white rounded-xl border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-2">
                                         <div className="p-4 bg-purple-50 border-b border-purple-100 font-bold text-slate-700 text-sm">
                                             {selectedArticle.aiComparison.title}
                                         </div>
                                         <div className="overflow-x-auto">
                                             <table className="w-full text-sm text-left">
                                                 <thead className="text-xs text-slate-400 uppercase bg-slate-50">
                                                     <tr>
                                                         <th className="px-6 py-3">Mezon</th>
                                                         <th className="px-6 py-3">Hozirgi</th>
                                                         <th className="px-6 py-3">Tarixiy/Qiyosiy</th>
                                                         <th className="px-6 py-3">Farq</th>
                                                     </tr>
                                                 </thead>
                                                 <tbody>
                                                     {selectedArticle.aiComparison.points.map((p, i) => (
                                                         <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                                                             <td className="px-6 py-4 font-bold text-slate-700">{p.criteria}</td>
                                                             <td className="px-6 py-4 text-blue-600 font-bold">{p.current}</td>
                                                             <td className="px-6 py-4 text-slate-500">{p.historical}</td>
                                                             <td className={`px-6 py-4 font-bold ${p.diff.includes('+') ? 'text-green-500' : 'text-red-500'}`}>{p.diff}</td>
                                                         </tr>
                                                     ))}
                                                 </tbody>
                                             </table>
                                         </div>
                                     </div>
                                 )}
                             </div>
                         )}

                         <div className="my-10 p-6 rounded-[2rem] bg-gradient-to-r from-blue-500 to-blue-600 text-white relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl print:hidden">
                             <div className="relative z-10">
                                 <h4 className="text-xl font-black mb-1">{t.telegramJoin[language]}</h4>
                                 <p className="text-blue-100 text-sm font-medium">{t.telegramDesc[language]}</p>
                             </div>
                             <button className="relative z-10 px-6 py-3 bg-white text-blue-600 rounded-xl font-black shadow-lg hover:scale-105 transition-transform flex items-center gap-2 whitespace-nowrap">
                                 <Send className="w-4 h-4" /> Obuna bo'lish
                             </button>
                             <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-white/10 skew-x-12 -mr-10"></div>
                             <Smartphone className="absolute -left-4 -bottom-4 w-32 h-32 text-white/20 rotate-12" />
                         </div>

                         {!isPaperMode && (
                             <div className={`p-6 rounded-[2rem] mb-10 border ${themeMode === 'dark' ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                                 <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                                     <BrainCircuit className="w-6 h-6 text-purple-600" /> {t.aiPerspectives[language]}
                                 </h3>
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                     <div>
                                         <h4 className="text-xs font-black uppercase text-green-600 mb-3 flex items-center gap-2"><ThumbsUp className="w-4 h-4"/> {t.pros[language]}</h4>
                                         <ul className="space-y-2">
                                             {selectedArticle.perspectives?.filter((p: AIPerspective) => p.type === 'pro').map((p: AIPerspective, i: number) => (
                                                 <li key={i} className="flex gap-2 text-sm font-medium opacity-80">
                                                     <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" /> {p.text}
                                                 </li>
                                             ))}
                                         </ul>
                                     </div>
                                     <div>
                                         <h4 className="text-xs font-black uppercase text-red-600 mb-3 flex items-center gap-2"><ThumbsDown className="w-4 h-4"/> {t.cons[language]}</h4>
                                         <ul className="space-y-2">
                                             {selectedArticle.perspectives?.filter((p: AIPerspective) => p.type === 'con').map((p: AIPerspective, i: number) => (
                                                 <li key={i} className="flex gap-2 text-sm font-medium opacity-80">
                                                     <X className="w-4 h-4 text-red-500 shrink-0 mt-0.5" /> {p.text}
                                                 </li>
                                             ))}
                                         </ul>
                                     </div>
                                 </div>
                             </div>
                         )}

                         <ReactionBar />
                     </div>
                </div>

                {!isPaperMode && (
                    <div className="lg:col-span-4 space-y-8">
                         <div className="glass-panel p-6 rounded-[2rem] border border-white/60 shadow-lg">
                            <h4 className="font-bold text-slate-400 text-xs uppercase tracking-wider mb-4">Ulashish</h4>
                            <div className="grid grid-cols-2 gap-3">
                                 <button className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-white hover:bg-slate-50 text-slate-600 border border-slate-100 transition-all"><Share2 className="w-5 h-5" /> Share</button>
                                 <button onClick={handleCopyLink} className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-white hover:bg-slate-50 text-slate-600 border border-slate-100 transition-all"><Copy className="w-5 h-5" /> Link</button>
                            </div>
                         </div>

                         <div className="glass-panel p-6 rounded-[2rem] border-l-4 border-l-purple-500 relative overflow-hidden">
                             <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full -mr-10 -mt-10 blur-xl"></div>
                             <h3 className="font-black text-lg text-slate-800 mb-6 flex items-center gap-2 relative z-10">
                                 <Link2 className="w-5 h-5 text-purple-600" /> {t.timeline[language]}
                             </h3>
                             <div className="relative pl-2 border-l-2 border-slate-200 space-y-6">
                                 {selectedArticle.timeline?.map((event: TimelineEvent, i: number) => (
                                     <div key={i} className="relative pl-6 group">
                                         <div className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-white shadow-sm ${i === selectedArticle.timeline.length - 1 ? 'bg-purple-600 animate-pulse' : 'bg-slate-300'}`}></div>
                                         <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">{event.date}</span>
                                         <h4 className={`text-sm font-bold leading-snug group-hover:text-purple-600 transition-colors ${i === selectedArticle.timeline.length - 1 ? 'text-slate-900' : 'text-slate-600'}`}>
                                             {event.title}
                                         </h4>
                                     </div>
                                 ))}
                             </div>
                         </div>

                         <div className="glass-panel p-6 rounded-[2rem] relative overflow-hidden">
                             <h3 className="font-black text-lg text-slate-800 mb-4 flex items-center gap-2">
                                 <TrendingUp className="w-5 h-5 text-blue-600" /> {t.impactRadar[language]}
                             </h3>
                             <div className="h-[250px] w-full -ml-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={selectedArticle.impactStats}>
                                    <PolarGrid stroke="#e2e8f0" />
                                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }} />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                    <Radar name="Impact" dataKey="score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
                                    </RadarChart>
                                </ResponsiveContainer>
                             </div>
                         </div>
                    </div>
                )}
            </div>
        </div>
     );
  };

  if (selectedArticle) return renderArticleView();

  return (
    <div className="pb-20">
      <SEOHead title={t.home[language]} description="Xalq So'zi - Next Gen Platform" />

      {/* --- STANDARD FEATURE: REGION FILTER --- */}
      <div className="container mx-auto max-w-[1400px] px-2 sm:px-0 mb-4">
          <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar py-2">
              <span className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-2 shrink-0">
                  <MapPin className="w-3 h-3" /> {t.regions[language]}
              </span>
              <button 
                  onClick={() => setActiveRegion(null)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                      activeRegion === null
                      ? 'bg-blue-600 text-white shadow-md' 
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-100'
                  }`}
              >
                  Barchasi
              </button>
              {Object.keys(REGIONS_DICT).map((regionKey) => (
                  <button 
                    key={regionKey}
                    onClick={() => setActiveRegion(regionKey)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                        activeRegion === regionKey 
                        ? 'bg-blue-600 text-white shadow-md' 
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-100'
                    }`}
                  >
                      {REGIONS_DICT[regionKey][language]}
                  </button>
              ))}
          </div>
      </div>
      
      {/* --- SUBSCRIPTION MODAL --- */}
      {showSubscribeModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in">
              <div className="bg-white rounded-[2.5rem] w-full max-w-4xl overflow-hidden shadow-2xl relative">
                  <button onClick={() => setShowSubscribeModal(false)} className="absolute top-4 right-4 p-2 bg-slate-100 rounded-full hover:bg-slate-200 transition-colors z-20"><X className="w-5 h-5" /></button>
                  <div className="grid grid-cols-1 md:grid-cols-2">
                      <div className="bg-slate-900 p-10 text-white flex flex-col justify-center relative overflow-hidden">
                          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl -mr-10 -mt-10"></div>
                          <h2 className="text-4xl font-black mb-4">Premium Obuna</h2>
                          <p className="text-slate-400 mb-8 leading-relaxed">Xalq So'zi gazetasining PDF shakli, eksklyuziv tahliliy maqolalar va arxividan cheksiz foydalanish imkoniyati.</p>
                          <ul className="space-y-4 mb-8">
                              <li className="flex items-center gap-3"><Check className="w-5 h-5 text-green-400" /> Elektron Gazeta (PDF)</li>
                              <li className="flex items-center gap-3"><Check className="w-5 h-5 text-green-400" /> Reklamasiz o'qish</li>
                              <li className="flex items-center gap-3"><Check className="w-5 h-5 text-green-400" /> 1991-yildan arxiv</li>
                          </ul>
                      </div>
                      <div className="p-10 bg-white">
                          <h3 className="text-2xl font-bold text-slate-800 mb-6">Tarifni tanlang</h3>
                          <div className="space-y-4">
                              <div className="border-2 border-slate-100 p-4 rounded-xl hover:border-blue-600 cursor-pointer transition-colors group">
                                  <div className="flex justify-between items-center mb-1">
                                      <span className="font-bold text-slate-700">1 Oy</span>
                                      <span className="text-xl font-black text-blue-600 group-hover:scale-110 transition-transform">25,000 so'm</span>
                                  </div>
                                  <p className="text-xs text-slate-400">Sinov davri uchun ideal</p>
                              </div>
                              <div className="border-2 border-blue-600 bg-blue-50 p-4 rounded-xl cursor-pointer relative overflow-hidden">
                                  <div className="absolute top-0 right-0 bg-blue-600 text-white text-[10px] font-bold px-2 py-1 rounded-bl-xl">AVZAL</div>
                                  <div className="flex justify-between items-center mb-1">
                                      <span className="font-bold text-slate-800">1 Yil</span>
                                      <span className="text-xl font-black text-blue-600">250,000 so'm</span>
                                  </div>
                                  <p className="text-xs text-slate-500">2 oy bepul + sovg'alar</p>
                              </div>
                          </div>
                          <button onClick={handleSubscribe} className="w-full mt-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg hover:shadow-blue-500/30 transition-all">To'lovga o'tish</button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* --- HEADER & UTILITIES --- */}
      <div className="container mx-auto max-w-[1400px] mb-2 flex flex-col md:flex-row justify-between items-center gap-4 relative z-30 px-2 sm:px-0">
          <UtilityBar lang={language} />
          <div className="flex-1 max-w-xl w-full">
            <form onSubmit={handleSearch} className="relative z-10 flex items-center group w-full">
                <div className="absolute left-4 text-slate-400">
                    {loading ? <Sparkles className="w-5 h-5 animate-spin text-purple-600" /> : <BrainCircuit className="w-5 h-5 text-blue-500" />}
                </div>
                <input 
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.searchPlaceholder[language]}
                    className="w-full glass-input pl-12 pr-24 py-2.5 rounded-full text-slate-800 placeholder-slate-400 outline-none shadow-sm focus:shadow-xl focus:shadow-purple-500/10 text-sm font-medium transition-all bg-white/70"
                />
                <button type="submit" className="absolute right-1.5 px-4 py-1.5 bg-slate-900 text-white rounded-full hover:bg-blue-600 transition-all shadow-md text-xs font-bold">
                    {t.searchBtn[language]}
                </button>
            </form>
          </div>
      </div>

      {/* --- MAIN LAYOUT GRID --- */}
      <div className="container mx-auto max-w-[1400px] px-2 sm:px-0 mb-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* --- LEFT COLUMN: NEWSPAPER CORE (Span 8) --- */}
          <div className="lg:col-span-8 space-y-8">
              
              {/* FEATURE 1: E-GAZETA WIDGET & ARCHIVE */}
              <div className="bg-slate-800 rounded-[2.5rem] p-8 text-white relative overflow-hidden shadow-2xl flex flex-col md:flex-row items-center gap-8">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
                  
                  {/* Paper Preview */}
                  <div className="flex-shrink-0 relative group perspective-1000">
                      <div className="w-40 h-56 bg-slate-300 rounded-lg shadow-2xl rotate-y-12 rotate-z-2 border-l-4 border-white/10 relative overflow-hidden transition-transform duration-500 group-hover:rotate-0 group-hover:scale-105 cursor-pointer">
                          <img src="https://picsum.photos/seed/paper/300/400" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10 flex flex-col justify-end p-3">
                              <span className="text-[10px] font-bold text-white/80">№ 245 (8520)</span>
                              <span className="text-xs font-bold">25 Dekabr</span>
                          </div>
                      </div>
                  </div>

                  {/* Controls */}
                  <div className="flex-1 text-center md:text-left z-10 space-y-4">
                      <div>
                          <span className="inline-block px-3 py-1 bg-blue-600 rounded-full text-[10px] font-bold uppercase tracking-widest mb-2 shadow-lg shadow-blue-900/50">{t.eGazeta[language]}</span>
                          <h3 className="text-3xl font-black leading-none">{t.todaysIssue[language]}</h3>
                      </div>
                      
                      <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                          <button className="px-5 py-3 bg-white text-slate-900 rounded-xl font-bold text-sm hover:bg-slate-200 transition-colors flex items-center gap-2 shadow-lg">
                              <BookOpen className="w-4 h-4" /> {t.readPdf[language]}
                          </button>
                          <button onClick={() => setShowSubscribeModal(true)} className="px-5 py-3 bg-transparent border border-white/30 text-white rounded-xl font-bold text-sm hover:bg-white/10 transition-colors flex items-center gap-2">
                              <FileBadge className="w-4 h-4" /> {t.subscribe[language]}
                          </button>
                      </div>

                      {/* ARCHIVE WIDGET */}
                      <div className="pt-4 border-t border-white/10 flex items-center gap-3 justify-center md:justify-start">
                          <span className="text-xs font-bold opacity-60 uppercase tracking-wide flex items-center gap-1"><History className="w-3 h-3" /> {t.archive[language]}:</span>
                          <div className="relative group">
                              <input 
                                  type="date" 
                                  className="bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-xs font-bold text-white outline-none focus:bg-white/20 transition-all cursor-pointer"
                                  value={archiveDate}
                                  onChange={(e) => setArchiveDate(e.target.value)}
                              />
                          </div>
                      </div>
                  </div>
              </div>

              {/* TICKER */}
              <div className="bg-slate-900 text-white rounded-xl overflow-hidden flex items-center shadow-lg border border-white/10 relative h-10">
                  <div className="bg-blue-600 px-4 h-full flex items-center font-black text-xs uppercase tracking-widest shrink-0 z-20">
                      {t.breakingNews[language]}
                  </div>
                  <div className="flex-grow overflow-hidden relative h-full flex items-center">
                      <div className="animate-marquee flex items-center gap-8 pl-4">
                          {breakingNews.map((news, i) => (
                              <span key={i} className="text-xs font-semibold text-slate-200 whitespace-nowrap">
                                  {news} <span className="mx-2 text-blue-500">•</span>
                              </span>
                          ))}
                      </div>
                  </div>
              </div>

              {/* MAIN HERO ARTICLE */}
              {mainArticle && (
                  <article onClick={() => handleArticleClick(mainArticle)} className="h-[450px] sm:h-[500px] rounded-[2.5rem] overflow-hidden relative group cursor-pointer shadow-lg hover:shadow-2xl transition-all duration-500">
                       <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/20 to-transparent z-10"></div>
                       <img src={mainArticle.imageUrl || mainArticle.image} className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-1000" alt="Main" />
                       <div className="absolute top-6 left-6 z-20">
                           <span className="px-3 py-1 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-lg shadow-lg flex items-center gap-1">
                               <Zap className="w-3 h-3 fill-white" /> {t.editorsChoice[language]}
                           </span>
                       </div>
                       <div className="absolute bottom-0 p-8 z-20 max-w-3xl">
                           <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight mb-4 drop-shadow-sm">{mainArticle.title}</h2>
                           <p className="text-slate-200 text-sm sm:text-base line-clamp-2 mb-5 opacity-90 font-medium">{mainArticle.summary}</p>
                           <div className="flex items-center gap-4 text-slate-300 text-xs font-bold">
                               <span className="bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-lg text-white border border-white/20">{mainArticle.category}</span>
                               <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> 10:30</span>
                           </div>
                       </div>
                  </article>
              )}
          </div>

          {/* --- RIGHT COLUMN: UTILITIES (Span 4) --- */}
          <div className="lg:col-span-4 space-y-6">
              
              {/* EXCHANGE & WEATHER (Compact) */}
              <div className="glass-panel p-6 rounded-[2rem] bg-gradient-to-br from-white to-slate-50">
                  <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                          <Sun className="w-8 h-8 text-amber-500" />
                          <div>
                              <div className="text-xl font-black text-slate-800">12°C</div>
                              <div className="text-[10px] font-bold text-slate-400 uppercase">Toshkent</div>
                          </div>
                      </div>
                      <div className="text-right">
                          <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Valyuta</div>
                          <div className="font-black text-green-600 text-sm">1 USD = 12,850</div>
                      </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-slate-100 rounded-lg p-2">
                          <div className="text-[10px] text-slate-400 font-bold">EUR</div>
                          <div className="text-xs font-black text-slate-700">13,420</div>
                      </div>
                      <div className="bg-slate-100 rounded-lg p-2">
                          <div className="text-[10px] text-slate-400 font-bold">RUB</div>
                          <div className="text-xs font-black text-slate-700">135</div>
                      </div>
                      <div className="bg-slate-100 rounded-lg p-2">
                          <div className="text-[10px] text-slate-400 font-bold">CNY</div>
                          <div className="text-xs font-black text-slate-700">1,780</div>
                      </div>
                  </div>
              </div>

              {/* BANNER AD (Compact) */}
              <div className="aspect-square bg-slate-100 rounded-[2rem] flex items-center justify-center relative overflow-hidden group cursor-pointer border border-slate-200">
                  <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                  <span className="text-slate-400 font-bold text-xs uppercase tracking-widest z-10 group-hover:scale-110 transition-transform">Reklama</span>
                  <div className="absolute inset-0 border-2 border-dashed border-slate-300 rounded-[2rem] m-4 pointer-events-none"></div>
              </div>
              
              {/* Sidebar Category Links (Fixed Navigation) */}
              <div className="glass-panel p-6 rounded-[2rem] border-t-4 border-slate-800">
                  <h3 className="font-black text-lg text-slate-800 mb-4">{t.sections[language]}</h3>
                  <div className="space-y-2">
                      {Object.keys(CATEGORIES_DICT).filter(c => c !== "Barchasi").slice(0, 6).map(cat => (
                          <div key={cat} className="flex justify-between items-center group cursor-pointer hover:bg-slate-50 p-2 rounded-lg transition-colors">
                             <span className="text-sm font-bold text-slate-600 group-hover:text-slate-900">{CATEGORIES_DICT[cat][language]}</span>
                             <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600" />
                          </div>
                      ))}
                  </div>
              </div>
          </div>
      </div>

      {/* --- VIDEO NEWS STRIP --- */}
      <div className="container mx-auto max-w-[1400px] px-2 sm:px-0 mb-12">
        <div className="bg-slate-900 rounded-[2.5rem] p-6 sm:p-8 relative overflow-hidden shadow-2xl">
             <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[100px] pointer-events-none"></div>
             <div className="flex items-center justify-between mb-6 relative z-10">
                 <h2 className="text-2xl font-black text-white flex items-center gap-3">
                     <div className="p-2 bg-red-600 rounded-full"><PlayCircle className="w-5 h-5 text-white fill-white" /></div>
                     {t.videoNews[language]}
                 </h2>
                 <button className="text-slate-400 text-sm font-bold hover:text-white transition-colors flex items-center gap-1">
                     Barchasi <ChevronRight className="w-4 h-4" />
                 </button>
             </div>
             
             <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar relative z-10">
                 {videoNews.map((vid, i) => (
                     <div key={vid.id} className="min-w-[280px] sm:min-w-[320px] group cursor-pointer relative rounded-2xl overflow-hidden aspect-video shadow-lg hover:scale-105 transition-transform duration-300">
                         <img src={vid.image} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" alt="Vid" />
                         <div className="absolute inset-0 flex items-center justify-center">
                             <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/40 group-hover:scale-110 transition-transform">
                                 <PlayCircle className="w-6 h-6 text-white fill-white" />
                             </div>
                         </div>
                         <div className="absolute bottom-2 right-2 bg-black/70 px-2 py-1 rounded text-xs font-bold text-white">{vid.duration}</div>
                         <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent">
                             <h4 className="text-white font-bold text-sm line-clamp-2 leading-snug">{vid.title}</h4>
                         </div>
                     </div>
                 ))}
             </div>
        </div>
      </div>

      {/* --- DYNAMIC NEWS GRID --- */}
      <div className="container mx-auto max-w-[1400px] px-2 sm:px-0 mb-12">
        {filteredNews.length > 0 ? (
            <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
                    {filteredNews.slice(0, visibleCount).map(news => (
                        <div key={news.id} onClick={() => handleArticleClick(news)} className="glass-panel p-0 rounded-[2rem] overflow-hidden group cursor-pointer border border-white/60 hover:shadow-2xl transition-all duration-500">
                            <div className="aspect-[16/10] relative overflow-hidden">
                                <img src={news.imageUrl || news.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={news.title} />
                                <div className="absolute top-4 left-4 flex gap-2">
                                    <span className="bg-white/90 backdrop-blur-md px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider text-slate-800 shadow-sm">{news.category}</span>
                                    {news.region && <span className="bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">{news.region}</span>}
                                </div>
                            </div>
                            <div className="p-6">
                                <span className="text-xs font-bold text-slate-400 mb-2 block flex items-center gap-2">
                                    <Clock className="w-3 h-3" /> {news.timestamp}
                                </span>
                                <h3 className="text-lg font-bold text-slate-800 leading-tight group-hover:text-blue-600 transition-colors line-clamp-3">
                                    {news.translations?.[language]?.title || news.title}
                                </h3>
                            </div>
                        </div>
                    ))}
                </div>
                {visibleCount < filteredNews.length && (
                    <div className="flex justify-center">
                        <button onClick={handleLoadMore} className="bg-white border border-slate-200 text-slate-600 px-8 py-3 rounded-xl font-bold hover:bg-slate-50 transition-colors shadow-sm">
                            Ko'proq yuklash
                        </button>
                    </div>
                )}
            </>
        ) : (
            <div className="text-center py-20">
                <p className="text-slate-400 font-medium">Bu bo'limda hozircha yangiliklar yo'q.</p>
            </div>
        )}
      </div>

      {/* --- PHOTO NEWS --- */}
      <div className="container mx-auto max-w-[1400px] px-2 sm:px-0">
        <div className="glass-panel p-0 rounded-[2.5rem] overflow-hidden mb-12 relative group">
            <div className="absolute inset-0 bg-black/40 z-10 transition-opacity group-hover:bg-black/20"></div>
            <img src="https://picsum.photos/seed/panorama/1400/500" className="w-full h-[300px] object-cover" />
            <div className="absolute bottom-0 left-0 p-8 z-20 max-w-2xl">
                <span className="bg-white text-black text-xs font-black uppercase px-3 py-1 rounded mb-3 inline-block">{t.photoNews[language]}</span>
                <h2 className="text-3xl text-white font-black leading-tight mb-2">Toshkentning tungi manzaralari: Yangi yil shukuhi</h2>
                <p className="text-white/80 text-sm font-medium">Poytaxt ko'chalari bayramona chiroqlar bilan bezatildi. Fotoreportaj.</p>
            </div>
            <div className="absolute top-6 right-6 z-20 bg-white/20 backdrop-blur-md p-3 rounded-full border border-white/50 text-white animate-pulse">
                <Camera className="w-6 h-6" />
            </div>
        </div>
      </div>
    </div>
  );
};
