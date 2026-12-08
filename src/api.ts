import {
  User,
  StoryCluster,
  StoryComment,
  StorySolution,
  AlertRule,
  AlertLogItem,
  SourceHealth,
  IngestionRun,
  ExecutiveBriefing,
  WhatsAppMatchedProblem,
  WhatsAppSession,
  WhatsAppStatus,
} from './types';

const API_BASE = '/api';

class ApiClient {
  private getHeaders(): HeadersInit {
    const token = localStorage.getItem('prebo_token');
    const headers: HeadersInit = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    const res = await fetch(url, {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...(options.headers || {})
      }
    });

    if (res.status === 401 && !endpoint.startsWith('/auth/')) {
      // Clear token on unauthorized
      localStorage.removeItem('prebo_token');
      localStorage.removeItem('prebo_user');
      window.dispatchEvent(new Event('auth-expired'));
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = data?.error?.message || `HTTP error ${res.status}`;
      throw new Error(message);
    }

    return data as T;
  }

  // Auth
  async login(email: string, password: string) {
    const data = await this.request<{ user: User; tokens: { accessToken: string; refreshToken: string } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    localStorage.setItem('prebo_token', data.tokens.accessToken);
    localStorage.setItem('prebo_refresh_token', data.tokens.refreshToken);
    localStorage.setItem('prebo_user', JSON.stringify(data.user));
    return data.user;
  }

  async register(email: string, password: string, display_name: string, phone?: string) {
    const data = await this.request<{ user: User; tokens: { accessToken: string; refreshToken: string } }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, display_name, phone })
    });
    localStorage.setItem('prebo_token', data.tokens.accessToken);
    localStorage.setItem('prebo_refresh_token', data.tokens.refreshToken);
    localStorage.setItem('prebo_user', JSON.stringify(data.user));
    return data.user;
  }

  async getMe() {
    const data = await this.request<{ user: User }>('/auth/me');
    localStorage.setItem('prebo_user', JSON.stringify(data.user));
    return data.user;
  }

  async logout() {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    localStorage.removeItem('prebo_token');
    localStorage.removeItem('prebo_refresh_token');
    localStorage.removeItem('prebo_user');
  }

  // Stories & Feed
  async getFeed(params: { category?: string; min_importance?: number; q?: string; cursor?: string; limit?: number } = {}) {
    const query = new URLSearchParams();
    if (params.category && params.category !== 'all') query.set('category', params.category);
    if (params.min_importance && params.min_importance > 1) query.set('min_importance', params.min_importance.toString());
    if (params.q) query.set('q', params.q);
    if (params.cursor) query.set('cursor', params.cursor);
    if (params.limit) query.set('limit', params.limit.toString());

    return this.request<{ stories: StoryCluster[]; nextCursor: string | null; totalCount: number }>(`/feed?${query.toString()}`);
  }

  async getStory(id: string) {
    return this.request<{ story: StoryCluster }>(`/stories/${id}`);
  }

  async toggleLike(storyId: string, like: boolean) {
    return this.request<{ liked: boolean; count: number }>(`/stories/${storyId}/like`, {
      method: like ? 'POST' : 'DELETE'
    });
  }

  async setRating(storyId: string, rating: number) {
    return this.request<{ rating: number; averageRating: number; count: number }>(`/stories/${storyId}/rating`, {
      method: 'PUT',
      body: JSON.stringify({ rating })
    });
  }

  async getComments(storyId: string) {
    return this.request<{ comments: StoryComment[] }>(`/stories/${storyId}/comments`);
  }

  async postComment(storyId: string, body: string) {
    return this.request<{ comment: StoryComment }>(`/stories/${storyId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body })
    });
  }

  async getSolutions(storyId: string) {
    return this.request<{ solutions: StorySolution[] }>(`/stories/${storyId}/solutions`);
  }

  async postSolution(storyId: string, data: { title: string; preview: string; body: string }) {
    return this.request<{ solution: StorySolution }>(`/stories/${storyId}/solutions`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async toggleSaveStory(storyId: string, save: boolean) {
    return this.request<{ saved: boolean }>(save ? '/saved' : `/saved/${storyId}`, {
      method: save ? 'POST' : 'DELETE',
      body: save ? JSON.stringify({ story_id: storyId }) : undefined
    });
  }

  async getSavedStories() {
    return this.request<{ stories: StoryCluster[] }>('/saved');
  }

  // Opportunities & Pulse
  async getOpportunities() {
    return this.request<{ opportunities: Array<any> }>('/opportunities');
  }

  async getMarketPulse() {
    return this.request<{ disclaimer: string; trends: Array<any> }>('/market-pulse');
  }

  // Alerts
  async getAlertRules() {
    return this.request<{ rule: AlertRule; channels: { email_configured: boolean; whatsapp_configured: boolean } }>('/alerts/rules');
  }

  async updateAlertRules(data: Partial<AlertRule>) {
    return this.request<{ rule: AlertRule }>('/alerts/rules', {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  async getAlertHistory() {
    return this.request<{ history: AlertLogItem[] }>('/alerts/history');
  }

  async sendTestAlert(channel: 'email' | 'whatsapp') {
    return this.request<{ channel: string; status: string; message: string }>(`/alerts/test/${channel}`, {
      method: 'POST'
    });
  }

  // Watchlist
  async getWatchlist() {
    return this.request<{ items: Array<{ id: string; keyword: string; category?: string }> }>('/watchlist');
  }

  async addWatchlist(keyword: string, category: string = 'all') {
    return this.request<{ item: { id: string; keyword: string; category?: string } }>('/watchlist', {
      method: 'POST',
      body: JSON.stringify({ keyword, category })
    });
  }

  async removeWatchlist(id: string) {
    return this.request<{ success: boolean }>(`/watchlist/${id}`, { method: 'DELETE' });
  }

  // Sources & Health
  async getSources() {
    return this.request<{ sources: Array<any> }>('/sources');
  }

  async toggleSource(id: string, enabled: boolean) {
    return this.request<{ source: any }>(`/sources/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled, consecutive_failures: enabled ? 0 : undefined })
    });
  }

  async getHealth() {
    return this.request<{
      status: string;
      total_stories: number;
      total_sources: number;
      active_sources: number;
      last_ingestion_run: IngestionRun | null;
      sources_health: SourceHealth[];
    }>('/health');
  }

  async triggerIngestion() {
    return this.request<{ success: boolean; run: IngestionRun }>('/ingest/run', { method: 'POST' });
  }

  // Executive Briefing
  async getExecutiveBriefing(forceRefresh: boolean = false) {
    const query = forceRefresh ? '?refresh=true' : '';
    return this.request<{ briefing: ExecutiveBriefing }>(`/briefing/executive${query}`);
  }

  // Story Signal Feedback
  async submitStoryFeedback(storyId: string, signal: 'not_important' | 'helpful', reason?: string) {
    return this.request<{ success: boolean; message: string }>(`/stories/${storyId}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ signal, reason }),
    });
  }

  // WhatsApp AI Automation
  async getWhatsAppStatus() {
    return this.request<WhatsAppStatus>('/whatsapp/status');
  }

  async getWhatsAppSessions() {
    return this.request<{ sessions: WhatsAppSession[] }>('/whatsapp/sessions');
  }

  async sendWhatsAppSimMessage(payload: {
    sessionId?: string;
    phone?: string;
    displayName?: string;
    message: string;
  }) {
    return this.request<{
      session: WhatsAppSession;
      replyText: string;
      matchedProblems: WhatsAppMatchedProblem[];
      poweredByAI: boolean;
    }>('/whatsapp/simulate/message', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async deleteWhatsAppSession(sessionId: string) {
    return this.request<{ success: boolean; deleted: boolean }>(`/whatsapp/sessions/${sessionId}`, {
      method: 'DELETE',
    });
  }
}

export const api = new ApiClient();
