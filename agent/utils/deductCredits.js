import axios from "axios"
import User from "../../auth/model/userModel.js";
import redis from "../../config/redis.js";

// export const deductCredits=async (userId,agent)=>{
//     try {
//        const {data}=await axios.post(`${process.env.AUTH_SERVICE}/deduct-credits`,{userId,agent})
//        return data
//     } catch (error) {
//         console.log(error)
//         return null
//     }
// }



export const deductCredits=async (userId,agent)=>{

       try {
            
            
            const COST = {
    
                chat: 1,
    
                search: 5,
    
                coding: 10,
    
                pdf: 10,
    
                ppt: 10,
    
                vision: 10
    
            };
    
            const user=await User.findById(userId)
    
          
           const requiredCredits=COST[agent] || 1
          
            user.credits-=requiredCredits
            await user.save()
    
           const sessionId = await redis.get(`user-session-${user?._id}`)
            console.log("sessionId", sessionId)
            await redis.set(`session-${sessionId}`, JSON.stringify({
                userId: user._id,
                name: user.name,
                email: user.email,
                avatar: user.avatar,
                plan: user.plan,
                credits: user.credits,
                totalCredits: user.totalCredits,
                planExpiresAt: user.planExpiresAt
            }), "EX", 7 * 24 * 60 * 60)

            console.log(user.credits)
    
        
        } catch (error) {
             console.log(user.credits)
 
        }
  
}