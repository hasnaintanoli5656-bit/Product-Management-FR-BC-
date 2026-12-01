import express from "express";
import dotenv from "dotenv"
import cors from "cors"
import dns from "node:dns";
import connectDB from "./config/connectDB.js";
import productRoute from "./route/productRoute.js";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

dotenv.config();
const app = express();
app.use(express.json());
app.use(cors())

app.get("/", (req, res) => {
    res.send("Product Management API is running!");
});

app.use("/api/products" , productRoute)

app.listen(process.env.PORT , () => {
    console.log(`Server Is Listening On The Port ${process.env.PORT}`);
    connectDB()
})