import request from "supertest";
import { app } from "../src/server";
import { AppDataSource } from "../src/database";
import { User, UserRole } from "../src/entities/User";

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
});

afterAll(async () => {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
});

beforeEach(async () => {
  const repository = AppDataSource.getRepository(User);
  await repository.clear();
});

describe("Auth Endpoints", () => {
  describe("POST /api/register", () => {
    it("should register a new user", async () => {
      const res = await request(app).post("/api/register").send({
        fullName: "Test User",
        birthDate: "1990-01-01",
        email: "test@example.com",
        password: "password123",
      });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("token");
      expect(res.body.user).toHaveProperty("email", "test@example.com");
      expect(res.body.user).not.toHaveProperty("password");
    });

    it("should return 400 for duplicate email", async () => {
      await request(app).post("/api/register").send({
        fullName: "First User",
        birthDate: "1990-01-01",
        email: "duplicate@example.com",
        password: "password123",
      });

      const res = await request(app).post("/api/register").send({
        fullName: "Second User",
        birthDate: "1995-01-01",
        email: "duplicate@example.com",
        password: "password456",
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("User with this email already exists");
    });
  });

  describe("POST /api/login", () => {
    beforeEach(async () => {
      await request(app).post("/api/register").send({
        fullName: "Login Test",
        birthDate: "1990-01-01",
        email: "login@test.com",
        password: "password123",
      });
    });

    it("should login successfully", async () => {
      const res = await request(app).post("/api/login").send({
        email: "login@test.com",
        password: "password123",
      });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("token");
    });

    it("should return 401 for wrong password", async () => {
      const res = await request(app).post("/api/login").send({
        email: "login@test.com",
        password: "wrongpassword",
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe("Invalid credentials");
    });
  });
});

describe("User Endpoints", () => {
  let userToken: string;
  let userId: number;
  let adminToken: string;

  beforeEach(async () => {
    // Create regular user
    const userRes = await request(app).post("/api/register").send({
      fullName: "Regular User",
      birthDate: "1990-01-01",
      email: "user@test.com",
      password: "password123",
    });
    userToken = userRes.body.token;
    userId = userRes.body.user.id;

    // Create admin user
    const repository = AppDataSource.getRepository(User);
    const admin = repository.create({
      fullName: "Admin User",
      birthDate: new Date("1980-01-01"),
      email: "admin@test.com",
      password: await require("../src/utils/password").hashPassword("admin123"),
      role: UserRole.ADMIN,
    });
    await repository.save(admin);

    const loginRes = await request(app).post("/api/login").send({
      email: "admin@test.com",
      password: "admin123",
    });
    adminToken = loginRes.body.token;
  });

  describe("GET /api/users/:id", () => {
    it("should get user by id with valid token", async () => {
      const res = await request(app)
        .get(`/api/users/${userId}`)
        .set("Authorization", `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("email", "user@test.com");
    });

    it("should return 401 without token", async () => {
      const res = await request(app).get(`/api/users/${userId}`);

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/users", () => {
    it("should allow admin to get all users", async () => {
      const res = await request(app)
        .get("/api/users")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });

    it("should deny regular user from getting all users", async () => {
      const res = await request(app)
        .get("/api/users")
        .set("Authorization", `Bearer ${userToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error).toBe("Access denied. Admin only.");
    });
  });

  describe("PATCH /api/users/:id/block", () => {
    it("should allow user to block themselves", async () => {
      const res = await request(app)
        .patch(`/api/users/${userId}/block`)
        .set("Authorization", `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.user.status).toBe("inactive");
    });

    it("should allow admin to block any user", async () => {
      const res = await request(app)
        .patch(`/api/users/${userId}/block`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.user.status).toBe("inactive");
    });
  });
});
