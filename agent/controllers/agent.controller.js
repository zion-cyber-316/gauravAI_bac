
import { graph } from "../graph/graph.js"
import { addMessage } from "../config/memory.js"
import { saveMessage } from "../utils/saveMessages.js"



export const agent=async (req,res,next) => {
    try {
        const {prompt,conversationId,agent}=req.body
        const file=req.file
         const userId=req.user.userId;
        
        await saveMessage({conversationId,role:"user",content:prompt});
        const result=await graph.invoke({
            prompt,conversationId,agent,userId,file
        })
        console.log("result",result)
       await addMessage(conversationId,"user",prompt)
        await addMessage(conversationId,"assistant",result.aiResponse)
        await saveMessage({conversationId,role:"assistant",content:result?.aiResponse,images:result?.images,artifacts:result?.artifacts});

        return res.status(200).json({
            answer:result?.aiResponse,
            images:result?.images,
            artifacts:result?.artifacts
        })
       
    } catch (error) {
       next(error)
    }
}