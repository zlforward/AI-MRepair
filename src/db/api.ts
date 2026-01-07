import { supabase } from './supabase';
import type { Video, DetectionResult, RepairHistory, DetectionStats } from '@/types/types';

// ==================== 视频相关 API ====================

// 创建视频记录
export async function createVideo(videoData: Omit<Video, 'id' | 'created_at' | 'updated_at'>) {
  const { data, error } = await supabase
    .from('videos')
    .insert(videoData)
    .select()
    .maybeSingle();

  if (error) throw error;
  return data as Video;
}

// 获取所有视频列表
export async function getVideos(limit = 50) {
  const { data, error } = await supabase
    .from('videos')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

// 根据ID获取视频
export async function getVideoById(id: string) {
  const { data, error } = await supabase
    .from('videos')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data as Video | null;
}

// 更新视频状态
export async function updateVideoStatus(id: string, status: Video['upload_status']) {
  const { data, error } = await supabase
    .from('videos')
    .update({ upload_status: status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) throw error;
  return data as Video;
}

// 更新视频信息
export async function updateVideo(id: string, updates: Partial<Video>) {
  const { data, error } = await supabase
    .from('videos')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) throw error;
  return data as Video;
}

// 删除视频
export async function deleteVideo(id: string) {
  const { error } = await supabase
    .from('videos')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// ==================== 检测结果相关 API ====================

// 创建检测结果
export async function createDetectionResult(resultData: Omit<DetectionResult, 'id' | 'created_at'>) {
  const { data, error } = await supabase
    .from('detection_results')
    .insert(resultData)
    .select()
    .maybeSingle();

  if (error) throw error;
  return data as DetectionResult;
}

// 批量创建检测结果
export async function createDetectionResults(results: Omit<DetectionResult, 'id' | 'created_at'>[]) {
  const { data, error } = await supabase
    .from('detection_results')
    .insert(results)
    .select();

  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

// 获取视频的所有检测结果
export async function getDetectionResultsByVideoId(videoId: string) {
  const { data, error } = await supabase
    .from('detection_results')
    .select('*')
    .eq('video_id', videoId)
    .order('start_time', { ascending: true });

  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

// 根据ID获取检测结果
export async function getDetectionResultById(id: string) {
  const { data, error } = await supabase
    .from('detection_results')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data as DetectionResult | null;
}

// 更新检测结果状态
export async function updateDetectionStatus(id: string, status: DetectionResult['status']) {
  const { data, error } = await supabase
    .from('detection_results')
    .update({ status })
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) throw error;
  return data as DetectionResult;
}

// 删除检测结果
export async function deleteDetectionResult(id: string) {
  const { error } = await supabase
    .from('detection_results')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// 获取检测统计数据
export async function getDetectionStats(videoId: string): Promise<DetectionStats> {
  const { data, error } = await supabase
    .from('detection_results')
    .select('defect_type, severity, status')
    .eq('video_id', videoId);

  if (error) throw error;

  const results = Array.isArray(data) ? data : [];
  
  const stats: DetectionStats = {
    total_defects: results.length,
    by_type: {
      physics: 0,
      temporal: 0,
      props: 0,
      compositing: 0,
      audio_sync: 0
    },
    by_severity: {
      minor: 0,
      moderate: 0,
      severe: 0
    },
    repaired_count: 0,
    pending_count: 0
  };

  results.forEach(result => {
    stats.by_type[result.defect_type as keyof typeof stats.by_type]++;
    stats.by_severity[result.severity as keyof typeof stats.by_severity]++;
    if (result.status === 'repaired' || result.status === 'verified') {
      stats.repaired_count++;
    } else {
      stats.pending_count++;
    }
  });

  return stats;
}

// ==================== 修复历史相关 API ====================

// 创建修复历史
export async function createRepairHistory(historyData: Omit<RepairHistory, 'id' | 'created_at'>) {
  const { data, error } = await supabase
    .from('repair_history')
    .insert(historyData)
    .select()
    .maybeSingle();

  if (error) throw error;
  return data as RepairHistory;
}

// 获取检测结果的修复历史
export async function getRepairHistoryByDetectionId(detectionId: string) {
  const { data, error } = await supabase
    .from('repair_history')
    .select('*')
    .eq('detection_id', detectionId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

// 更新修复历史状态
export async function updateRepairStatus(
  id: string, 
  status: RepairHistory['repair_status'],
  completedAt?: string
) {
  const updates: Partial<RepairHistory> = { repair_status: status };
  if (completedAt) {
    updates.completed_at = completedAt;
  }

  const { data, error } = await supabase
    .from('repair_history')
    .update(updates)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) throw error;
  return data as RepairHistory;
}

// 获取视频的所有修复历史
export async function getRepairHistoryByVideoId(videoId: string) {
  const { data, error } = await supabase
    .from('repair_history')
    .select(`
      *,
      detection_results!inner(video_id)
    `)
    .eq('detection_results.video_id', videoId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return Array.isArray(data) ? data : [];
}
