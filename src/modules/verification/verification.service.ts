import { BadRequestException, Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { v4 as uuidv4 } from 'uuid'
import { PrismaService } from '../prisma/prisma.service'
import { toMs } from '@/common/utils/to-ms.util'
import { CreateVerificationCodeDto } from './dto/create-verification-code.dto'

@Injectable()
export class VerificationService {
  public constructor(
    private readonly prismaService: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async create(dto: CreateVerificationCodeDto) {
    try {
      const code = uuidv4()

      const expiresAt = new Date()
      expiresAt.setTime(
        expiresAt.getTime() +
          toMs(this.configService.getOrThrow<string>('VERIFICATION_CODE_TTL')),
      )

      return await this.prismaService.verificationCode.create({
        data: {
          code,
          expiresAt,
          userId: dto.userId,
        },
      })
    } catch {
      throw new BadRequestException('Failed to create verification code')
    }
  }

  async remove(id: string) {
    return this.prismaService.verificationCode.delete({
      where: { id },
    })
  }

  async findOne(id: string) {
    return this.prismaService.verificationCode.findUnique({
      where: {
        id,
      },
    })
  }

  async findByCode(code: string) {
    return this.prismaService.verificationCode.findFirst({
      where: {
        code,
        expiresAt: {
          gt: new Date(),
        },
      },
    })
  }

  async findByUserId(userId: string) {
    return this.prismaService.verificationCode.findFirst({
      where: {
        userId,
        expiresAt: {
          gt: new Date(),
        },
      },
    })
  }
}
