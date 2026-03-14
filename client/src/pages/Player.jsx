import React, { useState, useEffect } from 'react';
import { socket } from '../socket';
import { Bell, Lock } from 'lucide-react';
import NetworkStatus from '../components/NetworkStatus';

export default function Player() {
  const [name, setName] = useState(localStorage.getItem('playerName') || '');
  const [joined, setJoined] = useState(false);
  const [gameState, setGameState] = useState({ locked: true, winner: null });
  const [myBuzz, setMyBuzz] = useState(false);

  useEffect(() => {
    socket.on('state-update', (state) => {
      setGameState(state);
      // Reset trạng thái buzz của bản thân khi game reset
      if (state.buzzes.length === 0) setMyBuzz(false);
    });

    return () => socket.off('state-update');
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleBuzz();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState.locked, myBuzz]);

  const handleJoin = () => {
    if (name.trim()) {
      localStorage.setItem('playerName', name);
      setJoined(true);
    }
  };

  const handleBuzz = () => {
    if (!gameState.locked && !myBuzz) {
      socket.emit('player:buzz', name);
      setMyBuzz(true);
      // Rung điện thoại nếu hỗ trợ
      if (navigator.vibrate) navigator.vibrate(200);
    }
  };

  if (!joined) {
    return (
      <div className="min-h-screen bg-blue-600 flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl w-full max-w-md shadow-xl">
          <h1 className="text-2xl font-bold mb-4 text-center">Nhập tên của bạn</h1>
          <input
            type="text"
            className="w-full p-4 border rounded-xl text-lg mb-4 outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Tên hoặc Số Báo Danh..."
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button onClick={handleJoin} className="w-full bg-blue-600 text-white p-4 rounded-xl font-bold text-xl">
            Vào thi
          </button>
        </div>
      </div>
    );
  }

  // Logic màu nút
  let btnColor = "bg-red-500 shadow-[0_10px_0_rgb(185,28,28)] active:shadow-none active:translate-y-2";
  let statusText = "BẤM NGAY!";
  
  if (gameState.locked) {
    btnColor = "bg-gray-400 cursor-not-allowed";
    statusText = "CHỜ...";
  } else if (myBuzz) {
    btnColor = "bg-yellow-500 animate-pulse";
    statusText = "ĐÃ BẤM!";
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-4">
        <div className="absolute top-4 right-4">
            <NetworkStatus />
        </div>
      <div className="text-white mb-8 text-xl font-bold">{name}</div>
      
      <button
        onClick={handleBuzz}
        onKeyDown={(e) => { if (e.code === 'Space') { e.preventDefault(); handleBuzz(); } }}
        autoFocus
        disabled={gameState.locked || myBuzz}
        className={`w-64 h-64 rounded-full flex flex-col items-center justify-center transition-all ${btnColor}`}
      >
        {gameState.locked ? <Lock size={64} className="text-white/50" /> : <Bell size={80} className="text-white" />}
        <span className="text-2xl font-black text-white mt-2">{statusText}</span>
      </button>

      {gameState.winner && (
        <div className="mt-8 bg-green-500 text-white px-6 py-3 rounded-xl animate-bounce">
          Người trả lời: {gameState.winner.name}
        </div>
      )}
      {/* Hiển thị cảnh báo nếu mạng quá lag (ping > 300ms) */}
      <div className="absolute bottom-4 text-center">
        <p className="text-gray-500 text-xs">IP Server: {window.location.hostname}</p>
      </div>
    </div>
  );
}