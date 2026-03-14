import React, { useState, useEffect, useRef } from 'react';
import { socket } from '../socket';
import {
  Lock, Unlock, RotateCcw, Link as LinkIcon, Crown, Wifi,
  MonitorPlay, MousePointer2, CheckCircle2, Timer
} from 'lucide-react';

// Hook đếm ngược từ buzzWindowEnd
function useCountdown(buzzWindowEnd) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!buzzWindowEnd) { setRemaining(0); return; }

    const tick = () => {
      const diff = Math.max(0, buzzWindowEnd - Date.now());
      setRemaining(diff);
    };

    tick();
    const interval = setInterval(tick, 100);
    return () => clearInterval(interval);
  }, [buzzWindowEnd]);

  return remaining;
}

export default function Host() {
  const [gameState, setGameState] = useState({
    locked: true,
    winner: null,
    buzzes: [],
    buzzWindowEnd: null,
  });
  const [canvaUrl, setCanvaUrl] = useState('');
  const screenWindowRef = useRef(null);

  // Đếm ngược ms còn lại
  const remainingMs = useCountdown(gameState.buzzWindowEnd);
  const remainingSec = (remainingMs / 1000).toFixed(1);
  const isWindowOpen = remainingMs > 0;

  useEffect(() => {
    socket.on('state-update', (state) => {
      setGameState(prev => ({ ...prev, ...state }));
    });

    const handleKey = (e) => {
      if (e.code === 'Space') { e.preventDefault(); socket.emit('admin:toggle-lock'); }
      if (e.key === 'f' || e.key === 'F') focusProjector();
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      socket.off('state-update');
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const sendCanva = () => socket.emit('admin:set-slide', canvaUrl);

  const openProjectorScreen = () => {
    const url = `${window.location.protocol}//${window.location.host}/screen`;
    const win = window.open(url, 'ProjectorWindow', 'width=1280,height=720,menubar=no,toolbar=no');
    if (win) screenWindowRef.current = win;
    else alert("Vui lòng cho phép Pop-up để mở màn hình chiếu!");
  };

  const focusProjector = () => {
    if (screenWindowRef.current && !screenWindowRef.current.closed) screenWindowRef.current.focus();
    else alert("Màn hình chiếu chưa mở hoặc đã bị tắt!");
  };

  // ✅ Chọn người thắng
  const selectWinner = (buzzId) => {
    socket.emit('admin:select-winner', buzzId);
  };

  const buzzes = gameState?.buzzes || [];
  const isLocked = gameState?.locked ?? true;

  return (
    <div className="min-h-screen bg-gray-100 p-4 lg:p-6 font-sans">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Cột Điều Khiển */}
        <div className="lg:col-span-1 space-y-4">

          {/* Điều khiển Slide */}
          <div className="bg-indigo-900 text-white p-6 rounded-2xl shadow-lg shadow-indigo-200">
            <h2 className="font-bold text-indigo-200 mb-4 uppercase text-xs tracking-wider flex items-center gap-2">
              <MonitorPlay size={16} /> Điều khiển Slide
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={openProjectorScreen}
                className="p-3 bg-white/10 hover:bg-white/20 rounded-xl flex flex-col items-center gap-2 transition-all border border-white/10">
                <MonitorPlay size={24} />
                <span className="text-xs font-bold">Mở Màn Hình</span>
              </button>
              <button onClick={focusProjector}
                className="p-3 bg-yellow-500 hover:bg-yellow-400 text-black rounded-xl flex flex-col items-center gap-2 transition-all shadow-lg animate-pulse">
                <MousePointer2 size={24} />
                <span className="text-xs font-bold">Focus Slide [F]</span>
              </button>
            </div>
            <p className="text-[10px] text-indigo-300 mt-3 text-center">
              Bấm "Focus Slide" rồi dùng phím ⬅️ ➡️ để chuyển trang.
            </p>
          </div>

          {/* Control Center */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-800 text-lg">Control Center</h2>
              <div className="flex items-center gap-2 text-xs bg-gray-100 px-2 py-1 rounded">
                <Wifi size={14} className="text-green-500" />
                <span>Online</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => socket.emit('admin:toggle-lock')}
                className={`p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-all shadow-sm active:scale-95 ${
                  isLocked
                    ? 'bg-red-50 border-2 border-red-100 text-red-600 hover:bg-red-100'
                    : 'bg-green-50 border-2 border-green-100 text-green-600 hover:bg-green-100'
                }`}>
                {isLocked ? <Lock size={28} /> : <Unlock size={28} />}
                <span className="font-bold text-sm">{isLocked ? 'ĐANG KHÓA' : 'MỞ KHÓA'}</span>
              </button>
              <button onClick={() => socket.emit('admin:reset')}
                className="p-4 bg-white border-2 border-gray-200 text-gray-700 rounded-xl flex flex-col items-center justify-center gap-2 hover:bg-gray-50 transition-all shadow-sm active:scale-95">
                <RotateCcw size={28} />
                <span className="font-bold text-sm">RESET</span>
              </button>
            </div>
          </div>

          {/* Nhập Slide */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="font-bold text-gray-500 mb-3 uppercase text-xs tracking-wider">Hiển thị</h2>
            <div className="flex gap-2">
              <input value={canvaUrl} onChange={(e) => setCanvaUrl(e.target.value)}
                placeholder='Dán mã nhúng Canva (<iframe>...)'
                className="flex-1 border-2 border-gray-200 p-2.5 rounded-xl text-sm outline-none focus:border-purple-500 transition-colors" />
              <button onClick={sendCanva}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 rounded-xl transition-colors shadow-lg shadow-purple-200">
                <LinkIcon size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Cột Danh Sách */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 min-h-[500px] flex flex-col">
          <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Crown className="text-yellow-500" size={24} />
              Bảng Xếp Hạng
            </h2>
            <span className="bg-blue-50 text-blue-700 px-4 py-1.5 rounded-full text-sm font-bold border border-blue-100">
              {buzzes.length} lượt bấm
            </span>
          </div>

          {/* ✅ Thanh đếm ngược 30s */}
          {isWindowOpen && (
            <div className="mb-4 p-3 bg-orange-50 border-2 border-orange-200 rounded-xl flex items-center gap-3">
              <Timer size={20} className="text-orange-500 animate-pulse flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-bold text-orange-700">
                  Cửa sổ bấm chuông đang mở — còn <span className="text-2xl">{remainingSec}s</span>
                </p>
                <div className="mt-1 h-2 bg-orange-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-orange-400 transition-all duration-100 rounded-full"
                    style={{ width: `${(remainingMs / 30000) * 100}%` }}
                  />
                </div>
              </div>
              <p className="text-xs text-orange-500 text-right hidden sm:block">
                Chọn người trả lời<br />từ danh sách bên dưới
              </p>
            </div>
          )}

          {/* ✅ Winner banner nếu đã chọn */}
          {gameState.winner && (
            <div className="mb-4 p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-xl flex items-center gap-3">
              <Crown className="text-yellow-500" size={28} />
              <div>
                <p className="text-xs text-yellow-600 font-bold uppercase">Người được chọn trả lời</p>
                <p className="text-2xl font-black text-gray-800">{gameState.winner.name}</p>
              </div>
            </div>
          )}

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[55vh] pr-2">
            {buzzes.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-gray-300 border-2 border-dashed border-gray-100 rounded-2xl">
                <Lock size={48} className="mb-2 opacity-20" />
                <p>Đang chờ người chơi bấm chuông...</p>
              </div>
            ) : (
              buzzes.map((buzz, index) => {
                const isWinner = gameState.winner?.id === buzz.id;
                return (
                  <div key={buzz?.id || index}
                    className={`relative flex items-center p-4 rounded-2xl border transition-all ${
                      isWinner
                        ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border-orange-300 shadow-md'
                        : index === 0
                          ? 'bg-blue-50 border-blue-200'
                          : 'bg-white border-gray-100 hover:border-blue-100'
                    }`}>

                    {/* Số thứ tự */}
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg mr-4 shadow-sm flex-shrink-0 ${
                      isWinner ? 'bg-yellow-500 text-white' : index === 0 ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {index + 1}
                    </div>

                    {/* Thông tin */}
                    <div className="flex-1 min-w-0">
                      <div className={`font-bold text-lg truncate ${isWinner || index === 0 ? 'text-gray-900' : 'text-gray-700'}`}>
                        {buzz?.name || "Không tên"}
                      </div>
                      <div className="text-xs text-gray-400 font-mono mt-0.5">
                        ⏱ {buzz?.timestamp
                          ? new Date(buzz.timestamp).toLocaleTimeString('vi-VN', { hour12: false, fractionalSecondDigits: 3 })
                          : '--:--'}
                        {index > 0 && buzzes[0]?.timestamp && (
                          <span className="ml-2 text-red-400">
                            +{((buzz.timestamp - buzzes[0].timestamp) / 1000).toFixed(3)}s
                          </span>
                        )}
                      </div>
                    </div>

                    {/* ✅ Nút Chọn */}
                    {isWinner ? (
                      <Crown className="text-yellow-500 animate-pulse drop-shadow-lg flex-shrink-0" size={28} />
                    ) : (
                      <button
                        onClick={() => selectWinner(buzz.id)}
                        className="ml-3 flex-shrink-0 flex items-center gap-1.5 px-4 py-2 bg-green-500 hover:bg-green-600 active:scale-95 text-white rounded-xl font-bold text-sm transition-all shadow-sm shadow-green-200"
                      >
                        <CheckCircle2 size={16} />
                        Chọn
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}