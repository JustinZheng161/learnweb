import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeHighlight from 'rehype-highlight';
import rehypeKatex from 'rehype-katex';
import { FileText, Loader2 } from 'lucide-react';
import 'katex/dist/katex.min.css';

interface DocumentViewerProps {
  content: string;
  fileType: 'markdown' | 'word' | 'pdf' | 'latex';
  fileUrl?: string;
}

export default function DocumentViewer({ content, fileType, fileUrl }: DocumentViewerProps) {
  const [loading, setLoading] = useState(false);
  const [renderedContent, setRenderedContent] = useState(content);
  const [pdfPages, setPdfPages] = useState<number[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (fileType === 'word' && fileUrl) {
      loadWordDocument();
    } else if (fileType === 'pdf' && fileUrl) {
      loadPdfDocument();
    } else if (fileType === 'latex') {
      renderLatex(content);
    } else {
      setRenderedContent(content);
    }
  }, [fileType, fileUrl, content]);

  const loadWordDocument = async () => {
    if (!fileUrl) return;
    setLoading(true);
    try {
      const mammoth = await import('mammoth');
      const response = await fetch(fileUrl);
      const arrayBuffer = await response.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      setRenderedContent(result.value);
    } catch (error) {
      console.error('Failed to load Word document:', error);
      setRenderedContent('<p class="text-red-500">无法加载 Word 文档</p>');
    } finally {
      setLoading(false);
    }
  };

  const loadPdfDocument = async () => {
    if (!fileUrl) return;
    setLoading(true);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
      const pdf = await pdfjsLib.getDocument(fileUrl).promise;
      const pages: number[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        pages.push(i);
      }
      setPdfPages(pages);
    } catch (error) {
      console.error('Failed to load PDF:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderLatex = (text: string) => {
    try {
      let processed = text;
      processed = processed.replace(/\$\$([\s\S]*?)\$\$/g, (_match, math) => {
        try {
          const katex = require('katex');
          return `<div class="katex-display">${katex.renderToString(math.trim(), { displayMode: true, throwOnError: false })}</div>`;
        } catch {
          return `<div class="katex-display">${math}</div>`;
        }
      });
      processed = processed.replace(/\$([^\$\n]+?)\$/g, (_match, math) => {
        try {
          const katex = require('katex');
          return katex.renderToString(math.trim(), { displayMode: false, throwOnError: false });
        } catch {
          return math;
        }
      });
      setRenderedContent(processed);
    } catch (error) {
      console.error('Failed to render LaTeX:', error);
      setRenderedContent(content);
    }
  };

  const renderPdfPage = async (canvas: HTMLCanvasElement, pageNum: number) => {
    if (!fileUrl) return;
    try {
      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
      const pdf = await pdfjsLib.getDocument(fileUrl).promise;
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.5 });
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      const context = canvas.getContext('2d');
      if (context) {
        await page.render({ canvasContext: context, viewport }).promise;
      }
    } catch (error) {
      console.error('Failed to render PDF page:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
        <span className="ml-3 text-gray-500">正在加载文档...</span>
      </div>
    );
  }

  if (fileType === 'pdf' && pdfPages.length > 0) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <FileText className="h-5 w-5 text-gray-500" />
            <span className="text-sm text-gray-600">PDF 文档 - 共 {pdfPages.length} 页</span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-md disabled:opacity-50 hover:bg-gray-50"
            >
              上一页
            </button>
            <span className="text-sm text-gray-600">
              {currentPage} / {pdfPages.length}
            </span>
            <button
              onClick={() => setCurrentPage(Math.min(pdfPages.length, currentPage + 1))}
              disabled={currentPage === pdfPages.length}
              className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-md disabled:opacity-50 hover:bg-gray-50"
            >
              下一页
            </button>
          </div>
        </div>
        <div className="flex justify-center">
          <canvas
            ref={(canvas) => {
              if (canvas) {
                renderPdfPage(canvas, currentPage);
              }
            }}
            className="shadow-lg rounded-lg max-w-full"
          />
        </div>
      </div>
    );
  }

  if (fileType === 'word') {
    return (
      <div
        className="prose max-w-none"
        dangerouslySetInnerHTML={{ __html: renderedContent }}
      />
    );
  }

  if (fileType === 'latex') {
    return (
      <div
        className="prose max-w-none"
        dangerouslySetInnerHTML={{ __html: renderedContent }}
      />
    );
  }

  return (
    <div className="prose max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeHighlight, rehypeKatex]}
      >
        {renderedContent}
      </ReactMarkdown>
    </div>
  );
}
