'use client';

import * as React from 'react';
import { useState, useRef, useEffect, useCallback } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize,
  Minimize,
  RotateCw,
  RotateCcw,
  MessageSquarePlus,
  Trash2,
  Edit3,
  X,
  List,
  Loader2,
  AlertCircle,
  Check,
} from 'lucide-react';
import { AnnotationWithUser } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

interface SheetMusicViewerProps {
  pdfUrl: string;
  sheetMusicId: number;
  pageCount: number;
  readOnly?: boolean;
}

interface PendingAnnotation {
  pageNumber: number;
  xPosition: number;
  yPosition: number;
}

const ANNOTATION_COLORS = [
  '#FF0000',
  '#00FF00',
  '#0000FF',
  '#FFD700',
  '#FF69B4',
  '#00CED1',
];

const SheetMusicViewer: React.FC<SheetMusicViewerProps> = ({
  pdfUrl,
  sheetMusicId,
  pageCount: initialPageCount,
  readOnly = false,
}) => {
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const pageContainerRef = useRef<HTMLDivElement>(null);

  const [numPages, setNumPages] = useState<number>(initialPageCount);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [zoom, setZoom] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isAnnotationMode, setIsAnnotationMode] = useState<boolean>(false);
  const [showSidebar, setShowSidebar] = useState<boolean>(true);
  const [annotations, setAnnotations] = useState<AnnotationWithUser[]>([]);
  const [selectedAnnotation, setSelectedAnnotation] = useState<AnnotationWithUser | null>(null);
  const [pendingAnnotation, setPendingAnnotation] = useState<PendingAnnotation | null>(null);
  const [newAnnotationText, setNewAnnotationText] = useState<string>('');
  const [newAnnotationColor, setNewAnnotationColor] = useState<string>('#FF0000');
  const [editingAnnotation, setEditingAnnotation] = useState<AnnotationWithUser | null>(null);
  const [editText, setEditText] = useState<string>('');
  const [editColor, setEditColor] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    fetchAnnotations();
  }, [sheetMusicId]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const fetchAnnotations = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/sheet-music/${sheetMusicId}/annotations`);
      if (response.ok) {
        const data = await response.json();
        setAnnotations(data);
      }
    } catch (error) {
      console.error('Error fetching annotations:', error);
      setError('加载注释失败');
    } finally {
      setIsLoading(false);
    }
  };

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setIsLoading(false);
  };

  const onDocumentLoadError = (error: Error) => {
    console.error('Error loading PDF:', error);
    setError('加载乐谱失败');
    setIsLoading(false);
  };

  const goToPage = (page: number) => {
    const newPage = Math.max(1, Math.min(page, numPages));
    setCurrentPage(newPage);
    setPageInput(newPage.toString());
  };

  const handlePageInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const page = parseInt(pageInput, 10);
      if (!isNaN(page)) {
        goToPage(page);
      }
    }
  };

  const zoomIn = () => {
    setZoom((prev) => Math.min(prev + 25, 400));
  };

  const zoomOut = () => {
    setZoom((prev) => Math.max(prev - 25, 50));
  };

  const fitWidth = () => {
    if (pageContainerRef.current) {
      const containerWidth = pageContainerRef.current.clientWidth - 48;
      const scale = (containerWidth / 612) * 100;
      setZoom(Math.max(50, Math.min(400, Math.round(scale))));
    }
  };

  const fitPage = () => {
    if (pageContainerRef.current) {
      const containerWidth = pageContainerRef.current.clientWidth - 48;
      const containerHeight = pageContainerRef.current.clientHeight - 48;
      const scaleX = (containerWidth / 612) * 100;
      const scaleY = (containerHeight / 792) * 100;
      const scale = Math.min(scaleX, scaleY);
      setZoom(Math.max(50, Math.min(400, Math.round(scale))));
    }
  };

  const rotateClockwise = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const rotateCounterClockwise = () => {
    setRotation((prev) => (prev - 90 + 360) % 360);
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error('Fullscreen error:', error);
    }
  };

  const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isAnnotationMode || readOnly || !user) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setPendingAnnotation({
      pageNumber: currentPage,
      xPosition: x,
      yPosition: y,
    });
  };

  const handleCreateAnnotation = async () => {
    if (!pendingAnnotation || !newAnnotationText.trim()) return;

    try {
      setIsSaving(true);
      const response = await fetch(`/api/sheet-music/${sheetMusicId}/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...pendingAnnotation,
          text: newAnnotationText,
          color: newAnnotationColor,
        }),
      });

      if (response.ok) {
        const newAnnotation = await response.json();
        setAnnotations((prev) => [...prev, newAnnotation]);
        setPendingAnnotation(null);
        setNewAnnotationText('');
      }
    } catch (error) {
      console.error('Error creating annotation:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateAnnotation = async () => {
    if (!editingAnnotation) return;

    try {
      setIsSaving(true);
      const response = await fetch(
        `/api/sheet-music/${sheetMusicId}/annotations/${editingAnnotation.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: editText,
            color: editColor,
          }),
        }
      );

      if (response.ok) {
        const updatedAnnotation = await response.json();
        setAnnotations((prev) =>
          prev.map((a) => (a.id === updatedAnnotation.id ? updatedAnnotation : a))
        );
        setEditingAnnotation(null);
        setSelectedAnnotation(updatedAnnotation);
      }
    } catch (error) {
      console.error('Error updating annotation:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAnnotation = async (annotationId: number) => {
    if (!confirm('确定要删除这个注释吗？')) return;

    try {
      const response = await fetch(
        `/api/sheet-music/${sheetMusicId}/annotations/${annotationId}`,
        { method: 'DELETE' }
      );

      if (response.ok) {
        setAnnotations((prev) => prev.filter((a) => a.id !== annotationId));
        if (selectedAnnotation?.id === annotationId) {
          setSelectedAnnotation(null);
        }
        if (editingAnnotation?.id === annotationId) {
          setEditingAnnotation(null);
        }
      }
    } catch (error) {
      console.error('Error deleting annotation:', error);
    }
  };

  const startEditing = (annotation: AnnotationWithUser) => {
    setEditingAnnotation(annotation);
    setEditText(annotation.text);
    setEditColor(annotation.color);
  };

  const cancelEditing = () => {
    setEditingAnnotation(null);
    setEditText('');
    setEditColor('');
  };

  const pageAnnotations = annotations.filter((a) => a.pageNumber === currentPage);

  return (
    <div
      ref={containerRef}
      className={`flex flex-col h-full bg-gray-100 ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}
    >
      <div className="flex items-center justify-between gap-2 p-3 bg-white border-b border-gray-200 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title="上一页"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-1">
            <input
              type="number"
              min={1}
              max={numPages}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onKeyDown={handlePageInputKeyDown}
              onBlur={() => {
                const page = parseInt(pageInput, 10);
                if (!isNaN(page)) goToPage(page);
                else setPageInput(currentPage.toString());
              }}
              className="w-14 px-2 py-1 text-center border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <span className="text-gray-500">/ {numPages}</span>
          </div>

          <button
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= numPages}
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title="下一页"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={zoomOut}
            disabled={zoom <= 50}
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title="缩小"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <span className="text-sm font-medium w-16 text-center">{zoom}%</span>
          <button
            onClick={zoomIn}
            disabled={zoom >= 400}
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title="放大"
          >
            <ZoomIn className="w-5 h-5" />
          </button>

          <div className="w-px h-6 bg-gray-300 mx-1" />

          <button
            onClick={fitWidth}
            className="px-3 py-1.5 text-sm rounded-lg hover:bg-gray-100 transition-colors"
            title="适应宽度"
          >
            适应宽度
          </button>
          <button
            onClick={fitPage}
            className="px-3 py-1.5 text-sm rounded-lg hover:bg-gray-100 transition-colors"
            title="适应页面"
          >
            适应页面
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={rotateCounterClockwise}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            title="逆时针旋转"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
          <button
            onClick={rotateClockwise}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            title="顺时针旋转"
          >
            <RotateCw className="w-5 h-5" />
          </button>

          <div className="w-px h-6 bg-gray-300 mx-1" />

          {!readOnly && user && (
            <button
              onClick={() => {
                setIsAnnotationMode(!isAnnotationMode);
                setPendingAnnotation(null);
                setNewAnnotationText('');
              }}
              className={`p-2 rounded-lg transition-colors ${
                isAnnotationMode
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'hover:bg-gray-100'
              }`}
              title="注释模式"
            >
              <MessageSquarePlus className="w-5 h-5" />
            </button>
          )}

          <button
            onClick={() => setShowSidebar(!showSidebar)}
            className={`p-2 rounded-lg transition-colors ${
              showSidebar ? 'bg-gray-100' : 'hover:bg-gray-100'
            }`}
            title="注释列表"
          >
            <List className="w-5 h-5" />
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            title={isFullscreen ? '退出全屏' : '全屏'}
          >
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {isAnnotationMode && !readOnly && (
        <div className="px-4 py-2 bg-indigo-50 text-indigo-700 text-sm border-b border-indigo-100">
          点击乐谱添加注释
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <div
          ref={pageContainerRef}
          className="flex-1 overflow-auto p-6 flex justify-center"
        >
          {isLoading && (
            <div className="flex items-center justify-center h-96">
              <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center h-96 text-gray-500">
              <AlertCircle className="w-12 h-12 mb-4 text-red-500" />
              <p className="text-lg font-medium">{error}</p>
            </div>
          )}

          {!isLoading && !error && (
            <div className="relative inline-block">
              <div
                onClick={handlePageClick}
                className={`relative ${
                  isAnnotationMode && !readOnly ? 'cursor-crosshair' : 'cursor-default'
                }`}
                style={{ transform: `rotate(${rotation}deg)` }}
              >
                <Document
                  file={pdfUrl}
                  onLoadSuccess={onDocumentLoadSuccess}
                  onLoadError={onDocumentLoadError}
                  loading={
                    <div className="flex items-center justify-center h-96">
                      <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                    </div>
                  }
                >
                  <Page
                    pageNumber={currentPage}
                    scale={zoom / 100}
                    renderTextLayer={true}
                    renderAnnotationLayer={true}
                  />
                </Document>

                {pageAnnotations.map((annotation) => (
                  <button
                    key={annotation.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedAnnotation(annotation);
                      setEditingAnnotation(null);
                    }}
                    className="absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-lg transform hover:scale-110 transition-transform"
                    style={{
                      left: `${annotation.xPosition}%`,
                      top: `${annotation.yPosition}%`,
                      backgroundColor: annotation.color,
                    }}
                    title={annotation.text}
                  />
                ))}

                {pendingAnnotation && (
                  <div
                    className="absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-lg animate-pulse"
                    style={{
                      left: `${pendingAnnotation.xPosition}%`,
                      top: `${pendingAnnotation.yPosition}%`,
                      backgroundColor: newAnnotationColor,
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {showSidebar && (
          <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900">注释列表</h3>
              <p className="text-sm text-gray-500 mt-1">共 {annotations.length} 条注释</p>
            </div>

            <div className="flex-1 overflow-auto p-4">
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                </div>
              ) : annotations.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <MessageSquarePlus className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>暂无注释</p>
                  {!readOnly && user && (
                    <p className="text-sm mt-1">点击注释按钮开始添加</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {annotations.map((annotation) => (
                    <div
                      key={annotation.id}
                      onClick={() => {
                        setSelectedAnnotation(annotation);
                        goToPage(annotation.pageNumber);
                        setEditingAnnotation(null);
                      }}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        selectedAnnotation?.id === annotation.id
                          ? 'border-indigo-500 bg-indigo-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-4 h-4 rounded-full flex-shrink-0 mt-1"
                          style={{ backgroundColor: annotation.color }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 line-clamp-2">{annotation.text}</p>
                          <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                            <span>第 {annotation.pageNumber} 页</span>
                            <span>·</span>
                            <span>{annotation.user.name}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {pendingAnnotation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">添加注释</h3>
              <button
                onClick={() => {
                  setPendingAnnotation(null);
                  setNewAnnotationText('');
                }}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">颜色</label>
              <div className="flex gap-2">
                {ANNOTATION_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewAnnotationColor(color)}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${
                      newAnnotationColor === color
                        ? 'border-gray-900 scale-110'
                        : 'border-transparent hover:border-gray-300'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">注释内容</label>
              <textarea
                value={newAnnotationText}
                onChange={(e) => setNewAnnotationText(e.target.value)}
                placeholder="输入注释内容..."
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                autoFocus
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setPendingAnnotation(null);
                  setNewAnnotationText('');
                }}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleCreateAnnotation}
                disabled={!newAnnotationText.trim() || isSaving}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedAnnotation && !editingAnnotation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">注释详情</h3>
              <button
                onClick={() => setSelectedAnnotation(null)}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2 mb-4">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: selectedAnnotation.color }}
              />
              <span className="text-sm text-gray-500">
                第 {selectedAnnotation.pageNumber} 页 · {selectedAnnotation.user.name}
              </span>
            </div>

            <p className="text-gray-700 whitespace-pre-wrap mb-6">{selectedAnnotation.text}</p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setSelectedAnnotation(null)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                关闭
              </button>
              {user?.id === selectedAnnotation.userId && !readOnly && (
                <>
                  <button
                    onClick={() => handleDeleteAnnotation(selectedAnnotation.id)}
                    className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    删除
                  </button>
                  <button
                    onClick={() => startEditing(selectedAnnotation)}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
                  >
                    <Edit3 className="w-4 h-4" />
                    编辑
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {editingAnnotation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">编辑注释</h3>
              <button
                onClick={cancelEditing}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">颜色</label>
              <div className="flex gap-2">
                {ANNOTATION_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setEditColor(color)}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${
                      editColor === color
                        ? 'border-gray-900 scale-110'
                        : 'border-transparent hover:border-gray-300'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">注释内容</label>
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                autoFocus
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={cancelEditing}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleUpdateAnnotation}
                disabled={!editText.trim() || isSaving}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SheetMusicViewer;
