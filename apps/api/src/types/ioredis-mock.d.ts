declare module 'ioredis-mock' {
  import IORedis from 'ioredis';
  export default class RedisMock extends IORedis {}
}
