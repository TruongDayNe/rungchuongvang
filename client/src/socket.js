import { io } from 'socket.io-client';

// Thay LOCAL_IP bằng địa chỉ IP máy của bạn (sẽ hướng dẫn lấy ở phần cuối)
// Ví dụ: http://192.168.1.10:3001
const URL = window.location.hostname === 'localhost' 
  ? 'http://localhost:3001' 
  : `http://${window.location.hostname}:3001`;

export const socket = io(URL, {
  autoConnect: true,
});