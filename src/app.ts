import { app } from "./server";
import { AppDataSource } from "./database";

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  try {
    await AppDataSource.initialize();
    console.log("Database connected successfully");

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
}

// Запускаем только если не в тестовой среде
if (process.env.NODE_ENV !== "test") {
  bootstrap();
}
