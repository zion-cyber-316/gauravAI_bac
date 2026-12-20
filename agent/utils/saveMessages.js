import Message from "../../chat/models/message.model.js"



export const saveMessage=async (conversationId,role,content,images,artifacts) => {
    try {
       
        const message=await Message.create({
            conversationId,
            content,
            role,
            images,
            artifacts
        })
       
    } catch (error) {
      
    }
}
