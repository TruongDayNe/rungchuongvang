import React, { useState, useEffect } from 'react';
import { socket } from '../socket';
import { Wifi, WifiOff } from 'lucide-react';

export default function NetworkStatus() {
  const [ping, setPing] = useState(0);
  const [quality, setQuality] = useState('good'); // good, fair, bad

  useEffect(() => {
    // Hàm gửi ping
    const sendPing = () => {
      socket.emit('latency:ping', Date.now());
    };

    // Nhận phản hồi pong
    const handlePong = (originalTimestamp) => {
      const latency = Date.now() - originalTimestamp;
      setPing(latency);

      if (latency < 100) setQuality('good');
      else if (latency < 300) setQuality('fair');
      else setQuality('bad');
    };

    socket.on('latency:pong', handlePong);

    // Gửi ping mỗi 2 giây
    const interval = setInterval(sendPing, 2000);

    return () => {
      socket.off('latency:pong', handlePong);
      clearInterval(interval);
    };
  }, []);

  const getColor = () => {
    switch (quality) {
      case 'good': return 'text-green-500';
      case 'fair': return 'text-yellow-500';
      case 'bad': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  return (
    <div className={`flex items-center gap-1 text-xs font-mono bg-black/20 px-2 py-1 rounded-full backdrop-blur-sm ${getColor()}`}>
      {quality === 'bad' ? <WifiOff size={14} /> : <Wifi size={14} />}
      <span>{ping}ms</span>
    </div>
  );
}