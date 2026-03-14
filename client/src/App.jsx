import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Host from './pages/Host';
import Player from './pages/Player';
import Screen from './pages/Screen';
import { Bell, Crown, Monitor, Users } from 'lucide-react';

function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 to-purple-800 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link to="/player" className="group bg-white/10 backdrop-blur-md p-8 rounded-2xl hover:bg-white/20 transition border border-white/10 text-center">
          <Users className="w-16 h-16 text-blue-400 mx-auto mb-4 group-hover:scale-110 transition" />
          <h2 className="text-2xl font-bold text-white">Người Chơi</h2>
          <p className="text-gray-300 mt-2">Dành cho thí sinh tham gia</p>
        </Link>

        <Link to="/host" className="group bg-white/10 backdrop-blur-md p-8 rounded-2xl hover:bg-white/20 transition border border-white/10 text-center">
          <Crown className="w-16 h-16 text-yellow-400 mx-auto mb-4 group-hover:scale-110 transition" />
          <h2 className="text-2xl font-bold text-white">Ban Tổ Chức</h2>
          <p className="text-gray-300 mt-2">Dành cho MC/Laptop điều khiển</p>
        </Link>

        <Link to="/screen" className="group bg-white/10 backdrop-blur-md p-8 rounded-2xl hover:bg-white/20 transition border border-white/10 text-center">
          <Monitor className="w-16 h-16 text-green-400 mx-auto mb-4 group-hover:scale-110 transition" />
          <h2 className="text-2xl font-bold text-white">Màn Hình Chiếu</h2>
          <p className="text-gray-300 mt-2">Hiển thị Slide Canva & Kết quả</p>
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/host" element={<Host />} />
        <Route path="/player" element={<Player />} />
        <Route path="/screen" element={<Screen />} />
      </Routes>
    </BrowserRouter>
  );
}