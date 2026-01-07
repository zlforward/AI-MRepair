-- 创建视频记录表
CREATE TABLE IF NOT EXISTS videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  format TEXT NOT NULL,
  duration NUMERIC,
  resolution TEXT,
  frame_rate NUMERIC,
  upload_status TEXT DEFAULT 'uploading' CHECK (upload_status IN ('uploading', 'processing', 'completed', 'failed')),
  storage_path TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建检测结果表
CREATE TABLE IF NOT EXISTS detection_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  defect_type TEXT NOT NULL CHECK (defect_type IN ('physics', 'temporal', 'props', 'compositing', 'audio_sync')),
  severity TEXT NOT NULL CHECK (severity IN ('minor', 'moderate', 'severe')),
  start_frame INTEGER NOT NULL,
  end_frame INTEGER NOT NULL,
  start_time NUMERIC NOT NULL,
  end_time NUMERIC NOT NULL,
  bbox_x INTEGER,
  bbox_y INTEGER,
  bbox_width INTEGER,
  bbox_height INTEGER,
  description TEXT,
  confidence NUMERIC,
  status TEXT DEFAULT 'detected' CHECK (status IN ('detected', 'repairing', 'repaired', 'verified')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建修复历史表
CREATE TABLE IF NOT EXISTS repair_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  detection_id UUID NOT NULL REFERENCES detection_results(id) ON DELETE CASCADE,
  repair_method TEXT NOT NULL,
  repair_status TEXT DEFAULT 'pending' CHECK (repair_status IN ('pending', 'processing', 'completed', 'failed')),
  before_frame_path TEXT,
  after_frame_path TEXT,
  quality_score NUMERIC,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_videos_status ON videos(upload_status);
CREATE INDEX IF NOT EXISTS idx_videos_created ON videos(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_detection_video ON detection_results(video_id);
CREATE INDEX IF NOT EXISTS idx_detection_type ON detection_results(defect_type);
CREATE INDEX IF NOT EXISTS idx_detection_severity ON detection_results(severity);
CREATE INDEX IF NOT EXISTS idx_repair_detection ON repair_history(detection_id);
CREATE INDEX IF NOT EXISTS idx_repair_status ON repair_history(repair_status);

-- 启用RLS
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE detection_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE repair_history ENABLE ROW LEVEL SECURITY;

-- 创建公开访问策略（无需登录）
CREATE POLICY "允许所有人查看视频" ON videos FOR SELECT USING (true);
CREATE POLICY "允许所有人插入视频" ON videos FOR INSERT WITH CHECK (true);
CREATE POLICY "允许所有人更新视频" ON videos FOR UPDATE USING (true);
CREATE POLICY "允许所有人删除视频" ON videos FOR DELETE USING (true);

CREATE POLICY "允许所有人查看检测结果" ON detection_results FOR SELECT USING (true);
CREATE POLICY "允许所有人插入检测结果" ON detection_results FOR INSERT WITH CHECK (true);
CREATE POLICY "允许所有人更新检测结果" ON detection_results FOR UPDATE USING (true);
CREATE POLICY "允许所有人删除检测结果" ON detection_results FOR DELETE USING (true);

CREATE POLICY "允许所有人查看修复历史" ON repair_history FOR SELECT USING (true);
CREATE POLICY "允许所有人插入修复历史" ON repair_history FOR INSERT WITH CHECK (true);
CREATE POLICY "允许所有人更新修复历史" ON repair_history FOR UPDATE USING (true);
CREATE POLICY "允许所有人删除修复历史" ON repair_history FOR DELETE USING (true);