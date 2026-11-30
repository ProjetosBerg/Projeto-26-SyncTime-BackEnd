import "reflect-metadata";
import { createConnection, Connection } from "typeorm";
import mongoose, { Connection as MongooseConnection } from "mongoose";
import postgresDbConfig from "@/config/postgres";
import mongoDbConfig from "@/config/mongodb";
import logger from "@/loaders/logger";
import PostgresEntities from "@/domain/entities/postgres";
import path from "path";
import { performance } from "node:perf_hooks";
import {
  postgresPerformanceLogger,
  recordMongoCommand,
} from "./performanceMetrics";

class DatabaseHelper {
  private typeOrmConnections: Connection[];
  private mongooseConnection: MongooseConnection | null;

  private postgresDbConfig: any;
  private mongoDbConfig: any;

  constructor() {
    this.typeOrmConnections = [];
    this.mongooseConnection = null;
    this.postgresDbConfig = postgresDbConfig;
    this.mongoDbConfig = mongoDbConfig;
  }

  async startPostgresConnection() {
    const startedAt = performance.now();
    try {
      const postgresConnection = await createConnection({
        ...this.postgresDbConfig,
        entities: [...Object.values(PostgresEntities || {})],
        migrations: [
          process.env.NODE_ENV === "production"
            ? path.join(__dirname, "../migrations/**/*.js")
            : path.join(__dirname, "../migrations/**/*.ts"),
        ],

        logging: false,
        logger: postgresPerformanceLogger,
        maxQueryExecutionTime: 1000,
        name: "default",
      });
      this.typeOrmConnections.push(postgresConnection);
      logger.info(`[startup] postgresMs=${Math.round(performance.now() - startedAt)}`);
      return postgresConnection;
    } catch (error) {
      logger.error(`Database Postgres error: ${error}`);
      process.exit(1);
    }
  }

  async startMongodbConnection() {
    const startedAt = performance.now();
    try {
      const uri = this.mongoDbConfig.url;
      const monitorCommands = process.env.PERFORMANCE_MONGO_COMMANDS === "true";
      await mongoose.connect(uri, {
        maxPoolSize: Number(process.env.MONGODB_MAX_POOL_SIZE || 20),
        connectTimeoutMS: 10000,
        monitorCommands,
      });
      this.mongooseConnection = mongoose.connection;
      if (monitorCommands) {
        const client = this.mongooseConnection.getClient();
        client.on("commandSucceeded", ({ duration }) =>
          recordMongoCommand(duration, false)
        );
        client.on("commandFailed", ({ duration }) =>
          recordMongoCommand(duration, true)
        );
      }
      logger.info(`[startup] mongoMs=${Math.round(performance.now() - startedAt)}`);
      return this.mongooseConnection;
    } catch (error) {
      logger.error(`Database MongoDB error: ${error}`);
      process.exit(1);
    }
  }

  async initConnections() {
    await Promise.all([
      this.startPostgresConnection(),
      this.startMongodbConnection(),
    ]);
  }

  async closeConnections() {
    const typeOrmPromises = this.typeOrmConnections.map((conn) => conn.close());
    const mongoosePromise = this.mongooseConnection
      ? this.mongooseConnection.close()
      : Promise.resolve();
    await Promise.all([...typeOrmPromises, mongoosePromise]);
  }

  setPostgresPort(port: number) {
    this.postgresDbConfig.port = port;
    return this;
  }

  setMongoPort(port: number) {
    this.mongoDbConfig.port = port;
    return this;
  }

  getMongooseConnection() {
    return this.mongooseConnection;
  }
}

export default new DatabaseHelper();
