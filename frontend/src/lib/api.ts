import axios from 'axios';
import type { Complaint, Task } from '../data';
import { firebaseAuth, firebaseConfigured } from './firebase';

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1', timeout: 20000 });
api.interceptors.request.use(async config => {
  const token = await firebaseAuth?.currentUser?.getIdToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export type ApiUser = { uid:string; name:string; email:string; phone:string; city?:string; district?:string; area?:string; address?:string; photo_path?:string|null; role:'admin'|'team_leader'|'staff'|'citizen'; status:'active'|'pending'|'suspended'; email_verified:boolean };
export { firebaseConfigured };
export const apiService = {
  async me() { return (await api.get<{data:ApiUser}>('/auth/me')).data.data; },
  async updateProfile(payload:Partial<Pick<ApiUser,'name'|'phone'|'city'|'district'|'area'|'address'|'photo_path'>>) { return (await api.patch<{data:ApiUser}>('/auth/me',payload)).data.data; },
  async complaints(district?:string) { const rows=(await api.get<{data:any[]}>('/complaints',{params:district?{district}:undefined})).data.data;return rows.map(toComplaint) as Complaint[]; },
  async complaint(id:string) { return (await api.get<{data:Complaint}>(`/complaints/${id}`)).data.data; },
  async createComplaint(payload:unknown) { return (await api.post('/complaints',payload)).data; },
  async updateComplaint(id:string,status:string,note='') { return (await api.post(`/complaints/${id}/review`,{status,note})).data; },
  async supportComplaint(id:string) { return (await api.post(`/complaints/${id}/support`)).data; },
  async submitFeedback(id:string,rating:number,message:string) { return (await api.post(`/complaints/${id}/feedback`,{rating,message})).data; },
  async reopenComplaint(id:string) { return (await api.post(`/complaints/${id}/reopen`)).data; },
  async tasks(district?:string) { const rows=(await api.get<{data:any[]}>('/tasks',{params:district?{district}:undefined})).data.data;return rows.map(toTask) as Task[]; },
  async createTask(payload:unknown) { return (await api.post('/tasks',payload)).data; },
  async assignTask(id:string,staff_uid:string,due_at?:string) { return (await api.post(`/tasks/${id}/assign`,{staff_uid,due_at})).data; },
  async acceptTask(id:string) { return (await api.post(`/tasks/${id}/accept`)).data; },
  async claimTask(id:string) { return (await api.post(`/tasks/${id}/claim`)).data; },
  async updateTask(id:string,status:string,note='') { return (await api.post(`/tasks/${id}/status`,{status,note})).data; },
  async verifyTask(id:string,decision:'verified'|'rework_required',note:string) { return (await api.post(`/tasks/${id}/verify`,{decision,note})).data; },
  async notifications(unreadOnly=false) { return (await api.get('/notifications',{params:{unread_only:unreadOnly}})).data.data; },
  async audit(district?:string) { return (await api.get('/audit-logs',{params:district?{district}:undefined})).data.data; },
  async markNotificationRead(id:number|string) { return (await api.post(`/notifications/${id}/read`)).data; },
  async markAllNotificationsRead() { return (await api.post('/notifications/read-all')).data; },
  async staff(district:string) { return (await api.get<{data:{uid:string;name:string;email:string;area:string}[]}>('/teams/staff',{params:{district}})).data.data; },
  async accountRequests(state='pending') { return (await api.get<{data:any[]}>('/account-requests',{params:{state}})).data.data; },
  async approveAccountRequest(id:string,role:'staff'|'team_leader',district:string,note='') { return (await api.post(`/account-requests/${id}/approve`,{assigned_role:role,assigned_district:district,note})).data; },
  async rejectAccountRequest(id:string,reason:string) { return (await api.post(`/account-requests/${id}/reject`,{reason})).data; },
  async users(role:string,district?:string) { return (await api.get<{data:any[]}>('/users',{params:{role,district}})).data.data; },
  async suspendUser(uid:string) { return (await api.post(`/users/${uid}/suspend`)).data; },
  async publicMap(district?:string) { const rows=(await api.get<{data:any[]}>('/map/reports',{params:district?{district}:undefined})).data.data;return rows.map((row:any)=>toComplaint({...row,created_at:undefined,reporter_name:'',description:''})) as Complaint[]; },
  async uploadImage(file:File,purpose:string,district?:string,taskId?:string) { const form=new FormData();form.append('file',file);return (await api.post('/files/images',form,{params:{purpose,district,task_id:taskId}})).data.data; },
  async analyzeWasteImage(file:File) { const form=new FormData();form.append('file',file);return (await api.post('/ai/analyze',form,{timeout:70000})).data.data; },
};
const complaintStatus:Record<string,string>={submitted:'Submitted',under_review:'Under Review',more_information_required:'More Information Required',approved:'Approved',rejected:'Rejected',resolved:'Resolved',closed:'Closed'};
const taskStatus:Record<string,string>={available:'Available',assigned:'Assigned',claimed:'Claimed',in_progress:'In Progress',verification_pending:'Verification Pending',rework_required:'Rework Required',verified:'Verified',closed:'Closed'};
function formatDate(value:string|undefined){if(!value)return 'Recently';const date=new Date(value);return Number.isNaN(date.getTime())?value:date.toLocaleString()}
function toComplaint(c:any){return {id:c.id,title:c.title,category:c.category,district:c.district,area:c.area,status:complaintStatus[c.status]||c.status,priority:c.priority?.[0]?.toUpperCase()+c.priority?.slice(1)||'Medium',date:formatDate(c.created_at),reporter:c.reporter_name||'',description:c.description,lat:c.latitude,lng:c.longitude,image:c.image_path,supporters:c.supporters||0}}
function toTask(t:any){return {id:t.id,complaintId:t.complaint_id,title:t.title,district:t.district,area:t.area,assignee:t.assignee_name||'Unassigned',status:taskStatus[t.status]||t.status,due:formatDate(t.due_at),priority:t.priority?.[0]?.toUpperCase()+t.priority?.slice(1)||'Medium',before:t.before_image_ids?.[0],after:t.after_image_ids?.[0]}}
