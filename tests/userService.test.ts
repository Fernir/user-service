import { UserService } from "../src/services/userService";
import { UserRepository } from "../src/repositories/userRepository";
import { User, UserRole, UserStatus } from "../src/entities/User";
import * as passwordUtils from "../src/utils/password";
import * as jwtUtils from "../src/utils/jwt";

jest.mock("../src/repositories/userRepository");
jest.mock("../src/utils/password");
jest.mock("../src/utils/jwt");

describe("UserService", () => {
  let userService: UserService;
  let mockRepository: jest.Mocked<UserRepository>;

  beforeEach(() => {
    mockRepository = new UserRepository() as jest.Mocked<UserRepository>;
    userService = new UserService(mockRepository);
  });

  describe("register", () => {
    const registerData = {
      fullName: "Test User",
      birthDate: new Date("1990-01-01"),
      email: "test@example.com",
      password: "password123",
    };

    it("should register a new user", async () => {
      mockRepository.findByEmail.mockResolvedValue(null);
      (passwordUtils.hashPassword as jest.Mock).mockResolvedValue("hashed");
      mockRepository.create.mockResolvedValue({
        id: 1,
        ...registerData,
        password: "hashed",
        role: UserRole.USER,
        status: UserStatus.ACTIVE,
      } as User);
      (jwtUtils.generateToken as jest.Mock).mockReturnValue("token");

      const result = await userService.register(registerData);

      expect(result.token).toBe("token");
      expect(result.user).not.toHaveProperty("password");
      expect(mockRepository.create).toHaveBeenCalled();
    });

    it("should throw if email exists", async () => {
      mockRepository.findByEmail.mockResolvedValue({ id: 1 } as User);

      await expect(userService.register(registerData)).rejects.toThrow(
        "User with this email already exists",
      );
    });
  });

  describe("login", () => {
    const mockUser = {
      id: 1,
      email: "test@example.com",
      password: "hashed",
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
    } as User;

    it("should login successfully", async () => {
      mockRepository.findByEmail.mockResolvedValue(mockUser);
      (passwordUtils.comparePassword as jest.Mock).mockResolvedValue(true);
      (jwtUtils.generateToken as jest.Mock).mockReturnValue("token");

      const result = await userService.login("test@example.com", "password");

      expect(result.token).toBe("token");
      expect(result.user).not.toHaveProperty("password");
    });

    it("should throw for blocked account", async () => {
      mockRepository.findByEmail.mockResolvedValue({
        ...mockUser,
        status: UserStatus.INACTIVE,
      } as User);

      await expect(
        userService.login("test@example.com", "password"),
      ).rejects.toThrow("Account is blocked");
    });
  });

  describe("getUserById", () => {
    const mockUser = {
      id: 1,
      email: "user@test.com",
      role: UserRole.USER,
    } as User;

    it("should allow user to get themselves", async () => {
      mockRepository.findById.mockResolvedValue(mockUser);

      const result = await userService.getUserById(1, {
        id: 1,
        email: "user@test.com",
        role: UserRole.USER,
      });

      expect(result).toBeDefined();
    });

    it("should allow admin to get any user", async () => {
      mockRepository.findById.mockResolvedValue(mockUser);

      const result = await userService.getUserById(1, {
        id: 999,
        email: "admin@test.com",
        role: UserRole.ADMIN,
      });

      expect(result).toBeDefined();
    });

    it("should deny user from getting another user", async () => {
      mockRepository.findById.mockResolvedValue(mockUser);

      await expect(
        userService.getUserById(1, {
          id: 2,
          email: "other@test.com",
          role: UserRole.USER,
        }),
      ).rejects.toThrow("Access denied");
    });
  });

  describe("blockUser", () => {
    const mockUser = { id: 1, status: UserStatus.ACTIVE } as User;

    it("should allow user to block themselves", async () => {
      mockRepository.findById.mockResolvedValue(mockUser);
      mockRepository.updateStatus.mockResolvedValue({
        ...mockUser,
        status: UserStatus.INACTIVE,
      } as User);

      const result = await userService.blockUser(1, {
        id: 1,
        email: "user@test.com",
        role: UserRole.USER,
      });

      expect(result).toBeDefined();
      expect(mockRepository.updateStatus).toHaveBeenCalledWith(
        1,
        UserStatus.INACTIVE,
      );
    });

    it("should allow admin to block any user", async () => {
      mockRepository.findById.mockResolvedValue(mockUser);
      mockRepository.updateStatus.mockResolvedValue({
        ...mockUser,
        status: UserStatus.INACTIVE,
      } as User);

      const result = await userService.blockUser(1, {
        id: 999,
        email: "admin@test.com",
        role: UserRole.ADMIN,
      });

      expect(result).toBeDefined();
    });
  });
});
