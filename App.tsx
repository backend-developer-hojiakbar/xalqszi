
import React, { useState, useEffect, useCallback } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { NewsFrontend } from './components/NewsFrontend';
import { ViewMode, Language, NewsArticle, ArticleStatus, ArticleType } from './types';
import { TRANSLATIONS, CATEGORIES_DICT, PRIMARY_CATS, SECONDARY_CATS, toCyrillic, REGIONS_DICT } from './utils/i18n';
import { LayoutDashboard, Menu, X, Globe, ChevronRight, Sparkles, Mail, Phone, MapPin, Facebook, Instagram, Twitter, Youtube, Send, ChevronDown } from 'lucide-react';

// --- MASSIVE MOCK DATA GENERATOR ---

const generateMockData = (): NewsArticle[] => {
    const categories = Object.keys(CATEGORIES_DICT).filter(k => k !== "Barchasi");
    const regions = Object.keys(REGIONS_DICT);
    const statuses: ArticleStatus[] = ['published', 'published', 'published', 'draft', 'pending_review'];
    const types: ArticleType[] = ['news', 'news', 'news', 'article'];
    
    const titles = {
        uz: [
            "Yangi investitsiya loyihalari tasdiqlandi", "Toshkentda yirik xalqaro forum bo'lib o'tdi",
            "Prezident yangi qarorni imzoladi", "Futbol bo'yicha terma jamoamiz g'alaba qozondi",
            "Sun'iy intellekt sohasida katta o'zgarishlar", "Qishloq xo'jaligida yangi texnologiyalar",
            "Ta'lim tizimini isloh qilish davom etmoqda", "Eksport hajmi o'tgan yilga nisbatan oshdi",
            "Yangi metro bekatlari foydalanishga topshirildi", "Iqlim o'zgarishi bo'yicha konferensiya",
            "Startaplar uchun yangi grantlar e'lon qilindi", "Tibbiyot sohasida yangi uskunalar",
            "Turizm salohiyatini oshirish choralari", "Energetika tizimida modernizatsiya ishlari"
        ],
        ru: [
            "Утверждены новые инвестиционные проекты", "В Ташкенте прошел крупный международный форум",
            "Президент подписал новое постановление", "Сборная по футболу одержала победу",
            "Большие перемены в сфере искусственного интеллекта", "Новые технологии в сельском хозяйстве",
            "Реформа системы образования продолжается", "Объем экспорта вырос по сравнению с прошлым годом"
        ],
        en: [
            "New investment projects approved", "Large international forum held in Tashkent",
            "President signs new decree", "National football team wins match",
            "Major changes in Artificial Intelligence sector", "New technologies in agriculture",
            "Education system reform continues", "Export volume increased compared to last year"
        ]
    };

    const articles: NewsArticle[] = [];

    // Create 150 mock articles
    for (let i = 0; i < 150; i++) {
        const cat = categories[Math.floor(Math.random() * categories.length)];
        const region = regions[Math.floor(Math.random() * regions.length)];
        const status = statuses[Math.floor(Math.random() * statuses.length)];
        const type = types[Math.floor(Math.random() * types.length)];
        const baseTitle = titles.uz[Math.floor(Math.random() * titles.uz.length)];
        
        // Random date within last 30 days
        const date = new Date();
        date.setDate(date.getDate() - Math.floor(Math.random() * 30));
        const dateStr = date.toISOString().split('T')[0];

        articles.push({
            id: `mock-${i}`,
            title: `${baseTitle} (${i + 1})`,
            summary: `Bu maqola ${cat} yo'nalishida ${region} hududida bo'lib o'tgan muhim voqealar haqida hikoya qiladi. Tafsilotlar bilan tanishing.`,
            content: `<p>Ushbu voqea <strong>${dateStr}</strong> kuni <strong>${CATEGORIES_DICT[cat]['uz']}</strong> sohasida katta ahamiyat kasb etdi.</p><p>Mutaxassislarning fikriga ko'ra, bu o'zgarishlar kelajakda ijobiy natijalar beradi. ${region} viloyati hokimligi bu borada qo'shimcha chora-tadbirlar ishlab chiqmoqda.</p><h3>Asosiy maqsadlar:</h3><ul><li>Iqtisodiy samaradorlikni oshirish</li><li>Aholi turmush darajasini yaxshilash</li><li>Yangi ish o'rinlarini yaratish</li></ul><p>Batafsil ma'lumotlarni tez orada taqdim etamiz.</p>`,
            category: cat,
            region: region,
            status: status,
            type: type,
            views: Math.floor(Math.random() * 50000) + 500,
            timestamp: dateStr,
            imageUrl: `https://picsum.photos/seed/${cat}${i}/800/600`,
            authorId: 'u2',
            tags: [cat, region, "Yangiliklar", "2025"],
            isEditorial: type === 'article',
            factCheckScore: Math.floor(Math.random() * 20) + 80,
            translations: {
                uz: { title: `${baseTitle}`, summary: "Qisqacha mazmun...", content: "To'liq maqola..." },
                oz: { title: toCyrillic(baseTitle), summary: toCyrillic("Qisqacha mazmun..."), content: toCyrillic("To'liq maqola...") },
                ru: { title: titles.ru[i % titles.ru.length] || "Новости", summary: "Краткое содержание...", content: "Полная статья..." },
                en: { title: titles.en[i % titles.en.length] || "News", summary: "Summary...", content: "Full content..." }
            }
        });
    }

    return articles;
};

