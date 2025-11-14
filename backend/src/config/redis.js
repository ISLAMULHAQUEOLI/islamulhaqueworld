const redis = require('redis');
const dotenv = require('dotenv');

dotenv.config();

let redisClient = null;

const connectRedis = async () => {
  if (!process.env.ENABLE_CACHING || process.env.ENABLE_CACHING !== 'true') {
    console.log('⚠️  Redis caching is disabled');
    return null;
  }

  try {
    redisClient = redis.createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT) || 6379,
      },
      password: process.env.REDIS_PASSWORD || undefined,
      database: parseInt(process.env.REDIS_DB) || 0,
    });

    redisClient.on('error', (err) => {
      console.error('❌ Redis Client Error:', err);
    });

    redisClient.on('connect', () => {
      console.log('✅ Redis connected successfully');
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    console.error('❌ Redis connection failed:', error.message);
    return null;
  }
};

// Cache get with automatic JSON parsing
const getCache = async (key) => {
  if (!redisClient) return null;

  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Cache get error:', error);
    return null;
  }
};

// Cache set with automatic JSON stringifying
const setCache = async (key, value, expiryInSeconds = 3600) => {
  if (!redisClient) return false;

  try {
    await redisClient.setEx(
      key,
      expiryInSeconds,
      JSON.stringify(value)
    );
    return true;
  } catch (error) {
    console.error('Cache set error:', error);
    return false;
  }
};

// Delete cache
const deleteCache = async (key) => {
  if (!redisClient) return false;

  try {
    await redisClient.del(key);
    return true;
  } catch (error) {
    console.error('Cache delete error:', error);
    return false;
  }
};

// Delete cache by pattern
const deleteCacheByPattern = async (pattern) => {
  if (!redisClient) return false;

  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
    return true;
  } catch (error) {
    console.error('Cache pattern delete error:', error);
    return false;
  }
};

// Clear all cache
const clearCache = async () => {
  if (!redisClient) return false;

  try {
    await redisClient.flushDb();
    return true;
  } catch (error) {
    console.error('Cache clear error:', error);
    return false;
  }
};

module.exports = {
  connectRedis,
  redisClient,
  getCache,
  setCache,
  deleteCache,
  deleteCacheByPattern,
  clearCache,
};
