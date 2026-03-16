import { Request, Response } from "express";
import { UserService } from "../services/userService";

export class UserController {
  constructor(private userService: UserService) {}

  register = async (req: Request, res: Response) => {
    try {
      const { fullName, birthDate, email, password } = req.body;

      if (!fullName || !birthDate || !email || !password) {
        return res.status(400).json({ error: "All fields are required" });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: "Invalid email format" });
      }

      if (password.length < 6) {
        return res
          .status(400)
          .json({ error: "Password must be at least 6 characters" });
      }

      const result = await this.userService.register({
        fullName,
        birthDate: new Date(birthDate),
        email,
        password,
      });

      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  login = async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res
          .status(400)
          .json({ error: "Email and password are required" });
      }

      const result = await this.userService.login(email, password);
      res.json(result);
    } catch (error: any) {
      res.status(401).json({ error: error.message });
    }
  };

  getUserById = async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.id);
      const requestingUser = req.user;

      if (!requestingUser) {
        return res.status(401).json({ error: "Authentication required" });
      }

      if (isNaN(userId)) {
        return res.status(400).json({ error: "Invalid user ID" });
      }

      const user = await this.userService.getUserById(userId, requestingUser);
      res.json(user);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  getAllUsers = async (req: Request, res: Response) => {
    try {
      const requestingUser = req.user;

      if (!requestingUser) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const users = await this.userService.getAllUsers(requestingUser);
      res.json(users);
    } catch (error: any) {
      res.status(403).json({ error: error.message });
    }
  };

  blockUser = async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.id);
      const requestingUser = req.user;

      if (!requestingUser) {
        return res.status(401).json({ error: "Authentication required" });
      }

      if (isNaN(userId)) {
        return res.status(400).json({ error: "Invalid user ID" });
      }

      const user = await this.userService.blockUser(userId, requestingUser);
      res.json({ message: "User blocked successfully", user });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };
}
