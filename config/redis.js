
import dotenv from "dotenv"

import Redis from "ioredis"

dotenv.config()

const redis = new Redis(process.env.REDIS_URL);
redis.on("connect",()=>{
    console.log("redis connected")
})

await redis.set('foo', 'bar');



export default redis