// --- APP COMPONENT ---

export default function App() {
  const [currentView, setCurrentView] = useState<ViewMode>(ViewMode.PUBLIC);
  const [activeCategory, setActiveCategory] = useState<string>("Barchasi");
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [language, setLanguage] = useState<Language>('uz');
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  
  // CENTRALIZED STATE FOR ARTICLES
  const [articles, setArticles] = useState<NewsArticle[]>([]);

  // Initialize Data
  useEffect(() => {
      const storedArticles = localStorage.getItem('xs_articles');
      if (storedArticles) {
          try {
             setArticles(JSON.parse(storedArticles));
          } catch(e) {
             setArticles(generateMockData());
          }
      } else {
          const initialData = generateMockData();
          setArticles(initialData);
          localStorage.setItem('xs_articles', JSON.stringify(initialData));
      }
  }, []);

  // Save changes to localStorage whenever articles change
  useEffect(() => {
      if (articles.length > 0) {
          localStorage.setItem('xs_articles', JSON.stringify(articles));
      }
  }, [articles]);

  const t = TRANSLATIONS.ui;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleCategoryClick = (catKey: string) => {
    setActiveCategory(catKey);
    setCurrentView(ViewMode.PUBLIC);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsMobileMenuOpen(false);
  };

  const changeLanguage = (lang: Language) => {
    setLanguage(lang);
    setIsLangMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const getLangLabel = (l: Language) => {
      switch(l) {
          case 'uz': return "O'zbek";
          case 'oz': return "Ўзбек";
          case 'ru': return "Русский";
          case 'en': return "English";
      }
  };

  // Function to update articles from sub-components
  const handleUpdateArticles = (newArticles: NewsArticle[]) => {
      setArticles(newArticles);
  };

  // --- ADMIN / WORKSPACE LAYOUT ---
  if (currentView === ViewMode.ADMIN) {
      return (
          <div className="min-h-screen bg-[#f8fafc] font-sans text-slate-800">
              <AdminPanel 
                language={language} 
                onExit={() => setCurrentView(ViewMode.PUBLIC)}
                articles={articles}
                setArticles={handleUpdateArticles}
              />
          </div>
      );
  }

  // --- PUBLIC LAYOUT ---
  return (
    <div className="min-h-screen flex flex-col font-sans text-slate-800 bg-[#f0f2f5]">
      
      {/* --- NAVIGATION --- */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex flex-col items-center pointer-events-none">
        
        {/* ROW 1: PRIMARY (Dynamic Island Style) */}
        <div className={`transition-all duration-700 ease-out w-full flex justify-center ${isScrolled ? 'pt-2' : 'pt-4 sm:pt-6'}`}>
             <div className={`glass-panel pointer-events-auto transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) flex items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3 rounded-[2rem] shadow-2xl border border-white/40 ${isScrolled ? 'w-[98%] max-w-[1400px] xl:w-[92%] bg-white/90 backdrop-blur-2xl' : 'w-[98%] max-w-6xl bg-white/60 backdrop-blur-xl animate-float'}`}>
                
                {/* Logo Area */}
                <div 
                    className="flex items-center gap-2 sm:gap-3 cursor-pointer group active:scale-95 transition-transform flex-shrink-0" 
                    onClick={() => { setActiveCategory("Barchasi"); window.scrollTo({top:0, behavior:'smooth'}); }}
                >
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-[#1A2F50] to-[#2a4570] rounded-xl sm:rounded-2xl flex items-center justify-center text-white font-black text-sm sm:text-lg tracking-tighter shadow-lg shadow-blue-900/20 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                    XS
                  </div>
                  <div className="flex flex-col hidden sm:flex">
                    <span className="text-base sm:text-xl font-bold text-slate-800 leading-none tracking-tight group-hover:text-blue-700 transition-colors">
                      {language === 'oz' ? toCyrillic("Xalq So'zi") : "Xalq So'zi"}
                    </span>
                    <span className="text-[8px] sm:text-[9px] text-slate-500 font-semibold tracking-[0.2em] uppercase opacity-70 group-hover:opacity-100 transition-opacity">
                      AI Platform
                    </span>
                  </div>
                </div>

                {/* Desktop Menu - PRIMARY Categories */}
                <div className="hidden lg:flex items-center gap-1 mx-4 bg-white/30 p-1.5 rounded-full border border-white/20 backdrop-blur-md overflow-x-auto hide-scrollbar flex-grow mask-linear-fade max-w-2xl justify-center">
                   <div className="flex items-center gap-1 min-w-max px-2">
                      {PRIMARY_CATS.map((catKey) => (
                        <button 
                            key={catKey}
                            onClick={() => handleCategoryClick(catKey)}
                            className={`px-3 py-1.5 sm:px-5 sm:py-2 text-xs sm:text-sm font-bold rounded-full whitespace-nowrap transition-all duration-300 ${activeCategory === catKey ? 'bg-white text-blue-700 shadow-md scale-105 ring-1 ring-blue-100' : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 hover:shadow-sm'}`}
                        >
                            {CATEGORIES_DICT[catKey][language]}
                        </button>
                      ))}
                   </div>
                </div>

                {/* Right Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                   {/* Language Switcher Desktop */}
                   <div className="relative hidden md:block">
                        <button 
                            onClick={() => setIsLangMenuOpen(!isLangMenuOpen)} 
                            className="flex items-center gap-1.5 px-3 py-2 bg-white/50 rounded-full hover:bg-white transition-colors text-xs font-bold text-slate-700 border border-transparent hover:border-slate-200"
                        >
                            <Globe className="w-3.5 h-3.5" />
                            {language.toUpperCase()}
                            <ChevronDown className="w-3 h-3 opacity-50" />
                        </button>
                        {isLangMenuOpen && (
                            <div className="absolute top-full right-0 mt-2 w-32 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-top-2">
                                {(['uz', 'oz', 'ru', 'en'] as Language[]).map(l => (
                                    <button 
                                        key={l}
                                        onClick={() => changeLanguage(l)}
                                        className={`w-full text-left px-4 py-2 text-xs font-bold hover:bg-blue-50 transition-colors ${language === l ? 'text-blue-600 bg-blue-50/50' : 'text-slate-600'}`}
                                    >
                                        {getLangLabel(l)}
                                    </button>
                                ))}
                            </div>
                        )}
                   </div>

                   <button 
                    onClick={() => setCurrentView(ViewMode.ADMIN)}
                    className="flex items-center gap-2 text-xs sm:text-sm font-bold px-3 py-2 sm:px-4 sm:py-2.5 rounded-full transition-all duration-300 shadow-lg hover:scale-105 active:scale-95 bg-slate-800 text-white shadow-slate-500/30 hover:bg-slate-900"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> 
                    <span className="hidden md:inline">{t.admin[language]}</span>
                  </button>
                   
                   <div className="lg:hidden">
                        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 sm:p-2.5 bg-white/50 rounded-xl text-slate-700 active:scale-90 transition-transform hover:bg-white">
                             {isMobileMenuOpen ? <X className="w-5 h-5"/> : <Menu className="w-5 h-5"/>}
                        </button>
                   </div>
                </div>
            </div>
        </div>

        {/* ROW 2: SECONDARY (Glass Strip) */}
        <div className={`w-full flex justify-center mt-2 sm:mt-3 pointer-events-auto transition-all duration-500 animate-in slide-in-from-top-4 fade-in ${isScrolled ? 'opacity-0 -translate-y-10 pointer-events-none hidden' : 'opacity-100 translate-y-0'}`}>
             <div className="w-[95%] max-w-5xl bg-white/40 backdrop-blur-md border border-white/30 rounded-xl sm:rounded-2xl shadow-lg flex items-center overflow-x-auto hide-scrollbar py-1 px-1">
                 <div className="flex items-center gap-2 px-2 min-w-max mx-auto">
                    {SECONDARY_CATS.map((catKey, idx) => (
                        <button 
                            key={catKey}
                            onClick={() => handleCategoryClick(catKey)}
                            className={`px-3 py-1.5 sm:px-4 sm:py-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider rounded-lg transition-all duration-300 flex items-center gap-1 ${activeCategory === catKey ? 'bg-slate-800 text-white shadow-md transform scale-105' : 'text-slate-600 hover:bg-white/60 hover:text-blue-600'}`}
                            style={{ animationDelay: `${idx * 50}ms` }}
                        >
                            {CATEGORIES_DICT[catKey][language]}
                        </button>
                    ))}
                 </div>
             </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
          <div className="fixed inset-0 z-40 bg-white/95 backdrop-blur-3xl pt-32 px-6 lg:hidden animate-in fade-in slide-in-from-top-10 duration-300 overflow-y-auto">
             <div className="mb-6 grid grid-cols-4 gap-2">
                {(['uz', 'oz', 'ru', 'en'] as Language[]).map(l => (
                    <button 
                        key={l}
                        onClick={() => changeLanguage(l)}
                        className={`py-2 rounded-xl text-xs font-bold border transition-colors ${language === l ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-600 border-slate-100'}`}
                    >
                        {l.toUpperCase()}
                    </button>
                ))}
             </div>
             <div className="flex flex-col gap-1 pb-20">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 mt-2">Asosiy</h4>
                {PRIMARY_CATS.map((catKey, idx) => (
                    <button 
                        key={catKey}
                        onClick={() => handleCategoryClick(catKey)}
                        className={`text-lg font-bold py-3 px-4 rounded-2xl flex justify-between items-center group animate-in slide-in-from-bottom-4 fade-in transition-colors ${activeCategory === catKey ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-50'}`}
                        style={{ animationDelay: `${idx * 30}ms` }}
                    >
                        {CATEGORIES_DICT[catKey][language]}
                        <ChevronRight className={`w-5 h-5 transition-all ${activeCategory === catKey ? 'text-blue-600 translate-x-1' : 'text-gray-300 group-hover:text-slate-500'}`} />
                    </button>
                ))}
                
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 mt-6">Qo'shimcha</h4>
                {SECONDARY_CATS.map((catKey, idx) => (
                    <button 
                        key={catKey}
                        onClick={() => handleCategoryClick(catKey)}
                        className={`text-base font-medium py-2.5 px-4 rounded-xl flex justify-between items-center group animate-in slide-in-from-bottom-4 fade-in transition-colors ${activeCategory === catKey ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}
                        style={{ animationDelay: `${idx * 30 + 100}ms` }}
                    >
                        {CATEGORIES_DICT[catKey][language]}
                        <ChevronRight className={`w-4 h-4 transition-all ${activeCategory === catKey ? 'text-blue-600 translate-x-1' : 'text-gray-300 group-hover:text-slate-500'}`} />
                    </button>
                ))}
             </div>
          </div>
      )}

      {/* Content */}
      <main className="flex-grow pt-36 sm:pt-48 px-2 sm:px-6">
        <div className="max-w-[1400px] mx-auto transition-all duration-500 ease-in-out">
            <NewsFrontend 
                activeCategory={activeCategory} 
                language={language}
                articles={articles} // Pass centralized articles
                setArticles={handleUpdateArticles} // Allow read tracking
            />
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-20 pb-8 px-4 sm:px-6">
        <div className="glass-panel rounded-[2.5rem] p-8 md:p-14 max-w-[1400px] mx-auto relative overflow-hidden transition-all duration-500 hover:shadow-[0_20px_60px_rgba(0,0,0,0.05)] border border-white/60">
            {/* Footer Content */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none"></div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mb-16 relative z-10">
                <div className="lg:col-span-5 space-y-8">
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gradient-to-br from-slate-900 to-slate-700 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-xl transform group-hover:rotate-6 transition-transform">XS</div>
                            <div>
                                <span className="block text-2xl font-black text-slate-800 tracking-tight leading-none">
                                    {language === 'oz' ? toCyrillic("XALQ SO'ZI") : "XALQ SO'ZI"}
                                </span>
                                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-[0.2em]">Next Gen Platform</span>
                            </div>
                        </div>
                        <p className="text-slate-500 text-base leading-relaxed max-w-md font-medium">
                            {t.footerDesc[language]}
                        </p>
                    </div>
                </div>
                
                <div className="lg:col-span-7 flex flex-wrap gap-12 lg:justify-end">
                     <div>
                        <h4 className="font-bold text-slate-800 mb-6 text-lg tracking-tight">{t.sections[language]}</h4>
                        <ul className="space-y-2">
                             {['Siyosat', 'Iqtisodiyot', 'Jamiyat va Huquq', 'Texnologiya', 'Sport'].map(i => (
                                 <li key={i}>
                                     <button onClick={() => handleCategoryClick(i)} className="text-slate-500 text-sm hover:text-blue-600 transition-colors font-medium">
                                         {CATEGORIES_DICT[i] ? CATEGORIES_DICT[i][language] : i}
                                     </button>
                                 </li>
                             ))}
                        </ul>
                     </div>

                     <div>
                        <h4 className="font-bold text-slate-800 mb-6 text-lg tracking-tight">{t.followUs[language]}</h4>
                        <div className="flex gap-4">
                            <a href="#" className="w-12 h-12 rounded-2xl bg-white/60 border border-white/50 flex items-center justify-center text-blue-500 hover:bg-blue-500 hover:text-white transition-all shadow-sm hover:shadow-lg hover:scale-110 active:scale-95 group">
                                <Send className="w-5 h-5 -ml-0.5 group-hover:rotate-12 transition-transform" /> 
                            </a>
                            <a href="#" className="w-12 h-12 rounded-2xl bg-white/60 border border-white/50 flex items-center justify-center text-pink-600 hover:bg-gradient-to-br hover:from-purple-600 hover:to-pink-600 hover:text-white transition-all shadow-sm hover:shadow-lg hover:scale-110 active:scale-95 group">
                                <Instagram className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                            </a>
                            <a href="#" className="w-12 h-12 rounded-2xl bg-white/60 border border-white/50 flex items-center justify-center text-blue-700 hover:bg-blue-700 hover:text-white transition-all shadow-sm hover:shadow-lg hover:scale-110 active:scale-95 group">
                                <Facebook className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                            </a>
                            <a href="#" className="w-12 h-12 rounded-2xl bg-white/60 border border-white/50 flex items-center justify-center text-red-600 hover:bg-red-600 hover:text-white transition-all shadow-sm hover:shadow-lg hover:scale-110 active:scale-95 group">
                                <Youtube className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                            </a>
                        </div>
                     </div>
                </div>
            </div>
             <div className="h-px bg-slate-200 w-full mb-8"></div>
             <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                 <span className="text-slate-400 text-sm font-medium">&copy; 2025 "Xalq So'zi" gazetasi tahririyati. {t.rights[language]}</span>
                 <div className="flex items-center gap-6 text-sm font-bold">
                     <a href="https://cdcgroup.uz" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 group">
                         <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">Ishlab chiqaruvchi:</span>
                         <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent group-hover:scale-105 transition-transform">CDCGroup</span>
                     </a>
                     <div className="w-px h-4 bg-slate-300"></div>
                     <a href="https://cdcgroup.uz" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 group">
                         <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">Qo'llab quvvatlovchi:</span>
                         <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent group-hover:scale-105 transition-transform">CraDev Company</span>
                     </a>
                 </div>
             </div>
        </div>
      </footer>
    </div>
  );
}
