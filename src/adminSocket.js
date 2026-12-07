
import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:5000";

const adminSocket = io(SOCKET_URL, {
    autoConnect: false,

    auth: (callback) => {
        const token = localStorage.getItem("adminToken");
        callback({ token });
    },

    transports: ["websocket", "polling"]
});

export default adminSocket;

