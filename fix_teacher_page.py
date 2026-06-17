#!/usr/bin/env python3
import re

file_path = "/Users/koillinjag/Desktop/solocoder/64/src/app/teacher/submissions/[id]/page.tsx"

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_code = '''    return (
      <div className="p-6 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gray-100 text-gray-600 rounded-full">
              {getFileIcon()}
            </div>
            <div>
              <p className="font-medium text-gray-900">{submission.fileName}</p>
              <p className="text-sm text-gray-500">{submission.fileType}</p>
            </div>
          </div>
          <a
            href={submission.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="w-5 h-5" />
            下载文件
          </a>
        </div>
      </div>
    );
  };'''

new_code = '''    if (submission.fileType === 'application/pdf') {
      return (
        <div className="space-y-4">
          <iframe
            src={submission.fileUrl}
            className="w-full h-96 rounded-lg border border-gray-200"
            title={submission.fileName}
          />
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-red-100 text-red-600 rounded-full">
                <FileText className="w-8 h-8" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{submission.fileName}</p>
                <p className="text-sm text-gray-500">PDF 文档</p>
              </div>
            </div>
            <a
              href={submission.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download className="w-5 h-5" />
              下载文件
            </a>
          </div>
        </div>
      );
    }

    if (submission.fileType.startsWith('image/')) {
      return (
        <div className="space-y-4">
          <img
            src={submission.fileUrl}
            alt={submission.fileName}
            className="w-full max-h-96 rounded-lg object-contain"
          />
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-green-100 text-green-600 rounded-full">
                <Image className="w-8 h-8" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{submission.fileName}</p>
                <p className="text-sm text-gray-500">图片文件</p>
              </div>
            </div>
            <a
              href={submission.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download className="w-5 h-5" />
              下载文件
            </a>
          </div>
        </div>
      );
    }

    return (
      <div className="p-6 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gray-100 text-gray-600 rounded-full">
              {getFileIcon()}
            </div>
            <div>
              <p className="font-medium text-gray-900">{submission.fileName}</p>
              <p className="text-sm text-gray-500">{submission.fileType}</p>
            </div>
          </div>
          <a
            href={submission.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="w-5 h-5" />
            下载文件
          </a>
        </div>
      </div>
    );
  };'''

content = content.replace(old_code, new_code)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Teacher grading page updated successfully")
