// app.js – only application setup: global middleware, Routers, the
// fallback handlers and server start. No Movie routes and no SQL here.
import express from "express";
import morgan from "morgan";
import { checkDatabase } from "./config/db.js";
import movieRouter from "./routes/movies.js";
import authRouter from "./routes/auth.js";
import notFoundHandler from "./middleware/notFoundHandler.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// 1. Global middleware: runs for every request
app.use(morgan("dev"));
app.use(express.json());

// 2. Health check: proves that Express can reach PostgreSQL
app.get("/health/database", async (req, res) => {
  const databaseTime = await checkDatabase();
  res.json({ status: "ok", databaseTime });
});

// 3. Routers (registered once)
app.use("/auth", authRouter); // register, login, me
app.use("/movies", movieRouter);

// 4. These must come after all valid routes
app.use(notFoundHandler); // unknown route -> 404
app.use(errorHandler); // every error -> one JSON format (must be last)

app.listen(PORT, () => {
  console.log(`Movie API running on http://localhost:${PORT}`);
});
