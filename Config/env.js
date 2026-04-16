import { config } from "dotenv";

config();

export const {
    PORT=5500,
    NODE_ENV='development',
    MONGO_URI='mongodb://localhost:27017/fittrack',
    JWT_SECRET='b44626a149c0c371d3b353e2fbfe6677d58d2af4a3bc9cc13e27685d34659f83'
} = process.env