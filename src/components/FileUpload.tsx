'use client';

import * as React from 'react';
import { useState, useRef, useCallback, useEffect } from 'react';
import { Upload, FileVideo, FileAudio, FileText, Image, X, CheckCircle } from 'lucide-react';

interface FileUploadProps {
  accept?: string;
  onUpload: (url: string) => void;
  maxSize?: number;
  className?: string;
}

interface UploadState {
  file: File | null;
  progress: number;
  status: 'idle' | 'uploading' | 'success' | 'error';
  error: string | null;
  previewUrl: string | null;
}

const FileUpload: React.FC<FileUploadProps> = ({
  accept = 'video/*,audio/*,application/pdf,image/*',
  onUpload,
  maxSize = 500 * 1024 * 1024,
  className = '',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>({
    file: null,
    progress: 0,
    status: 'idle',
    error: null,
    previewUrl: null,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (uploadState.previewUrl) {
        URL.revokeObjectURL(uploadState.previewUrl);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [uploadState.previewUrl]);

  const getFileIcon = (type: string) => {
    if (type.startsWith('video/')) return <FileVideo className="w-8 h-8" />;
    if (type.startsWith('audio/')) return <FileAudio className="w-8 h-8" />;
    if (type === 'application/pdf') return <FileText className="w-8 h-8" />;
    if (type.startsWith('image/')) return <Image className="w-8 h-8" />;
    return <Upload className="w-8 h-8" />;
  };

  const generatePreview = (file: File): string | null => {
    if (file.type.startsWith('image/')) {
      return URL.createObjectURL(file);
    }
    if (file.type === 'application/pdf') {
      return URL.createObjectURL(file);
    }
    return null;
  };

  const validateFile = (file: File): string | null => {
    const acceptedTypes = accept.split(',').map(t => t.trim().toLowerCase());
    const fileType = file.type.toLowerCase();
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();

    const isAccepted = acceptedTypes.some(acceptedType => {
      if (acceptedType.startsWith('.')) {
        return fileExtension === acceptedType;
      }
      if (acceptedType.endsWith('/*')) {
        const category = acceptedType.slice(0, -2);
        return fileType.startsWith(category);
      }
      return fileType === acceptedType;
    });

    if (!isAccepted) {
      return `不支持的文件类型。请上传以下类型的文件: ${accept}`;
    }

    if (file.size > maxSize) {
      const maxSizeMB = Math.round(maxSize / (1024 * 1024));
      return `文件大小超过限制。最大允许 ${maxSizeMB}MB`;
    }

    return null;
  };

  const handleFileSelect = useCallback((file: File) => {
    const error = validateFile(file);
    if (error) {
      setUploadState({
        file: null,
        progress: 0,
        status: 'error',
        error,
        previewUrl: null,
      });
      return;
    }

    const previewUrl = generatePreview(file);
    
    setUploadState({
      file,
      progress: 0,
      status: 'idle',
      error: null,
      previewUrl,
    });
  }, [accept, maxSize]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleUpload = async () => {
    if (!uploadState.file) return;

    abortControllerRef.current = new AbortController();

    setUploadState(prev => ({
      ...prev,
      status: 'uploading',
      progress: 0,
      error: null,
    }));

    const formData = new FormData();
    formData.append('file', uploadState.file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
        signal: abortControllerRef.current.signal,
      });

      const reader = response.body?.getReader();
      const contentLength = Number(response.headers.get('Content-Length') || 0);
      let receivedLength = 0;
      let chunks: Uint8Array[] = [];

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          chunks.push(value);
          receivedLength += value.length;
          
          if (contentLength > 0) {
            const progress = Math.round((receivedLength / contentLength) * 100);
            setUploadState(prev => ({
              ...prev,
              progress: Math.max(prev.progress, progress),
            }));
          } else {
            setUploadState(prev => ({
              ...prev,
              progress: Math.min(prev.progress + 10, 90),
            }));
          }
        }

        const chunksAll = new Uint8Array(receivedLength);
        let position = 0;
        for (const chunk of chunks) {
          chunksAll.set(chunk, position);
          position += chunk.length;
        }

        const result = new TextDecoder('utf-8').decode(chunksAll);
        const data = JSON.parse(result);

        if (!response.ok) {
          throw new Error(data.error || '上传失败');
        }

        setUploadState(prev => ({
          ...prev,
          progress: 100,
          status: 'success',
        }));

        onUpload(data.url);
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return;
      }
      
      setUploadState(prev => ({
        ...prev,
        status: 'error',
        error: error instanceof Error ? error.message : '上传失败，请稍后重试',
      }));
    } finally {
      abortControllerRef.current = null;
    }
  };

  const clearFile = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    if (uploadState.previewUrl) {
      URL.revokeObjectURL(uploadState.previewUrl);
    }
    
    setUploadState({
      file: null,
      progress: 0,
      status: 'idle',
      error: null,
      previewUrl: null,
    });
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className={`w-full ${className}`}>
      <div
        className={`
          relative border-2 border-dashed rounded-lg p-8 transition-all duration-200 cursor-pointer
          ${isDragging 
            ? 'border-blue-500 bg-blue-50' 
            : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
          }
          ${uploadState.status === 'error' ? 'border-red-500 bg-red-50' : ''}
          ${uploadState.status === 'success' ? 'border-green-500 bg-green-50' : ''}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleInputChange}
          className="hidden"
        />

        {!uploadState.file ? (
          <div className="flex flex-col items-center justify-center text-center">
            <div className={`
              p-4 rounded-full mb-4
              ${isDragging ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'}
            `}>
              <Upload className="w-10 h-10" />
            </div>
            <h3 className="text-lg font-medium text-gray-700 mb-2">
              {isDragging ? '释放以上传文件' : '拖拽文件到此处'}
            </h3>
            <p className="text-sm text-gray-500 mb-2">
              或点击选择文件
            </p>
            <p className="text-xs text-gray-400">
              支持 {accept.replace(/\*/g, '')}，最大 500MB
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            {uploadState.previewUrl && (
              <div className="mb-4 relative">
                {uploadState.file.type.startsWith('image/') ? (
                  <img
                    src={uploadState.previewUrl}
                    alt="预览"
                    className="max-h-48 max-w-full rounded-lg object-contain"
                  />
                ) : uploadState.file.type === 'application/pdf' ? (
                  <div className="flex items-center justify-center w-48 h-48 bg-gray-100 rounded-lg">
                    <FileText className="w-16 h-16 text-red-500" />
                    <span className="ml-2 text-sm text-gray-600">PDF 预览</span>
                  </div>
                ) : null}
              </div>
            )}

            <div className="flex items-center w-full max-w-md">
              <div className={`
                p-3 rounded-lg mr-4
                ${uploadState.status === 'error' ? 'bg-red-100 text-red-600' : ''}
                ${uploadState.status === 'success' ? 'bg-green-100 text-green-600' : ''}
                ${uploadState.status === 'idle' || uploadState.status === 'uploading' ? 'bg-gray-100 text-gray-600' : ''}
              `}>
                {uploadState.status === 'success' ? (
                  <CheckCircle className="w-8 h-8" />
                ) : (
                  getFileIcon(uploadState.file.type)
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-700 truncate">
                  {uploadState.file.name}
                </p>
                <p className="text-xs text-gray-500">
                  {formatFileSize(uploadState.file.size)}
                </p>

                {uploadState.status === 'uploading' && (
                  <div className="mt-2">
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${uploadState.progress}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      上传中... {uploadState.progress}%
                    </p>
                  </div>
                )}

                {uploadState.status === 'error' && (
                  <p className="text-xs text-red-600 mt-1">
                    {uploadState.error}
                  </p>
                )}

                {uploadState.status === 'success' && (
                  <p className="text-xs text-green-600 mt-1">
                    上传成功！
                  </p>
                )}
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  clearFile();
                }}
                className="p-2 ml-2 text-gray-400 hover:text-red-500 transition-colors"
                type="button"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {uploadState.status === 'idle' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleUpload();
                }}
                className="mt-4 px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium"
                type="button"
              >
                开始上传
              </button>
            )}

            {uploadState.status === 'error' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleUpload();
                }}
                className="mt-4 px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium"
                type="button"
              >
                重新上传
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUpload;
