import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import multer from 'multer';
import multerS3 from 'multer-s3';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';
import { AppError } from '../middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class FileStorageService {
  constructor() {
    this.s3Client = null;
    this.uploadMiddleware = null;
    this.initializeS3();
    this.initializeUploadMiddleware();
  }

  initializeS3() {
    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
      this.s3Client = new S3Client({
        region: process.env.AWS_REGION || 'us-east-1',
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      });
      logger.info('✅ AWS S3 client initialized');
    } else {
      logger.warn('⚠️ AWS credentials not found, using local storage');
    }
  }

  initializeUploadMiddleware() {
    if (this.s3Client) {
      // S3 storage
      this.uploadMiddleware = multer({
        storage: multerS3({
          s3: this.s3Client,
          bucket: process.env.AWS_S3_BUCKET,
          acl: 'private',
          metadata: (req, file, cb) => {
            cb(null, {
              fieldName: file.fieldname,
              originalName: file.originalname,
              uploadedBy: req.user?.id || 'anonymous',
              timestamp: Date.now().toString(),
            });
          },
          key: (req, file, cb) => {
            const folder = this.getFileFolder(file.mimetype);
            const filename = this.generateUniqueFilename(file.originalname);
            cb(null, `${folder}/${filename}`);
          },
          contentType: multerS3.AUTO_CONTENT_TYPE,
        }),
        limits: {
          fileSize: 50 * 1024 * 1024, // 50MB limit
          files: 10, // Max 10 files
        },
        fileFilter: (req, file, cb) => {
          const allowedMimeTypes = [
            // Images
            'image/jpeg',
            'image/png',
            'image/gif',
            'image/webp',
            'image/svg+xml',
            
            // Documents
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            
            // Text
            'text/plain',
            'text/csv',
            'application/json',
            
            // Archives
            'application/zip',
            'application/x-rar-compressed',
            'application/x-tar',
            'application/gzip',
            
            // Audio
            'audio/mpeg',
            'audio/wav',
            'audio/ogg',
            'audio/webm',
            
            // Video
            'video/mp4',
            'video/webm',
            'video/ogg',
          ];

          if (allowedMimeTypes.includes(file.mimetype)) {
            cb(null, true);
          } else {
            cb(new AppError(`File type ${file.mimetype} not allowed`, 400), false);
          }
        },
      });
    } else {
      // Local storage
      const uploadDir = path.join(__dirname, '../../uploads');
      
      this.uploadMiddleware = multer({
        storage: multer.diskStorage({
          destination: (req, file, cb) => {
            const folder = this.getFileFolder(file.mimetype);
            const dest = path.join(uploadDir, folder);
            
            // Create directory if it doesn't exist
            fs.mkdir(dest, { recursive: true })
              .then(() => cb(null, dest))
              .catch(err => cb(err));
          },
          filename: (req, file, cb) => {
            const filename = this.generateUniqueFilename(file.originalname);
            cb(null, filename);
          },
        }),
        limits: {
          fileSize: 50 * 1024 * 1024, // 50MB limit
          files: 10, // Max 10 files
        },
        fileFilter: (req, file, cb) => {
          // Same filter as above
          const allowedMimeTypes = [
            'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
            'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            'text/plain', 'text/csv', 'application/json',
            'application/zip', 'application/x-rar-compressed',
            'audio/mpeg', 'audio/wav', 'audio/ogg',
            'video/mp4', 'video/webm', 'video/ogg',
          ];

          if (allowedMimeTypes.includes(file.mimetype)) {
            cb(null, true);
          } else {
            cb(new AppError(`File type ${file.mimetype} not allowed`, 400), false);
          }
        },
      });
    }
  }

  getFileFolder(mimeType) {
    if (mimeType.startsWith('image/')) return 'images';
    if (mimeType.startsWith('video/')) return 'videos';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType === 'application/pdf') return 'documents/pdf';
    if (mimeType.includes('document') || mimeType.includes('sheet') || mimeType.includes('presentation')) return 'documents/office';
    if (mimeType.includes('text') || mimeType === 'application/json') return 'documents/text';
    if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('tar') || mimeType.includes('gzip')) return 'archives';
    return 'others';
  }

  generateUniqueFilename(originalname) {
    const timestamp = Date.now();
    const random = crypto.randomBytes(8).toString('hex');
    const ext = path.extname(originalname);
    const name = path.basename(originalname, ext).replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
    
    return `${name}_${timestamp}_${random}${ext}`;
  }

  // File Upload
  async uploadFile(file, metadata = {}) {
    try {
      if (!file) {
        throw new AppError('No file provided', 400);
      }

      const fileInfo = {
        originalName: file.originalname,
        fileName: file.filename || path.basename(file.path),
        mimeType: file.mimetype,
        size: file.size,
        encoding: file.encoding,
        location: file.location || file.path,
        key: file.key,
        bucket: file.bucket,
        metadata: {
          ...metadata,
          uploadedAt: new Date().toISOString(),
        },
      };

      // Generate thumbnail for images
      if (fileInfo.mimeType.startsWith('image/') && fileInfo.mimeType !== 'image/svg+xml') {
        const thumbnail = await this.generateThumbnail(file);
        if (thumbnail) {
          fileInfo.thumbnail = thumbnail;
        }
      }

      // Extract metadata for certain file types
      if (fileInfo.mimeType === 'application/pdf') {
        fileInfo.metadata.pageCount = await this.getPDFPageCount(file);
      }

      logger.info(`📁 File uploaded: ${fileInfo.originalName} (${this.formatFileSize(fileInfo.size)})`);
      return fileInfo;
    } catch (error) {
      logger.error('Error uploading file:', error);
      throw error;
    }
  }

  async uploadMultipleFiles(files, metadata = {}) {
    const uploads = [];
    
    for (const file of files) {
      try {
        const fileInfo = await this.uploadFile(file, metadata);
        uploads.push(fileInfo);
      } catch (error) {
        logger.error(`Failed to upload ${file.originalname}:`, error.message);
        uploads.push({
          originalName: file.originalname,
          error: error.message,
          success: false,
        });
      }
    }

    return {
      total: files.length,
      successful: uploads.filter(f => !f.error).length,
      failed: uploads.filter(f => f.error).length,
      files: uploads,
    };
  }

  // File Retrieval
  async getFileUrl(fileKey, expiresIn = 3600) {
    try {
      if (this.s3Client) {
        // S3 signed URL
        const command = new GetObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: fileKey,
        });

        const url = await getSignedUrl(this.s3Client, command, { expiresIn });
        return url;
      } else {
        // Local file URL
        const filePath = path.join(__dirname, '../../uploads', fileKey);
        
        try {
          await fs.access(filePath);
          return `/api/files/${fileKey}`;
        } catch {
          throw new AppError('File not found', 404);
        }
      }
    } catch (error) {
      logger.error('Error getting file URL:', error);
      throw error;
    }
  }

  async getFileInfo(fileKey) {
    try {
      if (this.s3Client) {
        const command = new GetObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: fileKey,
        });

        const response = await this.s3Client.send(command);
        
        return {
          key: fileKey,
          size: response.ContentLength,
          mimeType: response.ContentType,
          lastModified: response.LastModified,
          metadata: response.Metadata,
          eTag: response.ETag,
        };
      } else {
        const filePath = path.join(__dirname, '../../uploads', fileKey);
        
        try {
          const stats = await fs.stat(filePath);
          const ext = path.extname(fileKey).toLowerCase();
          
          const mimeTypes = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.pdf': 'application/pdf',
            '.doc': 'application/msword',
            '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            '.xls': 'application/vnd.ms-excel',
            '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            '.txt': 'text/plain',
            '.json': 'application/json',
          };

          return {
            key: fileKey,
            path: filePath,
            size: stats.size,
            mimeType: mimeTypes[ext] || 'application/octet-stream',
            lastModified: stats.mtime,
            created: stats.birthtime,
          };
        } catch {
          throw new AppError('File not found', 404);
        }
      }
    } catch (error) {
      logger.error('Error getting file info:', error);
      throw error;
    }
  }

  // File Processing
  async generateThumbnail(file, size = { width: 200, height: 200 }) {
    try {
      if (!file.mimetype.startsWith('image/') || file.mimetype === 'image/svg+xml') {
        return null;
      }

      let buffer;
      
      if (file.buffer) {
        buffer = file.buffer;
      } else if (file.path) {
        buffer = await fs.readFile(file.path);
      } else {
        return null;
      }

      const thumbnail = await sharp(buffer)
        .resize(size.width, size.height, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .jpeg({ quality: 80 })
        .toBuffer();

      const thumbnailKey = `${file.filename || path.basename(file.path)}_thumb.jpg`;
      
      if (this.s3Client) {
        const command = new PutObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: `thumbnails/${thumbnailKey}`,
          Body: thumbnail,
          ContentType: 'image/jpeg',
          ACL: 'private',
        });

        await this.s3Client.send(command);
        return `thumbnails/${thumbnailKey}`;
      } else {
        const thumbPath = path.join(__dirname, '../../uploads/thumbnails', thumbnailKey);
        await fs.mkdir(path.dirname(thumbPath), { recursive: true });
        await fs.writeFile(thumbPath, thumbnail);
        return `thumbnails/${thumbnailKey}`;
      }
    } catch (error) {
      logger.error('Error generating thumbnail:', error);
      return null;
    }
  }

  async getPDFPageCount(file) {
    try {
      if (file.mimetype !== 'application/pdf') {
        return null;
      }

      // Simple PDF page count extraction
      // In production, use a proper PDF library like pdf-parse
      let buffer;
      
      if (file.buffer) {
        buffer = file.buffer;
      } else if (file.path) {
        buffer = await fs.readFile(file.path);
      } else {
        return null;
      }

      // Count occurrences of "/Type /Page" in the PDF
      const pdfString = buffer.toString('binary');
      const pageMatches = pdfString.match(/\/Type\s*\/Page\b/g);
      
      return pageMatches ? pageMatches.length : 1;
    } catch (error) {
      logger.error('Error getting PDF page count:', error);
      return null;
    }
  }

  // File Management
  async deleteFile(fileKey) {
    try {
      if (this.s3Client) {
        const command = new DeleteObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: fileKey,
        });

        await this.s3Client.send(command);
        
        // Also delete thumbnail if exists
        const thumbnailKey = `thumbnails/${path.basename(fileKey)}_thumb.jpg`;
        try {
          await this.s3Client.send(new DeleteObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET,
            Key: thumbnailKey,
          }));
        } catch {
          // Thumbnail might not exist, ignore
        }
      } else {
        const filePath = path.join(__dirname, '../../uploads', fileKey);
        await fs.unlink(filePath).catch(() => {});
        
        // Delete thumbnail
        const thumbPath = path.join(__dirname, '../../uploads/thumbnails', `${path.basename(fileKey)}_thumb.jpg`);
        await fs.unlink(thumbPath).catch(() => {});
      }

      logger.info(`🗑️ File deleted: ${fileKey}`);
      return { success: true, fileKey };
    } catch (error) {
      logger.error('Error deleting file:', error);
      throw error;
    }
  }

  async listFiles(prefix = '', limit = 100) {
    try {
      if (this.s3Client) {
        const command = new ListObjectsV2Command({
          Bucket: process.env.AWS_S3_BUCKET,
          Prefix: prefix,
          MaxKeys: limit,
        });

        const response = await this.s3Client.send(command);
        
        return {
          files: response.Contents?.map(item => ({
            key: item.Key,
            size: item.Size,
            lastModified: item.LastModified,
            storageClass: item.StorageClass,
          })) || [],
          isTruncated: response.IsTruncated,
          keyCount: response.KeyCount,
        };
      } else {
        const dirPath = path.join(__dirname, '../../uploads', prefix);
        
        try {
          const files = await fs.readdir(dirPath, { withFileTypes: true });
          
          const fileList = await Promise.all(
            files
              .filter(file => file.isFile())
              .slice(0, limit)
              .map(async file => {
                const stats = await fs.stat(path.join(dirPath, file.name));
                return {
                  key: path.join(prefix, file.name),
                  size: stats.size,
                  lastModified: stats.mtime,
                };
              })
          );

          return {
            files: fileList,
            isTruncated: files.length > limit,
            keyCount: fileList.length,
          };
        } catch {
          return { files: [], isTruncated: false, keyCount: 0 };
        }
      }
    } catch (error) {
      logger.error('Error listing files:', error);
      throw error;
    }
  }

  async copyFile(sourceKey, destinationKey) {
    try {
      if (this.s3Client) {
        const command = new PutObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: destinationKey,
          CopySource: `${process.env.AWS_S3_BUCKET}/${sourceKey}`,
          ACL: 'private',
        });

        await this.s3Client.send(command);
      } else {
        const sourcePath = path.join(__dirname, '../../uploads', sourceKey);
        const destPath = path.join(__dirname, '../../uploads', destinationKey);
        
        await fs.mkdir(path.dirname(destPath), { recursive: true });
        await fs.copyFile(sourcePath, destPath);
      }

      logger.info(`📋 File copied: ${sourceKey} -> ${destinationKey}`);
      return { success: true, sourceKey, destinationKey };
    } catch (error) {
      logger.error('Error copying file:', error);
      throw error;
    }
  }

  async moveFile(sourceKey, destinationKey) {
    try {
      await this.copyFile(sourceKey, destinationKey);
      await this.deleteFile(sourceKey);
      
      return { success: true, sourceKey, destinationKey };
    } catch (error) {
      logger.error('Error moving file:', error);
      throw error;
    }
  }

  // File Validation
  async validateFile(file, rules = {}) {
    const errors = [];
    const warnings = [];

    // Size validation
    if (rules.maxSize && file.size > rules.maxSize) {
      errors.push(`File size exceeds limit of ${this.formatFileSize(rules.maxSize)}`);
    }

    // Type validation
    if (rules.allowedTypes && !rules.allowedTypes.includes(file.mimetype)) {
      errors.push(`File type ${file.mimetype} not allowed`);
    }

    // Dimension validation for images
    if (rules.maxDimensions && file.mimetype.startsWith('image/')) {
      try {
        const metadata = await sharp(file.buffer || file.path).metadata();
        
        if (metadata.width > rules.maxDimensions.width) {
          warnings.push(`Image width ${metadata.width}px exceeds recommended ${rules.maxDimensions.width}px`);
        }
        
        if (metadata.height > rules.maxDimensions.height) {
          warnings.push(`Image height ${metadata.height}px exceeds recommended ${rules.maxDimensions.height}px`);
        }
      } catch {
        // Could not read image dimensions
      }
    }

    // Security checks
    if (file.mimetype === 'application/pdf') {
      // Check for potential PDF vulnerabilities
      if (file.size > 50 * 1024 * 1024) { // 50MB
        warnings.push('Large PDF file detected');
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      file: {
        name: file.originalname,
        size: file.size,
        type: file.mimetype,
        hash: await this.calculateFileHash(file),
      },
    };
  }

  async calculateFileHash(file) {
    try {
      let buffer;
      
      if (file.buffer) {
        buffer = file.buffer;
      } else if (file.path) {
        buffer = await fs.readFile(file.path);
      } else {
        return null;
      }

      const hash = crypto.createHash('sha256');
      hash.update(buffer);
      return hash.digest('hex');
    } catch (error) {
      logger.error('Error calculating file hash:', error);
      return null;
    }
  }

  // Utility Methods
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  getMimeTypeFromExtension(extension) {
    const mimeTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.xls': 'application/vnd.ms-excel',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.ppt': 'application/vnd.ms-powerpoint',
      '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      '.txt': 'text/plain',
      '.csv': 'text/csv',
      '.json': 'application/json',
      '.zip': 'application/zip',
      '.rar': 'application/x-rar-compressed',
      '.tar': 'application/x-tar',
      '.gz': 'application/gzip',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.ogg': 'audio/ogg',
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.ogv': 'video/ogg',
    };

    return mimeTypes[extension.toLowerCase()] || 'application/octet-stream';
  }

  async getStorageStats() {
    try {
      if (this.s3Client) {
        // For S3, we can only get approximate stats
        const files = await this.listFiles('', 1000);
        const totalSize = files.files.reduce((sum, file) => sum + file.size, 0);
        const fileCount = files.files.length;

        return {
          totalSize: this.formatFileSize(totalSize),
          fileCount,
          storageType: 'S3',
          bucket: process.env.AWS_S3_BUCKET,
          region: process.env.AWS_REGION,
        };
      } else {
        const uploadsDir = path.join(__dirname, '../../uploads');
        
        const calculateDirSize = async (dir) => {
          let total = 0;
          const files = await fs.readdir(dir, { withFileTypes: true });
          
          for (const file of files) {
            const fullPath = path.join(dir, file.name);
            
            if (file.isDirectory()) {
              total += await calculateDirSize(fullPath);
            } else {
              const stats = await fs.stat(fullPath);
              total += stats.size;
            }
          }
          
          return total;
        };

        const totalSize = await calculateDirSize(uploadsDir);
        const files = await this.listFiles('', 1000);

        return {
          totalSize: this.formatFileSize(totalSize),
          fileCount: files.files.length,
          storageType: 'Local',
          directory: uploadsDir,
          freeSpace: await this.getFreeDiskSpace(),
        };
      }
    } catch (error) {
      logger.error('Error getting storage stats:', error);
      throw error;
    }
  }

  async getFreeDiskSpace() {
    try {
      const { promises: fsPromises } = await import('fs');
      const { exec } = await import('child_process');
      const { promisify } = await import('util');
      const execAsync = promisify(exec);
      
      if (process.platform === 'win32') {
        const { stdout } = await execAsync('wmic logicaldisk get size,freespace,caption');
        const lines = stdout.trim().split('\n').slice(1);
        // Parse output (simplified)
        return 'N/A';
      } else {
        const { stdout } = await execAsync('df -k .');
        const lines = stdout.trim().split('\n');
        const parts = lines[1].split(/\s+/);
        const freeKB = parseInt(parts[3]);
        return this.formatFileSize(freeKB * 1024);
      }
    } catch {
      return 'Unknown';
    }
  }

  getUploadMiddleware() {
    return this.uploadMiddleware;
  }

  getServiceStatus() {
    return {
      s3: !!this.s3Client,
      uploadMiddleware: !!this.uploadMiddleware,
      maxFileSize: '50MB',
      maxFiles: 10,
      allowedTypes: [
        'images (jpeg, png, gif, webp, svg)',
        'documents (pdf, doc, docx, xls, xlsx, ppt, pptx)',
        'text (txt, csv, json)',
        'archives (zip, rar, tar, gz)',
        'audio (mp3, wav, ogg)',
        'video (mp4, webm, ogv)',
      ],
    };
  }
}

export default new FileStorageService();