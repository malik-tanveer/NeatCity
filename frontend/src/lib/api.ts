import axios from 'axios';
import { validateImageUpload } from './domain';
import type { ApiRole } from './domain';
import { firebaseAuth, firebaseConfigured } from './firebase';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1',
  timeout: 25000,
});

api.interceptors.request.use(async (config) => {
  const token = await firebaseAuth?.currentUser?.getIdToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export { firebaseConfigured };

export interface ApiUser {
  uid: string;
  public_code?: string;
  name: string;
  email: string;
  phone: string;
  city?: string;
  district?: string | null;
  area?: string;
  address?: string;
  photo_path?: string | null;
  role: ApiRole;
  status: 'active' | 'pending' | 'suspended';
  email_verified: boolean;
}

export interface HistoryEvent {
  status: string;
  actor_uid?: string;
  actor_role?: string;
  note?: string;
  at?: string;
  task_id?: string;
  assignee_name?: string;
}

export interface LinkedTaskSummary {
  id: string;
  title: string;
  status: string;
  assignee_name: string;
  before_image_ids: string[];
  after_image_ids: string[];
  verified_at?: string | null;
  due_at?: string | null;
}

export interface ApiComplaint {
  id: string;
  title: string;
  description: string;
  category: string;
  district: string;
  area: string;
  latitude: number;
  longitude: number;
  image_path?: string;
  priority: 'low' | 'medium' | 'high';
  status: string;
  escalated?: boolean;
  escalation_reason?: string;
  reporter_uid?: string;
  reporter_name?: string;
  supporters?: number;
  created_at?: string;
  updated_at?: string;
  resolved_at?: string;
  history?: HistoryEvent[];
  linked_task?: LinkedTaskSummary | null;
  ai_analysis?: WasteAnalysis | null;
}

export interface ApiTask {
  id: string;
  complaint_id: string;
  title: string;
  instructions?: string;
  district: string;
  area: string;
  priority: 'low' | 'medium' | 'high';
  status: string;
  assignee_uid?: string | null;
  assignee_name?: string | null;
  before_image_ids: string[];
  after_image_ids: string[];
  complaint_image_id?: string | null;
  complaint_latitude?: number | null;
  complaint_longitude?: number | null;
  rework_note?: string | null;
  due_at?: string | null;
  created_at?: string;
  updated_at?: string;
  verified_at?: string | null;
  history?: HistoryEvent[];
  complaint_summary?: {
    id: string;
    title: string;
    category: string;
    description: string;
    area: string;
    district: string;
    latitude?: number;
    longitude?: number;
    image_path?: string;
  } | null;
}

export interface ApiInvitation {
  id: string;
  email: string;
  full_name?: string;
  role: 'team_leader' | 'staff';
  district: string;
  note?: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  invited_by_uid: string;
  invited_by_name: string;
  invited_by_role: ApiRole;
  created_at?: string;
  expires_at?: string;
  accepted_at?: string | null;
  revoked_at?: string | null;
  invite_url?: string;
  notice?: string;
}

export interface ApiNotification {
  id: string;
  title: string;
  body: string;
  kind: string;
  entity_id?: string;
  read: boolean;
  created_at?: string;
}

export interface ApiAuditLog {
  id: string;
  actor_uid: string;
  actor_name: string;
  actor_role: string;
  district?: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  detail?: Record<string, unknown>;
  created_at?: string;
}

export interface AnalyticsOverview {
  complaints: Record<string, number>;
  tasks: Record<string, number>;
  by_district: Record<string, number>;
  by_category: Record<string, number>;
  complaint_total: number;
  task_total: number;
  resolved_total: number;
  escalated_total: number;
}

export interface WasteItem {
  waste_name: string;
  category: string;
  material_type: string;
  recyclable: boolean;
  recycling_classification: 'Recyclable' | 'Non-Recyclable' | 'Conditionally Recyclable';
  disposal_guidance: string;
  condition: string;
  confidence: number;
}

export interface WasteAnalysis {
  image_status: 'waste_detected' | 'no_waste_detected';
  items: WasteItem[];
  summary: string;
  model_version?: string;
  human_verified?: boolean;
  disclaimer?: string;
}

export interface AssistantTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiStatusResponse {
  status: 'ready' | 'key_missing' | 'unreachable' | 'not_configured' | string;
  adapter_reachable: boolean;
  key_configured: boolean;
  model: string | null;
}

export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  category: string;
  message: string;
  status: 'new' | 'under_review' | 'responded' | 'closed' | 'reviewed' | 'resolved';
  created_at?: string;
}

export interface SupportRequestItem {
  id: string;
  uid: string;
  name?: string;
  email: string;
  role?: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  created_at?: string;
}

export interface SystemSettings {
  allow_citizen_registration: boolean;
  ai_assistance_enabled: boolean;
  invitation_expiry_days: number;
  maintenance_notice: string;
}

export const apiService = {
  // Auth & Profile
  async me() {
    return (await api.get<{ data: ApiUser }>('/auth/me')).data.data;
  },
  async updateProfile(
    payload: Partial<Pick<ApiUser, 'name' | 'phone' | 'city' | 'district' | 'area' | 'address' | 'photo_path'>>
  ) {
    return (await api.patch<{ data: ApiUser }>('/auth/me', payload)).data.data;
  },
  async registerCitizen(payload: {
    name: string;
    email: string;
    phone: string;
    city: string;
    district: string;
    area: string;
    address: string;
  }) {
    return (await api.post('/auth/register/citizen', payload)).data.data;
  },

  // Complaints
  async complaints(params?: { district?: string; status?: string; category?: string; limit?: number; cursor?: string }) {
    return (await api.get<{ data: ApiComplaint[]; next_cursor: string | null }>('/complaints', { params })).data;
  },
  async complaint(id: string) {
    return (await api.get<{ data: ApiComplaint }>(`/complaints/${id}`)).data.data;
  },
  async createComplaint(payload: {
    title: string;
    description: string;
    category: string;
    district: string;
    area: string;
    latitude: number;
    longitude: number;
    image_path?: string | null;
    priority: 'low' | 'medium' | 'high';
  }) {
    return (await api.post<{ data: ApiComplaint; possible_duplicates?: unknown[] }>('/complaints', payload)).data;
  },
  async reviewComplaint(id: string, status: string, note = '') {
    return (await api.post<{ data: ApiComplaint }>(`/complaints/${id}/review`, { status, note })).data.data;
  },
  async escalateComplaint(id: string, reason: string) {
    return (await api.post(`/complaints/${id}/escalate`, { reason })).data.data;
  },
  async submitFeedback(id: string, rating: number, message: string) {
    return (await api.post(`/complaints/${id}/feedback`, { rating, message })).data.data;
  },
  async reopenComplaint(id: string) {
    return (await api.post(`/complaints/${id}/reopen`)).data.data;
  },

  // Tasks
  async tasks(params?: { district?: string; status?: string; limit?: number; cursor?: string }) {
    return (await api.get<{ data: ApiTask[]; next_cursor: string | null }>('/tasks', { params })).data;
  },
  async task(id: string) {
    return (await api.get<{ data: ApiTask }>(`/tasks/${id}`)).data.data;
  },
  async createTask(payload: {
    complaint_id: string;
    title: string;
    instructions?: string;
    district: string;
    area: string;
    priority: 'low' | 'medium' | 'high';
    due_at?: string;
    assignee_uid?: string;
  }) {
    return (await api.post<{ data: ApiTask }>('/tasks', payload)).data.data;
  },
  async assignTask(id: string, staff_uid: string, due_at?: string) {
    return (await api.post<{ data: ApiTask }>(`/tasks/${id}/assign`, { staff_uid, due_at })).data.data;
  },
  async acceptTask(id: string) {
    return (await api.post<{ data: ApiTask }>(`/tasks/${id}/accept`)).data.data;
  },
  async claimTask(id: string) {
    return (await api.post<{ data: ApiTask }>(`/tasks/${id}/claim`)).data.data;
  },
  async updateTaskStatus(id: string, status: string, note = '') {
    return (await api.post<{ data: ApiTask }>(`/tasks/${id}/status`, { status, note })).data.data;
  },
  async verifyTask(id: string, decision: 'verified' | 'rework_required', note: string) {
    return (await api.post(`/tasks/${id}/verify`, { decision, note })).data.data;
  },

  // Files
  async uploadImage(file: File, purpose: 'complaint' | 'before' | 'after' | 'profile', district?: string, taskId?: string) {
    const validationError = validateImageUpload(file);
    if (validationError) throw new Error(validationError);
    const form = new FormData();
    form.append('file', file);
    return (
      await api.post<{ data: { id: string; content_type: string; size_bytes: number; purpose: string } }>(
        '/files/images',
        form,
        { params: { purpose, district, task_id: taskId } }
      )
    ).data.data;
  },

  // People, Users & Invitations
  async districtStaff(district: string) {
    return (
      await api.get<{ data: { uid: string; name: string; email: string; phone?: string; area?: string; status?: string }[] }>(
        '/teams/staff',
        { params: { district } }
      )
    ).data.data;
  },
  async users(params?: { role?: string; district?: string; limit?: number }) {
    return (await api.get<{ data: ApiUser[] }>('/users', { params })).data.data;
  },
  async updateUserPermissions(uid: string, payload: { role: 'team_leader' | 'staff' | 'citizen'; district?: string | null; note?: string }) {
    return (await api.patch(`/users/${uid}`, payload)).data.data;
  },
  async suspendUser(uid: string) {
    return (await api.post(`/users/${uid}/suspend`)).data.data;
  },
  async reactivateUser(uid: string) {
    return (await api.post(`/users/${uid}/reactivate`)).data.data;
  },
  async invitations(params?: { state?: string; district?: string }) {
    return (await api.get<{ data: ApiInvitation[] }>('/invitations', { params })).data.data;
  },
  async createInvitation(payload: { email: string; role: 'team_leader' | 'staff'; district: string; full_name?: string; note?: string }) {
    return (await api.post<{ data: ApiInvitation }>('/invitations', payload)).data.data;
  },
  async revokeInvitation(id: string) {
    return (await api.post(`/invitations/${id}/revoke`)).data.data;
  },
  async validateInvitation(token: string) {
    return (
      await api.get<{
        data: { id: string; email: string; full_name: string; role: 'team_leader' | 'staff'; district: string; invited_by_name: string; expires_at: string };
      }>('/invitations/validate', { params: { token } })
    ).data.data;
  },
  async acceptInvitation(payload: { token: string; name: string; phone: string; area: string; address?: string }) {
    return (await api.post<{ data: ApiUser }>('/invitations/accept', payload)).data.data;
  },

  // Legacy Account Requests (Admin review)
  async accountRequests(state = 'pending') {
    return (await api.get<{ data: any[] }>('/account-requests', { params: { state } })).data.data;
  },
  async approveAccountRequest(id: string, role: 'staff' | 'team_leader', district: string, note = '') {
    return (await api.post(`/account-requests/${id}/approve`, { assigned_role: role, assigned_district: district, note })).data.data;
  },
  async rejectAccountRequest(id: string, reason: string) {
    return (await api.post(`/account-requests/${id}/reject`, { reason })).data.data;
  },

  // Platform: Map, Analytics, Notifications, Audit, Contact, Support, Settings
  async publicMap(params?: { district?: string; category?: string; status?: string }) {
    return (await api.get<{ data: { id: string; title: string; category: string; district: string; area: string; status: string; priority: string; latitude: number; longitude: number }[] }>('/map/reports', { params })).data.data;
  },
  async analytics(district?: string) {
    return (await api.get<{ data: AnalyticsOverview }>('/analytics/overview', { params: district ? { district } : undefined })).data.data;
  },
  async notifications(unreadOnly = false) {
    return (await api.get<{ data: ApiNotification[] }>('/notifications', { params: { unread_only: unreadOnly } })).data.data;
  },
  async markNotificationRead(id: string) {
    return (await api.post(`/notifications/${id}/read`)).data;
  },
  async markAllNotificationsRead() {
    return (await api.post('/notifications/read-all')).data;
  },
  async auditLogs(district?: string, limit = 50) {
    return (await api.get<{ data: ApiAuditLog[] }>('/audit-logs', { params: { district, limit } })).data.data;
  },
  async sendContact(payload: { name: string; email: string; phone?: string; subject: string; category: string; message: string }) {
    return (await api.post('/contact', { ...payload, phone: payload.phone || '' })).data.data;
  },
  async contactMessages() {
    return (await api.get<{ data: ContactMessageItem[] }>('/contact')).data.data;
  },
    async updateContactStatus(id: string, status: ContactMessageItem['status']) {
    return (await api.patch(`/contact/${id}`, { status })).data.data;
  },
  async submitSupport(payload: { subject: string; category: 'account' | 'complaint' | 'task' | 'other'; message: string }) {
    return (await api.post('/support', payload)).data.data;
  },
  async supportRequests() {
    return (await api.get<{ data: SupportRequestItem[] }>('/support')).data.data;
  },
  async systemSettings() {
    return (await api.get<{ data: SystemSettings }>('/system/settings')).data.data;
  },
  async updateSystemSettings(payload: Partial<SystemSettings>) {
    return (await api.patch<{ data: SystemSettings }>('/system/settings', payload)).data.data;
  },

  // AI
  async aiStatus() {
    return (await api.get<{ data: AiStatusResponse }>('/ai/status')).data.data;
  },
  async analyzeWasteImage(file: File) {
    const form = new FormData();
    form.append('file', file);
    return (await api.post<{ data: WasteAnalysis }>('/ai/analyze', form, { timeout: 70000 })).data.data;
  },
  async analyzeComplaintImage(complaintId: string) {
    return (await api.post<{ data: WasteAnalysis }>(`/ai/complaints/${complaintId}/analyze`, {}, { timeout: 70000 })).data.data;
  },
  async askPersonalAssistant(message: string, history: AssistantTurn[]) {
    return (await api.post<{ data: { answer: string } }>('/ai/chat', { message, history }, { timeout: 40000 })).data.data;
  },
};
