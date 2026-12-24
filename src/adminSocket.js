import { io } from "socket.io-client";
import BASE_URL from "./config/api";

const SOCKET_URL = BASE_URL;

const adminSocket = io(SOCKET_URL, {
    autoConnect: false,

    auth: (callback) => {
        const token = localStorage.getItem("adminToken");
        callback({ token });
    },

    transports: ["websocket", "polling"]
});

export default adminSocket;