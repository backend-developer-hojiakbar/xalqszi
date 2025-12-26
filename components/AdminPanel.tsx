
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { generateDeepArticle, generateNewsImage, suggestHeadlines, generateSEO, generateArticleSummary, researchTopic, analyzeTone } from '../services/geminiService';
import { AspectRatio, Category, NewsArticle, ArticleStatus, Language, User, UserRole, AuditLog, EditorTask, ArticleType, LocalizedContent } from '../types';
import { 
  Wand2, Image as ImageIcon, Loader2, Save, BarChart3, FolderTree, Plus, Trash2, Edit2, Check, X, Search, Globe, Tag, Sparkles, ChevronRight,
  Landmark, TrendingUp, Users, Cpu, Trophy, Folder, Upload, Briefcase, Zap, Monitor, Layout, Music, Video, ImagePlus, Lock, LogOut, FileText, Eye, Calendar, ArrowLeft, Shield, UserCog, UserPlus, FileCheck, AlertCircle, Send, MessageSquare, PenTool, ClipboardList, Settings, CheckCircle, SearchCode, Hash, MoreHorizontal,
  History, Mic, Activity, ListTodo, Columns, MapPin, Languages, Server, Database, Bell
} from 'lucide-react';
import { REGIONS_DICT, CATEGORIES_DICT } from '../utils/i18n';

// --- MOCK USERS ---
const MOCK_USERS: User[] = [
    { id: 'u1', name: 'Alisher Raisov', role: 'admin', email: 'admin@xalqsozi.uz', avatar: 'https://picsum.photos/seed/u1/100/100', stats: { articlesWritten: 5, viewsGenerated: 12000 } },
    { id: 'u2', name: 'Jamila Karimova', role: 'editor', email: 'editor@xalqsozi.uz', avatar: 'https://picsum.photos/seed/u2/100/100', stats: { articlesWritten: 45, viewsGenerated: 250000 } },
    { id: 'u3', name: 'Botir Zokirov', role: 'journalist', email: 'botir@xalqsozi.uz', avatar: 'https://picsum.photos/seed/u3/100/100', stats: { articlesWritten: 120, viewsGenerated: 560000 } },
    { id: 'u4', name: 'Malika Tursunova', role: 'journalist', email: 'malika@xalqsozi.uz', avatar: 'https://picsum.photos/seed/u4/100/100', stats: { articlesWritten: 98, viewsGenerated: 340000 } },
];

const MOCK_LOGS: AuditLog[] = [
    { id: 'l1', userId: 'u1', userName: 'Alisher Raisov', action: 'Tizim sozlamalari o\'zgartirildi', target: 'Global Config', timestamp: '10:42', severity: 'warning' },
    { id: 'l2', userId: 'u2', userName: 'Jamila Karimova', action: 'Maqola tasdiqlandi', target: 'ID: 245', timestamp: '10:30', severity: 'info' },
    { id: 'l3', userId: 'u3', userName: 'Botir Zokirov', action: 'Yangi maqola', target: 'ID: 246', timestamp: '09:15', severity: 'info' },
    { id: 'l4', userId: 'u1', userName: 'Alisher Raisov', action: 'Foydalanuvchi bloklandi', target: 'ID: u99', timestamp: 'Kecha', severity: 'danger' },
];

const ANALYTICS_DATA = [
  { name: 'Mon', views: 4000, aiCalls: 240 },
  { name: 'Tue', views: 3000, aiCalls: 139 },
  { name: 'Wed', views: 2000, aiCalls: 980 },
  { name: 'Thu', views: 2780, aiCalls: 390 },
  { name: 'Fri', views: 1890, aiCalls: 480 },
  { name: 'Sat', views: 2390, aiCalls: 380 },
  { name: 'Sun', views: 3490, aiCalls: 430 },
];

type AdminView = 'dashboard' | 'news' | 'kanban' | 'categories' | 'team' | 'logs' | 'settings' | 'editor';

interface AdminPanelProps {
    language: Language;
    onExit: () => void;
    articles: NewsArticle[];
    setArticles: (articles: NewsArticle[]) => void;
}

const EMPTY_TRANSLATIONS: Record<Language, LocalizedContent> = {
    uz: { title: '', summary: '', content: '' },
    oz: { title: '', summary: '', content: '' },
    ru: { title: '', summary: '', content: '' },
    en: { title: '', summary: '', content: '' },
};

