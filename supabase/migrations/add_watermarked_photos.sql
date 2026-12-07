-- Add watermarked_url column to track low-res watermarked copies
ALTER TABLE project_photos ADD COLUMN watermarked_url TEXT;
ALTER TABLE project_photos ADD COLUMN watermarked_path TEXT;

-- Create index for watermarked photos
CREATE INDEX idx_project_photos_watermarked ON project_photos(watermarked_url);
