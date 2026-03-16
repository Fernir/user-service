import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "./entities/User";
import path from "path";

export const AppDataSource = new DataSource({
  type: "sqlite",
  database: path.join(__dirname, "../database.sqlite"),
  synchronize: true,
  logging: false,
  entities: [User],
});

// Функция для закрытия соединения
export const closeDatabase = async () => {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
};
