import { PrismaService } from '@/modules/prisma/prisma.service'
import { BadRequestException, Injectable } from '@nestjs/common'
import { CreateUserDto } from './dto/create-user.dto'
import { UpdateUserDto } from './dto/update-user.dto'

@Injectable()
export class UserService {
  constructor(private readonly prismaService: PrismaService) {}

  async findOne(id: string) {
    const user = await this.prismaService.user.findUnique({
      where: { id },
    })

    if (!user) {
      return null
    }

    return user
  }

  async findByEmail(email: string) {
    const user = await this.prismaService.user.findUnique({
      where: { email },
    })

    if (!user) {
      return null
    }

    return user
  }

  async update(id: string, dto: UpdateUserDto) {
    try {
      const user = await this.prismaService.user.update({
        where: { id },
        data: dto,
      })

      return user
    } catch (error) {
      throw new BadRequestException('Could not update user')
    }
  }

  async create(dto: CreateUserDto) {
    try {
      const user = await this.prismaService.user.create({ data: dto })

      return user
    } catch (error) {
      throw new BadRequestException('Could not create user')
    }
  }

  async remove(id: string) {
    try {
      await this.prismaService.user.delete({ where: { id } })

      return { message: 'User deleted successfully' }
    } catch (error) {
      throw new BadRequestException('Could not delete user')
    }
  }
}
