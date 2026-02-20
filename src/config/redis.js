const { Redis } = require('@upstash/redis');

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

// Check if Redis config is missing or placeholder values
const isPlaceholder = (value) => {
  if (!value) return true;
  const lower = value.toLowerCase();
  return (
    lower.includes('your_redis') ||
    lower.includes('placeholder') ||
    lower.includes('example') ||
    lower === 'url' ||
    lower === 'token'
  );
};

const shouldUseMock = !url || !token || isPlaceholder(url) || isPlaceholder(token);

if (shouldUseMock) {
  console.log('Redis disabled in development');
  
  // Export mock Redis object with async methods matching Upstash Redis API
  const mockRedis = {
    async set(key, value, options = {}) {
      // In mock mode, just return OK without actually storing
      return 'OK';
    },
    async get(key) {
      // In mock mode, always return null (OTP verification will fail)
      return null;
    },
    async del(key) {
      // In mock mode, return 1 (successful deletion)
      return 1;
    },
  };
  
  module.exports = mockRedis;
} else {
  const redis = new Redis({
    url,
    token,
  });
  
  module.exports = redis;
}
