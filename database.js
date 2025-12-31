const mongoose = require('mongoose');
const redis = require('redis');
const logger = require('../utils/logger');

let redisClient;

// MongoDB connection
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    
    logger.info(`✅ MongoDB Connected: ${conn.connection.host}`);
    
    // Connection event handlers
    mongoose.connection.on('error', (err) => {
      logger.error(`❌ MongoDB connection error: ${err.message}`);
    });
    
    mongoose.connection.on('disconnected', () => {
      logger.warn('⚠️ MongoDB disconnected');
    });
    
    mongoose.connection.on('reconnected', () => {
      logger.info('🔁 MongoDB reconnected');
    });
    
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      logger.info('MongoDB connection closed through app termination');
      process.exit(0);
    });
    
    return conn;
  } catch (error) {
    logger.error(`❌ MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

// Redis connection
const connectRedis = async () => {
  try {
    redisClient = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            logger.error('Too many retries on Redis. Connection terminated');
            return new Error('Too many retries');
          }
          return Math.min(retries * 100, 3000);
        },
      },
    });
    
    redisClient.on('error', (err) => {
      logger.error(`Redis error: ${err.message}`);
    });
    
    redisClient.on('connect', () => {
      logger.info('✅ Redis Connected');
    });
    
    redisClient.on('ready', () => {
      logger.info('✅ Redis Ready');
    });
    
    redisClient.on('end', () => {
      logger.warn('⚠️ Redis Disconnected');
    });
    
    await redisClient.connect();
    return redisClient;
  } catch (error) {
    logger.error(`❌ Redis connection error: ${error.message}`);
    return null;
  }
};

// Get Redis client
const getRedisClient = () => {
  if (!redisClient) {
    throw new Error('Redis client not initialized. Call connectRedis() first.');
  }
  return redisClient;
};

// Cache helper functions
const cache = {
  // Set cache with expiration
  async set(key, value, ttl = 3600) {
    try {
      const client = getRedisClient();
      if (typeof value === 'object') {
        value = JSON.stringify(value);
      }
      await client.set(key, value, {
        EX: ttl,
      });
      return true;
    } catch (error) {
      logger.error(`Cache set error: ${error.message}`);
      return false;
    }
  },
  
  // Get cached value
  async get(key) {
    try {
      const client = getRedisClient();
      const value = await client.get(key);
      if (!value) return null;
      
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    } catch (error) {
      logger.error(`Cache get error: ${error.message}`);
      return null;
    }
  },
  
  // Delete cache
  async del(key) {
    try {
      const client = getRedisClient();
      await client.del(key);
      return true;
    } catch (error) {
      logger.error(`Cache delete error: ${error.message}`);
      return false;
    }
  },
  
  // Check if key exists
  async exists(key) {
    try {
      const client = getRedisClient();
      const result = await client.exists(key);
      return result === 1;
    } catch (error) {
      logger.error(`Cache exists error: ${error.message}`);
      return false;
    }
  },
  
  // Increment counter
  async incr(key) {
    try {
      const client = getRedisClient();
      return await client.incr(key);
    } catch (error) {
      logger.error(`Cache increment error: ${error.message}`);
      return null;
    }
  },
  
  // Set cache if not exists
  async setnx(key, value) {
    try {
      const client = getRedisClient();
      if (typeof value === 'object') {
        value = JSON.stringify(value);
      }
      return await client.setNX(key, value);
    } catch (error) {
      logger.error(`Cache setnx error: ${error.message}`);
      return false;
    }
  },
  
  // Get all keys matching pattern
  async keys(pattern) {
    try {
      const client = getRedisClient();
      return await client.keys(pattern);
    } catch (error) {
      logger.error(`Cache keys error: ${error.message}`);
      return [];
    }
  },
  
  // Clear all cache
  async flush() {
    try {
      const client = getRedisClient();
      await client.flushAll();
      return true;
    } catch (error) {
      logger.error(`Cache flush error: ${error.message}`);
      return false;
    }
  },
  
  // Get cache statistics
  async stats() {
    try {
      const client = getRedisClient();
      const info = await client.info();
      return {
        connected: true,
        info: info,
      };
    } catch (error) {
      return {
        connected: false,
        error: error.message,
      };
    }
  },
};

module.exports = {
  connectDB,
  connectRedis,
  getRedisClient,
  cache,
  mongoose,
};