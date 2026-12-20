
import dns from  "dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);
import express from "express"
import dotenv from "dotenv"
import connectDB from "./config/db.js"
import cors from "cors"
import AuthRouter from "./auth/routes/authRoutes.js"
import ChatRouter from "./chat/routes/chat.routes.js"
import AgentRouter from "./agent/routes/agent.route.js"
import BillingRouter from "./billing/routes/billing.route.js"
import cookieParser from "cookie-parser";
import protect from "./middleware/auth.middleware.js";
import { getCurrentUser } from "./auth/controller/authController.js";


dotenv.config()



const app = express()

const port = process.env.PORT || 3000

// app.use(cors({
//     origin:process.env.FRONTEND_URL,
//     credentials:true
// }))
// app.use(express.json())
// app.use(cookieParser())


app.use(cors({
    origin: [
        "http://localhost:5173",
        "https://gauravai-frontend.onrender.com"
    ],
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());





app.use("/api/auth",AuthRouter)
app.use("/api/chat",protect,ChatRouter)
app.use("/api/agent",protect,AgentRouter)
app.use("/api/billing",protect,BillingRouter)
app.get("/api/me",protect,getCurrentUser)




app.get("/get",(req,res)=>{
    res.send("hiii")
})

app.listen(port,()=>{
    connectDB()
    console.log(`server start on port ${port}`)
})
