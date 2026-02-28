import express from "express";
import cors from "cors";
import pollRoutes from "./routes/poll.routes";

const app = express();

// Middleware
const allowedOrigins = [
	"http://localhost:5173", // Vite local
	"http://localhost:3000", // CRA local
	"https://polling-website-six.vercel.app/", // production frontend
];

app.use(
	cors({
		origin: function (origin, callback) {
			if (!origin) return callback(null, true);

			if (allowedOrigins.includes(origin)) {
				return callback(null, true);
			}

			return callback(new Error("CORS not allowed"));
		},
		credentials: true,
	})
);
app.use(express.json());

// Routes
app.use("/api/polls", pollRoutes);

// Basic health check
app.get("/health", (req, res) => {
	res.status(200).json({ status: "OK" });
});

export default app;
