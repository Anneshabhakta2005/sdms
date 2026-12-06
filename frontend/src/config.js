// config.js - the ONLY place where the server address is written.
//
// 1. While you work on your own computer ("npm run dev") the server is at port 5000.
// 2. After you deploy the server (for example on Render), paste its address below,
//    WITHOUT a slash at the end. Example: https://sdms-server.onrender.com

const PRODUCTION_API = "https://your-sdms-server.onrender.com";

export const API_BASE_URL = import.meta.env.DEV ? "http://localhost:5000" : PRODUCTION_API;
