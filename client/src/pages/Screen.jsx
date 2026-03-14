import React, { useState, useEffect, useRef } from 'react';
import { socket } from '../socket';
import { Crown, Lock, MonitorCheck } from 'lucide-react';

const SlideView = React.memo(({ code }) => {

    // 1. Dùng useRef để tham chiếu đến div chứa iframe
    const containerRef = useRef(null);

    // 2. Effect này chạy mỗi khi code (slide) thay đổi hoặc khi component mount
    useEffect(() => {
        if (!code || !containerRef.current) return;

        // Hàm cưỡng chế Focus vào iframe
        const forceFocusIframe = () => {
        const iframe = containerRef.current.querySelector('iframe');
        if (iframe) {
            // Mẹo: Gán tabindex để iframe trở thành đối tượng nhận focus được
            iframe.setAttribute('tabindex', '0'); 
            iframe.focus();
            console.log("Đã focus vào Iframe Canva");
        }
        };

        // Chạy ngay lập tức khi load xong
        // Timeout 1s để chờ Canva render xong hẳn cái khung
        const timer = setTimeout(forceFocusIframe, 1000);

        // QUAN TRỌNG: Lắng nghe sự kiện khi cửa sổ này được active (từ Host bấm sang)
        const handleWindowFocus = () => {
        forceFocusIframe();
        };
        window.addEventListener('focus', handleWindowFocus);

        return () => {
        clearTimeout(timer);
        window.removeEventListener('focus', handleWindowFocus);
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
    // Thêm class w-full h-full để iframe bung lụa hết cỡ
    return <div ref={containerRef} dangerouslySetInnerHTML={{ __html: code }} 
                className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full [&>iframe]:border-0" />;
    }, (prevProps, nextProps) => {
    // Chỉ render lại khi code thực sự thay đổi
    return prevProps.code === nextProps.code;
    });

export default function Screen() {

    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [password, setPassword] = useState('');
    const [error, setError] = useState(false);

    const [gameState, setGameState] = useState({ locked: true, winner: null });
    const [embedCode, setEmbedCode] = useState('');

    useEffect(() => {
        socket.on('screen:auth-success', (success) => {
        if (success) {
            setIsAuthenticated(true);
            setError(false);
        } else {
            setError(true);
        }
        });
        
            // Chỉ khi đã đăng nhập mới nhận dữ liệu slide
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

    // GIAO DIỆN KHI CHƯA ĐĂNG NHẬP (Màn hình khóa)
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
                <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mật khẩu..."
                className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-blue-500 outline-none text-center text-lg tracking-widest"
                autoFocus
                />
                {error && <p className="text-red-500 text-sm font-bold">Mật khẩu sai!</p>}
                
                <button
                type="submit"
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition"
                >
                Mở Khóa
                </button>
            </form>
            </div>
        </div>
        );
    }

    return (
        <div className="relative w-screen h-screen overflow-hidden bg-black cursor-none">
        
        {/* Lớp nền: Slide Canva */}
        <div className="absolute inset-0 z-0 flex items-center justify-center">
            <SlideView code={embedCode} />
        </div>

        {/* Lớp Overlay: Thông báo người thắng */}
        {gameState.winner && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-gradient-to-br from-yellow-400 to-orange-500 p-1 rounded-[3rem] shadow-2xl animate-in zoom-in-50 duration-500">
                <div className="bg-white px-20 py-16 rounded-[2.8rem] text-center">
                <Crown className="w-32 h-32 mx-auto text-yellow-500 mb-6 animate-bounce" />
                <h2 className="text-4xl font-bold text-gray-400 mb-2">NGƯỜI NHANH NHẤT</h2>
                <div className="text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-600 to-orange-600 py-4">
                    {gameState.winner.name}
                </div>
                </div>
            </div>
            </div>
        )}
        </div>
    );
}