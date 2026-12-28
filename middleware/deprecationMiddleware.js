const deprecationMiddleware = (successorVersion) => {
    return (req, res, next) => {
        res.setHeader("Deprecation", "@1798416000");

        res.setHeader(
            "Link",
            `<${successorVersion}${req.originalUrl.replace(/^\/api/, "")}>; rel="successor-version"`
        );

        next();
    };
};

module.exports = deprecationMiddleware;