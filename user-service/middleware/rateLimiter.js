export const rateLimiter = (redis, limit = 5, windowSec = 10) => {
    return async (req, res, next) => {
        try {
            const ip = req.ip;
            const key = `rate:${ip}`;

            const current = await redis.incr(key);

            if (current == 1) {
                await redis.expire(key, windowSec);
            }

            if (current > limit) {
                const ttl = await redis.ttl(key);
                return res.status(429).json({
                    message: "Too many requests",
                    retryAfter: `${ttl} sec`,
                });
            }

            next();
        } catch (error) {
            console.error("Rate limiter error:", error);
            next();
        }
    };
};
