export interface AnalyzeRequest {
  transcript: string;
}

export interface TaskItem {
  description: string;
  assignee: string | null;
  deadline: string | null;
}

export interface AnalyzeResponse {
  summary: string;
  tasks: TaskItem[];
}