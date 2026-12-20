import redis from "../config/redis.js"




const protect = async (req, res, next) => {
    try {
        console.log("Cookies:", req.cookies);
        console.log("Session ID:", req.cookies?.session);

        const sessionId = req.cookies?.session;

        if (!sessionId) {
            return res.status(401).json({
                message: "Session cookie not found"
            });
        }

        const session = await redis.get(`session-${sessionId}`);

        if (!session) {
            return res.status(401).json({
                message: "Session expired"
            });
        }

        req.user = JSON.parse(session);
        next();

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


export default protect