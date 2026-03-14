import React, { useState, useEffect, useRef } from 'react';
import { socket } from '../socket';
import {
  Lock, Unlock, RotateCcw, Link as LinkIcon, Crown, Wifi,
  MonitorPlay, MousePointer2, CheckCircle2, Timer,
  CircleCheck, CircleX, Volume2
} from 'lucide-react';

function useCountdown(buzzWindowEnd) {
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!buzzWindowEnd) { setRemaining(0); return; }
    const tick = () => setRemaining(Math.max(0, buzzWindowEnd - Date.now()));
    tick();
    const interval = setInterval(tick, 100);
    return () => clearInterval(interval);
  }, [buzzWindowEnd]);
  return remaining;
}

export default function Host() {
  const [gameState, setGameState] = useState({
    locked: true, winner: null, buzzes: [], buzzWindowEnd: null,
  });
  const [canvaUrl, setCanvaUrl] = useState('');
  const screenWindowRef = useRef(null);

  // ── Âm thanh ──────────────────────────────────────────────
  // Đặt file correct.mp3 và wrong.mp3 vào thư mục /public
  const correctAudio = useRef(null);
  const wrongAudio   = useRef(null);
  useEffect(() => {
    correctAudio.current = new Audio('/correct.mp3');
    wrongAudio.current   = new Audio('/wrong.mp3');
  }, []);

  const playCorrect = () => {
    if (correctAudio.current) {
      correctAudio.current.currentTime = 0;
      correctAudio.current.play().catch(() => {});
    }
  };
  const playWrong = () => {
    if (wrongAudio.current) {
      wrongAudio.current.currentTime = 0;
      wrongAudio.current.play().catch(() => {});
    }
  };
  // ─────────────────────────────────────────────────────────

  const remainingMs  = useCountdown(gameState.buzzWindowEnd);
  const remainingSec = (remainingMs / 1000).toFixed(1);
  const isWindowOpen = remainingMs > 0;

  useEffect(() => {
    socket.on('state-update', (state) => setGameState(prev => ({ ...prev, ...state })));
    const handleKey = (e) => {
      if (e.code === 'Space') { e.preventDefault(); socket.emit('admin:toggle-lock'); }
      if (e.key === 'f' || e.key === 'F') focusProjector();
    };
    window.addEventListener('keydown', handleKey);
    return () => { socket.off('state-update'); window.removeEventListener('keydown', handleKey); };
  }, []);

  const sendCanva          = () => socket.emit('admin:set-slide', canvaUrl);
  const openProjectorScreen = () => {
    const url = `${window.location.protocol}//${window.location.host}/screen`;
    const win = window.open(url, 'ProjectorWindow', 'width=1280,height=720,menubar=no,toolbar=no');
    if (win) screenWindowRef.current = win;
    else alert('Vui lòng cho phép Pop-up để mở màn hình chiếu!');
  };
  const focusProjector = () => {
    if (screenWindowRef.current && !screenWindowRef.current.closed) screenWindowRef.current.focus();
    else alert('Màn hình chiếu chưa mở hoặc đã bị tắt!');
  };
  const selectWinner = (buzzId) => socket.emit('admin:select-winner', buzzId);

  const buzzes   = gameState?.buzzes || [];
  const isLocked = gameState?.locked ?? true;

  return (
    <div className="min-h-screen bg-gray-100 p-3 lg:p-5 font-sans">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── Cột trái: Điều khiển ── */}
        <div className="lg:col-span-1 space-y-4">

          {/* Slide */}
          <div className="bg-indigo-900 text-white p-5 rounded-2xl shadow-lg shadow-indigo-200">
            <h2 className="font-bold text-indigo-200 mb-3 uppercase text-xs tracking-wider flex items-center gap-2">
              <MonitorPlay size={14} /> Điều khiển Slide
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={openProjectorScreen}
                className="p-3 bg-white/10 hover:bg-white/20 rounded-xl flex flex-col items-center gap-1.5 transition-all border border-white/10">
                <MonitorPlay size={22} />
                <span className="text-xs font-bold">Mở Màn Hình</span>
              </button>
              <button onClick={focusProjector}
                className="p-3 bg-yellow-500 hover:bg-yellow-400 text-black rounded-xl flex flex-col items-center gap-1.5 transition-all shadow-lg animate-pulse">
                <MousePointer2 size={22} />
                <span className="text-xs font-bold">Focus [F]</span>
              </button>
            </div>
          </div>

          {/* Control */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-gray-800">Control</h2>
              <div className="flex items-center gap-1.5 text-xs bg-gray-100 px-2 py-1 rounded">
                <Wifi size={13} className="text-green-500" /><span>Online</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => socket.emit('admin:toggle-lock')}
                className={`p-3 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 ${
                  isLocked
                    ? 'bg-red-50 border-2 border-red-100 text-red-600 hover:bg-red-100'
                    : 'bg-green-50 border-2 border-green-100 text-green-600 hover:bg-green-100'
                }`}>
                {isLocked ? <Lock size={24} /> : <Unlock size={24} />}
                <span className="font-bold text-xs">{isLocked ? 'ĐANG KHÓA' : 'MỞ KHÓA'}</span>
              </button>
              <button onClick={() => socket.emit('admin:reset')}
                className="p-3 bg-white border-2 border-gray-200 text-gray-700 rounded-xl flex flex-col items-center justify-center gap-1.5 hover:bg-gray-50 transition-all active:scale-95">
                <RotateCcw size={24} />
                <span className="font-bold text-xs">RESET</span>
              </button>
            </div>
          </div>

          {/* ── Nút âm thanh ── */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="font-bold text-gray-500 mb-3 uppercase text-xs tracking-wider flex items-center gap-2">
              <Volume2 size={13} /> Âm thanh phán quyết
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={playCorrect}
                className="p-3 bg-emerald-50 border-2 border-emerald-200 text-emerald-700 rounded-xl flex flex-col items-center gap-1.5 hover:bg-emerald-100 active:scale-95 transition-all">
                <CircleCheck size={28} className="text-emerald-500" />
                <span className="font-bold text-xs">ĐÚNG ✔</span>
              </button>
              <button onClick={playWrong}
                className="p-3 bg-red-50 border-2 border-red-200 text-red-700 rounded-xl flex flex-col items-center gap-1.5 hover:bg-red-100 active:scale-95 transition-all">
                <CircleX size={28} className="text-red-500" />
                <span className="font-bold text-xs">SAI ✘</span>
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-2 text-center">
              Đặt <code className="bg-gray-100 px-1 rounded">correct.mp3</code> &amp; <code className="bg-gray-100 px-1 rounded">wrong.mp3</code> vào <code className="bg-gray-100 px-1 rounded">/public</code>
            </p>
          </div>

          {/* Nhập slide */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="font-bold text-gray-500 mb-3 uppercase text-xs tracking-wider">Nhúng Slide</h2>
            <div className="flex gap-2">
              <input value={canvaUrl} onChange={(e) => setCanvaUrl(e.target.value)}
                placeholder='Dán mã nhúng Canva (<iframe>...)'
                className="flex-1 border-2 border-gray-200 p-2 rounded-xl text-sm outline-none focus:border-purple-500 transition-colors" />
              <button onClick={sendCanva}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 rounded-xl transition-colors shadow-lg shadow-purple-200">
                <LinkIcon size={17} />
              </button>
            </div>
          </div>
        </div>

        {/* ── Cột phải: Danh sách bấm chuông ── */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col">

          {/* Header */}
          <div className="flex justify-between items-center mb-3 pb-3 border-b border-gray-100">
            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Crown className="text-yellow-500" size={20} /> Danh sách bấm chuông
            </h2>
            <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-bold border border-blue-100">
              {buzzes.length} lượt
            </span>
          </div>

          {/* Đếm ngược */}
          {isWindowOpen && (
            <div className="mb-3 p-2.5 bg-orange-50 border-2 border-orange-200 rounded-xl flex items-center gap-3">
              <Timer size={18} className="text-orange-500 animate-pulse flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-bold text-orange-700">
                  Còn <span className="text-xl">{remainingSec}s</span>
                </p>
                <div className="mt-1 h-1.5 bg-orange-100 rounded-full overflow-hidden">
                  <div className="h-full bg-orange-400 transition-all duration-100 rounded-full"
                    style={{ width: `${(remainingMs / 30000) * 100}%` }} />
                </div>
              </div>
            </div>
          )}

          {/* Winner banner */}
          {gameState.winner && (
            <div className="mb-3 p-3 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-xl flex items-center gap-3">
              <Crown className="text-yellow-500 flex-shrink-0" size={22} />
              <div>
                <p className="text-[10px] text-yellow-600 font-bold uppercase">Người được chọn</p>
                <p className="text-xl font-black text-gray-800">{gameState.winner.name}</p>
              </div>
            </div>
          )}

          {/* ── Danh sách compact ── */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1" style={{ maxHeight: 'calc(100vh - 260px)' }}>
            {buzzes.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-gray-300 border-2 border-dashed border-gray-100 rounded-2xl">
                <Lock size={36} className="mb-2 opacity-20" />
                <p className="text-sm">Đang chờ người chơi bấm chuông...</p>
              </div>
            ) : (
              buzzes.map((buzz, index) => {
                const isWinner = gameState.winner?.id === buzz.id;
                return (
                  <div key={buzz?.id || index}
                    className={`flex items-center px-3 py-2 rounded-xl border transition-all ${
                      isWinner
                        ? 'bg-yellow-50 border-yellow-300'
                        : index === 0
                          ? 'bg-blue-50 border-blue-200'
                          : 'bg-gray-50 border-gray-100 hover:border-blue-100'
                    }`}>

                    {/* Thứ hạng */}
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm mr-3 flex-shrink-0 ${
                      isWinner ? 'bg-yellow-400 text-white' : index === 0 ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-500'
                    }`}>
                      {index + 1}
                    </div>

                    {/* Tên */}
                    <div className="flex-1 min-w-0">
                      <span className={`font-bold text-sm truncate block ${isWinner || index === 0 ? 'text-gray-900' : 'text-gray-700'}`}>
                        {buzz?.name || 'Không tên'}
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono">
                        {buzz?.timestamp
                          ? new Date(buzz.timestamp).toLocaleTimeString('vi-VN', { hour12: false, fractionalSecondDigits: 3 })
                          : '--:--'}
                        {index > 0 && buzzes[0]?.timestamp && (
                          <span className="ml-1.5 text-red-400">
                            +{((buzz.timestamp - buzzes[0].timestamp) / 1000).toFixed(3)}s
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Nút Chọn / Crown */}
                    {isWinner ? (
                      <Crown className="text-yellow-500 flex-shrink-0" size={20} />
                    ) : (
                      <button onClick={() => selectWinner(buzz.id)}
                        className="ml-2 flex-shrink-0 flex items-center gap-1 px-3 py-1.5 bg-green-500 hover:bg-green-600 active:scale-95 text-white rounded-lg font-bold text-xs transition-all">
                        <CheckCircle2 size={13} /> Chọn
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