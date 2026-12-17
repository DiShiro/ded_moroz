module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/unit/**/*.test.js'],
  setupFilesAfterEnv: ['./tests/unit/setup.js'],
  clearMocks: true,
};