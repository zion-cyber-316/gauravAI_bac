import User from "../../auth/model/userModel.js";
import redis from "../../config/redis.js";

const updateUserPayment = async ({ plan, credits, userId }) => {
    try {

        const user = await User.findById(userId);

        if (!user) {
            throw new Error("User not found");
        }

        user.plan = plan;
        user.credits += credits;
        user.totalCredits += credits;

        user.planExpiresAt = new Date(
            Date.now() + 30 * 24 * 60 * 60 * 1000
        );

        await user.save();

        const sessionId = await redis.get(
            `user-session-${user._id}`
        );

        if (sessionId) {
            await redis.set(
                `session-${sessionId}`,
                JSON.stringify({
                    userId: user._id,
                    name: user.name,
                    email: user.email,
                    avatar: user.avatar,
                    plan: user.plan,
                    credits: user.credits,
                    totalCredits: user.totalCredits,
                    planExpiresAt: user.planExpiresAt
                }),
                "EX",
                7 * 24 * 60 * 60
            );
        }

        return {
            success: true,
            message: "Payment updated successfully",
            user
        };

    } catch (error) {
        console.log("Update payment error:", error);
        throw error;
    }
};

export default updateUserPayment;