export const AdminPanel: React.FC<AdminPanelProps> = ({ language, onExit, articles, setArticles }) => {
  // --- AUTH STATE ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // --- APP STATE ---
  const [currentView, setCurrentView] = useState<AdminView>('dashboard');
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [categories, setCategories] = useState<Category[]>(
      Object.keys(CATEGORIES_DICT)
        .filter(k => k !== "Barchasi")
        .map((k, i) => ({ id: i.toString(), name: k, count: Math.floor(Math.random() * 100), icon: 'Folder' }))
  );
  
  // --- EDITOR STATE ---
  const [editingArticle, setEditingArticle] = useState<NewsArticle | null>(null);
  const [editorForm, setEditorForm] = useState<Partial<NewsArticle>>({
      title: '', summary: '', content: '', category: 'Siyosat', status: 'draft', seoKeywords: [], region: 'Toshkent', type: 'news', translations: JSON.parse(JSON.stringify(EMPTY_TRANSLATIONS))
  });
  
  const [activeLangTab, setActiveLangTab] = useState<Language>('uz');
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [suggestedHeadlines, setSuggestedHeadlines] = useState<string[]>([]);
  const [researchQuery, setResearchQuery] = useState('');
  const [researchResult, setResearchResult] = useState('');
  const [activeTab, setActiveTab] = useState<'write' | 'research' | 'media'>('write');
  
  // --- REVIEW STATE ---
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);

  // --- HANDLERS: AUTH ---
  const handleLogin = (role: UserRole) => {
      const user = MOCK_USERS.find(u => u.role === role);
      if (user) {
          setCurrentUser(user);
          setCurrentView('dashboard');
      }
  };

  const handleLogout = () => {
      setCurrentUser(null);
  };

  // --- HANDLERS: WORKFLOW ---
  
  const viewableArticles = useMemo(() => {
      if (!currentUser) return [];
      if (currentUser.role === 'journalist') {
          return articles.filter(a => a.authorId === currentUser.id);
      }
      return articles; 
  }, [articles, currentUser]);

  const handleCreateArticle = () => {
      setEditingArticle(null);
      setEditorForm({
          title: '', summary: '', content: '', category: categories[0]?.name || '', status: 'draft', views: 0, 
          timestamp: new Date().toISOString().split('T')[0],
          region: 'Toshkent',
          type: 'news',
          translations: JSON.parse(JSON.stringify(EMPTY_TRANSLATIONS))
      });
      setActiveLangTab('uz');
      setCurrentView('editor');
  };

  const handleEditArticle = (article: NewsArticle) => {
      setEditingArticle(article);
      const translations = article.translations || JSON.parse(JSON.stringify(EMPTY_TRANSLATIONS));
      setEditorForm({ ...article, translations });
      setActiveLangTab('uz');
      setSuggestedHeadlines([]);
      setCurrentView('editor');
  };

  const handleDeleteArticle = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if(window.confirm("Rostdan ham o'chirmoqchimisiz?")) {
          const newArticles = articles.filter(a => a.id !== id);
          setArticles(newArticles);
      }
  };

  const updateTranslation = (field: keyof LocalizedContent, value: string) => {
      setEditorForm(prev => {
          const newTrans = { ...prev.translations };
          if (!newTrans[activeLangTab]) {
              newTrans[activeLangTab] = { title: '', summary: '', content: '' };
          }
          newTrans[activeLangTab]![field] = value;
          
          const updates: any = { translations: newTrans };
          if (activeLangTab === 'uz') {
              updates[field] = value;
          }
          return { ...prev, ...updates };
      });
  };

  const handleSaveArticle = (targetStatus?: ArticleStatus) => {
      if (!editorForm.translations?.uz?.title && !editorForm.title) {
          return alert("O'zbek tilidagi sarlavha kiritilishi shart!");
      }
      if (!currentUser) return;

      if (targetStatus === 'rejected') {
          setShowRejectModal(true);
          return;
      }

      const newStatus = targetStatus || editorForm.status || 'draft';
      saveToState(newStatus);
  };

  const confirmReject = () => {
      saveToState('rejected');
      setShowRejectModal(false);
      setRejectReason("");
  };

  const saveToState = (status: ArticleStatus) => {
      const newArticle: NewsArticle = {
          id: editingArticle ? editingArticle.id : Date.now().toString(),
          title: editorForm.translations?.uz?.title || editorForm.title!,
          summary: editorForm.translations?.uz?.summary || editorForm.summary || '',
          content: editorForm.translations?.uz?.content || editorForm.content || '',
          translations: editorForm.translations as any,
          category: editorForm.category || 'O\'zbekiston',
          region: editorForm.region || 'Toshkent',
          type: editorForm.type || 'news',
          status: status,
          views: editorForm.views || 0,
          timestamp: editorForm.timestamp || new Date().toISOString().split('T')[0],
          imageUrl: editorForm.imageUrl,
          authorId: editingArticle ? editingArticle.authorId : currentUser!.id,
          seoKeywords: editorForm.seoKeywords,
          seoDescription: editorForm.seoDescription,
          isEditorial: editorForm.type === 'article'
      };

      if (editingArticle) {
          // Update existing
          const updated = articles.map(a => a.id === newArticle.id ? newArticle : a);
          setArticles(updated);
      } else {
          // Create new
          setArticles([newArticle, ...articles]);
      }
      setCurrentView(currentUser?.role === 'editor' ? 'kanban' : 'news');
  }

  // --- AI HANDLERS ---
  const handleAiGenerate = async () => {
      if (!aiTopic) return;
      setIsAiGenerating(true);
      try {
          const textPromise = generateDeepArticle(aiTopic);
          const imagePromise = generateNewsImage(`News image regarding ${aiTopic}`, AspectRatio.LANDSCAPE);
          const [text, image] = await Promise.all([textPromise, imagePromise]);
          
          const title = aiTopic.charAt(0).toUpperCase() + aiTopic.slice(1); 
          updateTranslation('title', title);
          updateTranslation('content', text);
          updateTranslation('summary', text.substring(0, 150) + "...");
          
          setEditorForm(prev => ({ ...prev, imageUrl: image || undefined }));
      } catch (e) { alert("AI Error"); } finally { setIsAiGenerating(false); }
  };

  const handleHeadlines = async () => {
      const currentContent = editorForm.translations?.[activeLangTab]?.content || editorForm.content;
      if(!currentContent) return alert("Avval matn kiriting");
      setIsAiGenerating(true);
      try {
          const headlines = await suggestHeadlines(currentContent);
          setSuggestedHeadlines(headlines);
      } finally { setIsAiGenerating(false); }
  }

  const handleAutoSummary = async () => {
      const currentContent = editorForm.translations?.[activeLangTab]?.content || editorForm.content;
      if(!currentContent) return alert("Avval matn kiriting");
      setIsAiGenerating(true);
      try {
          const summary = await generateArticleSummary(currentContent);
          updateTranslation('summary', summary);
      } finally { setIsAiGenerating(false); }
  }

  const handleResearch = async () => {
      if(!researchQuery) return;
      setIsAiGenerating(true);
      try {
          const res = await researchTopic(researchQuery);
          setResearchResult(res);
      } finally { setIsAiGenerating(false); }
  }

  // --- LOGIN SCREEN ---
  if (!currentUser) {
      return (
          <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-50 relative overflow-hidden">
               <button onClick={onExit} className="absolute top-6 left-6 flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold transition-colors z-20">
                   <ArrowLeft className="w-5 h-5" /> Saytga qaytish
               </button>
               
               <div className="glass-panel p-10 rounded-[3rem] w-full max-w-4xl relative z-10 grid grid-cols-1 md:grid-cols-2 gap-10 shadow-2xl">
                   <div className="flex flex-col justify-center">
                       <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center text-white mb-6 shadow-xl">
                           <Lock className="w-8 h-8" />
                       </div>
                       <h1 className="text-4xl font-black text-slate-800 mb-4 tracking-tight">Xalq So'zi <span className="text-blue-600">Workspace</span></h1>
                       <p className="text-slate-500 font-medium text-lg leading-relaxed mb-8">
                           Professional tahririyat tizimi. Iltimos, o'z rolingizni tanlab tizimga kiring.
                       </p>
                   </div>
                   
                   <div className="space-y-4 flex flex-col justify-center">
                       {[
                           { role: 'journalist', label: 'Jurnalist', desc: 'Maqola yozish, AI yordamchi', icon: PenTool, color: 'bg-green-500', hover: 'hover:border-green-500 hover:bg-green-50' },
                           { role: 'editor', label: 'Muharrir', desc: 'Tasdiqlash, Tahrirlash, Nazorat', icon: FileCheck, color: 'bg-purple-500', hover: 'hover:border-purple-500 hover:bg-purple-50' },
                           { role: 'admin', label: 'Administrator', desc: 'To\'liq boshqaruv, Sozlamalar', icon: Shield, color: 'bg-slate-800', hover: 'hover:border-slate-800 hover:bg-slate-50' }
                       ].map((item) => (
                           <button 
                                key={item.role} 
                                onClick={() => handleLogin(item.role as UserRole)}
                                className={`flex items-center p-4 rounded-2xl border border-slate-200 bg-white transition-all text-left group ${item.hover}`}
                           >
                               <div className={`w-12 h-12 rounded-xl ${item.color} text-white flex items-center justify-center mr-4 group-hover:scale-110 transition-transform shadow-lg`}>
                                   <item.icon className="w-6 h-6" />
                               </div>
                               <div>
                                   <h4 className="font-bold text-slate-800 text-lg">{item.label}</h4>
                                   <p className="text-xs text-slate-400 font-medium">{item.desc}</p>
                               </div>
                               <ChevronRight className="w-5 h-5 ml-auto text-slate-300 group-hover:text-slate-800 transition-colors" />
                           </button>
                       ))}
                   </div>
               </div>
          </div>
      );
  }

  // --- SUB-DASHBOARD COMPONENTS ---

  const JournalistDashboard = () => (
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
           {/* Welcome Banner */}
           <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-[2.5rem] p-8 text-white shadow-xl relative overflow-hidden">
               <div className="relative z-10">
                   <h2 className="text-3xl font-black mb-2">Salom, {currentUser.name.split(' ')[0]}! ✍️</h2>
                   <p className="opacity-90 font-medium max-w-lg">Bugungi vazifalaringiz va so'nggi yangiliklar.</p>
                   <div className="flex gap-4 mt-6">
                       <button onClick={handleCreateArticle} className="bg-white text-green-600 px-6 py-3 rounded-xl font-bold hover:bg-green-50 transition-colors shadow-lg flex items-center gap-2">
                           <Plus className="w-5 h-5" /> Yangi Material
                       </button>
                   </div>
               </div>
               <PenTool className="absolute right-0 bottom-0 opacity-20 w-64 h-64 transform translate-x-10 translate-y-10" />
           </div>

           {/* Recent Articles */}
           <div className="glass-panel p-8 rounded-[2.5rem]">
               <div className="flex justify-between items-center mb-6">
                   <h3 className="text-xl font-black text-slate-800">So'nggi Ishlarim</h3>
                   <button onClick={() => setCurrentView('news')} className="text-green-600 font-bold text-sm">Barchasi</button>
               </div>
               <div className="space-y-4">
                   {viewableArticles.slice(0, 3).map(article => (
                       <div key={article.id} onClick={() => handleEditArticle(article)} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl hover:bg-white border border-transparent hover:border-slate-200 transition-all cursor-pointer group">
                           <div className="flex items-center gap-4">
                               <div className="w-12 h-12 bg-slate-200 rounded-xl overflow-hidden">
                                   <img src={article.imageUrl || "https://picsum.photos/100/100"} className="w-full h-full object-cover" />
                               </div>
                               <div>
                                   <h4 className="font-bold text-slate-700 group-hover:text-green-600 transition-colors line-clamp-1">{article.translations?.uz?.title || article.title}</h4>
                                   <div className="flex gap-2">
                                       <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${article.type === 'article' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>{article.type === 'article' ? 'Maqola' : 'Yangilik'}</span>
                                       <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${article.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>{article.status}</span>
                                   </div>
                               </div>
                           </div>
                           <ChevronRight className="w-5 h-5 text-slate-300" />
                       </div>
                   ))}
               </div>
           </div>
      </div>
  );

  const EditorDashboard = () => (
      <div className="h-full flex flex-col space-y-6 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center justify-between">
              <h2 className="text-3xl font-black text-slate-800">Tahririyat Markazi</h2>
              <div className="flex gap-3">
                  <button onClick={() => setShowTaskModal(true)} className="bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl font-bold hover:bg-slate-50 flex items-center gap-2 shadow-sm">
                      <ListTodo className="w-4 h-4" /> Vazifa Berish
                  </button>
                  <button onClick={() => setCurrentView('kanban')} className={`px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 ${currentView === 'kanban' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'}`}>
                      <Columns className="w-4 h-4" /> Doska
                  </button>
              </div>
          </div>
           <div className="flex-1 overflow-x-auto">
              <div className="flex gap-6 h-full min-w-[1000px] pb-4">
                  {['pending_review', 'editing', 'published', 'rejected'].map(status => (
                      <div key={status} className="w-80 flex flex-col h-full bg-slate-100/50 rounded-2xl border border-slate-200/60 p-4">
                          <div className="flex justify-between items-center mb-4 px-2">
                              <h4 className="font-bold text-slate-700 uppercase text-xs tracking-wider">{status}</h4>
                              <span className="bg-white px-2 py-0.5 rounded-lg text-[10px] font-bold border border-slate-200">{articles.filter(a => a.status === status).length}</span>
                          </div>
                          <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                              {articles.filter(a => a.status === status).map(article => (
                                  <div key={article.id} onClick={() => handleEditArticle(article)} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md cursor-pointer transition-all group relative">
                                      <span className={`text-[10px] font-bold uppercase mb-1 block ${article.type === 'article' ? 'text-purple-600' : 'text-blue-600'}`}>{article.type === 'article' ? 'Maqola' : 'Yangilik'}</span>
                                      <h5 className="font-bold text-slate-800 text-sm leading-snug mb-2 line-clamp-2">{article.translations?.uz?.title || article.title}</h5>
                                  </div>
                              ))}
                          </div>
                      </div>
                  ))}
              </div>
           </div>
      </div>
  );

  const AdminDashboard = () => (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                  { label: "Jami Maqolalar", val: articles.length.toString(), sub: "+5 bugun", icon: FileText, color: "text-blue-600", bg: "bg-blue-100" },
                  { label: "Jami Ko'rishlar", val: articles.reduce((acc, a) => acc + (a.views || 0), 0).toLocaleString(), sub: "+45k bugun", icon: Eye, color: "text-green-600", bg: "bg-green-100" },
                  { label: "Aktiv Foydalanuvchilar", val: "42", sub: "Hozir onlayn", icon: Users, color: "text-purple-600", bg: "bg-purple-100" },
                  { label: "Server Holati", val: "99.9%", sub: "Barqaror", icon: Activity, color: "text-emerald-600", bg: "bg-emerald-100" },
              ].map((stat, i) => (
                  <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-start justify-between">
                      <div>
                          <p className="text-slate-400 font-bold text-xs uppercase tracking-wider mb-1">{stat.label}</p>
                          <h3 className="text-2xl font-black text-slate-800">{stat.val}</h3>
                          <span className="text-xs font-bold text-slate-500">{stat.sub}</span>
                      </div>
                      <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                          <stat.icon className="w-6 h-6" />
                      </div>
                  </div>
              ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="font-bold text-slate-800 text-lg">Trafik Statistikasi</h3>
                      <select className="bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold px-3 py-1 outline-none">
                          <option>Bu hafta</option>
                          <option>Bu oy</option>
                      </select>
                  </div>
                  <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={ANALYTICS_DATA}>
                              <defs>
                                  <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                  </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                              <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                              <Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                              <Area type="monotone" dataKey="views" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorViews)" />
                          </AreaChart>
                      </ResponsiveContainer>
                  </div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-slate-800 text-lg mb-6">AI Resurslar</h3>
                  <div className="h-[200px] mb-6">
                      <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                              <Pie 
                                data={[{name: 'Used', value: 65}, {name: 'Free', value: 35}]} 
                                innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value"
                              >
                                  <Cell fill="#8b5cf6" />
                                  <Cell fill="#f1f5f9" />
                              </Pie>
                              <Tooltip />
                          </PieChart>
                      </ResponsiveContainer>
                      <div className="text-center -mt-24">
                          <span className="block text-3xl font-black text-slate-800">65%</span>
                          <span className="text-xs text-slate-400 font-bold uppercase">Token Ishlatildi</span>
                      </div>
                  </div>
                  <div className="space-y-4 mt-12">
                      <div className="flex justify-between text-sm">
                          <span className="text-slate-500 font-medium">Gemini Pro Calls</span>
                          <span className="font-bold text-slate-800">12,402</span>
                      </div>
                      <div className="flex justify-between text-sm">
                          <span className="text-slate-500 font-medium">Image Gen</span>
                          <span className="font-bold text-slate-800">850</span>
                      </div>
                      <button className="w-full py-2 mt-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800">Limitni Oshirish</button>
                  </div>
              </div>
          </div>
      </div>
  );

  const TeamManagement = () => (
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-bottom-4">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-lg text-slate-800">Jamoa A'zolari</h3>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-700 flex items-center gap-2">
                  <UserPlus className="w-4 h-4" /> Qo'shish
              </button>
          </div>
          <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                      <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider">Foydalanuvchi</th>
                      <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider">Rol</th>
                      <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider">Statistika</th>
                      <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider text-right">Amallar</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                  {users.map(u => (
                      <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-4 flex items-center gap-3">
                              <img src={u.avatar} className="w-10 h-10 rounded-full bg-slate-200" />
                              <div>
                                  <div className="font-bold text-slate-800">{u.name}</div>
                                  <div className="text-xs text-slate-500">{u.email}</div>
                              </div>
                          </td>
                          <td className="p-4">
                              <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                                  u.role === 'admin' ? 'bg-slate-800 text-white' : 
                                  u.role === 'editor' ? 'bg-purple-100 text-purple-600' : 'bg-green-100 text-green-600'
                              }`}>
                                  {u.role}
                              </span>
                          </td>
                          <td className="p-4 text-sm font-medium text-slate-600">
                              {u.stats?.articlesWritten} maqola
                          </td>
                          <td className="p-4 text-right">
                              <button className="text-slate-400 hover:text-blue-600 mr-2"><Edit2 className="w-4 h-4" /></button>
                              <button className="text-slate-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                          </td>
                      </tr>
                  ))}
              </tbody>
          </table>
      </div>
  );

  const SystemLogs = () => (
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-bottom-4">
          <div className="p-6 border-b border-slate-100">
              <h3 className="font-bold text-lg text-slate-800">Tizim Loglari (Audit)</h3>
          </div>
          <div className="divide-y divide-slate-100">
              {MOCK_LOGS.map(log => (
                  <div key={log.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                      <div className="flex items-center gap-4">
                          <div className={`w-2 h-2 rounded-full ${
                              log.severity === 'danger' ? 'bg-red-500' : 
                              log.severity === 'warning' ? 'bg-amber-500' : 'bg-blue-500'
                          }`}></div>
                          <div>
                              <div className="font-bold text-slate-800 text-sm">{log.action}</div>
                              <div className="text-xs text-slate-500 flex gap-2">
                                  <span className="font-semibold text-slate-700">{log.userName}</span>
                                  <span>•</span>
                                  <span>{log.target}</span>
                              </div>
                          </div>
                      </div>
                      <span className="text-xs font-bold text-slate-400 font-mono">{log.timestamp}</span>
                  </div>
              ))}
          </div>
      </div>
  );

  const GlobalSettings = () => (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="font-bold text-lg text-slate-800 mb-6 flex items-center gap-2">
                  <Globe className="w-5 h-5 text-blue-600" /> Sayt Sozlamalari
              </h3>
              <div className="space-y-4">
                  <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">Sayt Nomi</label>
                      <input type="text" defaultValue="Xalq So'zi" className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm font-bold text-slate-800" />
                  </div>
                  <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">Texnik Xizmat Rejimi (Maintenance)</label>
                      <div className="flex items-center gap-3">
                          <div className="w-12 h-6 bg-slate-200 rounded-full relative cursor-pointer transition-colors hover:bg-slate-300">
                              <div className="w-4 h-4 bg-white rounded-full absolute top-1 left-1 shadow-sm"></div>
                          </div>
                          <span className="text-sm font-medium text-slate-600">O'chirilgan</span>
                      </div>
                  </div>
              </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="font-bold text-lg text-slate-800 mb-6 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-purple-600" /> AI Konfiguratsiya
              </h3>
              <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg border border-purple-100">
                      <div>
                          <div className="font-bold text-slate-800 text-sm">Avto-Taglash</div>
                          <div className="text-xs text-slate-500">Yangi maqolalarni avtomatik kategoriyalash</div>
                      </div>
                      <input type="checkbox" defaultChecked className="toggle-checkbox" />
                  </div>
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg border border-blue-100">
                      <div>
                          <div className="font-bold text-slate-800 text-sm">Haqoratli so'zlar filtri</div>
                          <div className="text-xs text-slate-500">Izohlarni AI orqali tekshirish</div>
                      </div>
                      <input type="checkbox" defaultChecked className="toggle-checkbox" />
                  </div>
              </div>
          </div>
      </div>
  );

  return (
    <div className="flex h-screen bg-[#f8fafc] overflow-hidden">
      
      {/* --- SIDEBAR --- */}
      <aside className="w-20 lg:w-72 bg-white border-r border-slate-200 flex flex-col flex-shrink-0 z-20 transition-all duration-300">
          <div className="p-6 flex items-center gap-3">
              <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white font-black text-lg shadow-lg">XS</div>
              <span className="font-black text-xl text-slate-800 hidden lg:block tracking-tight">Workspace</span>
          </div>
          <nav className="flex-1 px-4 space-y-2 py-4 overflow-y-auto">
              {/* Common Links */}
              <button onClick={() => setCurrentView('dashboard')} className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl font-bold transition-all ${currentView === 'dashboard' ? 'bg-slate-900 text-white shadow-lg shadow-slate-300' : 'text-slate-500 hover:bg-slate-50'}`}>
                  <Layout className="w-5 h-5" /> <span className="hidden lg:block">Ish Stoli</span>
              </button>
              <button onClick={() => setCurrentView('news')} className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl font-bold transition-all ${currentView === 'news' ? 'bg-slate-900 text-white shadow-lg shadow-slate-300' : 'text-slate-500 hover:bg-slate-50'}`}>
                  <FileText className="w-5 h-5" /> <span className="hidden lg:block">Materiallar</span>
              </button>

              {/* Admin Specific Links */}
              {currentUser?.role === 'admin' && (
                  <>
                      <div className="pt-4 pb-2">
                          <span className="px-4 text-[10px] font-black uppercase tracking-widest text-slate-300 hidden lg:block">Boshqaruv</span>
                          <div className="h-px bg-slate-100 mx-4 lg:hidden"></div>
                      </div>
                      <button onClick={() => setCurrentView('team')} className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl font-bold transition-all ${currentView === 'team' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}>
                          <Users className="w-5 h-5" /> <span className="hidden lg:block">Jamoa</span>
                      </button>
                      <button onClick={() => setCurrentView('logs')} className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl font-bold transition-all ${currentView === 'logs' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}>
                          <Activity className="w-5 h-5" /> <span className="hidden lg:block">Tizim</span>
                      </button>
                      <button onClick={() => setCurrentView('settings')} className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl font-bold transition-all ${currentView === 'settings' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}>
                          <Settings className="w-5 h-5" /> <span className="hidden lg:block">Sozlamalar</span>
                      </button>
                  </>
              )}
          </nav>
          <div className="p-4 border-t border-slate-100">
             <button onClick={() => { handleLogout(); onExit(); }} className="w-full flex items-center justify-center lg:justify-start gap-3 px-4 py-3 rounded-xl text-red-500 font-bold hover:bg-red-50 transition-colors">
                  <LogOut className="w-5 h-5" /> <span className="hidden lg:block">Chiqish</span>
             </button>
          </div>
      </aside>

      {/* --- MAIN CONTENT AREA --- */}
      <main className="flex-1 overflow-y-auto p-4 lg:p-10 relative">
           
           {/* REJECT MODAL */}
           {showRejectModal && (
               <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in">
                   <div className="bg-white rounded-[2rem] p-8 max-w-md w-full shadow-2xl">
                       <h3 className="text-xl font-black text-slate-800 mb-2">Rad etish sababi</h3>
                       <textarea className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm font-medium outline-none focus:ring-2 ring-red-200" rows={4} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
                       <div className="flex gap-3 mt-6">
                           <button onClick={() => setShowRejectModal(false)} className="flex-1 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-100">Bekor qilish</button>
                           <button onClick={confirmReject} className="flex-1 py-3 rounded-xl font-bold bg-red-500 text-white hover:bg-red-600">Rad etish</button>
                       </div>
                   </div>
               </div>
           )}

           {/* DYNAMIC VIEW RENDERING */}
           {currentView === 'dashboard' && (
                currentUser.role === 'admin' ? <AdminDashboard /> : 
                currentUser.role === 'editor' ? <EditorDashboard /> : <JournalistDashboard />
           )}

           {currentView === 'team' && currentUser.role === 'admin' && <TeamManagement />}
           {currentView === 'logs' && currentUser.role === 'admin' && <SystemLogs />}
           {currentView === 'settings' && currentUser.role === 'admin' && <GlobalSettings />}

           {(currentView === 'news') && (
                <div className="space-y-6 animate-in fade-in">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-black text-slate-800">
                            {currentUser.role === 'journalist' ? 'Mening Ishlarim' : 'Barcha Materiallar'}
                        </h2>
                        {currentUser.role === 'journalist' && (
                             <button onClick={handleCreateArticle} className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg hover:bg-blue-600 transition-colors flex items-center gap-2">
                                 <Plus className="w-4 h-4" /> Yangi
                             </button>
                        )}
                    </div>

                    <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50 border-b border-slate-100">
                                    <tr>
                                        <th className="p-5 font-bold text-slate-400 text-xs uppercase tracking-wider">Sarlavha</th>
                                        <th className="p-5 font-bold text-slate-400 text-xs uppercase tracking-wider">Tur</th>
                                        <th className="p-5 font-bold text-slate-400 text-xs uppercase tracking-wider">Holat</th>
                                        <th className="p-5 font-bold text-slate-400 text-xs uppercase tracking-wider text-right">Amallar</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {viewableArticles.map(article => (
                                        <tr key={article.id} onClick={() => handleEditArticle(article)} className="hover:bg-slate-50 cursor-pointer group transition-colors">
                                            <td className="p-5">
                                                <div className="font-bold text-slate-800 line-clamp-1">{article.translations?.uz?.title || article.title}</div>
                                                <div className="text-xs text-slate-400 mt-1">{article.category} • {article.region}</div>
                                            </td>
                                            <td className="p-5">
                                                <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${article.type === 'article' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>
                                                    {article.type === 'article' ? 'Maqola' : 'Yangilik'}
                                                </span>
                                            </td>
                                            <td className="p-5">
                                                <span className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                                                    article.status === 'published' ? 'bg-green-100 text-green-600' :
                                                    article.status === 'draft' ? 'bg-slate-100 text-slate-600' :
                                                    article.status === 'rejected' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'
                                                }`}>
                                                    {article.status}
                                                </span>
                                            </td>
                                            <td className="p-5 text-right flex items-center justify-end gap-2">
                                                <button onClick={(e) => handleDeleteArticle(article.id, e)} className="p-2 hover:bg-red-100 text-slate-300 hover:text-red-500 rounded-full transition-colors z-10"><Trash2 className="w-4 h-4"/></button>
                                                <ChevronRight className="w-5 h-5 text-slate-300" />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
           )}

           {currentView === 'editor' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-full animate-in zoom-in-95">
                    {/* Writing Area */}
                    <div className="lg:col-span-2 flex flex-col h-full">
                        <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex-1 flex flex-col overflow-hidden relative">
                             {/* Toolbar */}
                             <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 backdrop-blur-sm sticky top-0 z-10">
                                 <button onClick={() => setCurrentView('news')} className="p-2 hover:bg-slate-200 rounded-lg text-slate-500 transition-colors">
                                     <ArrowLeft className="w-5 h-5" />
                                 </button>
                                 
                                 {/* Language Tabs */}
                                 <div className="flex bg-slate-200 rounded-lg p-1 gap-1">
                                     {(['uz', 'oz', 'ru', 'en'] as Language[]).map(lang => (
                                         <button 
                                            key={lang}
                                            onClick={() => setActiveLangTab(lang)}
                                            className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${activeLangTab === lang ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                         >
                                             {lang.toUpperCase()}
                                         </button>
                                     ))}
                                 </div>

                                 <div className="flex gap-2">
                                     <button onClick={() => handleSaveArticle('draft')} className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50">Saqlash</button>
                                     {(currentUser.role === 'journalist' || currentUser.role === 'editor' || currentUser.role === 'admin') && (
                                         <button onClick={() => handleSaveArticle(currentUser.role === 'journalist' ? 'pending_review' : 'published')} className="px-4 py-2 text-xs font-bold text-white bg-slate-900 rounded-xl hover:bg-blue-600 shadow-lg flex items-center gap-2">
                                             <Send className="w-3 h-3" /> {currentUser.role === 'journalist' ? 'Yuborish' : 'Chop etish'}
                                         </button>
                                     )}
                                 </div>
                             </div>
                             
                             {/* Content Editor */}
                             <div className="flex-1 overflow-y-auto p-8 lg:p-12 relative">
                                 <div className="absolute top-4 right-8 text-[10px] font-bold text-slate-300 uppercase">
                                     Tahrirlanmoqda: {activeLangTab.toUpperCase()}
                                 </div>

                                 <div className="relative group mb-6">
                                     <input 
                                         type="text" 
                                         placeholder={`Sarlavha (${activeLangTab.toUpperCase()})...`}
                                         className="w-full text-4xl font-black text-slate-800 placeholder-slate-300 outline-none bg-transparent pr-10"
                                         value={editorForm.translations?.[activeLangTab]?.title || ""}
                                         onChange={e => updateTranslation('title', e.target.value)}
                                     />
                                     <button 
                                        onClick={handleHeadlines} 
                                        title="AI Sarlavha Taklifi"
                                        className="absolute right-0 top-2 opacity-0 group-hover:opacity-100 transition-opacity p-2 bg-blue-100 rounded-lg text-blue-600 hover:bg-blue-200"
                                     >
                                         <Sparkles className="w-5 h-5" />
                                     </button>
                                 </div>

                                 {suggestedHeadlines.length > 0 && (
                                     <div className="mb-6 p-4 bg-blue-50 rounded-2xl border border-blue-100 animate-in slide-in-from-top-2">
                                         <div className="flex justify-between items-center mb-2">
                                             <span className="text-xs font-bold text-blue-600 uppercase">AI Takliflari:</span>
                                             <button onClick={() => setSuggestedHeadlines([])} className="text-blue-400 hover:text-blue-600"><X className="w-4 h-4"/></button>
                                         </div>
                                         <div className="flex flex-col gap-2">
                                             {suggestedHeadlines.map((h, i) => (
                                                 <button 
                                                    key={i} 
                                                    onClick={() => { updateTranslation('title', h); setSuggestedHeadlines([]); }}
                                                    className="text-left text-sm font-medium text-slate-700 hover:bg-white p-2 rounded-lg transition-colors border border-transparent hover:border-blue-100"
                                                 >
                                                     {h}
                                                 </button>
                                             ))}
                                         </div>
                                     </div>
                                 )}
                                 
                                 <textarea 
                                     placeholder={`Asosiy matn (${activeLangTab.toUpperCase()})...`}
                                     className="w-full h-full resize-none text-lg text-slate-600 placeholder-slate-300 outline-none bg-transparent leading-relaxed font-serif"
                                     value={editorForm.translations?.[activeLangTab]?.content || ""}
                                     onChange={e => updateTranslation('content', e.target.value)}
                                 />
                             </div>
                        </div>
                    </div>

                    {/* Sidebar Tools */}
                    <div className="space-y-6">
                        <div className="flex p-1 bg-slate-100 rounded-xl">
                            <button onClick={() => setActiveTab('write')} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'write' ? 'bg-white shadow text-slate-800' : 'text-slate-500'}`}>Tahrir</button>
                            <button onClick={() => setActiveTab('research')} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'research' ? 'bg-white shadow text-blue-600' : 'text-slate-500'}`}>Tadqiqot</button>
                            <button onClick={() => setActiveTab('media')} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'media' ? 'bg-white shadow text-purple-600' : 'text-slate-500'}`}>Media</button>
                        </div>

                        {activeTab === 'write' && (
                            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 space-y-4 animate-in slide-in-from-right-4 fade-in">
                                <h4 className="font-bold text-slate-800 text-sm uppercase tracking-wider mb-2">Umumiy Sozlamalar</h4>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-400 mb-1">Turi</label>
                                        <select 
                                            className="w-full p-2 bg-slate-50 rounded-xl text-xs font-bold text-slate-700 outline-none border border-slate-200"
                                            value={editorForm.type}
                                            onChange={e => setEditorForm({...editorForm, type: e.target.value as ArticleType})}
                                        >
                                            <option value="news">Yangilik (Tezkor)</option>
                                            <option value="article">Tahliliy Maqola</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-400 mb-1">Hudud</label>
                                        <select 
                                            className="w-full p-2 bg-slate-50 rounded-xl text-xs font-bold text-slate-700 outline-none border border-slate-200"
                                            value={editorForm.region}
                                            onChange={e => setEditorForm({...editorForm, region: e.target.value})}
                                        >
                                            {Object.keys(REGIONS_DICT).map(r => <option key={r} value={r}>{r}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-400 mb-1">Kategoriya</label>
                                    <select 
                                        className="w-full p-3 bg-slate-50 rounded-xl text-sm font-bold text-slate-700 outline-none"
                                        value={editorForm.category}
                                        onChange={e => setEditorForm({...editorForm, category: e.target.value})}
                                    >
                                        {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                                    </select>
                                </div>
                                
                                <div>
                                    <div className="flex justify-between items-center mb-1">
                                        <label className="block text-xs font-bold text-slate-400">Qisqacha mazmun ({activeLangTab.toUpperCase()})</label>
                                        <button onClick={handleAutoSummary} className="text-[10px] bg-purple-100 text-purple-600 px-2 py-1 rounded font-bold hover:bg-purple-200 flex items-center gap-1">
                                            <Sparkles className="w-3 h-3" /> Auto
                                        </button>
                                    </div>
                                    <textarea 
                                        className="w-full bg-slate-50 rounded-xl p-3 text-xs text-slate-600 outline-none resize-none h-20 font-medium"
                                        placeholder="Maqolaning qisqacha mazmuni..."
                                        value={editorForm.translations?.[activeLangTab]?.summary || ""}
                                        onChange={e => updateTranslation('summary', e.target.value)}
                                    />
                                </div>
                            </div>
                        )}

                        {activeTab === 'research' && (
                            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-[2rem] text-white shadow-xl relative overflow-hidden animate-in slide-in-from-right-4 fade-in">
                                 <div className="relative z-10">
                                     <div className="flex items-center gap-2 mb-4 font-bold">
                                         <Globe className="w-5 h-5" /> AI Tadqiqotchi
                                     </div>
                                     <p className="text-blue-100 text-xs mb-4">Mavzu bo'yicha faktlar va manbalarni Google Search orqali qidiring.</p>
                                     <input 
                                         type="text" 
                                         className="w-full bg-white/20 backdrop-blur-md border border-white/30 rounded-xl px-3 py-2 text-sm text-white placeholder-blue-200 outline-none focus:bg-white/30 transition-all mb-3"
                                         placeholder="Nimani o'rganamiz?"
                                         value={researchQuery}
                                         onChange={e => setResearchQuery(e.target.value)}
                                         onKeyDown={e => e.key === 'Enter' && handleResearch()}
                                     />
                                     <button 
                                        onClick={handleResearch}
                                        disabled={isAiGenerating || !researchQuery}
                                        className="w-full py-2.5 bg-white text-blue-700 rounded-xl text-xs font-bold shadow-lg hover:bg-blue-50 transition-colors flex justify-center"
                                     >
                                         {isAiGenerating ? <Loader2 className="animate-spin w-4 h-4" /> : "Qidirish"}
                                     </button>

                                     {researchResult && (
                                         <div className="mt-4 p-3 bg-white/10 rounded-xl border border-white/20 text-xs leading-relaxed max-h-64 overflow-y-auto custom-scrollbar">
                                             {researchResult}
                                         </div>
                                     )}
                                 </div>
                            </div>
                        )}

                        {activeTab === 'media' && (
                            <div className="space-y-4 animate-in slide-in-from-right-4 fade-in">
                                <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                                    <label className="block text-xs font-bold text-slate-400 mb-2">Rasm</label>
                                    <div className="aspect-video bg-slate-50 rounded-xl flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 cursor-pointer hover:border-blue-400 hover:text-blue-500 transition-all overflow-hidden relative group">
                                        {editorForm.imageUrl ? (
                                            <img src={editorForm.imageUrl} className="w-full h-full object-cover" />
                                        ) : (
                                            <>
                                                <ImageIcon className="w-8 h-8 mb-2" />
                                                <span className="text-xs font-bold">Yuklash</span>
                                            </>
                                        )}
                                    </div>
                                    <div className="mt-4 pt-4 border-t border-slate-100">
                                        <div className="flex items-center gap-2 mb-2 font-bold text-xs text-slate-600"><Sparkles className="w-3 h-3 text-purple-600"/> AI Image Gen</div>
                                        <input 
                                            type="text" 
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none mb-2"
                                            placeholder="Rasm tavsifi..."
                                            value={aiTopic}
                                            onChange={e => setAiTopic(e.target.value)}
                                        />
                                        <button 
                                            onClick={handleAiGenerate}
                                            className="w-full py-2 bg-purple-100 text-purple-600 rounded-lg text-xs font-bold hover:bg-purple-200"
                                        >
                                            Generatsiya
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
           )}

      </main>
    </div>
  );
};
