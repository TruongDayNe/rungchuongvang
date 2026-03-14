import React, { useState, useEffect, useRef } from 'react';
import { socket } from '../socket';
import { Lock, MonitorCheck, Mic } from 'lucide-react';

const SlideView = React.memo(({ code }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!code || !containerRef.current) return;

    const forceFocusIframe = () => {
      const iframe = containerRef.current.querySelector('iframe');
      if (iframe) {
        iframe.setAttribute('tabindex', '0');
        iframe.focus();
      }
    };

    const timer = setTimeout(forceFocusIframe, 1000);
    window.addEventListener('focus', forceFocusIframe);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', forceFocusIframe);
    };
  }, [code]);

  if (!code) {
    return (
      <div className="flex flex-col items-center justify-center text-gray-500 h-full">
        <MonitorCheck className="w-20 h-20 mb-4 opacity-50" />
        <p className="text-2xl font-bold">Đã kết nối máy chiếu</p>
        <p className="text-sm mt-2">Đang chờ BTC gửi Slide...</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} dangerouslySetInnerHTML={{ __html: code }}
      className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full [&>iframe]:border-0" />
  );
}, (prev, next) => prev.code === next.code);


export default function Screen() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const [gameState, setGameState] = useState({ locked: true, winner: null });
  const [embedCode, setEmbedCode] = useState('');

  useEffect(() => {
    socket.on('screen:auth-success', (success) => {
      if (success) { setIsAuthenticated(true); setError(false); }
      else setError(true);
    });
    socket.on('slide-update', (code) => setEmbedCode(code));
    socket.on('state-update', (state) => setGameState(state));
    return () => {
      socket.off('screen:auth-success');
      socket.off('slide-update');
      socket.off('state-update');
    };
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    socket.emit('screen:auth', password);
  };

  // ── Màn hình khóa ──
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-gray-800 p-8 rounded-2xl shadow-2xl w-full max-w-md text-center">
          <div className="mb-6 flex justify-center">
            <div className="p-4 bg-gray-700 rounded-full">
              <Lock className="w-12 h-12 text-blue-400" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Màn Hình Chiếu</h2>
          <p className="text-gray-400 mb-6">Nhập mật khẩu để kích hoạt chế độ hiển thị</p>
          <form onSubmit={handleLogin} className="space-y-4">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu..."
              className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-blue-500 outline-none text-center text-lg tracking-widest"
              autoFocus />
            {error && <p className="text-red-500 text-sm font-bold">Mật khẩu sai!</p>}
            <button type="submit"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition">
              Mở Khóa
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black cursor-none">

      {/* Slide */}
      <div className="absolute inset-0 z-0 flex items-center justify-center">
        <SlideView code={embedCode} />
      </div>

      {/* ── Thanh thông báo người trả lời (đơn giản, góc trên) ── */}
      {gameState.winner && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50
                        flex items-center gap-3
                        bg-white/90 backdrop-blur-md
                        border border-gray-200
                        px-6 py-3 rounded-2xl shadow-xl
                        animate-in slide-in-from-top-4 fade-in duration-300">
          <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
            <Mic className="text-white" size={18} />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide leading-none mb-0.5">
              Người trả lời
            </p>
            <p className="text-2xl font-black text-gray-900 leading-tight">
              {gameState.winner.name}
            </p>
          </div>
        </div>
      )}

    </div>
  );
}