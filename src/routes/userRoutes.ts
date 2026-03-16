import { Router } from "express";
import { UserController } from "../controllers/userController";
import { UserService } from "../services/userService";
import { UserRepository } from "../repositories/userRepository";
import { authMiddleware } from "../middlewares/auth";

const router = Router();

const userRepository = new UserRepository();
const userService = new UserService(userRepository);
const userController = new UserController(userService);

// Публичные маршруты
router.post("/register", userController.register);
router.post("/login", userController.login);

// Защищенные маршруты
router.get("/users/:id", authMiddleware, userController.getUserById);
router.get("/users", authMiddleware, userController.getAllUsers);
router.patch("/users/:id/block", authMiddleware, userController.blockUser);

export default router;
