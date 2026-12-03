import { io } from "socket.io-client";

const socket = io("http://localhost:8080", {
    transports: ["websocket"],

    auth: {
        token: process.env.TEST_ACCESS_TOKEN
    }
});

socket.on("connect", () => {
    console.log("Authenticated:", socket.id);
});

socket.on("connect_error", error => {
    console.error(error.message);
});

socket.on("disconnect", reason => {
    console.log("Disconnected:", reason);
});