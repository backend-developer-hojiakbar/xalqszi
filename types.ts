
export enum ViewMode {
  PUBLIC = 'PUBLIC',
  ADMIN = 'ADMIN',
  LIVE_AI = 'LIVE_AI'
}

export type Language = 'uz' | 'oz' | 'ru' | 'en'; // uz: Latin, oz: Cyrillic

export type ArticleStatus = 'published' | 'draft' | 'pending_review' | 'editing' | 'ready' | 'rejected' | 'archived';
export type ArticleType = 'news' | 'article'; // Yangilik (news) yoki Tahliliy Maqola (article)

export type UserRole = 'admin' | 'editor' | 'journalist';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar: string;
  email: string;
  stats?: {
    articlesWritten: number;
    viewsGenerated: number;
  }
}

export interface Author {
  name: string;
  role: string;
  avatar: string;
}

export interface TimelineEvent {
  date: string;
  title: string;
  id: string;
}

export interface AIPerspective {
  type: 'pro' | 'con';
  text: string;
}

export interface KeyFigure {
  value: string;
  label: string;
}

export interface ImpactStat {
  subject: string; // e.g., 'Economy', 'Politics'
  score: number; // 0-100
}

export interface ComparisonPoint {
  criteria: string;
  current: string;
  historical: string; // or comparison target
  diff: string; // e.g., "+15%"
}

export interface ComparisonData {
  title: string;
  points: ComparisonPoint[];
}

export interface OfficialDocument {
  id: string;
  type: 'decree' | 'resolution' | 'law'; // Farmon, Qaror, Qonun
  title: string;
  date: string;
  number: string; // e.g., PQ-123
  link: string;
}

export interface ArchiveIssue {
  date: string;
  issueNumber: string;
  coverImage: string;
}

export interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
}

// Content for a specific language
export interface LocalizedContent {
  title: string;
  summary: string;
  content: string;
}

export interface NewsArticle {
  id: string;
  // Default/Fallback content (usually UZ)
  title: string;
  summary: string;
  content: string;
  
  // Multilingual content storage
  translations?: Record<Language, LocalizedContent>;
  
  imageUrl?: string;
  imageAlt?: string; // SEO: Alt text for images
  category: string;
  region?: string; // New: Regional filter
  timestamp: string;
  views: number;
  status: ArticleStatus;
  
  type: ArticleType; // NEW: Separates quick news from deep articles
  
  author?: Author | string; 
  authorId?: string; // Link to the user who created it
  tags?: string[];
  isEditorial?: boolean; // New: Marks articles as long-read/analytical
  // SEO Fields
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  slug?: string; 
  // New Features
  timeline?: TimelineEvent[];
  factCheckScore?: number; // 0 to 100
  audioUrl?: string; // For TTS simulation
  perspectives?: AIPerspective[]; // New: AI Pros/Cons
  keyFigures?: KeyFigure[]; // New: Extracted numbers
  impactStats?: ImpactStat[]; // New: Radar chart data
  aiComparison?: ComparisonData; // New: AI Comparison Table
}

export interface Category {
  id: string;
  name: string;
  count: number;
  icon?: string; // Lucide icon name or image URL
}

export interface StatData {
  name: string;
  visitors: number;
  retention: number;
}

export enum AspectRatio {
  SQUARE = "1:1",
  PORTRAIT = "3:4",
  LANDSCAPE = "16:9",
  ULTRAWIDE = "21:9"
}

export interface GroundingSource {
  title: string;
  uri: string;
}

// --- NEW TYPES FOR ADVANCED ROLES ---

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string; // e.g., "Deleted Article", "Changed Settings"
  target: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'danger';
}

export interface EditorTask {
  id: string;
  title: string;
  assignedTo: string; // userId
  assignedBy: string; // editorId
  dueDate: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
}
