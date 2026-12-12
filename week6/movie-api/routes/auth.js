// routes/auth.js – the API map for /auth.
// app.js mounts this Router at "/auth".
import express from "express";
import validateBody from "../middleware/validateBody.js";
import authenticate from "../middleware/authenticate.js";
import { registerSchema, loginSchema } from "../validation/authValidation.js";
import { register, login, me } from "../controllers/authController.js";

const router = express.Router();

router.post("/register", validateBody(registerSchema, "Registration data is invalid"), register);

router.post("/login", validateBody(loginSchema, "Login data is invalid"), login);

router.get("/me", authenticate, me);

export default router;
