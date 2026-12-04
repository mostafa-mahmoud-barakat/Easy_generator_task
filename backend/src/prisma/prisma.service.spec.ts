import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaModule } from './prisma.module';
import { PrismaService } from './prisma.service';

jest.mock('@prisma/client', () => ({
  PrismaClient: class PrismaClient {
    $connect = jest.fn().mockResolvedValue(undefined);
    $disconnect = jest.fn().mockResolvedValue(undefined);
  },
}));

describe('PrismaService', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('connects when the module initializes', async () => {
    const service = new PrismaService();

    await service.onModuleInit();

    expect(connectMock(service)).toHaveBeenCalledTimes(1);
  });

  it('disconnects when the module is destroyed', async () => {
    const service = new PrismaService();

    await service.onModuleDestroy();

    expect(disconnectMock(service)).toHaveBeenCalledTimes(1);
  });

  it('propagates a connection failure', async () => {
    const service = new PrismaService();
    connectMock(service).mockRejectedValueOnce(new Error('connection failed'));

    await expect(service.onModuleInit()).rejects.toThrow('connection failed');
  });

  it('shares one client and runs lifecycle hooks through Nest', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule],
    }).compile();

    const first = moduleRef.get(PrismaService);
    const second = moduleRef.get(PrismaService);
    expect(first).toBe(second);

    await moduleRef.init();
    expect(connectMock(first)).toHaveBeenCalledTimes(1);

    await moduleRef.close();
    expect(disconnectMock(first)).toHaveBeenCalledTimes(1);
  });
});

interface LifecycleMocks {
  $connect: jest.Mock;
  $disconnect: jest.Mock;
}

function lifecycleMocks(service: PrismaService): LifecycleMocks {
  return service as unknown as LifecycleMocks;
}

function connectMock(service: PrismaService): jest.Mock {
  return lifecycleMocks(service).$connect;
}

function disconnectMock(service: PrismaService): jest.Mock {
  return lifecycleMocks(service).$disconnect;
}
