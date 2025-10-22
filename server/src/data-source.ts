import { DataSource } from 'typeorm';
import dotenv from 'dotenv';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'expense_tracker',
  synchronize: process.env.NODE_ENV !== 'production', // Set to false in production
  logging: false,
  entities: [__dirname + '/entity/**/*{.ts,.js}'],
  migrations: [__dirname + '/migration/**/*{.ts,.js}'],
  subscribers: [__dirname + '/subscriber/**/*{.ts,.js}'],
});