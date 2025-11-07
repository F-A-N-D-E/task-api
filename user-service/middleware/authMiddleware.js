import jwt from "jsonwebtoken";

export const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Authorization header missing" });
    }

    try {
        const decodeToken = jwt.verify(authHeader.split(" ")[1], process.env.JWT_SECRET);
        req.user = decodeToken;
        next();
    } catch (err) {
        return res.status(403).json({ error: "Invalid or expired token" });
    }
};
