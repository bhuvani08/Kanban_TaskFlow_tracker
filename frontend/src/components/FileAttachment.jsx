import React, { useState, useEffect } from 'react';
import { FiUpload, FiDownload, FiTrash2, FiFile, FiImage, FiFileText, FiArchive } from 'react-icons/fi';
import { attachmentsAPI } from '../services/api';

const FileAttachment = ({ taskId, onAttachmentUpdate }) => {
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    loadAttachments();
  }, [taskId]);

  const loadAttachments = async () => {
    try {
      setLoading(true);
      const response = await attachmentsAPI.getTaskAttachments(taskId);
      setAttachments(response.attachments || []);
    } catch (error) {
      console.error('Failed to load attachments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (files) => {
    if (!files || files.length === 0) return;

    try {
      setUploading(true);
      
      for (const file of files) {
        await attachmentsAPI.uploadAttachment(taskId, file);
      }
      
      // Reload attachments
      await loadAttachments();
      if (onAttachmentUpdate) {
        onAttachmentUpdate();
      }
    } catch (error) {
      console.error('Failed to upload file:', error);
      alert('Failed to upload file. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (event) => {
    const files = event.target.files;
    handleFileUpload(files);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    
    const files = event.dataTransfer.files;
    handleFileUpload(files);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setDragOver(false);
  };

  const handleDownload = async (attachment) => {
    try {
      const response = await attachmentsAPI.downloadAttachment(attachment.id);
      
      // Create a blob and download
      const blob = new Blob([response]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = attachment.filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to download file:', error);
      alert('Failed to download file. Please try again.');
    }
  };

  const handleDelete = async (attachmentId) => {
    if (!window.confirm('Are you sure you want to delete this file?')) {
      return;
    }

    try {
      await attachmentsAPI.deleteAttachment(attachmentId);
      await loadAttachments();
      if (onAttachmentUpdate) {
        onAttachmentUpdate();
      }
    } catch (error) {
      console.error('Failed to delete file:', error);
      alert('Failed to delete file. Please try again.');
    }
  };

  const getFileIcon = (mimeType) => {
    if (mimeType.startsWith('image/')) {
      return <FiImage className="h-4 w-4 text-blue-500" />;
    } else if (mimeType.startsWith('text/')) {
      return <FiFileText className="h-4 w-4 text-green-500" />;
    } else if (mimeType.includes('zip') || mimeType.includes('rar')) {
      return <FiArchive className="h-4 w-4 text-orange-500" />;
    } else {
      return <FiFile className="h-4 w-4 text-slate-500" />;
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          dragOver
            ? 'border-blue-400 bg-blue-50'
            : 'border-slate-300 hover:border-slate-400'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <FiUpload className="h-8 w-8 mx-auto mb-2 text-slate-400" />
        <p className="text-sm text-slate-600 mb-2">
          Drag and drop files here, or click to select
        </p>
        <input
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          id="file-upload"
          disabled={uploading}
        />
        <label
          htmlFor="file-upload"
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer disabled:opacity-50"
        >
          {uploading ? 'Uploading...' : 'Choose Files'}
        </label>
        <p className="text-xs text-slate-500 mt-2">
          Maximum file size: 10MB
        </p>
      </div>

      {/* Attachments List */}
      {loading ? (
        <div className="text-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-sm text-slate-600 mt-2">Loading attachments...</p>
        </div>
      ) : attachments.length > 0 ? (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-slate-700">Attachments ({attachments.length})</h4>
          {attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <div className="flex items-center space-x-3">
                {getFileIcon(attachment.mime_type)}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {attachment.filename}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatFileSize(attachment.file_size)}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleDownload(attachment)}
                  className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                  title="Download"
                >
                  <FiDownload className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(attachment.id)}
                  className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                  title="Delete"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-4">
          <FiFile className="h-8 w-8 mx-auto text-slate-300 mb-2" />
          <p className="text-sm text-slate-500">No attachments yet</p>
        </div>
      )}
    </div>
  );
};

export default FileAttachment; 