import { UserRepository } from "../repositories/userRepository";
import { User, UserRole, UserStatus } from "../entities/User";
import { hashPassword, comparePassword } from "../utils/password";
import { generateToken, JwtPayload } from "../utils/jwt";

export class UserService {
  constructor(private userRepository: UserRepository) {}

  async register(userData: {
    fullName: string;
    birthDate: Date;
    email: string;
    password: string;
  }): Promise<{ user: Partial<User>; token: string }> {
    const existingUser = await this.userRepository.findByEmail(userData.email);
    if (existingUser) {
      throw new Error("User with this email already exists");
    }

    const hashedPassword = await hashPassword(userData.password);
    const user = await this.userRepository.create({
      ...userData,
      password: hashedPassword,
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
    });

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    const { password, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, token };
  }

  async login(
    email: string,
    password: string,
  ): Promise<{ user: Partial<User>; token: string }> {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new Error("Invalid credentials");
    }

    if (user.status === UserStatus.INACTIVE) {
      throw new Error("Account is blocked");
    }

    const isValidPassword = await comparePassword(password, user.password);
    if (!isValidPassword) {
      throw new Error("Invalid credentials");
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    const { password: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, token };
  }

  async getUserById(
    id: number,
    requestingUser: JwtPayload,
  ): Promise<Partial<User>> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new Error("User not found");
    }

    if (requestingUser.role !== UserRole.ADMIN && requestingUser.id !== id) {
      throw new Error("Access denied");
    }

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async getAllUsers(requestingUser: JwtPayload): Promise<Partial<User>[]> {
    if (requestingUser.role !== UserRole.ADMIN) {
      throw new Error("Access denied. Admin only.");
    }

    const users = await this.userRepository.findAll();
    return users.map(({ password, ...user }) => user);
  }

  async blockUser(
    id: number,
    requestingUser: JwtPayload,
  ): Promise<Partial<User>> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new Error("User not found");
    }

    if (requestingUser.role !== UserRole.ADMIN && requestingUser.id !== id) {
      throw new Error("Access denied");
    }

    const updatedUser = await this.userRepository.updateStatus(
      id,
      UserStatus.INACTIVE,
    );
    if (!updatedUser) {
      throw new Error("Failed to block user");
    }

    const { password, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword;
  }
}
