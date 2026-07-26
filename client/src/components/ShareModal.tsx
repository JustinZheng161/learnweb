import { useState, useEffect, useRef } from 'react';
import { X, Copy, Check, Share2, MessageCircle, ExternalLink } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  url?: string;
}

export default function ShareModal({ isOpen, onClose, title, url }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const modalRef = useRef<HTMLDivElement>(null);
  const shareUrl = url || window.location.href;

  useEffect(() => {
    if (isOpen) {
      generateQRCode();
    }
  }, [isOpen, shareUrl]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  const generateQRCode = () => {
    const encodedUrl = encodeURIComponent(shareUrl);
    setQrCodeUrl(`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodedUrl}`);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      const textArea = document.createElement('textarea');
      textArea.value = shareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const shareToWeibo = () => {
    const encodedTitle = encodeURIComponent(title);
    const encodedUrl = encodeURIComponent(shareUrl);
    window.open(
      `https://service.weibo.com/share/share.php?url=${encodedUrl}&title=${encodedTitle}`,
      '_blank',
      'width=600,height=500'
    );
  };

  const shareToQQ = () => {
    const encodedTitle = encodeURIComponent(title);
    const encodedUrl = encodeURIComponent(shareUrl);
    window.open(
      `https://connect.qq.com/widget/shareqq/index.html?url=${encodedUrl}&title=${encodedTitle}`,
      '_blank',
      'width=600,height=500'
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div
        ref={modalRef}
        className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 transform transition-all"
      >
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">分享</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* QR Code Section */}
          <div className="flex flex-col items-center">
            <p className="text-sm text-gray-500 mb-3">微信扫码分享</p>
            <div className="p-3 bg-white border border-gray-200 rounded-xl">
              {qrCodeUrl && (
                <img src={qrCodeUrl} alt="QR Code" className="w-36 h-36" />
              )}
            </div>
            <p className="text-xs text-gray-400 mt-2">使用微信扫一扫分享给好友</p>
          </div>

          {/* Share Platforms */}
          <div>
            <p className="text-sm text-gray-500 mb-3 text-center">分享到</p>
            <div className="flex justify-center gap-4">
              <button
                onClick={shareToWeibo}
                className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-gray-50 transition-colors"
              >
                <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center">
                  <MessageCircle className="h-6 w-6 text-white" />
                </div>
                <span className="text-xs text-gray-600">微博</span>
              </button>

              <button
                onClick={shareToQQ}
                className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-gray-50 transition-colors"
              >
                <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
                  <Share2 className="h-6 w-6 text-white" />
                </div>
                <span className="text-xs text-gray-600">QQ</span>
              </button>

              <button
                onClick={() => {
                  const encodedTitle = encodeURIComponent(title);
                  const encodedUrl = encodeURIComponent(shareUrl);
                  window.open(
                    `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
                    '_blank',
                    'width=600,height=500'
                  );
                }}
                className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-gray-50 transition-colors"
              >
                <div className="w-12 h-12 bg-sky-500 rounded-full flex items-center justify-center">
                  <ExternalLink className="h-6 w-6 text-white" />
                </div>
                <span className="text-xs text-gray-600">Twitter</span>
              </button>
            </div>
          </div>

          {/* Copy Link */}
          <div>
            <p className="text-sm text-gray-500 mb-2">复制链接</p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={shareUrl}
                readOnly
                className="flex-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600 focus:outline-none"
              />
              <button
                onClick={handleCopyLink}
                className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  copied
                    ? 'bg-green-500 text-white'
                    : 'bg-primary-500 hover:bg-primary-600 text-white'
                }`}
              >
                {copied ? (
                  <span className="flex items-center gap-1.5">
                    <Check className="h-4 w-4" />
                    已复制
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Copy className="h-4 w-4" />
                    复制
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
