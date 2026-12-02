import axios from "axios";

const API = axios.create({
    baseURL: "https://product-management-backend-bay.vercel.app/api",
});

export default API;