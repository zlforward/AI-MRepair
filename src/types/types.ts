// 视频记录类型
export interface Video {
  id: string;
  filename: string;
  file_size: number;
  format: string;
  duration?: number;
  resolution?: string;
  frame_rate?: number;
  upload_status: 'uploading' | 'processing' | 'completed' | 'failed';
  storage_path?: string;
  created_at: string;
  updated_at: string;
}

// 穿帮类型
export type DefectType = 'physics' | 'temporal' | 'props' | 'compositing' | 'audio_sync';

// 严重程度
export type Severity = 'minor' | 'moderate' | 'severe';

// 检测结果类型
export interface DetectionResult {
  id: string;
  video_id: string;
  defect_type: DefectType;
  severity: Severity;
  start_frame: number;
  end_frame: number;
  start_time: number;
  end_time: number;
  bbox_x?: number;
  bbox_y?: number;
  bbox_width?: number;
  bbox_height?: number;
  description?: string;
  confidence?: number;
  status: 'detected' | 'repairing' | 'repaired' | 'verified';
  created_at: string;
}

// 修复历史类型
export interface RepairHistory {
  id: string;
  detection_id: string;
  repair_method: string;
  repair_status: 'pending' | 'processing' | 'completed' | 'failed';
  before_frame_path?: string;
  after_frame_path?: string;
  quality_score?: number;
  notes?: string;
  created_at: string;
  completed_at?: string;
}

// 检测统计数据
export interface DetectionStats {
  total_defects: number;
  by_type: Record<DefectType, number>;
  by_severity: Record<Severity, number>;
  repaired_count: number;
  pending_count: number;
}

// 穿帮类型标签映射
export const DEFECT_TYPE_LABELS: Record<DefectType, string> = {
  physics: '物理规则违背',
  temporal: '时空逻辑不一致',
  props: '道具着装问题',
  compositing: '后期合成瑕疵',
  audio_sync: '音视频不同步'
};

// 严重程度标签映射
export const SEVERITY_LABELS: Record<Severity, string> = {
  minor: '轻微',
  moderate: '中等',
  severe: '严重'
};

// 严重程度颜色映射
export const SEVERITY_COLORS: Record<Severity, string> = {
  minor: 'text-chart-4',
  moderate: 'text-chart-5',
  severe: 'text-destructive'
};
