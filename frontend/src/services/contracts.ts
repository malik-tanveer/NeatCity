import type { Complaint, Task } from '../data';

/** Backend boundary used by the UI. Replace the adapter without changing screens. */
export interface NeatCityService {
  listComplaints(district?: string): Promise<Complaint[]>;
  submitComplaint(complaint: Omit<Complaint, 'id' | 'date' | 'status' | 'supporters'>): Promise<Complaint>;
  updateComplaint(id: string, status: Complaint['status']): Promise<Complaint>;
  listTasks(district?: string): Promise<Task[]>;
  updateTask(id: string, status: Task['status'], assignee?: string): Promise<Task>;
}

/** A future HTTP/Firebase adapter can implement this contract. No network calls are made here. */
export type ServiceFactory = (baseUrl?: string) => NeatCityService;
